import { motion } from "framer-motion";
import { formatWonShort } from "../engine/lifeEngine";
import type { LogEntry, YearPoint } from "../engine/types";

// 인생 그래프: 해마다 순자산을 잇고, 변곡점(중요한 선택·사건)에 점을 찍는다.

const W = 340;
const H = 150;
const PAD = { l: 8, r: 8, t: 14, b: 18 };

export function LifeChart({ history, log, compact, noList }: { history: YearPoint[]; log: LogEntry[]; compact?: boolean; noList?: boolean }) {
  if (history.length < 2) {
    return compact ? <div className="life-chart compact empty">📈 1년이 지나면 인생 그래프가 그려진다</div> : null;
  }
  const ages = history.map((p) => p.age);
  const vals = history.map((p) => p.netWorth);
  const minA = ages[0];
  const maxA = ages[ages.length - 1];
  const minV = Math.min(0, ...vals);
  const maxV = Math.max(...vals, 1);
  const x = (a: number) => PAD.l + ((a - minA) / Math.max(1, maxA - minA)) * (W - PAD.l - PAD.r);
  const y = (v: number) => PAD.t + (1 - (v - minV) / (maxV - minV || 1)) * (H - PAD.t - PAD.b);
  const path = history.map((p, i) => `${i ? "L" : "M"}${x(p.age).toFixed(1)},${y(p.netWorth).toFixed(1)}`).join(" ");
  const area = `${path} L${x(maxA)},${y(minV)} L${x(minA)},${y(minV)} Z`;

  // 나이마다 첫 번째 변곡점만 점으로
  const turns: { age: number; title: string; v: number }[] = [];
  for (const e of log) {
    if (!e.turning || turns.some((t) => t.age === e.age)) continue;
    const p = history.find((h) => h.age === e.age) ?? history[history.length - 1];
    turns.push({ age: e.age, title: e.title, v: p.netWorth });
  }
  const peak = history.reduce((m, p) => (p.netWorth > m.netWorth ? p : m), history[0]);

  return (
    <div className={`life-chart${compact ? " compact" : ""}`}>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none">
        <defs>
          <linearGradient id="lc-fill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#ffc26b" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#ffc26b" stopOpacity="0" />
          </linearGradient>
        </defs>
        {minV < 0 && <line className="zero" x1={PAD.l} x2={W - PAD.r} y1={y(0)} y2={y(0)} />}
        <path d={area} fill="url(#lc-fill)" />
        {compact ? <path d={path} className="line" /> : <motion.path d={path} className="line" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.6, ease: "easeInOut" }} />}
        {turns.map((t, i) => (
          <motion.circle
            key={`${t.age}-${i}`}
            cx={x(t.age)}
            cy={y(t.v)}
            r={3.4}
            className="turn"
            initial={compact ? false : { scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: compact ? 0 : 0.4 + i * 0.08 }}
          />
        ))}
        <text
          x={Math.min(W - PAD.r, Math.max(PAD.l, x(peak.age)))}
          y={Math.max(10, y(peak.netWorth) - 5)}
          className="peak"
          textAnchor={x(peak.age) > W - 50 ? "end" : x(peak.age) < 50 ? "start" : "middle"}
        >
          최고 {formatWonShort(peak.netWorth)}
        </text>
        <text x={PAD.l} y={H - 4} className="axis">{minA}세</text>
        <text x={W - PAD.r} y={H - 4} className="axis" textAnchor="end">{maxA}세</text>
      </svg>
      {!compact && !noList && <ol className="turn-list">
        {turns.map((t, i) => (
          <li key={`${t.age}-${i}`}>
            <span className="tl-age">{t.age}세</span> ⚡ {t.title}
          </li>
        ))}
      </ol>}
    </div>
  );
}
