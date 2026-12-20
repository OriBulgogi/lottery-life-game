// @ts-ignore: node 타입을 설치하지 않아서 (vitest는 node에서 돈다)
import { writeFileSync } from "node:fs";
import { it } from "vitest";
import { gameData } from "../data";
import { balanceTable, BALANCE_SETUP, measureBalance } from "./balance";

declare const process: { env: Record<string, string | undefined> };

// `npm run balance`일 때만 돈다 (전략·테마마다 300판, 수십 초)
const run = process.env.npm_lifecycle_event === "balance";

it.runIf(run)("밸런스 리포트", () => {
  const runs = 300;
  const rows = measureBalance(gameData, runs);
  const md = `# 밸런스 리포트

\`npm run balance\`로 만든다. ${BALANCE_SETUP.age}세 회사원(보통 형편)으로 시작해, 첫 질문에서 전략과 테마를 고르고 나머지 질문은 무작위로 답한 인생을 전략·테마마다 ${runs}판.

- 늘어남: 죽을 때 순자산이 세후 당첨금 이상
- 파산: 파산 이벤트를 한 번이라도 겪음

${balanceTable(rows)}
`;
  writeFileSync("docs/BALANCE.md", md);
  console.log(md);
}, 600000);
