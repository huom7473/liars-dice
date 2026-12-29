# Liar's Dice · Probability explorer

Explore heads-up bids against a random opponent. Enter five digits or tap the dice, then choose a grid cell to see the odds, contribution histogram and ordinary challenge EV. Choose quantity, face and f or z independently. Tap a die to choose the bid face. Use −1 and +1 or the ↓ and ↑ arrow keys to adjust the count without changing the face or mode. Selecting quantity 2 switches to two ones. The bid controls, grid, list and inspector share a selection. Choose “Show raises above” to keep a fixed cutoff as you compare legal raises. Use the sun or moon in the navigation bar to change the theme. The browser remembers this setting. The list view orders both modes together. Bookmarks stay in your browser.

## Run the web app

Use Node 22.12+ and npm. The generated model is checked in, so no Python server is needed.

    cd frontend
    npm ci
    npm run dev

Build with `npm run build`. Serve the resulting dist directory at the web root.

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

Range weights correspond to the sorted 246 entries in e.HANDS. The UI always uses the natural roll distribution. Selecting a bid filters moves without inferring a strategy. A bid's truth probability is distinct from the expected payoff of raising.

## Rules

Each player rolls five fair dice and rerolls five distinct faces. For f, ones are wild. For z, only the named face counts. Five matches score six per player. Ones are always z and rank above six. The combined count must reach the bid.

All bids require quantity 3–12 except two ones (`2 1`). Above 12 loses 2× immediately and is excluded. Raise the count or increase the face at equal count within a mode. Switch z to f at least doubling the quantity, or f to z at more than half the quantity. Switching permits any valid face.

An ordinary challenge pays the challenger +1 if false and −1 otherwise. A p challenge doubles stakes and the bidder may answer pp for 4×. The explorer evaluates ordinary challenges only.
