import type { RefObject } from "react";
import { X } from "lucide-react";
export function Rules({ help }: { help: RefObject<HTMLDialogElement | null> }) {
  return (
    <dialog ref={help}>
      <div className="line">
        <h2>Heads-up rules</h2>
        <button aria-label="Close" onClick={() => help.current?.close()}>
          <X />
        </button>
      </div>
      <p>
        <b>Shortcuts</b> · ↑ ↓ change count, ← → cycle faces, F and Z select the
        bid type. Ones always use z.
      </p>
      <p>
        Roll five dice each. Reroll all five if every face is different. Tap a
        die to cycle its value or enter five digits.
      </p>
      <p>
        <b>4 6f</b> means at least four sixes across both hands, counting ones
        as wild. <b>4 6z</b> counts only sixes. Ones are always z. Five of a
        kind in one hand counts as six, including wild ones for f.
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
        average gain as challenger. Use p for 2×, then the bidder can choose pp
        for 4×. These odds do not predict betting decisions.
      </p>
    </dialog>
  );
}
