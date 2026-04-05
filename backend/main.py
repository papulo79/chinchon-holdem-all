import asyncio
import json
import uuid
from typing import Dict

from fastapi import FastAPI, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from game.game_state import GameState, PlayerDecision
from game.room_manager import Room, RoomManager

app = FastAPI(title="Chinchón Americano")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

room_manager = RoomManager()


# ── REST Models ──────────────────────────────────────────────────────────────

class CreateRoomRequest(BaseModel):
    player_name: str
    timer_seconds: int = 30


class JoinRoomRequest(BaseModel):
    player_name: str


# ── REST Endpoints ────────────────────────────────────────────────────────────

@app.post("/api/rooms")
async def create_room(req: CreateRoomRequest):
    player_id = str(uuid.uuid4())
    code = room_manager.create_room(player_id, req.player_name, req.timer_seconds)
    return {"room_code": code, "player_id": player_id}


@app.post("/api/rooms/{code}/join")
async def join_room(code: str, req: JoinRoomRequest):
    room = room_manager.get_room(code.upper())
    if not room:
        raise HTTPException(status_code=404, detail="Sala no encontrada")
    if room.status != 'waiting':
        raise HTTPException(status_code=400, detail="La partida ya está en curso")
    if len(room.player_names) >= 4:
        raise HTTPException(status_code=400, detail="La sala está llena (máximo 4 jugadores)")

    player_id = str(uuid.uuid4())
    room.add_player(player_id, req.player_name)
    return {"player_id": player_id}


@app.get("/api/rooms/{code}")
async def get_room(code: str):
    room = room_manager.get_room(code.upper())
    if not room:
        raise HTTPException(status_code=404, detail="Sala no encontrada")
    return room.to_public_dict()


# ── Game Loop ─────────────────────────────────────────────────────────────────

async def run_game_loop(room: Room):
    """Main game loop running as asyncio background task."""
    room.status = 'playing'
    await room.broadcast({'type': 'room_state', 'room': room.to_public_dict()})

    game = room.game
    game.phase = 'deciding'

    while game.has_enough_cards():
        success = game.deal_hand()
        if not success:
            break

        await room.broadcast_game_state()
        await room.send_player_hands()
        await room.broadcast({
            'type': 'hand_start',
            'hand_number': game.hand_number,
            'community_cards': [c.to_dict() for c in game.community_cards],
            'timer_seconds': game.timer_seconds,
        })

        # Wait for all decisions or timeout
        room.decision_event = asyncio.Event()
        try:
            await asyncio.wait_for(room.decision_event.wait(), timeout=game.timer_seconds)
        except asyncio.TimeoutError:
            pass

        # Auto-reserve anyone who hasn't decided
        game.auto_reserve()

        result = game.resolve_hand()
        scores = game.get_scores()

        await room.broadcast({
            'type': 'hand_result',
            'result': result,
            'scores': scores,
        })

        await room.broadcast_game_state()
        await room.send_player_hands()

        # Pause so clients can display result
        await asyncio.sleep(5)

        # Check if we can still play
        if not game.has_enough_cards():
            break

    # Game over
    game.phase = 'game_over'
    room.status = 'game_over'
    game_over_result = game.get_game_over_result()

    # Update wins
    winner_name = game_over_result['winner']
    for name in winner_name.split(', '):
        name = name.strip()
        room.wins[name] = room.wins.get(name, 0) + 1

    await room.broadcast({
        'type': 'game_over',
        'result': game_over_result,
        'wins': room.wins,
    })
    await room.broadcast({'type': 'room_state', 'room': room.to_public_dict()})


# ── WebSocket Handler ─────────────────────────────────────────────────────────

