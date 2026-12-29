import { ArrowUpRight, Crosshair, ChevronDown } from "lucide-react";
import { odds, tail, sum, natural, type Distribution } from "./range";
import type { Bid } from "./useBidSelection";
export function BidInspector({
  b,
  c,
  set,
  dist,
}: {
  dist: Distribution;
  b: Bid;
  c: number[];
  set?: () => void;
}) {
  const { total, hist } = dist;
  const { pct, ev } = odds(total);
  const need = b.q - c[b.col],
    h = hist[b.col],
    win = tail(h, need);
  const randomOdds = odds(natural.total).pct(
    tail(natural.hist[b.col], need),
    true,
  );
  return (
    <>
      <aside className="card">
        <div className="line">
          <h2>
            <Crosshair />
            Bid inspector
          </h2>
          <strong className="tag">{b.label}</strong>
        </div>
        <div className="score">
          <span>Bid true</span>
          <b>{pct(win, true)}</b>
        </div>
        <div className="meter">
          <div style={{ width: (win / total) * 100 + "%" }} />
        </div>
        <div className="line small">
          {dist === natural ? (
            <span>{win.toLocaleString("en-US")} / 7,056 rolls</span>
          ) : (
            <span>
              {randomOdds !== pct(win, true) && "Random hand " + randomOdds}
            </span>
          )}
          <span>Bid false · {pct(total - win, true)}</span>
        </div>
        <div className="stats">
          <div>
            You have<b>{c[b.col]}</b>
          </div>
          <div>
            Need from them<b>{Math.max(0, need)}</b>
          </div>
          <div>
            Challenge EV<b>{ev(win)}</b>
          </div>
        </div>
        <h3>Opponent contribution</h3>
        <div className="key">
          <span>Bid false</span>
          <span>Bid true</span>
        </div>
        {h.map((w, i) => (
          <div key={i} className="bar">
            <b>{i}</b>
            <div>
              <div
                style={{
                  width: (100 * w) / Math.max(...h) + "%",
                  background: i >= need ? "var(--blue)" : "#bac7db",
                }}
              />
            </div>
            {pct(w, true)}
          </div>
        ))}
        <p className="small">
          {need <= 0
            ? "Your hand guarantees this bid."
            : need > 6
              ? "Even six more would fall short."
              : "They need at least " +
                need +
                " more. Five of a kind counts as six."}
        </p>
        <details>
          <summary>Showdown margins</summary>
          {[
            "Short by 2+",
            "Short by 1",
            "Exactly right",
            "Over by 1",
            "Over by 2+",
          ].map((l, j) => (
            <p key={l} className="line">
              {l}
              <b>
                {pct(
                  sum(
                    h.filter(
                      (_, i) => Math.max(-2, Math.min(2, i - need)) === j - 2,
                    ),
                  ),
                  true,
                )}
              </b>
            </p>
          ))}
        </details>
        {set && (
          <button className="full" onClick={set}>
            Show raises above {b.label} <ArrowUpRight />
          </button>
        )}
      </aside>
      <button
        className="jump"
        onClick={() =>
          document
            .querySelector("aside")
            ?.scrollIntoView({ behavior: "smooth" })
        }
      >
        {b.label} · Bid true {pct(win, true)} <ChevronDown />
      </button>
    </>
  );
}
