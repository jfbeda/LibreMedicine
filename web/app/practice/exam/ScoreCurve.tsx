import { expectedMean, percentileOf } from "@/lib/practice/exam";

const W = 560;
const H = 180;
const PAD = { top: 22, right: 8, bottom: 26, left: 8 };

function pct(p: number): string {
  const v = p * 100;
  return v > 0 && v < 1 ? "under 1%" : `${Math.round(v)}%`;
}

/**
 * The chance of each score for a LibreMedicine user picked at random (39.14), as bars,
 * with the person's own score in the text colour and labelled "You", so it never relies
 * on colour. Each column has a hover title; the same numbers are in a table below, and
 * the summary sentence says where the score falls.
 */
export function ScoreCurve({ curve, score }: { curve: number[]; score: number }) {
  const n = curve.length;
  const max = Math.max(...curve, 1e-9);
  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const step = plotW / n;
  const gap = Math.min(2, step * 0.2);
  const barW = Math.max(1, step - gap);
  const labelEvery = Math.ceil(n / 12);
  const baseline = PAD.top + plotH;
  const mean = expectedMean(curve);
  const percentile = percentileOf(curve, score);

  return (
    <figure className="score-curve stack">
      <figcaption className="small">
        Most people would be expected to score about {mean} out of {n - 1}. Your score of {score} is higher than about{" "}
        {percentile}% of expected scores.
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Chart of expected scores; yours is ${score}.`}>
        <line x1={PAD.left} x2={W - PAD.right} y1={baseline} y2={baseline} className="score-curve-axis" />
        {curve.map((p, k) => {
          const h = Math.max(p > 0 ? 1 : 0, (p / max) * plotH);
          const x = PAD.left + k * step + gap / 2;
          const y = baseline - h;
          const r = Math.min(4, barW / 2, h);
          const mine = k === score;
          return (
            <g key={k}>
              {h > 0 && (
                <path
                  className={mine ? "score-curve-bar-you" : "score-curve-bar"}
                  d={`M${x},${baseline} V${y + r} Q${x},${y} ${x + r},${y} H${x + barW - r} Q${x + barW},${y} ${x + barW},${y + r} V${baseline} Z`}
                />
              )}
              {mine && (
                <text x={x + barW / 2} y={Math.max(12, y - 6)} textAnchor="middle" className="score-curve-you">
                  You
                </text>
              )}
              {(k % labelEvery === 0 || mine) && (
                <text x={x + barW / 2} y={H - 8} textAnchor="middle" className="score-curve-label">
                  {k}
                </text>
              )}
              {/* A hit area taller than the bar, for the hover title. */}
              <rect x={PAD.left + k * step} y={PAD.top} width={step} height={plotH} fill="transparent">
                <title>{`${k} correct: ${pct(p)} of people${mine ? " (your score)" : ""}`}</title>
              </rect>
            </g>
          );
        })}
      </svg>
      <details className="small">
        <summary>Show as a table</summary>
        <table className="score-curve-table">
          <thead>
            <tr>
              <th scope="col">Score</th>
              <th scope="col">Expected share of people</th>
            </tr>
          </thead>
          <tbody>
            {curve.map((p, k) => (
              <tr key={k} aria-current={k === score ? "true" : undefined}>
                <td>
                  {k}
                  {k === score ? " (you)" : ""}
                </td>
                <td>{pct(p)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
