import type { BidSelection } from "./useBidSelection";
import { Die } from "./Die";
import data from "./model.json";
const { bids } = data;
export function ModeButtons({
  selection,
  compact = false,
}: {
  selection: BidSelection;
  compact?: boolean;
}) {
  const { choice, mode, inspect } = selection;
  return (
    <div className="seg">
      {["f", "z"].map((m) => {
        const target = choice("m", m);
        const label = m === "f" ? "f · Wild" : "z · Exact";
        return (
          <button
            key={m}
            title={label}
            aria-pressed={mode === m}
            disabled={!target}
            onClick={() => target && inspect(target)}
          >
            {compact ? m : label}
          </button>
        );
      })}
    </div>
  );
}

export function BidControls({
  selection,
  pinned = false,
}: {
  selection: BidSelection;
  pinned?: boolean;
}) {
  const { selected, previous, next, current, inspect, choice } = selection;
  return (
    <div className="bid" role="group" aria-label="Current bid">
      {!pinned && (
        <div className="label">
          Current bid · <output>{selected.label}</output>
        </div>
      )}
      <div className="bid-tools">
        <button
          title="Decrease count by one (↓)"
          aria-keyshortcuts="ArrowDown"
          disabled={!previous}
          onClick={() => previous && inspect(previous)}
        >
          −1
        </button>
        <select
          aria-label={pinned ? "Pinned count" : "Bid count"}
          value={current}
          onChange={(e) => inspect(bids[+e.target.value])}
        >
          {Array.from({ length: 11 }, (_, i) => i + 2).map((q) => {
            const target = choice("q", q);
            return (
              <option
                key={q}
                value={target ? bids.indexOf(target) : -q}
                disabled={!target}
              >
                {q}×
              </option>
            );
          })}
        </select>
        <button
          className="primary"
          title="Increase count by one (↑)"
          aria-keyshortcuts="ArrowUp"
          disabled={!next}
          onClick={() => next && inspect(next)}
        >
          +1
        </button>
        <ModeButtons selection={selection} compact />
      </div>
      <div className="bid-faces" role="group" aria-label="Bid face">
        {[2, 3, 4, 5, 6, 1].map((f) => {
          const target = choice("f", f);
          return (
            <button
              key={f}
              aria-label={(pinned ? "Pinned face " : "Bid face ") + f}
              aria-pressed={selected.f === f}
              disabled={!target}
              onClick={() => target && inspect(target)}
            >
              <Die n={f} />
            </button>
          );
        })}
      </div>
    </div>
  );
}
