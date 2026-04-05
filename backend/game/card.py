import random
from typing import List

SUITS = ['espadas', 'oros', 'bastos', 'copas']
VALUES = [1, 2, 3, 4, 5, 6, 7, 10, 11, 12]

VALUE_NAMES = {
    1: 'AS',
    2: '2',
    3: '3',
    4: '4',
    5: '5',
    6: '6',
    7: '7',
    10: 'SOTA',
    11: 'CABALLO',
    12: 'REY',
}


class Card:
    def __init__(self, suit: str, value: int):
        self.suit = suit
        self.value = value

    @property
    def id(self) -> str:
        return f"{self.suit}_{self.value}"

    @property
    def points(self) -> int:
        if self.value == 1:
            return 15
        elif self.value in (10, 11, 12):
            return 10
        else:
            return 5

    @property
    def name(self) -> str:
        return VALUE_NAMES[self.value]

    def to_dict(self) -> dict:
        return {
            'id': self.id,
            'suit': self.suit,
            'value': self.value,
            'name': self.name,
            'points': self.points,
        }

    def __repr__(self):
        return f"Card({self.name} de {self.suit})"

    def __eq__(self, other):
        if isinstance(other, Card):
            return self.id == other.id
        return False

    def __hash__(self):
        return hash(self.id)


def create_deck() -> List[Card]:
    deck = [Card(suit, value) for suit in SUITS for value in VALUES]
    random.shuffle(deck)
    return deck
