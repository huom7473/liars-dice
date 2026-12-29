import { presets, type Preset } from "./presets";
import { HandTable } from "./HandTable";
import { useId, useState } from "react";
import {
  SlidersHorizontal,
  ListFilter,
  Info,
  Plus,
  X,
  ArrowUpRight,
} from "lucide-react";
import data from "./model.json";
import {
  columns,
  fields,
  comparisonWords,
  fieldHelp,
  operators,
  odds,
  initial,
  distribution,
  natural,
  parseProfile,
  tail,
  sum,
  type Profile,
  type Distribution,
} from "./range";
import "./ranges.css";

const { hands, weights, counts } = data;
const bins = [0, 1, 2, 3, 4, 6];
const base = odds(natural.total);
const storage = "dice.ranges.v1";
type Spot = { hand: string; bid: string };
type Scenario = { name: string; profile: Profile; spot?: Spot };
function readSaved(): Scenario[] {
  try {
    return JSON.parse(localStorage.getItem(storage) || "[]").map(
      (s: Scenario) => ({
        name: String(s.name),
        profile: parseProfile(s.profile),
        spot:
          s.spot &&
          hands.includes(s.spot.hand) &&
          data.bids.some((b) => b.label === s.spot?.bid)
            ? s.spot
            : undefined,
      }),
    );
  } catch {
    return [];
  }
}
function Column({
  value,
  onChange,
  label,
}: {
  value: number;
  onChange: (v: number) => void;
  label: string;
}) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(+e.target.value)}
    >
      {columns.map((n, i) => (
        <option key={i} value={i}>
          {n}
        </option>
      ))}
    </select>
  );
}
function FilterHelp({ field }: { field: number }) {
  const id = useId();
  const [pinned, pin] = useState(false);
  const [hover, preview] = useState(false);
  const visible = pinned || hover;
  return (
    <div
      className="filter-help"
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          pin(false);
          preview(false);
        }
      }}
    >
      <button
        aria-label={"Explain " + fields[field]}
        aria-expanded={visible}
        aria-describedby={visible ? id : undefined}
        onPointerEnter={(e) => {
          if (e.pointerType === "mouse") preview(true);
        }}
        onPointerLeave={() => preview(false)}
        onFocus={(e) => {
          if (e.currentTarget.matches(":focus-visible")) preview(true);
        }}
        onBlur={() => {
          preview(false);
          pin(false);
        }}
        onClick={() => {
          pin(!pinned);
          preview(false);
        }}
      >
        <Info />
      </button>
      {visible && (
        <div id={id} className="explanation" role="tooltip">
          <b>{fields[field]}</b> · {fieldHelp[field]}
        </div>
      )}
    </div>
  );
}
export function Ranges({
  profile,
  change,
  preset,
  choosePreset,
  updateHands,
  dist,
  bid,
  hand,
  open,
}: {
  profile: Profile;
  change: (p: Profile) => void;
  preset: Preset | null;
  choosePreset: (p: Preset) => void;
  updateHands: (p: Profile) => void;
  dist: Distribution;
  bid: (typeof data.bids)[number];
  hand: string;
  open: (spot?: Spot) => void;
}) {
  const [saved, store] = useState(readSaved),
    [name, setName] = useState(""),
    [comparison, compare] = useState(""),
    [field, measure] = useState(bid.col),
    [need, setNeed] = useState(2);
  const [message, notify] = useState("");
  const { filters, column, rates, adjust } = profile;
  const set = (v: Pick<Profile, "filters"> | Pick<Profile, "adjust">) =>
    updateHands({ ...profile, ...v });
  const other = saved.find((s) => s.name === comparison);
  const baseline = other ? distribution(other.profile) : natural;
  const { pct } = odds(dist.total);
  const before = odds(baseline.total);
  const size = dist.mass.filter(Boolean).length;
  const priorMass = sum(weights.filter((_, i) => dist.mass[i]));
  const hero = counts[hands.indexOf(hand)];
  const deficit = hero ? bid.q - hero[bid.col] : 0;
  const probability = (d: Distribution, col: number, n: number) =>
    odds(d.total).pct(tail(d.hist[col], n), true);
  function persist(items: Scenario[]) {
    try {
      localStorage.setItem(storage, JSON.stringify(items));
      store(items);
      return true;
    } catch {
      notify("Could not save. Check browser storage.");
      return false;
    }
  }
  function save() {
    const title = name.trim();
    if (!title || saved.some((s) => s.name === title)) {
      notify("Choose a unique name.");
      return;
    }
    if (
      persist([
        ...saved,
        {
          name: title,
          profile,
          spot: hero ? { hand, bid: bid.label } : undefined,
        },
      ])
    ) {
      notify("Saved " + title);
      setName("");
    }
  }
  return (
    <div className="ranges">
      <div className="card line range-summary">
        <div>
          <h2>{size} of 246 hands</h2>
          <p className="small">
            {base.pct(priorMass, true)} of valid rolls have positive weight.
          </p>
        </div>
        {!hero && (
          <span role="status">
            {hand.length === 5
              ? "Straight — reroll all five dice."
              : "Enter five dice to see the bid odds."}
          </span>
        )}
        {hero && (
          <div className="snapshot">
            <span>
              {hand} · {bid.label} true · Random → Current
            </span>
            <b>
              {base.pct(tail(natural.hist[bid.col], deficit), true)} →{" "}
              {probability(dist, bid.col, deficit)}
            </b>
          </div>
        )}
        <div className="actions">
          <button onClick={() => change(initial)}>Reset</button>
          <button className="primary" disabled={!size} onClick={() => open()}>
            Explore bids <ArrowUpRight />
          </button>
        </div>
        {!size && (
          <p role="alert">
            No hands have positive weight. Relax a filter or increase a weight.
          </p>
        )}
      </div>
      <div className="range-layout">
        <div>
          <section className="card">
            <div className="line">
              <h2>
                <ListFilter />
                Hand filters
              </h2>
              <button
                onClick={() =>
                  set({
                    filters: [
                      ...filters,
                      { field: bid.col, op: "≥", value: 2 },
                    ],
                  })
                }
              >
                <Plus />
                Add
              </button>
            </div>
            <p className="small">
              Keep opponent hands that meet every condition. Hover over or tap ⓘ
              for help.
            </p>
            {filters.map((rule, i) => {
              const update = (v: Partial<typeof rule>) =>
                set({
                  filters: filters.map((r, j) =>
                    i === j ? { ...r, ...v } : r,
                  ),
                });
              return (
                <div className="rule" key={i}>
                  <select
                    aria-label="Hand property"
                    value={rule.field}
                    onChange={(e) => update({ field: +e.target.value })}
                  >
                    {fields.map((f, k) => (
                      <option key={f} value={k}>
                        {f}
                      </option>
                    ))}
                  </select>
                  <FilterHelp field={rule.field} />
                  <select
                    aria-label="Comparison"
                    value={rule.op}
                    onChange={(e) => update({ op: e.target.value })}
                  >
                    {operators.map((o) => (
                      <option key={o} value={o}>
                        {comparisonWords[o]}
                      </option>
                    ))}
                  </select>
                  <input
                    aria-label="Filter value"
                    type="number"
                    min={0}
                    max={111}
                    value={rule.value}
                    onChange={(e) =>
                      update({
                        value: Math.min(
                          111,
                          Math.max(0, Math.floor(+e.target.value)),
                        ),
                      })
                    }
                  />
                  <button
                    aria-label="Remove filter"
                    onClick={() =>
                      set({ filters: filters.filter((_, j) => j !== i) })
                    }
                  >
                    <X />
                  </button>
                </div>
              );
            })}
            {!filters.length && (
              <button
                className="full"
                onClick={() =>
                  set({ filters: [{ field: 4, op: "≥", value: 2 }] })
                }
              >
                Try an example · Sixes (f) at least 2
              </button>
            )}
          </section>
          <section className="card">
            <div className="line">
              <h2>
                <SlidersHorizontal />
                Bid frequency
              </h2>
              <Column
                label="Evidence face"
                value={column}
                onChange={(column) => change({ ...profile, column })}
              />
            </div>
            <div
              className="presets"
              role="group"
              aria-label="Bid frequency presets"
            >
              {presets.map((option) => (
                <button
                  key={option.name}
                  title={option.description}
                  aria-pressed={option === preset}
                  onClick={() => choosePreset(option)}
                >
                  {option.name}
                </button>
              ))}
            </div>
            <div className="frequency-help">
              {preset ? (
                <>
                  <strong>
                    {preset.name} · {bid.label}
                    {preset.linear ? " · x = " + bid.q : ""}
                  </strong>
                  <p>{preset.description}</p>
                  {!bins.some((n) => rates[n] > 0) && (
                    <p role="status">
                      One hand contributes at most six. Lower the bid or widen
                      the range.
                    </p>
                  )}
                </>
              ) : (
                <p>
                  Choose a preset for {bid.label} or set how often they bid with
                  each {columns[column]} count.
                </p>
              )}
            </div>
            {bins.map((n) => (
              <label key={n} className="rate">
                {n}
                <input
                  aria-label={"Frequency with " + n + " dice"}
                  type="range"
                  value={rates[n]}
                  onChange={(e) =>
                    change({
                      ...profile,
                      rates: rates.map((v, i) =>
                        i === n ? +e.target.value : v,
                      ),
                    })
                  }
                />
                <b>{rates[n]}%</b>
              </label>
            ))}
            <div className="actions">
              {preset && (
                <button onClick={() => change(profile)}>Freeze rates</button>
              )}
              <button
                onClick={() => change({ ...profile, rates: initial.rates })}
              >
                Equal rates
              </button>
            </div>
            <p className="small">
              {preset
                ? "Rates follow the bid here. Editing a slider or leaving Ranges freezes them."
                : "Rates stay fixed when you change bids. Presets follow the current bid."}
            </p>
          </section>
        </div>
        <div>
          <section className="card">
            <div className="line">
              <h2>Opponent distribution</h2>
              <Column label="Measure face" value={field} onChange={measure} />
            </div>
            <label className="line compare">
              Compare with
              <select
                value={comparison}
                onChange={(e) => compare(e.target.value)}
              >
                <option value="">Random hand</option>
                {saved.map((s) => (
                  <option key={s.name}>{s.name}</option>
                ))}
              </select>
            </label>
            <div className="dist-head">
              <span>Count</span>
              <span>Baseline</span>
              <span>Current</span>
            </div>
            {bins.map((n) => (
              <div className="dist-row" key={n}>
                <b>{n}</b>
                <div>
                  {[baseline, dist].map((v, i) => (
                    <div
                      key={i}
                      style={{
                        width:
                          (v.total ? (v.hist[field][n] * 100) / v.total : 0) +
                          "%",
                      }}
                    />
                  ))}
                </div>
                <span>{before.pct(baseline.hist[field][n], true)}</span>
                <strong>{pct(dist.hist[field][n], true)}</strong>
              </div>
            ))}
            <div className="tail">
              <label>
                At least{" "}
                <select
                  aria-label="Minimum count"
                  value={need}
                  onChange={(e) => setNeed(+e.target.value)}
                >
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>{" "}
                {columns[field]}
              </label>
              <b>
                {probability(baseline, field, need)} →{" "}
                {probability(dist, field, need)}
              </b>
            </div>
            <p className="small">
              Changes apply to every bid in Explorer. The measured face can
              differ from the bid you weighted.
            </p>
          </section>
          <section className="card">
            <h2>Saved ranges</h2>
            <p className="small">
              Load just the range or reopen the saved hand and bid with it.
              Saves stay in this browser.
            </p>
            <form
              className="actions"
              onSubmit={(e) => {
                e.preventDefault();
                save();
              }}
            >
              <input
                placeholder="Range name"
                aria-label="Range name"
                value={name}
                maxLength={44}
                onChange={(e) => setName(e.target.value)}
              />
              <button disabled={!size || !name.trim()}>Save</button>
            </form>
            {saved.map((s) => (
              <div className="line preset" key={s.name}>
                <span>
                  {s.name}
                  {s.spot && (
                    <small style={{ display: "block" }}>
                      {s.spot.hand} · {s.spot.bid}
                    </small>
                  )}
                </span>
                {s.spot && (
                  <button
                    onClick={() => {
                      change(s.profile);
                      open(s.spot);
                    }}
                  >
                    Reopen
                  </button>
                )}
                <button
                  onClick={() => {
                    change(s.profile);
                    notify("Loaded " + s.name);
                  }}
                >
                  Load
                </button>
                <button
                  aria-label={"Delete " + s.name}
                  onClick={() => {
                    if (
                      confirm("Delete " + s.name + "?") &&
                      persist(saved.filter((x) => x !== s))
                    ) {
                      if (comparison === s.name) compare("");
                      notify("");
                    }
                  }}
                >
                  <X />
                </button>
              </div>
            ))}
            <div className="actions">
              <a
                download="range.json"
                href={
                  "data:application/json;charset=utf-8," +
                  encodeURIComponent(JSON.stringify(profile))
                }
              >
                Export JSON
              </a>
              <label className="upload">
                Import JSON
                <input
                  type="file"
                  accept=".json"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (!file) return;
                    try {
                      change(parseProfile(JSON.parse(await file.text())));
                      notify("Imported " + file.name);
                    } catch {
                      notify(
                        "Invalid range file. Your settings are unchanged.",
                      );
                    }
                  }}
                />
              </label>
            </div>
            <small role="status">{message}</small>
          </section>
        </div>
      </div>
      <HandTable
        dist={dist}
        adjust={adjust}
        onAdjust={(adjust) => set({ adjust })}
      />
    </div>
  );
}
