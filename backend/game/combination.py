from typing import List, Tuple
from .card import Card

# The value sequence used for escalera (no 8, 9)
SEQUENCE = [1, 2, 3, 4, 5, 6, 7, 10, 11, 12]


def _sequence_index(value: int) -> int:
    """Return position of value in SEQUENCE, or -1 if not found."""
    try:
        return SEQUENCE.index(value)
    except ValueError:
        return -1


def is_valid_escalera(cards: List[Card]) -> bool:
    """
    Escalera: same suit, consecutive values in SEQUENCE.
    AS (1) can wrap: ...REY(12)-AS(1)-2(2)... is valid.
    Min 3 cards.
    """
    if len(cards) < 3:
        return False

    # All must be same suit
    suits = {c.suit for c in cards}
    if len(suits) != 1:
        return False

    values = [c.value for c in cards]

    # Try normal order: get indices and check consecutive
    indices = [_sequence_index(v) for v in values]
    if any(i == -1 for i in indices):
        return False

    indices_sorted = sorted(indices)

    # Check if they are strictly consecutive (diff of 1 each step)
    def consecutive(idx_list):
        for i in range(len(idx_list) - 1):
            if idx_list[i + 1] - idx_list[i] != 1:
                return False
        return True

    if consecutive(indices_sorted):
        return True

    # Check wrap-around: AS treated as coming AFTER REY (index 10 in extended sequence)
    # Extended sequence wraps: ...7(6), 10(7), 11(8), 12(9), 1(10)
    # So if AS (index 0) is in the mix, try placing it at index 10
    if 1 in values:
        adjusted = []
        for idx in indices:
            if SEQUENCE[idx] == 1:
                adjusted.append(10)  # AS after REY
            else:
                adjusted.append(idx)
        adjusted_sorted = sorted(adjusted)
        if consecutive(adjusted_sorted):
            return True

    return False


def is_valid_same_number(cards: List[Card]) -> bool:
    """
    Mismo número: same value, all different suits, min 3 cards (max 4).
    """
    if len(cards) < 3 or len(cards) > 4:
        return False

    values = {c.value for c in cards}
    if len(values) != 1:
        return False

    suits = [c.suit for c in cards]
    if len(suits) != len(set(suits)):
        return False  # repeated suits

    return True


def validate_combination(
    cards: List[Card],
    hand_card_ids: List[str],
    community_card_ids: List[str],
) -> Tuple[bool, str]:
    """
    Validate a proposed combination.
    Rules:
      - Must include ≥1 hand card
      - Must include ≥1 community card
      - Total ≥ 3 cards
      - Must be escalera or mismo número
    Returns (valid: bool, error_message: str)
    """
    card_ids = {c.id for c in cards}

    # Check at least one hand card used
    hand_used = [cid for cid in hand_card_ids if cid in card_ids]
    if not hand_used:
        return False, "La combinación debe incluir al menos una carta de tu mano"

    # Check at least one community card used
    community_used = [cid for cid in community_card_ids if cid in card_ids]
    if not community_used:
        return False, "La combinación debe incluir al menos una carta comunitaria"

    # Min 3 cards
    if len(cards) < 3:
        return False, "La combinación debe tener al menos 3 cartas"

    # Check combination type
    if is_valid_escalera(cards):
        return True, ""

    if is_valid_same_number(cards):
        return True, ""

    return False, "Combinación inválida: debe ser escalera (mismo palo, consecutiva) o mismo número (mismo valor, palos distintos)"


def calculate_points(cards: List[Card]) -> int:
    """Sum of card points in the combination."""
    return sum(c.points for c in cards)
