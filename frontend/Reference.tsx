import { odds, tail, natural } from "./range";
const { total, hist } = natural;
const { pct } = odds(total);
export function Reference() {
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
