"""Compress the exact random-opponent model into static browser data."""
import json
from pathlib import Path

import numpy as np

from .bids import BIDS, COLUMNS
from .hands import COUNTS, HANDS, WEIGHTS


def data():
    return dict(
        hands=list(HANDS), weights=WEIGHTS.tolist(), counts=COUNTS.tolist(),
        bids=[
            dict(q=b.quantity, f=b.face, m=b.mode,
                 col=COLUMNS.index((b.mode, b.face)), label=str(b))
            for b in BIDS
        ],
        hist=[np.bincount(c, weights=WEIGHTS, minlength=7).astype(int).tolist()
              for c in COUNTS.T],
    )


if __name__ == '__main__':
    (Path(__file__).resolve().parents[1] / 'frontend/model.json').write_text(
        json.dumps(data(), separators=(',', ':')) + '\n')
