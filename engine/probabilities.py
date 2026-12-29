"""Showdown matrices, bid truth probabilities and challenge payoffs."""

import numpy as np

from .bids import BIDS, bid_id
from .hands import PRIOR, hand_id, support
from .ranges import normalize


def showdown(bid):
    if bid not in BIDS:
        raise ValueError("Illegal bid")
    a = support(bid)
    return a[:, None] + a[None, :] >= bid.quantity


def probability_true(hero, label, opponent=PRIOR):
    matrix = showdown(BIDS[bid_id(label)])
    row = matrix[hand_id(hero)] if isinstance(hero, str) else normalize(hero) @ matrix
    return float(np.clip(row @ normalize(opponent), 0, 1))


def challenge_ev(hero, label, opponent=PRIOR):
    return 1 - 2 * probability_true(hero, label, opponent)
