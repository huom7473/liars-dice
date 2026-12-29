"""Bid notation and the total ordering of legal raises."""

from typing import NamedTuple


class Bid(NamedTuple):
    quantity: int
    face: int
    mode: str

    def __str__(self):
        return f"{self.quantity} {self.face}" + (self.mode if self.face != 1 else '')


def order(bid):
    # At equal scaled quantity, z precedes f. Ones rank above sixes.
    return (bid.quantity * (2 if bid.mode == 'z' else 1),
            bid.mode == 'f', 7 if bid.face == 1 else bid.face)


COLUMNS = [('f', i) for i in range(2, 7)] + [('z', i) for i in (2, 3, 4, 5, 6, 1)]
BIDS = tuple(sorted([Bid(2, 1, 'z')] +
                    [Bid(q, f, m) for q in range(3, 13) for m, f in COLUMNS],
                    key=order))


_LABELS = tuple(map(str, BIDS))


def bid_id(label):
    """Return the bid's position, accepting an optional z for ones."""
    if label.endswith(" 1z"):
        label = label[:-1]
    return _LABELS.index(label)


def legal_raises(label):
    return BIDS[bid_id(label) + 1:]
