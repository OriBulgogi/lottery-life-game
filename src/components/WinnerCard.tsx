import { gameData } from "../data";
import { formatWon } from "../engine/lifeEngine";
import type { LifeState } from "../engine/types";
import { ballBg, drawRound } from "./LotteryDraw";

// PC 왼쪽 위: 1등 당첨 확인서

export function WinnerCard({ life }: { life: LifeState }) {
  const tier = gameData.wealth.find((w) => w.id === life.wealthId);
  const rows: [string, string][] = [
    ["성별", life.sex === "M" ? "남자" : "여자"],
    ["시작", `${life.startAge}세 · ${life.job.label}`],
    ["형편", tier?.label ?? "-"],
    ["지금", life.employed ? life.job.label : life.flags.includes("retired") ? "은퇴" : "백수(부자)"],
    ["세후", formatWon(life.winner.net)],
    ["세금", formatWon(life.winner.gross - life.winner.net)],
  ];
  return (
    <section className="winner-card">
      <header>
        <span>1등 당첨 확인서</span>
        <span>제 {drawRound(life.seed)}회</span>
      </header>
      <div className="wc-body">
        <div className="wc-avatar">{life.sex === "M" ? "🧔" : "👩"}</div>
        <dl>
          {rows.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="wc-balls">
        {[...life.winner.numbers].sort((a, b) => a - b).map((n) => (
          <span key={n} style={{ background: ballBg(n) }}>{n}</span>
        ))}
      </div>
      <footer>LOTTO645&lt;&lt;{life.seed}&lt;&lt;{life.winner.gross}&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;</footer>
    </section>
  );
}
