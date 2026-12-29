import { HandFilters, type HandUpdate } from "./HandFilters";
import { presets, type Preset, type HandSelection } from "./presets";
import { HandTable } from "./HandTable";
import { BidControls } from "./BidControls";
import type { BidSelection } from "./useBidSelection";
import { HandInput, roll } from "./HandEditor";
import { useEffect, useRef, useState } from "react";
import {
  SlidersHorizontal,
  X,
  ArrowUpRight,
  Shuffle,
  ArrowUp,
} from "lucide-react";
import data from "./model.json";
import {
  columns,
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
function Stepper({
  label,
  value,
  options,
  onChange,
  min = 0,
}: {
  label: string;
  value: number;
  options: readonly string[];
  onChange: (value: number) => void;
  min?: number;
}) {
  return (
    <div className="range-stepper">
      <button
        aria-label={`Decrease ${label.toLowerCase()}`}
        disabled={value === min}
        onClick={() => onChange(value - 1)}
      >
        −
      </button>
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(+e.target.value)}
      >
        {options.map((name, i) => (
          <option key={name} value={i + min}>
            {name}
          </option>
        ))}
      </select>
      <button
        aria-label={`Increase ${label.toLowerCase()}`}
        disabled={value === min + options.length - 1}
        onClick={() => onChange(value + 1)}
      >
        +
      </button>
    </div>
  );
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
export function Ranges({
  profile,
  change,
  preset,
  choosePreset,
  rateLock,
  toggleRates,
  measureLock,
  lockMeasure,
  updateHands,
  updateRates,
  handPreset,
  chooseHandPreset,
  dist,
  selection,
  edit,
  hand,
  open,
}: {
  profile: Profile;
  change: (p: Profile) => void;
  preset: Preset | null;
  choosePreset: (p: Preset) => void;
  rateLock: (typeof data.bids)[number] | null;
  toggleRates: () => void;
  measureLock: number | null;
  lockMeasure: (column: number | null) => void;
  updateHands: (patch: HandUpdate) => void;
  updateRates: (p: Profile) => void;
  handPreset: HandSelection | null;
  chooseHandPreset: (p: HandSelection) => void;
  dist: Distribution;
  selection: BidSelection;
  edit: (value: string) => void;
  hand: string;
  open: (spot?: Spot) => void;
}) {
  const { selected: bid } = selection;
  const summary = useRef<HTMLDivElement>(null);
  const [pinned, pin] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      pin(entry.boundingClientRect.bottom <= 0);
    });
    observer.observe(summary.current!);
    return () => observer.disconnect();
  }, []);
  const [saved, store] = useState(readSaved),
    [name, setName] = useState(""),
    [comparison, compare] = useState(""),
    [need, setNeed] = useState(2);
  const [message, notify] = useState("");
  const field = measureLock ?? bid.col;
  const rateBid = rateLock ?? bid;
  const { column, rates, adjust } = profile;
  const other = saved.find((s) => "saved:" + s.name === comparison);
  const baseline = other ? distribution(other.profile) : natural;
  const { pct } = odds(dist.total);
  const before = odds(baseline.total);
  const size = dist.mass.filter(Boolean).length;
  const priorMass = sum(weights.filter((_, i) => dist.mass[i]));
  const hero = counts[hands.indexOf(hand)];
  const deficit = hero ? bid.q - hero[bid.col] : 0;
  const probability = (d: Distribution, col: number, n: number) =>
    odds(d.total).pct(tail(d.hist[col], n), true);
  const currentOdds = probability(dist, bid.col, deficit);
  const randomOdds = probability(natural, bid.col, deficit);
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
      <div ref={summary} className="card line range-summary">
        {!hero && (
          <span role="status">
            {hand.length === 5
              ? "Straight — reroll all five dice."
              : "Enter five dice to see the bid odds."}
          </span>
        )}
        {hero && (
          <div className="snapshot" aria-live="polite">
            <span>Bid true · {bid.label}</span>
            <b>{currentOdds}</b>
            {size > 0 && randomOdds !== currentOdds && (
              <small>Random hand {randomOdds}</small>
            )}
          </div>
        )}
        <div className="range-size">
          <h2>{size} of 246 hands</h2>
          <p className="small">
            {base.pct(priorMass, true)} of valid rolls have positive weight.
          </p>
        </div>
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
      {pinned && (
        <section className="card range-bar" aria-label="Pinned range controls">
          <div className="bar-hand">
            <HandInput raw={hand} edit={edit} pinned />
            <button title="Roll a new hand" onClick={() => edit(roll())}>
              <Shuffle />
            </button>
          </div>
          <BidControls selection={selection} pinned />
          <div className="bar-odds">
            <small>Bid true · {bid.label}</small>
            <strong>
              {hero
                ? currentOdds
                : hand.length === 5
                  ? "Straight"
                  : "Enter dice"}
            </strong>
          </div>
          <span className="bar-size">{size} of 246 hands</span>
          <button
            title="Back to full controls"
            onClick={() => window.scrollTo(0, 0)}
          >
            <ArrowUp />
          </button>
        </section>
      )}
      <div className="range-layout">
        <div>
          <HandFilters
            bid={bid}
            profile={profile}
            update={updateHands}
            active={handPreset}
            choose={chooseHandPreset}
          />
          <section className="card">
            <div className="line measure-heading">
              <h2>
                <SlidersHorizontal />
                Bid frequency
              </h2>
              <div className="face-controls">
                <Column
                  label="Evidence face"
                  value={column}
                  onChange={(column) => updateRates({ ...profile, column })}
                />
                <button
                  onClick={toggleRates}
                  aria-label={
                    rateLock ? "Follow bid for frequency" : "Freeze rates"
                  }
                >
                  {rateLock ? "Follow bid" : "Freeze"}
                </button>
              </div>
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
                    {preset.name} · {rateBid.label}
                    {preset.linear ? " · x = " + rateBid.q : ""}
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
                    updateRates({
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
              <button
                onClick={() =>
                  updateRates({ ...profile, rates: initial.rates })
                }
              >
                Equal rates
              </button>
            </div>
            <p className="small">
              {rateLock
                ? "Bid frequency is frozen. Choose Follow bid to use the current bid again."
                : "Bid frequency follows the current bid. Editing the face or a slider freezes it."}
            </p>
          </section>
        </div>
        <div>
          <section className="card">
            <div className="line measure-heading">
              <h2>Opponent distribution</h2>
              <div className="face-controls">
                <Stepper
                  options={columns}
                  label="Measure face"
                  value={field}
                  onChange={lockMeasure}
                />
                <button
                  aria-label={
                    measureLock === null
                      ? "Freeze distribution face"
                      : "Follow bid for distribution"
                  }
                  onClick={() =>
                    lockMeasure(measureLock === null ? field : null)
                  }
                >
                  {measureLock === null ? "Freeze" : "Follow bid"}
                </button>
              </div>
            </div>
            <label className="line compare">
              Compare with
              <select
                value={comparison}
                onChange={(e) => compare(e.target.value)}
              >
                <option value="">No comparison</option>
                <option value="random">Random hand</option>
                {saved.map((s) => (
                  <option key={s.name} value={"saved:" + s.name}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
            <div
              className={comparison ? "distribution comparing" : "distribution"}
            >
              <div className="dist-head">
                <span>Count</span>
                <span>Current</span>
                {comparison && <span>Baseline</span>}
              </div>
              {bins.map((n) => (
                <div className="dist-row" key={n}>
                  <b>{n}</b>
                  <div>
                    <div
                      style={{
                        width:
                          (dist.total
                            ? (dist.hist[field][n] * 100) / dist.total
                            : 0) + "%",
                      }}
                    />
                    {comparison && (
                      <div
                        style={{
                          width:
                            (baseline.hist[field][n] * 100) / baseline.total +
                            "%",
                        }}
                      />
                    )}
                  </div>
                  <strong>{pct(dist.hist[field][n], true)}</strong>
                  {comparison && (
                    <span>{before.pct(baseline.hist[field][n], true)}</span>
                  )}
                </div>
              ))}
            </div>
            <div className="tail">
              <div className="threshold">
                At least
                <Stepper
                  label="Minimum count"
                  min={1}
                  options={["1", "2", "3", "4", "5", "6"]}
                  value={need}
                  onChange={setNeed}
                />
                {columns[field]}
              </div>
              <div className="tail-odds">
                <b>{probability(dist, field, need)}</b>
                {comparison && (
                  <small>Baseline {probability(baseline, field, need)}</small>
                )}
              </div>
            </div>
            <p className="small">
              {measureLock === null
                ? "The chart follows the current bid. Choosing a face freezes it."
                : "The chart is fixed on " + columns[field] + "."}{" "}
              Changing this view leaves the range unchanged.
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
                      if (comparison === "saved:" + s.name) compare("");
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
        onAdjust={(adjust) => updateHands({ adjust })}
      />
    </div>
  );
}
