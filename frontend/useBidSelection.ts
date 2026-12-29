import { useEffect, useState, type RefObject } from "react";
import data from "./model.json";

const { bids } = data;
export type Bid = (typeof bids)[number];
export type BidSelection = ReturnType<typeof useBidSelection>;

export function useBidSelection(
  active: boolean,
  help: RefObject<HTMLDialogElement | null>,
) {
  const [cutoff, limit] = useState(-1);
  const [selected, inspect] = useState(bids.find((b) => b.label === "6 6f")!);
  const mode = selected.m;
  const current = bids.indexOf(selected);
  const available = bids.slice(cutoff + 1);
  const step = (delta: number) =>
    available.find(
      (b) => b.q === selected.q + delta && b.f === selected.f && b.m === mode,
    );
  const previous = step(-1),
    next = step(1);
  useEffect(() => {
    if (!active) return;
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
  function choice(
    field: "q" | "f" | "m",
    value: number | string,
  ): Bid | undefined {
    if (selected[field] === value) return selected;
    const score = (b: Bid) =>
      Math.abs(b.q - selected.q) * 4 +
      Number(b.f !== selected.f) * 2 +
      Number(b.m !== mode);
    return available
      .filter((b) => b[field] === value)
      .sort((a, b) => score(a) - score(b))[0];
  }

  return {
    selected,
    inspect,
    mode,
    current,
    cutoff,
    limit,
    available,
    previous,
    next,
    choice,
  };
}
