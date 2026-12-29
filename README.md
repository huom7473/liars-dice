# Liar's Dice · Probability explorer

Explore heads-up bids against a random or weighted opponent. Enter five digits or tap the dice, then choose a grid cell to see the odds, contribution histogram and ordinary challenge EV. Choose quantity, face and f or z independently. Tap a die to choose the bid face. Use −1 and +1 or the ↓ and ↑ arrow keys to adjust the count without changing the face or mode. Selecting quantity 2 switches to two ones. The bid controls, grid, list and inspector share a selection. Choose “Show raises above” to keep a fixed cutoff as you compare legal raises. Use the sun or moon in the navigation bar to change the theme. The browser remembers this setting. The list view orders both modes together. Bookmarks stay in your browser.

Use ← and → to cycle faces in bid order. F and Z select a mode. Shortcuts pause in form controls, in the rules dialog and on the Reference tab.

## Studying a range

1. Enter `22334` and choose `5 2f`. The bid holds against 23.13% of random hands.
2. In Ranges, try the example filter for at least two effective sixes. This keeps 122 hand types representing 3,712 ordered rolls. Select Explore bids to see the revised 30.33% probability.
3. Try `3 2z` with the same range. The odds fall from 57.41% to 47.41%. Wild ones help with both f bids, while z needs actual twos.

### Hand filters

A hand must meet all AND rules and at least one OR rule. An empty group is unrestricted. A hand that qualifies through several OR rules is counted only once.

Hand presets replace the OR group for the current face and mode. Strong requires 4+ for f, 3+ for z on faces 2–6, and 2+ for ones. Polar includes Strong hands plus 0–1 for f or 0 for z (including ones). Air requires 0. Middle requires exactly 1 for bids on ones and allows 1–2 for all other faces. Linear requires at least the bid quantity minus two, with a minimum of two. Covered requires the full quantity. These are inclusion rules. The frequency sliders still control how often qualifying hands bid.

Hand presets update with the bid in Ranges. Uncheck “Update when the bid changes” to lock a preset to that bid. Leaving Ranges also locks it. Check the box again to use the current bid. Editing the OR group switches to manual filters. Saved ranges store both groups as fixed conditions. Older profiles load with an empty OR group.

For each remaining hand, multiply its natural roll frequency by the frequency slider for its effective count and the individual weight in the hand table. Divide by the sum across hands. Zero total weight gives an empty range. The summary reports the natural probability of the hands with nonzero weight, before reweighting.

The distribution shows the current range by default. Use Compare with to add a random hand or a saved range. The snapshot and bid inspector show a small random-hand reference when the displayed odds differ. Load applies saved weights to the current hand. Reopen restores the saved hand and bid too and clears the raise cutoff. Export and import transfer only the range settings as JSON. Save scenarios in the browser before refreshing.

### Frequency presets

Use the bid controls or keyboard in Ranges. A preset follows the current face and mode. Linear presets also follow the quantity x. These are hypothetical relative bidding rates, not equilibrium strategies.

| Polar preset | Zero | One | Two or three | Four or more |
|---|---:|---:|---:|---:|
| Polar | 100% | 25% | 0% | 100% |
| Polar tight | 50% | 10% | 0% | 100% |
| Polar wide | 100% | 75% | 0% | 100% |

| Linear preset | x or more | x − 1 | x − 2 | x − 3 |
|---|---:|---:|---:|---:|
| Linear | 100% | 75% | 50% | 0% |
| Linear tight | 100% | 50% | 25% | 0% |
| Linear wide | 100% | 75% | 50% | 25% |

Lower counts have zero linear weight. No hand contributes exactly five or more than six. If the resulting range is empty, lower the quantity or edit the rates. Bid frequency and Opponent distribution follow the bid independently by default. Freeze holds the selected face and, for frequency presets, the rates. Follow bid reconnects that control immediately. Manually choosing a face freezes its control. Editing a slider freezes the frequency and switches to manual rates. Leaving Ranges locks weighted frequencies so Explorer can compare bids against the same range. Saved ranges and JSON exports capture the actual rates at that moment.

## Run the web app

Use Node 22.12+ and npm. The generated model is checked in, so no Python server is needed.

    cd frontend
    npm ci
    npm run dev

Build with `npm run build`. Serve the resulting dist directory at the web root.

## Code layout

The public Python API lives in `engine/__init__.py`. Import from `engine` in notebooks and clients. Within the package, import from the module that owns the definition.

| Module | Responsibility |
| --- | --- |
| `engine/bids.py` | Bid notation, ordered legal bids and raise rules |
| `engine/hands.py` | Hand enumeration, roll weights and effective counts |
| `engine/ranges.py` | Range validation, normalization and Bayesian updates |
| `engine/probabilities.py` | Showdowns, bid probabilities and challenge EV |
| `engine/export.py` | Generate the static browser model |

In `frontend/`, `main.tsx` mounts `App.tsx`. The app shares one `useBidSelection` hook across the controls, keyboard shortcuts and probability views. The bid determines its mode. `range.ts` computes weighted distributions for both the explorer and the range editor.

## Work on the engine

From the repository root with Python 3.10+ in a virtual environment:

    python -m pip install -r requirements.txt
    python -m engine.export
    python -m unittest discover -s tests

Regenerate frontend/model.json after rule changes. The browser uses weighted histograms of the opponent's contributions and sums the bins meeting the deficit. The tests check these totals against showdown matrices for all 111 bids.

```python
import engine as e
print(e.probability_true("22334", "4 2f"))  # 3712 / 7056
# Hypothetical evidence: opponent has at least two effective sixes
weights = e.posterior(e.support(e.Bid(4, 6, "f")) >= 2)
print(e.probability_true("22334", "3 2z", weights))
```

Range weights correspond to the sorted 246 entries in e.HANDS. Reference always uses the natural roll distribution. Selecting a bid filters moves without inferring a strategy. A bid's truth probability is distinct from the expected payoff of raising.

For browser regression tests, serve the production build on localhost port 3000, install Python Playwright and Chromium, then run `python tests/browser.py` from the repository root.

## Rules

Each player rolls five fair dice and rerolls five distinct faces. For f, ones are wild. For z, only the named face counts. Five matches score six per player. Ones are always z and rank above six. The combined count must reach the bid.

All bids require quantity 3–12 except two ones (`2 1`). Above 12 loses 2× immediately and is excluded. Raise the count or increase the face at equal count within a mode. Switch z to f at least doubling the quantity, or f to z at more than half the quantity. Switching permits any valid face.

An ordinary challenge pays the challenger +1 if false and −1 otherwise. A p challenge doubles stakes and the bidder may answer pp for 4×. The explorer evaluates ordinary challenges only.
