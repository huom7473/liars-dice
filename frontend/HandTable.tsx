import { useState } from "react";
import data from "./model.json";
import {
  features,
  natural,
  odds,
  type Distribution,
  type Profile,
} from "./range";

const { hands, weights } = data;
const base = odds(natural.total);
const headers = [
  "Hand",
  "Roll %",
  "Range %",
  "Ones",
  "Max f",
  "Max z",
  "Guaranteed",
  "Weight %",
];

export function HandTable({
  dist,
  adjust,
  onAdjust,
}: {
  dist: Distribution;
  adjust: Profile["adjust"];
  onAdjust: (weights: Profile["adjust"]) => void;
}) {
  const { pct } = odds(dist.total);
  const [search, find] = useState(""),
    [only, restrict] = useState(false),
    [sort, order] = useState(0),
    [desc, reverse] = useState(false);
  const ids = hands
    .map((_, i) => i)
    .filter(
      (i) =>
        [...search].every(
          (face) => hands[i].split(face).length >= search.split(face).length,
        ) &&
        (!only || dist.mass[i]),
    );
  const key = (i: number) =>
    [
      i,
      weights[i],
      dist.mass[i],
      ...features[i].slice(11, 14),
      features[i][16],
      adjust[hands[i]] ?? 100,
    ][sort];
  ids.sort((i, j) => (desc ? -1 : 1) * (key(i) - key(j)));
  return (
    <section className="card catalogue">
      <div className="line">
        <h2>Hand explorer · {ids.length}</h2>
        <div className="actions">
          <input
            aria-label="Search dice"
            inputMode="numeric"
            placeholder="Find dice"
            maxLength={5}
            value={search}
            onChange={(e) => find(e.target.value.replace(/[^1-6]/g, ""))}
          />
          <label>
            <input
              type="checkbox"
              checked={only}
              onChange={() => restrict(!only)}
            />
            Included only
          </label>
        </div>
      </div>
      <p className="small">
        Sort by any heading. Guaranteed counts bids this hand satisfies alone.
        Weight multiplies the hand’s bid frequency. A weight of 0 excludes it.
        Search for dice in any order. Search only filters this table.
      </p>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {headers.map((l, k) => (
                <th key={l}>
                  <button
                    onClick={() => {
                      reverse(k === sort ? !desc : k !== 0);
                      order(k);
                    }}
                  >
                    {l} {sort === k ? (desc ? "↓" : "↑") : ""}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ids.map((i) => (
              <tr key={i}>
                <td>
                  <b>{hands[i]}</b>
                </td>
                <td>{base.pct(weights[i], true)}</td>
                <td>{pct(dist.mass[i], true)}</td>
                <td>{features[i][11]}</td>
                <td>{features[i][12]}</td>
                <td>{features[i][13]}</td>
                <td>{features[i][16]}</td>
                <td>
                  <input
                    aria-label={"Weight " + hands[i]}
                    type="number"
                    min={0}
                    max={100}
                    value={adjust[hands[i]] ?? 100}
                    onChange={(e) => {
                      const map = { ...adjust };
                      const value = Math.max(
                        0,
                        Math.min(100, Math.floor(+e.target.value)),
                      );
                      if (value === 100) delete map[hands[i]];
                      else map[hands[i]] = value;
                      onAdjust(map);
                    }}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
