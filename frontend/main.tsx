import { createRoot } from "react-dom/client";
import { useState, useRef, useEffect, useLayoutEffect } from "react";
import {
  Dices,
  Grid2X2,
  BookOpen,
  CircleHelp,
  Shuffle,
  Bookmark,
  List,
  Crosshair,
  ChevronDown,
  X,
  Users,
  ChartNoAxesColumn,
  ArrowUpRight,
  Moon,
  Sun,
} from "lucide-react";
import "@fontsource-variable/inter";
import data from "./model.json";
import "./style.css";
import { Ranges } from "./Ranges";
import {
  total,
  distribution,
  odds,
  sum,
  tail,
  natural,
  initial,
  type Distribution,
} from "./range";
const { hands, weights, counts, hist, bids } = data;
type Bid = (typeof bids)[number];
const { pct } = odds(total);
const pips = ["", "5", "19", "159", "1379", "13579", "134679"];
function Die({ n }: { n: number }) {
  return (
    <span className="die" aria-label={String(n)}>
      {[...pips[n]].map((p) => (
        <i
          key={p}
          style={{ gridArea: Math.ceil(+p / 3) + " / " + (((+p - 1) % 3) + 1) }}
        />
      ))}
    </span>
  );
}
function roll() {
  let r = Math.random() * total;
  return hands[weights.findIndex((w) => (r -= w) < 0)];
}
function Inspect({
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
  return (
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
            Random ·{" "}
            {odds(natural.total).pct(tail(natural.hist[b.col], need), true)}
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
            ? "Even six more matches fall short."
            : "They need at least " +
              need +
              " more. Five matches count as six."}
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
  );
}
function Reference() {
  return (
    <section className="card ref">
      <h2>Probability by deficit</h2>
      <p>
        Subtract your effective matches from the bid quantity. The deficit is
        how many matches you need from a random opponent.
      </p>
      <table>
        <thead>
          <tr>
            <th>Deficit</th>
            <th>f · Wild ones</th>
            <th>z · Face only</th>
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: 8 }, (_, d) => (
            <tr key={d}>
              <td>{d === 0 ? "≤ 0" : d === 7 ? "≥ 7" : d}</td>
              {[0, 5].map((k) => (
                <td key={k}>{pct(tail(hist[k], d), true)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        For example, with 22334, a bid of 4 2f needs two more matches. It holds
        in 3,712 of 7,056 valid opponent rolls.
      </p>
    </section>
  );
}
function App() {
  const [raw, change] = useState("11566"),
    [tab, view] = useState(0),
    [profile, changeProfile] = useState(initial),
    [mode, toggle] = useState("f"),
    [metric, show] = useState("Bid true"),
    [dark, theme] = useState(
      () =>
        (localStorage.getItem("theme") ??
          (matchMedia("(prefers-color-scheme: dark)").matches
            ? "dark"
            : "light")) === "dark",
    ),
    [list, layout] = useState(false),
    [cutoff, limit] = useState(-1),
    [selected, pick] = useState(bids.find((b) => b.label === "6 6f")!);
  const dist = distribution(profile);
  const { hist, total } = dist;
  const { pct, ev } = odds(total);
  const current = bids.indexOf(selected);
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    localStorage.setItem("theme", dark ? "dark" : "light");
  }, [dark]);
  const [saved, save] = useState<string[]>(() =>
    JSON.parse(localStorage.getItem("savedHands") || "[]"),
  );
  const help = useRef<HTMLDialogElement>(null),
    input = useRef<HTMLInputElement>(null);
  const hand = [...raw].sort().join(""),
    c = counts[hands.indexOf(hand)];
  function edit(s: string) {
    change(s.length === 5 ? [...s].sort().join("") : s);
  }
  function bookmark() {
    let next = saved.includes(hand)
      ? saved.filter((x) => x !== hand)
      : [...saved, hand];
    save(next);
    localStorage.setItem("savedHands", JSON.stringify(next));
  }
  function inspect(b: Bid) {
    pick(b);
    toggle(b.m);
  }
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
  const available = bids.slice(cutoff + 1);
  const step = (delta: number) =>
    available.find(
      (b) => b.q === selected.q + delta && b.f === selected.f && b.m === mode,
    );
  const previous = step(-1),
    next = step(1);
  useEffect(() => {
    if (tab !== 0) return;
    function adjustBid(event: KeyboardEvent) {
      const key = event.key.toLowerCase();
      if (
        !["arrowup", "arrowdown", "arrowleft", "arrowright", "f", "z"].includes(
          key,
        )
      )
        return;
      if (
        event.defaultPrevented ||
        event.isComposing ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        (event.shiftKey && key.startsWith("arrow")) ||
        help.current?.open ||
        (event.target instanceof HTMLElement &&
          (event.target.isContentEditable ||
            event.target.matches("input, textarea, select")))
      )
        return;
      event.preventDefault();
      const direction = key === "arrowright" ? 1 : -1;
      const bid =
        key === "arrowup"
          ? next
          : key === "arrowdown"
            ? previous
            : key === "f" || key === "z"
              ? choice("m", key)
              : choice("f", ((selected.f - 1 + direction + 6) % 6) + 1);
      if (bid) inspect(bid);
    }
    window.addEventListener("keydown", adjustBid);
    return () => window.removeEventListener("keydown", adjustBid);
  });
  // Prefer an exact single-field change. For forced changes (e.g. ones),
  // keep the closest legal quantity, then the same face and mode.
  function choice(field: "q" | "f" | "m", value: number | string) {
    if (selected[field] === value) return selected;
    const score = (b: Bid) =>
      Math.abs(b.q - selected.q) * 4 +
      Number(b.f !== selected.f) * 2 +
      Number(b.m !== mode);
    return available
      .filter((b) => b[field] === value)
      .sort((a, b) => score(a) - score(b))[0];
  }
  function modeButtons(compact: boolean) {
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
  return (
    <>
      <header>
        <nav>
          <div className="brand">
            <Dices />
            Liar’s Dice
          </div>
          {["Explorer", "Ranges", "Reference"].map((l, i) => (
            <button
              key={l}
              className={tab === i ? "active" : ""}
              onClick={() => view(i)}
            >
              {i === 2 ? <BookOpen /> : i === 1 ? <Users /> : <Grid2X2 />}
              {l}
            </button>
          ))}
          <button
            className="theme"
            aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
            title={dark ? "Light theme" : "Dark theme"}
            onClick={() => theme(!dark)}
          >
            {dark ? <Sun /> : <Moon />}
          </button>
          <button className="rules" onClick={() => help.current?.showModal()}>
            <CircleHelp />
            Rules
          </button>
        </nav>
      </header>
      <main>
        <div className="line title">
          <h1>
            {
              [
                "Probability explorer",
                "Opponent ranges",
                "Probability reference",
              ][tab]
            }
          </h1>
          {tab === 0 && (
            <button className="opponent" onClick={() => view(1)}>
              <Users />
              {dist === natural
                ? "Random opponent"
                : "Custom range · " +
                  dist.mass.filter(Boolean).length +
                  " hands"}
            </button>
          )}
        </div>
        {tab === 2 ? (
          <Reference />
        ) : tab === 1 ? (
          <Ranges
            profile={profile}
            change={changeProfile}
            dist={dist}
            bid={selected}
            hand={hand}
            open={(spot) => {
              if (spot) {
                edit(spot.hand);
                limit(-1);
                inspect(bids.find((b) => b.label === spot.bid)!);
              }
              view(0);
              window.scrollTo(0, 0);
            }}
          />
        ) : !total ? (
          <div className="card">
            No hands have positive weight.{" "}
            <button onClick={() => view(1)}>Edit range</button>
          </div>
        ) : (
          <>
            {dist !== natural && (
              <div className="line filter">
                Using weighted opponent odds{" "}
                <button onClick={() => changeProfile(initial)}>
                  Reset to random
                </button>
              </div>
            )}
            <section className="card hand">
              <div>
                <div className="label">Your hand</div>
                <div className="dice">
                  {Array.from({ length: 5 }, (_, i) => (
                    <button
                      key={i}
                      aria-label={"Change die " + (i + 1)}
                      onClick={() => {
                        if (i >= raw.length) edit(raw + "1");
                        else
                          edit(
                            raw.slice(0, i) +
                              ((+raw[i] % 6) + 1) +
                              raw.slice(i + 1),
                          );
                      }}
                    >
                      <Die n={+raw[i] || 0} />
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <div className="controls">
                  <input
                    ref={input}
                    aria-label="Enter hand"
                    placeholder="12344"
                    inputMode="numeric"
                    value={raw}
                    onFocus={(e) => e.target.select()}
                    onChange={(e) =>
                      edit(e.target.value.replace(/[^1-6]/g, "").slice(0, 5))
                    }
                  />
                  <button className="primary" onClick={() => edit(roll())}>
                    <Shuffle />
                    Roll
                  </button>
                  <button
                    title="Save hand"
                    aria-label="Save hand"
                    disabled={!c}
                    aria-pressed={saved.includes(hand)}
                    onClick={bookmark}
                  >
                    <Bookmark
                      fill={saved.includes(hand) ? "currentColor" : "none"}
                    />
                  </button>
                  <button
                    title="Clear hand"
                    aria-label="Clear hand"
                    onClick={() => {
                      edit("");
                      input.current?.focus();
                    }}
                  >
                    <X />
                  </button>
                </div>
              </div>
              <div className="bid" role="group" aria-label="Current bid">
                <div className="label">
                  Current bid · <output>{selected.label}</output>
                </div>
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
                    aria-label="Bid count"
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
                  {modeButtons(true)}
                </div>
                <div className="bid-faces" role="group" aria-label="Bid face">
                  {[2, 3, 4, 5, 6, 1].map((f) => {
                    const target = choice("f", f);
                    return (
                      <button
                        key={f}
                        aria-label={"Bid face " + f}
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
              {saved.length > 0 && (
                <div className="saved">
                  Saved{" "}
                  {saved.map((h) => (
                    <button key={h} onClick={() => edit(h)}>
                      {h}
                    </button>
                  ))}
                </div>
              )}
            </section>
            {!c ? (
              <section className="card">
                {raw.length === 5
                  ? "Straight — reroll all five dice."
                  : "Enter five dice from 1 to 6 or press Roll."}
              </section>
            ) : (
              <div className="columns">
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
                    {!list ? modeButtons(false) : <b>Legal bids</b>}
                    <select
                      aria-label="Metric"
                      value={metric}
                      onChange={(e) => show(e.target.value)}
                    >
                      {["Bid true", "Bid false", "Challenge EV", "Need"].map(
                        (x) => (
                          <option key={x}>{x}</option>
                        ),
                      )}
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
                          "minmax(49px, .89fr) repeat(" +
                          faces.length +
                          ",minmax(0,1fr))",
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
                      {!available.length && (
                        <p>No raises available. Challenge or p.</p>
                      )}
                    </div>
                  )}
                  <p className="small">
                    Rows show bid quantity. {dark ? "Brighter" : "Darker"} blue
                    means{" "}
                    {metric === "Need"
                      ? "fewer matches needed"
                      : "a higher value"}
                    .{" "}
                    {dist === natural
                      ? "Odds assume a random hand."
                      : "Odds use your opponent range."}{" "}
                    Changing bids leaves the range fixed.
                  </p>
                </section>
                <Inspect
                  dist={dist}
                  b={selected}
                  c={c}
                  set={cutoff === current ? undefined : () => limit(current)}
                />
                <button
                  className="jump"
                  onClick={() =>
                    document
                      .querySelector("aside")
                      ?.scrollIntoView({ behavior: "smooth" })
                  }
                >
                  {selected.label} · Bid true{" "}
                  {pct(
                    tail(hist[selected.col], selected.q - c[selected.col]),
                    true,
                  )}{" "}
                  <ChevronDown />
                </button>
              </div>
            )}
          </>
        )}
      </main>
      <dialog ref={help}>
        <div className="line">
          <h2>Heads-up rules</h2>
          <button aria-label="Close" onClick={() => help.current?.close()}>
            <X />
          </button>
        </div>
        <p>
          <b>Shortcuts</b> · ↑ ↓ change count, ← → cycle faces, F and Z select
          the bid type. Ones always use z.
        </p>
        <p>
          Roll five dice each. Reroll all five if every face is different. Tap a
          die to cycle its value or enter five digits.
        </p>
        <p>
          <b>4 6f</b> means at least four sixes across both hands, counting ones
          as wild. <b>4 6z</b> counts only sixes. Ones are always z. Five
          matches in a hand score six.
        </p>
        <p>
          Every bid must be at least three, except two ones (2 1). Maximum 12.
          Raise the quantity or raise the face at the same quantity. Ones rank
          above sixes.
        </p>
        <p>
          From z to f, at least double the quantity. From f to z, use more than
          half the quantity.
        </p>
        <p>
          Challenge wins one unit if false and loses one if true. EV is your
          average gain as challenger. Use p for 2×, then the bidder can choose
          pp for 4×. These odds do not predict betting decisions.
        </p>
      </dialog>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
