"""Exact heads-up dice probabilities. IDs are positions in HANDS and BIDS."""
from itertools import product
from collections import Counter
from typing import NamedTuple

import numpy as np


class Bid(NamedTuple):
    quantity: int
    face: int
    mode: str

    def __str__(self):
        return f"{self.quantity} {self.face}" + (self.mode if self.face != 1 else '')


def hand_id(dice):
    key = ''.join(sorted(dice))
    if key not in HANDS:
        raise ValueError("Expected five dice from 1 to 6 with at least one pair")
    return HANDS.index(key)


def bid_id(label):
    return [str(b) for b in BIDS].index(label.removesuffix('1z') + '1'
                                        if label.endswith(' 1z') else label)


def legal_raises(label):
    return BIDS[bid_id(label)+1:]


def order(bid):
    # At equal scaled quantity, z precedes f. Ones rank above sixes.
    return (bid.quantity * (2 if bid.mode == 'z' else 1),
            bid.mode == 'f', 7 if bid.face == 1 else bid.face)


def contribution(hand, face, mode):
    n = hand.count(str(face)) + (hand.count('1') if mode == 'f' else 0)
    return 6 if n == 5 else n


rolls = Counter(''.join(sorted(h)) for h in product('123456', repeat=5)
                if len(set(h)) < 5)
HANDS = tuple(sorted(rolls))
WEIGHTS = np.array([rolls[h] for h in HANDS])
PRIOR = WEIGHTS / WEIGHTS.sum()
COLUMNS = [('f', i) for i in range(2, 7)] + [('z', i) for i in (2, 3, 4, 5, 6, 1)]
BIDS = tuple(sorted([Bid(2, 1, 'z')] +
                    [Bid(q, f, m) for q in range(3, 13) for m, f in COLUMNS],
                    key=order))
COUNTS = np.array([[contribution(h, f, m) for m, f in COLUMNS] for h in HANDS],
                  dtype=np.int8)


def support(bid):
    return COUNTS[:, COLUMNS.index((bid.mode, bid.face))]


def showdown(bid):
    if bid not in BIDS:
        raise ValueError("Illegal bid")
    a = support(bid)
    return a[:, None] + a[None, :] >= bid.quantity


def normalize(weights):
    w = np.asarray(weights, dtype=float)
    if w.shape != PRIOR.shape or not np.isfinite(w).all() or (w < 0).any() or not 0 < w.sum() < np.inf:
        raise ValueError("Expected 246 finite nonnegative weights with positive total")
    return w / w.sum()


def posterior(likelihood, prior=PRIOR):
    return normalize(normalize(prior) * normalize(likelihood))


def probability_true(hero, label, opponent=PRIOR):
    matrix = showdown(BIDS[bid_id(label)])
    row = matrix[hand_id(hero)] if isinstance(hero, str) else normalize(hero) @ matrix
    return float(np.clip(row @ normalize(opponent), 0, 1))


def challenge_ev(hero, label, opponent=PRIOR):
    return 1 - 2 * probability_true(hero, label, opponent)
