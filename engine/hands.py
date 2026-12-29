"""Valid rolls, their frequencies and effective per-face counts."""

from collections import Counter
from itertools import product

import numpy as np

from .bids import COLUMNS


def hand_id(dice):
    key = ''.join(sorted(dice))
    if key not in HANDS:
        raise ValueError("Expected five dice from 1 to 6 with at least one pair")
    return HANDS.index(key)


def contribution(hand, face, mode):
    n = hand.count(str(face)) + (hand.count('1') if mode == 'f' else 0)
    return 6 if n == 5 else n


rolls = Counter(''.join(sorted(h)) for h in product('123456', repeat=5)
                if len(set(h)) < 5)
HANDS = tuple(sorted(rolls))
WEIGHTS = np.array([rolls[h] for h in HANDS])
PRIOR = WEIGHTS / WEIGHTS.sum()
COUNTS = np.array([[contribution(h, f, m) for m, f in COLUMNS] for h in HANDS],
                  dtype=np.int8)


def support(bid):
    return COUNTS[:, COLUMNS.index((bid.mode, bid.face))]
