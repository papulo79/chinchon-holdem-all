from typing import Dict, List, Optional, Tuple
from .card import Card, create_deck
from .combination import validate_combination, calculate_points


class Player:
    def __init__(self, player_id: str, name: str):
        self.id = player_id
        self.name = name
        self.hand: List[Card] = []
        self.game_score: int = 0
        self.connected: bool = True

    def to_dict(self, include_hand: bool = False) -> dict:
        d = {
            'id': self.id,
            'name': self.name,
            'game_score': self.game_score,
            'connected': self.connected,
            'hand_size': len(self.hand),
        }
        if include_hand:
            d['hand'] = [c.to_dict() for c in self.hand]
        return d


class PlayerDecision:
    def __init__(
        self,
        decision_type: str,
        hand_cards_used: List[str],
        community_cards_used: List[str],
        combination_points: int = 0,
        valid_combination: bool = False,
    ):
        self.decision_type = decision_type  # reserve, discard, combine
        self.hand_cards_used = hand_cards_used
        self.community_cards_used = community_cards_used
        self.combination_points = combination_points
        self.valid_combination = valid_combination


class GameState:
    def __init__(self, player_ids: List[str], timer_seconds: int = 30):
        self.deck: List[Card] = []
        self.community_cards: List[Card] = []
        self.players: Dict[str, Player] = {}
        self.player_order: List[str] = list(player_ids)
        self.decisions: Dict[str, PlayerDecision] = {}
        self.hand_number: int = 0
        self.timer_seconds: int = timer_seconds
        self.phase: str = 'waiting'  # waiting, dealing, deciding, resolving, game_over

    def init_players(self, player_map: Dict[str, str]):
        """player_map: {player_id: player_name}"""
        for pid in self.player_order:
            name = player_map.get(pid, pid)
            self.players[pid] = Player(pid, name)

    def start_game(self):
        """Initialize deck and deal initial hands."""
        self.deck = create_deck()
        self.hand_number = 0
        self.phase = 'dealing'
        # Deal 2 cards to each player
        for pid in self.player_order:
            self.players[pid].hand = []
            for _ in range(2):
                if self.deck:
                    self.players[pid].hand.append(self.deck.pop())

    def has_enough_cards(self) -> bool:
        """Deck must have >= 5 cards to deal new community cards."""
        return len(self.deck) >= 5

    def deal_hand(self) -> bool:
        """
        Prepare a new hand:
        - Top up each player's hand to 2 (they keep cards from previous resolve)
        - Deal 5 community cards
        Returns False if deck has < 5 cards.
        """
        if not self.has_enough_cards():
            return False

        self.hand_number += 1
        self.decisions = {}
        self.phase = 'deciding'

        # Top up hands to 2 cards each
        for pid in self.player_order:
            player = self.players[pid]
            while len(player.hand) < 2:
                if self.deck:
                    player.hand.append(self.deck.pop())
                else:
                    break

        # Deal 5 community cards
        self.community_cards = []
        for _ in range(5):
            if self.deck:
                self.community_cards.append(self.deck.pop())
            else:
                break

        if len(self.community_cards) < 5:
            return False

        return True

    def make_decision(
        self,
        player_id: str,
        decision_type: str,
        hand_card_ids: List[str],
        community_card_ids: List[str],
    ) -> Tuple[bool, str]:
        """
        Record a player's decision.
        Returns (success, error_message).
        """
        if player_id not in self.players:
            return False, "Jugador no encontrado"

        if player_id in self.decisions:
            return False, "Ya tomaste una decisión para esta mano"

        if self.phase != 'deciding':
            return False, "No es el momento de decidir"

        player = self.players[player_id]
        hand_ids = {c.id for c in player.hand}
        community_ids = {c.id for c in self.community_cards}

        if decision_type == 'reserve':
            self.decisions[player_id] = PlayerDecision('reserve', [], [], 0, False)
            return True, ""

        elif decision_type == 'discard':
            # Validate hand cards chosen
            if not hand_card_ids:
                return False, "Debes seleccionar cartas de tu mano para descartar"
            if not all(cid in hand_ids for cid in hand_card_ids):
                return False, "Cartas de mano inválidas"
            if len(hand_card_ids) > 2:
                return False, "Puedes descartar máximo 2 cartas"
            self.decisions[player_id] = PlayerDecision('discard', hand_card_ids, [], 0, False)
            return True, ""

        elif decision_type == 'combine':
            # Validate hand cards
            if not all(cid in hand_ids for cid in hand_card_ids):
                return False, "Cartas de mano inválidas"
            if not all(cid in community_ids for cid in community_card_ids):
                return False, "Cartas comunitarias inválidas"

            # Build card objects for combination
            all_card_map = {c.id: c for c in player.hand + self.community_cards}
            combo_ids = hand_card_ids + community_card_ids
            combo_cards = [all_card_map[cid] for cid in combo_ids if cid in all_card_map]

            valid, error = validate_combination(combo_cards, hand_card_ids, community_card_ids)
            if not valid:
                return False, error

            points = calculate_points(combo_cards)
            self.decisions[player_id] = PlayerDecision(
                'combine', hand_card_ids, community_card_ids, points, True
            )
            return True, ""

        else:
            return False, f"Tipo de decisión desconocido: {decision_type}"

    def all_decided(self) -> bool:
        """Check if all connected players have made a decision."""
        for pid in self.player_order:
            player = self.players[pid]
            if player.connected and pid not in self.decisions:
                return False
        return True

    def auto_reserve(self):
        """Auto-reserve for all players who haven't decided yet."""
        for pid in self.player_order:
            if pid not in self.decisions:
                self.decisions[pid] = PlayerDecision('reserve', [], [], 0, False)

    def resolve_hand(self) -> dict:
        """
        Process all decisions:
        - Award points based on combinations
        - Replenish each player's hand cards
        - Determine who gets +1 game score
        Returns detailed result dict.
        """
        self.phase = 'resolving'

        card_map = {c.id: c for c in self.community_cards}
        for pid in self.player_order:
            for c in self.players[pid].hand:
                card_map[c.id] = c

        results = []
        points_per_player: Dict[str, int] = {}

        for pid in self.player_order:
            player = self.players[pid]
            decision = self.decisions.get(pid)
            if decision is None:
                decision = PlayerDecision('reserve', [], [], 0, False)

            hand_cards_used = []
            community_cards_used = []

            if decision.decision_type == 'combine' and decision.valid_combination:
                hand_cards_used = [card_map[cid].to_dict() for cid in decision.hand_cards_used if cid in card_map]
                community_cards_used = [card_map[cid].to_dict() for cid in decision.community_cards_used if cid in card_map]
                points = decision.combination_points
            else:
                points = 0

            points_per_player[pid] = points

            # Replenish hand: remove used hand cards, add from deck
            hand_ids_set = {c.id for c in player.hand}
            if decision.decision_type in ('discard', 'combine'):
                to_discard = set(decision.hand_cards_used)
                player.hand = [c for c in player.hand if c.id not in to_discard]
                num_to_draw = len(to_discard)
                for _ in range(num_to_draw):
                    if self.deck:
                        player.hand.append(self.deck.pop())

            results.append({
                'player_id': pid,
                'player_name': player.name,
                'decision_type': decision.decision_type,
                'valid_combination': decision.valid_combination,
                'hand_points': points,
                'hand_cards_used': hand_cards_used,
                'community_cards_used': community_cards_used,
            })

        # Award +1 game score: player(s) with max points (only if max > 0)
        max_points = max(points_per_player.values()) if points_per_player else 0
        winners = []
        if max_points > 0:
            winners = [pid for pid, pts in points_per_player.items() if pts == max_points]
            for pid in winners:
                self.players[pid].game_score += 1

        # Update results with score gained
        for r in results:
            pid = r['player_id']
            r['score_gained'] = 1 if pid in winners else 0
            r['total_score'] = self.players[pid].game_score

        # Discard community cards (don't return to deck)
        community_snapshot = [c.to_dict() for c in self.community_cards]
        self.community_cards = []

        self.phase = 'deciding'

        return {
            'hand_number': self.hand_number,
            'results': results,
            'community_cards': community_snapshot,
        }

    def get_scores(self) -> Dict[str, int]:
        return {pid: p.game_score for pid, p in self.players.items()}

    def get_game_over_result(self) -> dict:
        scores = [(p.name, p.game_score) for p in self.players.values()]
        scores.sort(key=lambda x: -x[1])
        max_score = scores[0][1] if scores else 0
        winners = [name for name, score in scores if score == max_score]
        return {
            'final_scores': [{'name': name, 'score': score} for name, score in scores],
            'winner': winners[0] if len(winners) == 1 else ', '.join(winners),
        }

    def to_public_dict(self) -> dict:
        """Return game state without private hand cards."""
        return {
            'hand_number': self.hand_number,
            'phase': self.phase,
            'timer_seconds': self.timer_seconds,
            'community_cards': [c.to_dict() for c in self.community_cards],
            'players': {pid: p.to_dict() for pid, p in self.players.items()},
            'player_order': self.player_order,
            'decisions_made': list(self.decisions.keys()),
            'deck_size': len(self.deck),
        }
