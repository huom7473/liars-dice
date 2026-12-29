"""Normalize hand weights and condition them on observed actions."""

import numpy as np

from .hands import PRIOR


def normalize(weights):
    w = np.asarray(weights, dtype=float)
    if w.shape != PRIOR.shape or not np.isfinite(w).all() or (w < 0).any():
        raise ValueError("Expected 246 finite nonnegative weights with positive total")
    total = w.sum()
    if not 0 < total < np.inf:
        raise ValueError("Expected 246 finite nonnegative weights with positive total")
    return w / total


def posterior(likelihood, prior=PRIOR):
    return normalize(normalize(prior) * normalize(likelihood))
