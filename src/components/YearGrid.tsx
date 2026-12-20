import type { LifeState } from "../engine/types";

// PC 오른쪽 아래: 인생 연표. 한 칸 = 1년. 순자산이 늘면 빨강, 줄면 파랑, 변곡점은 노란 테두리.

export function YearGrid({ life }: { life: LifeState }) {
  const end = Math.max(life.age + 5, 100);
  const turning = new Set(life.log.filter((l) => l.turning).map((l) => l.age));
  const nw = new Map(life.history.map((h) => [h.age, h.netWorth]));
  const cells = [];
  for (let a = life.startAge; a <= end; a++) {
    const now = nw.get(a);
    const prev = nw.get(a - 1);
    let cls = "future";
    if (a < life.age || (a === life.age && !life.alive)) cls = now !== undefined && prev !== undefined ? (now >= prev ? "up" : "down") : "past";
    if (a === life.age && life.alive) cls = "now";
    cells.push(
      <span key={a} className={`yg ${cls}${turning.has(a) ? " turn" : ""}`} title={`${a}세`}>
        {a % 10 === 0 ? a : ""}
      </span>,
    );
  }
  return <div className="year-grid">{cells}</div>;
}
