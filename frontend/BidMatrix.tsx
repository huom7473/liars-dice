import { ChartNoAxesColumn, Grid2X2, List, X } from "lucide-react";
import { odds, tail, natural, type Distribution } from "./range";
import { ModeButtons } from "./BidControls";
import type { Bid, BidSelection } from "./useBidSelection";
import data from "./model.json";
const { bids } = data;
type Props = {
  selection: BidSelection;
  dist: Distribution;
  c: number[];
  dark: boolean;
  metric: string;
  show: (metric: string) => void;
  list: boolean;
  layout: (list: boolean) => void;
};
export function BidMatrix({
  selection,
  dist,
  c,
  dark,
  metric,
  show,
  list,
  layout,
}: Props) {
  const { mode, selected, cutoff, limit, available, current, inspect } =
    selection;
  const { hist, total } = dist;
  const { pct, ev } = odds(total);
  const faces = mode === "f" ? [2, 3, 4, 5, 6] : [2, 3, 4, 5, 6, 1];
  function cell(b: Bid) {
    const d = b.q - c[b.col],
      w = tail(hist[b.col], d),
      id = bids.indexOf(b),
      locked = id <= cutoff;

    const value =
      metric === "Need"
        ? Math.max(0, d)
        : metric === "Challenge EV"
          ? ev(w)
          : pct(metric === "Bid true" ? w : total - w);
    const t =
      metric === "Need"
        ? 1 - Math.min(1, Math.max(0, d) / 7)
        : metric === "Bid true"
          ? w / total
          : 1 - w / total;
    return (
      <button
        key={id}
        aria-label={b.label + " " + value}
        aria-pressed={selected === b}
        className={"cell " + (id === current ? "current" : "")}
        disabled={locked}
        onClick={() => inspect(b)}
        style={
          locked
            ? {}
            : {
                backgroundColor: dark
                  ? t
                    ? "hsl(217 70% " + (18 + 30 * Math.sqrt(t)) + "%)"
                    : "#1d293c"
                  : t
                    ? "hsl(218 84% " + (96 - 54 * Math.sqrt(t)) + "%)"
                    : "#f2f5f9",
                color: dark
                  ? t
                    ? "white"
                    : "#abbacf"
                  : t > 0.52
                    ? "white"
                    : t
                      ? "#0a2352"
                      : "#596b85",
              }
        }
      >
        {value}
      </button>
    );
  }
  return (
    <section className="card matrix">
      <div className="line">
        <h2>
          <ChartNoAxesColumn />
          Bid probabilities
        </h2>
        <div className="seg">
          <button
            aria-label="Grid"
            aria-pressed={!list}
            onClick={() => layout(false)}
          >
            <Grid2X2 />
          </button>
          <button
            aria-label="List"
            aria-pressed={list}
            onClick={() => layout(true)}
          >
            <List />
          </button>
        </div>
      </div>
      <div className="line toolbar">
        {!list ? <ModeButtons selection={selection} /> : <b>Legal bids</b>}
        <select
          aria-label="Metric"
          value={metric}
          onChange={(e) => show(e.target.value)}
        >
          {["Bid true", "Bid false", "Challenge EV", "Need"].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </div>
      {cutoff >= 0 && (
        <div className="line filter">
          {" "}
          {cutoff === bids.length - 1
            ? "No raises above 12 1"
            : "Raises above " + bids[cutoff].label}{" "}
          <button onClick={() => limit(-1)}>
            Clear filter <X />
          </button>
        </div>
      )}
      {!list ? (
        <div
          className="grid"
          style={{
            gridTemplateColumns:
              "minmax(49px, .89fr) repeat(" + faces.length + ",minmax(0,1fr))",
          }}
        >
          <small>Die face</small>
          {faces.map((f) => (
            <div key={f} className="face">
              {f}s
            </div>
          ))}
          <small>Your count</small>
          {faces.map((f) => (
            <strong key={f}>
              {c[f === 1 ? 10 : f - 2 + (mode === "z" ? 5 : 0)]}
            </strong>
          ))}
          {Array.from(
            { length: mode === "f" ? 10 : 11 },
            (_, i) => i + (mode === "f" ? 3 : 2),
          ).flatMap((q) => [
            <b key={"q" + q}>{q}×</b>,
            ...faces.map((f) => {
              const b = bids.find(
                (v) => v.m === mode && v.q === q && v.f === f,
              );
              return b ? cell(b) : <span key={q + "-" + f}>—</span>;
            }),
          ])}
        </div>
      ) : (
        <div className="scroll">
          <table>
            <thead>
              <tr>
                {["Bid", "You have", "Need", metric].map((x, i) => (
                  <th key={i}>{x}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {available.map((b) => (
                <tr key={b.label} onClick={() => inspect(b)}>
                  <td>{b.label}</td>
                  <td>{c[b.col]}</td>
                  <td>{Math.max(0, b.q - c[b.col])}</td>
                  <td>{cell(b)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!available.length && <p>No raises available. Challenge or p.</p>}
        </div>
      )}
      <p className="small">
        Rows show bid quantity. {dark ? "Brighter" : "Darker"} blue means{" "}
        {metric === "Need" ? "fewer matches needed" : "a higher value"}.{" "}
        {dist === natural
          ? "Odds assume a random hand."
          : "Odds use your opponent range."}{" "}
        Changing bids leaves the range fixed.
      </p>
    </section>
  );
}