@app.websocket("/ws/{room_code}/{player_id}")
async def websocket_endpoint(websocket: WebSocket, room_code: str, player_id: str):
    room = room_manager.get_room(room_code.upper())
    if not room:
        await websocket.close(code=4004, reason="Room not found")
        return

    if player_id not in room.player_names:
        await websocket.close(code=4003, reason="Player not in room")
        return

    await websocket.accept()
    room.connections[player_id] = websocket

    # Mark player connected in game state
    if room.game and player_id in room.game.players:
        room.game.players[player_id].connected = True

    # Send current state
    await websocket.send_text(json.dumps({'type': 'room_state', 'room': room.to_public_dict()}))

    if room.game:
        await websocket.send_text(json.dumps({'type': 'game_state', 'state': room.game.to_public_dict()}))
        player = room.game.players.get(player_id)
        if player:
            await websocket.send_text(json.dumps({
                'type': 'player_hand',
                'hand': [c.to_dict() for c in player.hand],
            }))

    # Notify others
    await room.broadcast({
        'type': 'player_joined',
        'player': {
            'id': player_id,
            'name': room.player_names[player_id],
            'connected': True,
        },
    })

    try:
        while True:
            raw = await websocket.receive_text()
            try:
                msg = json.loads(raw)
            except json.JSONDecodeError:
                await room.send_to(player_id, {'type': 'error', 'message': 'Mensaje inválido'})
                continue

            await handle_message(room, player_id, msg)

    except WebSocketDisconnect:
        pass
    finally:
        room.connections.pop(player_id, None)
        # Mark disconnected
        if room.game and player_id in room.game.players:
            room.game.players[player_id].connected = False
            # If player was in deciding phase and hasn't decided, auto-reserve them
            if room.game.phase == 'deciding' and player_id not in room.game.decisions:
                room.game.decisions[player_id] = PlayerDecision('reserve', [], [], 0, False)

        await room.broadcast({'type': 'player_disconnected', 'player_id': player_id})

        # If all remaining connected players decided, trigger decision event
        if room.game and room.game.phase == 'deciding' and room.game.all_decided():
            if room.decision_event and not room.decision_event.is_set():
                room.decision_event.set()


async def handle_message(room: Room, player_id: str, msg: dict):
    msg_type = msg.get('type')

    if msg_type == 'start_game':
        if player_id != room.host_id:
            await room.send_to(player_id, {'type': 'error', 'message': 'Solo el host puede iniciar la partida'})
            return

        if room.status != 'waiting':
            await room.send_to(player_id, {'type': 'error', 'message': 'La partida ya está en curso'})
            return

        if len(room.player_names) < 2:
            await room.send_to(player_id, {'type': 'error', 'message': 'Se necesitan al menos 2 jugadores'})
            return

        # Create new game state
        player_ids = list(room.player_names.keys())
        game = GameState(player_ids, room.timer_seconds)
        game.init_players(room.player_names)
        game.start_game()
        room.game = game
        room.rematch_votes = set()

        asyncio.create_task(run_game_loop(room))

    elif msg_type == 'make_decision':
        if not room.game or room.game.phase != 'deciding':
            await room.send_to(player_id, {'type': 'error', 'message': 'No es el momento de decidir'})
            return

        decision_type = msg.get('decision_type', '')
        hand_cards = msg.get('hand_cards', [])
        community_cards = msg.get('community_cards', [])

        valid, error = room.game.make_decision(player_id, decision_type, hand_cards, community_cards)

        await room.send_to(player_id, {'type': 'decision_ack', 'valid': valid, 'error': error})

        if valid:
            # Notify others someone decided (not what)
            await room.broadcast({'type': 'player_decided', 'player_id': player_id})
            await room.broadcast_game_state()

            # Check if all decided
            if room.game.all_decided():
                if room.decision_event and not room.decision_event.is_set():
                    room.decision_event.set()

    elif msg_type == 'vote_rematch':
        if room.status != 'game_over':
            await room.send_to(player_id, {'type': 'error', 'message': 'La partida no ha terminado'})
            return

        room.rematch_votes.add(player_id)
        total_needed = len(room.player_names)

        await room.broadcast({
            'type': 'rematch_vote',
            'player_id': player_id,
            'votes': len(room.rematch_votes),
            'total_needed': total_needed,
        })

        if len(room.rematch_votes) >= total_needed:
            # Start rematch
            room.status = 'waiting'
            room.rematch_votes = set()
            room.game = None

            # Notify all to return to lobby
            await room.broadcast({'type': 'room_state', 'room': room.to_public_dict()})

    else:
        await room.send_to(player_id, {'type': 'error', 'message': f'Tipo de mensaje desconocido: {msg_type}'})
