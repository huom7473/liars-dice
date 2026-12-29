import data from "./model.json";
const { counts, hands, weights, bids } = data;
export const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
export const tail = (h: number[], d: number) => sum(h.slice(Math.max(d, 0)));
export const total = sum(weights);
export const columns = [
  "2f",
  "3f",
  "4f",
  "5f",
  "6f",
  "2z",
  "3z",
  "4z",
  "5z",
  "6z",
  "1z",
];
const faces = ["", "Ones", "Twos", "Threes", "Fours", "Fives", "Sixes"];
export const fields = [
  ...columns.map((x) => faces[Number(x[0])] + " (" + x[1] + ")"),
  "Natural ones",
  "Max f",
  "Max z",
  "Exact pairs",
  "Distinct faces",
  "Guaranteed bids",
];
// Keep these in feature order so saved filters retain their field IDs.
export const fieldHelp = [
  ...columns.map((code) => {
    const face = faces[Number(code[0])].toLowerCase();
    return code.endsWith("f")
      ? "Count " + face + " and wild ones together. Five in total count as six."
      : "Count only " + face + ". Five " + face + " count as six.";
  }),
  "Count the ones actually rolled. Five ones count as five here, even though they contribute six to a bid of ones.",
  "The highest count for any face from 2 to 6 with ones wild. For example, 11665 has a maximum of four sixes.",
  "The highest count of a single face, including ones, without wilds. Five of a kind counts as six.",
  "Count faces appearing exactly twice. 22334 has two pairs, while 22233 has one.",
  "Count different faces. For example, 22334 has three distinct faces.",
  "Count all legal opening bids this hand alone makes true, even if the other player contributes nothing.",
];
export const comparisonWords: Record<string, string> = {
  "≥": "at least",
  "=": "exactly",
  "≤": "at most",
};
export const features = counts.map((row, i) => {
  const h = hands[i];
  const freq = Array.from("123456", (x) => h.split(x).length - 1);
  return [
    ...row,
    freq[0],
    Math.max(...row.slice(0, 5)),
    Math.max(...row.slice(5)),
    freq.filter((n) => n === 2).length,
    new Set(h).size,
    bids.filter((b) => row[b.col] >= b.q).length,
  ];
});
export const operators = ["≥", "=", "≤"];
export type Rule = { field: number; op: string; value: number };
export type Profile = {
  filters: Rule[];
  anyFilters: Rule[];
  column: number;
  rates: number[];
  adjust: Record<string, number>;
};
export const initial: Profile = {
  filters: [],
  anyFilters: [],
  column: 4,
  rates: Array(7).fill(100),
  adjust: {},
};
export const natural = { mass: weights, total, hist: data.hist };
export type Distribution = typeof natural;

export function distribution(profile: Profile): Distribution {
  const { filters, anyFilters, column, rates, adjust } = profile;
  if (
    !filters.length &&
    !anyFilters.length &&
    !Object.keys(adjust).length &&
    rates.every((x) => x === 100)
  )
    return natural;
  const hist = columns.map(() => Array(7).fill(0) as number[]);
  const mass = weights.map((w, i) => {
    const passes = ({ field, op, value }: Rule) => {
      const n = features[i][field];
      return op === "≥" ? n >= value : op === "≤" ? n <= value : n === value;
    };
    const ok =
      filters.every(passes) && (!anyFilters.length || anyFilters.some(passes));
    // Keep the factors in percentage points so every bin is an exact integer.
    const m = ok ? w * rates[counts[i][column]] * (adjust[hands[i]] ?? 100) : 0;
    counts[i].forEach((n, k) => (hist[k][n] += m));
    return m;
  });
  return { mass, hist, total: sum(mass) };
}
export function odds(denominator: number) {
  return {
    pct(n: number, precise = false) {
      if (!denominator) return "—";
      if (!n || n === denominator) return n ? "100%" : "0%";
      const x = (n * 100) / denominator;
      const threshold = precise ? 0.01 : 0.1;
      if (x < threshold) return "<" + threshold + "%";
      if (x > 100 - threshold) return ">" + (100 - threshold) + "%";
      return x.toFixed(precise ? 2 : 1) + "%";
    },
    ev(n: number) {
      const v = 1 - (2 * n) / denominator;
      return (v > 0 ? "+" : "") + v.toFixed(3);
    },
  };
}
export function parseProfile(input: unknown): Profile {
  // Ranges saved before the OR group had only the required filters.
  const p = { anyFilters: [], ...(input as Partial<Profile>) } as Profile;
  const index = (n: number, max: number) =>
    Number.isInteger(n) && n >= 0 && n < max;
  const rate = (x: number) => index(x, 101);
  if (
    !p ||
    !index(p.column, columns.length) ||
    !Array.isArray(p.rates) ||
    p.rates.length !== 7 ||
    !p.rates.every(rate) ||
    !Array.isArray(p.filters) ||
    !Array.isArray(p.anyFilters) ||
    ![...p.filters, ...p.anyFilters].every(
      (r) =>
        r &&
        index(r.field, fields.length) &&
        operators.includes(r.op) &&
        index(r.value, 112),
    ) ||
    !p.adjust ||
    typeof p.adjust !== "object" ||
    Array.isArray(p.adjust) ||
    !Object.entries(p.adjust).every(
      ([key, v]) => hands.includes(key) && rate(v),
    )
  )
    throw Error("Invalid range");
  return p;
}
