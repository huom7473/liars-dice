import { useState, useRef, type ReactNode } from "react";
import { Bookmark, Shuffle, X } from "lucide-react";
import { Die } from "./Die";
import { total } from "./range";
import data from "./model.json";
const { hands, weights } = data;
export function roll() {
  let r = Math.random() * total;
  return hands[weights.findIndex((w) => (r -= w) < 0)];
}

export function HandInput({
  raw,
  edit,
  input,
  pinned = false,
}: {
  raw: string;
  edit: (s: string) => void;
  input?: React.Ref<HTMLInputElement>;
  pinned?: boolean;
}) {
  return (
    <input
      id={pinned ? undefined : "hand-input"}
      ref={input}
      aria-label={pinned ? "Pinned hand" : "Enter hand"}
      placeholder="12344"
      inputMode="numeric"
      value={raw}
      onFocus={(e) => e.target.select()}
      onChange={(e) => edit(e.target.value.replace(/[^1-6]/g, "").slice(0, 5))}
    />
  );
}

export function HandEditor({
  raw,
  valid,
  edit,
  children,
}: {
  raw: string;
  valid: boolean;
  edit: (s: string) => void;
  children: ReactNode;
}) {
  const input = useRef<HTMLInputElement>(null);
  const hand = raw;
  const [saved, save] = useState<string[]>(() =>
    JSON.parse(localStorage.getItem("savedHands") || "[]"),
  );
  function bookmark() {
    const next = saved.includes(hand)
      ? saved.filter((x) => x !== hand)
      : [...saved, hand];
    save(next);
    localStorage.setItem("savedHands", JSON.stringify(next));
  }
  return (
    <section className="card hand">
      <div className="hand-entry">
        <label className="label" htmlFor="hand-input">
          Your hand
        </label>
        <div className="dice">
          {Array.from({ length: 5 }, (_, i) => (
            <button
              key={i}
              aria-label={"Change die " + (i + 1)}
              onClick={() => {
                if (i >= raw.length) edit(raw + "1");
                else
                  edit(
                    raw.slice(0, i) + ((+raw[i] % 6) + 1) + raw.slice(i + 1),
                  );
              }}
            >
              <Die n={+raw[i] || 0} />
            </button>
          ))}
        </div>
        <div className="controls">
          <HandInput raw={raw} edit={edit} input={input} />
          <button className="primary" onClick={() => edit(roll())}>
            <Shuffle />
            Roll
          </button>
          <button
            title="Save hand"
            aria-label="Save hand"
            disabled={!valid}
            aria-pressed={saved.includes(hand)}
            onClick={bookmark}
          >
            <Bookmark fill={saved.includes(hand) ? "currentColor" : "none"} />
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
      {children}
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
  );
}
