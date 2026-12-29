const pips = ["", "5", "19", "159", "1379", "13579", "134679"];
export function Die({ n }: { n: number }) {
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
