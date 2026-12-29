import { useId, useState } from "react";
import { ListFilter, Plus, Info, X } from "lucide-react";
import {
  fields,
  comparisonWords,
  fieldHelp,
  operators,
  type Profile,
  type Rule,
} from "./range";
import { handPresets, type HandSelection } from "./presets";
import type { Bid } from "./useBidSelection";

export type HandUpdate = Partial<
  Pick<Profile, "filters" | "anyFilters" | "adjust">
>;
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

function FilterGroup({
  kind,
  filters,
  replace,
  field,
}: {
  kind: "AND" | "OR";
  filters: Rule[];
  replace: (rules: Rule[]) => void;
  field: number;
}) {
  return (
    <div
      className="filter-group"
      role="group"
      aria-label={kind + " conditions"}
    >
      <div className="line">
        <span>
          <b>{kind}</b> ·{" "}
          {kind === "AND" ? "Require all" : "Require at least one"}
        </span>
        <button
          onClick={() => replace([...filters, { field, op: "≥", value: 2 }])}
        >
          <Plus />
          Add {kind}
        </button>
      </div>
      {filters.map((rule, i) => {
        const update = (v: Partial<typeof rule>) =>
          replace(filters.map((r, j) => (i === j ? { ...r, ...v } : r)));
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
              onClick={() => replace(filters.filter((_, j) => j !== i))}
            >
              <X />
            </button>
          </div>
        );
      })}
    </div>
  );
}

export function HandFilters({
  bid,
  profile,
  active,
  choose,
  update,
}: {
  bid: Bid;
  profile: Profile;
  active: HandSelection | null;
  choose: (p: HandSelection) => void;
  update: (patch: HandUpdate) => void;
}) {
  const { filters, anyFilters } = profile;
  return (
    <section className="card hand-filters">
      <div className="line">
        <h2>
          <ListFilter />
          Hand filters
        </h2>
        {!!(filters.length || anyFilters.length) && (
          <button onClick={() => update({ filters: [], anyFilters: [] })}>
            Clear filters
          </button>
        )}
      </div>
      <p className="small">Presets change only the OR conditions.</p>
      <div className="presets" role="group" aria-label="Hand presets">
        {handPresets.map((p) => (
          <button
            key={p.name}
            aria-pressed={p === active?.preset}
            onClick={() => choose({ preset: p, locked: null })}
          >
            {p.name}
            <small>
              {p.label(p === active?.preset ? (active.locked ?? bid) : bid)}
            </small>
          </button>
        ))}
      </div>
      {active && (
        <div className="line preset-link">
          <span>
            <strong>{active.preset.name}</strong> ·{" "}
            {active.locked ? "Locked to" : "Using"}{" "}
            {(active.locked ?? bid).label}
          </span>
          <label>
            <input
              type="checkbox"
              checked={!active.locked}
              onChange={(e) =>
                choose({ ...active, locked: e.target.checked ? null : bid })
              }
            />
            Update when the bid changes
          </label>
        </div>
      )}
      <FilterGroup
        kind="AND"
        field={bid.col}
        filters={filters}
        replace={(filters) => update({ filters })}
      />
      <FilterGroup
        kind="OR"
        field={bid.col}
        filters={anyFilters}
        replace={(anyFilters) => update({ anyFilters })}
      />
      <p className="small">
        Hands must pass both groups. Empty groups have no effect. Tap or hover
        over ⓘ for help.
      </p>
      {!filters.length && !anyFilters.length && (
        <button
          className="full"
          onClick={() => update({ filters: [{ field: 4, op: "≥", value: 2 }] })}
        >
          Try an example · Sixes (f) at least 2
        </button>
      )}
    </section>
  );
}
