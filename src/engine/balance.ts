// 밸런스 측정: 전략·테마마다 인생을 여러 번 끝까지 살아 보고 결과 분포를 잰다.
// 설정 값(수익률, 생활비, 물가, 이벤트 확률)은 1년치 규칙이라서, 평생 결과는 돌려 봐야 안다.
// npm run balance → docs/BALANCE.md, 그리고 lifeEngine.test.ts가 목표 범위를 지키는지 확인한다.

import { applyChoice, availableChoices, createLife, stepYear, type GameData } from "./lifeEngine";
import { stateNetWorth } from "./metrics";
import { Rng } from "./random";
import type { SetupChoice } from "./types";

export interface BalanceRow {
  key: string;
  label: string;
  /** 죽을 때 순자산이 세후 당첨금 이상인 비율 (0~1) */
  grew: number;
  /** 파산 이벤트를 한 번이라도 겪은 비율 */
  bankrupt: number;
  /** 끝 순자산 / 당첨금 중앙값 */
  median: number;
  happiness: number;
  lifespan: number;
}

export const BALANCE_SETUP: SetupChoice = { age: 35, jobId: "office", wealthId: "normal" };

export function measureBalance(data: GameData, runs: number, setup = BALANCE_SETUP, only?: string[]): BalanceRow[] {
  const strat = data.events.find((e) => e.id === "win_strategy")!;
  const rows: BalanceRow[] = [];
  strat.choices!.forEach((choice, si) => {
    const nextId = choice.next;
    const themeEv = nextId ? data.events.find((e) => e.id === nextId) : undefined;
    const themes = themeEv?.choices?.length ?? 1;
    for (let ti = 0; ti < themes; ti++) {
      const key = themeEv ? `${themeEv.id}:${ti}` : `win_strategy:${si}`;
      if (only && !only.includes(key)) continue;
      const results: { ratio: number; age: number; happy: number; broke: boolean }[] = [];
      for (let i = 0; i < runs; i++) {
        let s = createLife(`BAL${si}-${ti}-${i}`, setup, data).state;
        const prize = s.winner.net;
        const r = applyChoice(s, "win_strategy", si, data);
        s = r.state;
        for (const f of r.followUps) s = applyChoice(s, f.id, ti, data).state;
        const pickRng = Rng.fromSeed(`pick${i}`);
        while (s.alive) {
          s = stepYear(s, data).state;
          while (s.pendingChoices.length) {
            const ev = data.events.find((e) => e.id === s.pendingChoices[0])!;
            const av = availableChoices(s, ev);
            s = applyChoice(s, ev.id, av[pickRng.int(0, av.length - 1)], data).state;
          }
        }
        results.push({ ratio: stateNetWorth(s) / prize, age: s.age, happy: s.stats.happiness, broke: s.happened.includes("bankrupt") });
      }
      results.sort((a, b) => a.ratio - b.ratio);
      const avg = (f: (x: (typeof results)[number]) => number) => results.reduce((a, x) => a + f(x), 0) / runs;
      const themeLabel = themeEv?.choices?.[ti]?.label.replace(/^\S+\s/, "");
      rows.push({
        key,
        label: `${choice.label}${themeLabel ? ` / ${themeLabel}` : ""}`,
        grew: avg((x) => (x.ratio >= 1 ? 1 : 0)),
        bankrupt: avg((x) => (x.broke ? 1 : 0)),
        median: results[Math.floor(runs / 2)].ratio,
        happiness: avg((x) => x.happy),
        lifespan: avg((x) => x.age),
      });
    }
  });
  return rows;
}

export function balanceTable(rows: BalanceRow[]): string {
  const pct = (v: number) => `${Math.round(v * 100)}%`;
  const lines = [
    "| 선택 | 당첨금보다 늘어남 | 파산 | 끝 순자산(중앙) | 행복 | 수명 |",
    "|---|---|---|---|---|---|",
    ...[...rows]
      .sort((a, b) => b.grew - a.grew)
      .map((r) => `| ${r.label} | ${pct(r.grew)} | ${pct(r.bankrupt)} | ${r.median.toFixed(2)}배 | ${Math.round(r.happiness)} | ${Math.round(r.lifespan)} |`),
  ];
  return lines.join("\n");
}
