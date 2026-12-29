"""Compress the exact random-opponent model into static browser data."""
import json
from pathlib import Path

import numpy as np

from . import BIDS, COLUMNS, COUNTS, HANDS, WEIGHTS


def data():
    return dict(
        hands=list(HANDS), weights=WEIGHTS.tolist(), counts=COUNTS.tolist(),
        bids=[dict(q=q, f=f, m=m, col=COLUMNS.index((m, f)), label=str(b))
              for b in BIDS for q, f, m in [b]],
        hist=[np.bincount(c, weights=WEIGHTS, minlength=7).astype(int).tolist()
              for c in COUNTS.T],
    )


if __name__ == '__main__':
    (Path(__file__).resolve().parents[1] / 'frontend/model.json').write_text(
        json.dumps(data(), separators=(',', ':')) + '\n')
