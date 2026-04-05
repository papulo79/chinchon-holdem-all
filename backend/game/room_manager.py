import asyncio
import json
import random
import string
from typing import Dict, Optional, Set

from fastapi import WebSocket

from .game_state import GameState


def _generate_code(length: int = 6) -> str:
    return ''.join(random.choices(string.ascii_uppercase + string.digits, k=length))


class Room:
    def __init__(self, code: str, host_id: str, timer_seconds: int = 30):
        self.code = code
        self.host_id = host_id
        self.timer_seconds = timer_seconds
        self.status: str = 'waiting'  # waiting, playing, game_over
        self.connections: Dict[str, WebSocket] = {}
        self.player_names: Dict[str, str] = {}  # player_id -> name
        self.game: Optional[GameState] = None
        self.rematch_votes: Set[str] = set()
        self.wins: Dict[str, int] = {}  # player_name -> wins
        self.decision_event: Optional[asyncio.Event] = None

    def add_player(self, player_id: str, name: str):
        self.player_names[player_id] = name

    def to_public_dict(self) -> dict:
        players = []
        for pid, name in self.player_names.items():
            connected = pid in self.connections
            score = 0
            if self.game and pid in self.game.players:
                score = self.game.players[pid].game_score
                connected = self.game.players[pid].connected
            players.append({
                'id': pid,
                'name': name,
                'connected': connected,
                'game_score': score,
            })
        return {
            'room_code': self.code,
            'status': self.status,
            'host_id': self.host_id,
            'players': players,
            'timer_seconds': self.timer_seconds,
            'wins': self.wins,
        }

    async def broadcast(self, msg: dict):
        """Send message to all connected players."""
        data = json.dumps(msg)
        dead = []
        for pid, ws in list(self.connections.items()):
            try:
                await ws.send_text(data)
            except Exception:
                dead.append(pid)
        for pid in dead:
            self.connections.pop(pid, None)

    async def send_to(self, player_id: str, msg: dict):
        """Send message to a specific player."""
        ws = self.connections.get(player_id)
        if ws:
            try:
                await ws.send_text(json.dumps(msg))
            except Exception:
                self.connections.pop(player_id, None)

    async def send_player_hands(self):
        """Send each player their private hand."""
        if not self.game:
            return
        for pid, player in self.game.players.items():
            await self.send_to(pid, {
                'type': 'player_hand',
                'hand': [c.to_dict() for c in player.hand],
            })

    async def broadcast_game_state(self):
        """Broadcast the public game state."""
        if not self.game:
            return
        await self.broadcast({
            'type': 'game_state',
            'state': self.game.to_public_dict(),
        })


class RoomManager:
    def __init__(self):
        self.rooms: Dict[str, Room] = {}

    def create_room(self, host_id: str, player_name: str, timer_seconds: int = 30) -> str:
        # Generate unique code
        code = _generate_code()
        while code in self.rooms:
            code = _generate_code()
        room = Room(code, host_id, timer_seconds)
        room.add_player(host_id, player_name)
        self.rooms[code] = room
        return code

    def get_room(self, code: str) -> Optional[Room]:
        return self.rooms.get(code.upper())

    def remove_room(self, code: str):
        self.rooms.pop(code, None)
