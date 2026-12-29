import { useLayoutEffect, useRef, useState } from "react";
import {
  Dices,
  Grid2X2,
  BookOpen,
  CircleHelp,
  Users,
  Moon,
  Sun,
} from "lucide-react";
import { distribution, initial, natural } from "./range";
import data from "./model.json";
import { BidInspector } from "./BidInspector";
import { Reference } from "./Reference";
import { Rules } from "./Rules";
import { Ranges } from "./Ranges";
import { BidMatrix } from "./BidMatrix";
import { HandEditor } from "./HandEditor";
import { BidControls } from "./BidControls";
import { applyPreset, type HandSelection, type Preset } from "./presets";
import { useBidSelection, type Bid } from "./useBidSelection";
const { hands, counts, bids } = data;

export function App() {
  const [raw, change] = useState("11566"),
    [tab, setTab] = useState(0),
    [handPreset, setHandPreset] = useState<HandSelection | null>(null),
    [preset, setPreset] = useState<Preset | null>(null),
    [rateLock, lockRates] = useState<Bid | null>(null),
    [measureLock, lockMeasure] = useState<number | null>(null),
    [manual, setManual] = useState(initial),
    [metric, show] = useState("Bid true"),
    [dark, theme] = useState(
      () =>
        (localStorage.getItem("theme") ??
          (matchMedia("(prefers-color-scheme: dark)").matches
            ? "dark"
            : "light")) === "dark",
    ),
    [list, layout] = useState(false);

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    localStorage.setItem("theme", dark ? "dark" : "light");
  }, [dark]);

  const help = useRef<HTMLDialogElement>(null);
  const selection = useBidSelection(tab !== 2, help);
  const { selected, inspect, cutoff, current, limit } = selection;
  const rateBid = rateLock ?? selected;
  const weighted = preset
    ? applyPreset(manual, rateBid, preset)
    : rateLock
      ? manual
      : { ...manual, column: selected.col };
  function freezeRates() {
    lockRates(selected);
    setManual(weighted);
  }
  const profile = handPreset
    ? {
        ...weighted,
        anyFilters: handPreset.preset.rules(handPreset.locked ?? selected),
      }
    : weighted;
  const dist = distribution(profile);
  function changeProfile(value: typeof initial) {
    setHandPreset(null);
    setPreset(null);
    lockRates(value === initial ? null : selected);
    if (value === initial) lockMeasure(null);
    setManual(value);
  }
  function view(nextTab: number) {
    // Snapshot the observed bid before exploring other bids against that range.
    if (tab === 1 && nextTab !== tab) {
      if (!rateLock && (preset || weighted.rates.some((v) => v !== 100)))
        freezeRates();
      if (handPreset && !handPreset.locked)
        setHandPreset({ ...handPreset, locked: selected });
    }
    setTab(nextTab);
  }
  const hand = [...raw].sort().join(""),
    c = counts[hands.indexOf(hand)];
  function edit(s: string) {
    change(s.length === 5 ? [...s].sort().join("") : s);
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
        {tab !== 2 && (
          <HandEditor raw={raw} valid={!!c} edit={edit}>
            <BidControls selection={selection} />
          </HandEditor>
        )}
        {tab === 1 && cutoff >= 0 && (
          <div className="line filter">
            Raises above {bids[cutoff].label}
            <button onClick={() => limit(-1)}>Clear filter</button>
          </div>
        )}
        {tab === 2 ? (
          <Reference />
        ) : tab === 1 ? (
          <Ranges
            profile={profile}
            change={changeProfile}
            preset={preset}
            choosePreset={(option) => {
              setPreset(option);
              lockRates(null);
            }}
            rateLock={rateLock}
            toggleRates={() => (rateLock ? lockRates(null) : freezeRates())}
            measureLock={measureLock}
            lockMeasure={lockMeasure}
            handPreset={handPreset}
            chooseHandPreset={setHandPreset}
            updateHands={(patch) => {
              if (patch.anyFilters) setHandPreset(null);
              setManual({ ...profile, ...patch });
            }}
            updateRates={(value) => {
              setPreset(null);
              lockRates(selected);
              setManual(value);
            }}
            dist={dist}
            selection={selection}
            hand={hand}
            edit={edit}
            open={(spot) => {
              if (spot) {
                edit(spot.hand);
                limit(-1);
                inspect(bids.find((b) => b.label === spot.bid)!);
                setTab(0);
              } else view(0);
              window.scrollTo(0, 0);
            }}
          />
        ) : !dist.total ? (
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

            {!c ? (
              <section className="card">
                {raw.length === 5
                  ? "Straight — reroll all five dice."
                  : "Enter five dice from 1 to 6 or press Roll."}
              </section>
            ) : (
              <div className="columns">
                <BidMatrix
                  selection={selection}
                  dist={dist}
                  c={c}
                  dark={dark}
                  metric={metric}
                  show={show}
                  list={list}
                  layout={layout}
                />
                <BidInspector
                  dist={dist}
                  b={selected}
                  c={c}
                  set={cutoff === current ? undefined : () => limit(current)}
                />
              </div>
            )}
          </>
        )}
      </main>
      <Rules help={help} />
    </>
  );
}
