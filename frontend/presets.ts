import type { Bid } from "./useBidSelection";
import type { Profile } from "./range";

export type Preset = {
  name: string;
  linear: boolean;
  description: string;
  frequency: (count: number, quantity: number) => number;
};

function polar(name: string, zero: number, one: number): Preset {
  return {
    name,
    linear: false,
    description: `Bid ${zero}% with zero, ${one}% with one, never with two or three, and always with four or more.`,
    frequency: (count) =>
      count === 0 ? zero : count === 1 ? one : count >= 4 ? 100 : 0,
  };
}

function linear(name: string, short: number[]): Preset {
  const steps = short.map((rate, i) => `${rate}% at x − ${i + 1}`).join(", ");
  return {
    name,
    linear: true,
    description: `Always bid with x or more, ${steps}, then 0% below that.`,
    frequency: (count, quantity) =>
      count >= quantity ? 100 : (short[quantity - count - 1] ?? 0),
  };
}

export const presets = [
  polar("Polar", 100, 25),
  polar("Polar tight", 50, 10),
  polar("Polar wide", 100, 75),
  linear("Linear", [75, 50]),
  linear("Linear tight", [50, 25]),
  linear("Linear wide", [75, 50, 25]),
];

export function applyPreset(
  profile: Profile,
  bid: Bid,
  preset: Preset,
): Profile {
  return {
    ...profile,
    column: bid.col,
    rates: Array.from({ length: 7 }, (_, count) =>
      preset.frequency(count, bid.q),
    ),
  };
}
