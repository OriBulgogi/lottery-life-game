import { describe, expect, it } from "vitest";
import { gameData } from "../data";
import { ANIMATIONS } from "../director/animations";
import { meetsCondition } from "./eventPicker";
import { withRo } from "./korean";
import { applyAction, applyChoice, availableChoices, canAct, createLife, luckOf, netPrize, simulateWholeLife, stepYear } from "./lifeEngine";
import { measureBalance } from "./balance";
import { classValue, stateNetWorth } from "./metrics";
import { ASSET_CLASSES, type LifeState, type SetupChoice } from "./types";

const SETUP: SetupChoice = { age: 35, jobId: "office", wealthId: "normal" };

function choose(s: LifeState, id: string, idx: number): LifeState {
  return applyChoice(s, id, idx, gameData).state;
}

/** 첫 질문(당첨금 쓰는 법) + 이어지는 테마 질문까지 답한 상태 */
function afterWin(seed: string, strategy: number, theme = 0): LifeState {
  let s = createLife(seed, SETUP, gameData).state;
  const r = applyChoice(s, "win_strategy", strategy, gameData);
  s = r.state;
  for (const f of r.followUps) s = choose(s, f.id, theme);
  return s;
}

describe("시드 결정성", () => {
  it("같은 시드와 같은 선택이면 같은 인생", () => {
    for (const pick of [0, 1, 2, 3]) {
      expect(simulateWholeLife("SEED42", SETUP, gameData, pick)).toEqual(simulateWholeLife("SEED42", SETUP, gameData, pick));
    }
  });
});

describe("로또", () => {
  it("세금: 3억 이하 22%, 초과분 33%", () => {
    expect(netPrize(20000)).toBe(15600);
    expect(netPrize(200000)).toBe(200000 - 6600 - 56100);
  });

  it("시작하자마자 1등이고, 질문은 하나만 (당첨금을 어떻게 쓸까)", () => {
    for (let i = 0; i < 50; i++) {
      const { state, events } = createLife(`W${i}`, SETUP, gameData);
      expect(events.some((e) => e.kind === "lottery")).toBe(true);
      expect(state.winner.numbers).toHaveLength(6);
      expect(new Set(state.winner.numbers).size).toBe(6);
      expect(state.pendingChoices).toEqual(["win_strategy"]);
      expect(state.nextQuestionAge - state.age).toBeGreaterThanOrEqual(gameData.lottery.pacing.minGap);
      expect(stateNetWorth(state)).toBeGreaterThan(90000);
      expect(() => stepYear(state, gameData)).toThrow();
    }
  });

  it("은퇴한 나이로 시작하면 회사 질문은 나오지 않는다", () => {
    for (let i = 0; i < 20; i++) {
      const s = simulateWholeLife(`OLD${i}`, { age: 65, jobId: "office", wealthId: "normal" }, gameData, 0);
      expect(s.happened).not.toContain("win_job");
    }
  });

  it("회사·비밀 질문은 다음 질문 차례들에 하나씩 나온다", () => {
    const s = simulateWholeLife("ORDER", SETUP, gameData, 1);
    const firstQuestions = s.happened.filter((id) => ["win_job", "win_secret", "win_review"].includes(id));
    expect(firstQuestions.slice(0, 2)).toEqual(["win_job", "win_secret"]);
  });
});

describe("테크별 테마", () => {
  it("전략을 고르면 테마 질문이 바로 이어진다", () => {
    const s = createLife("T1", SETUP, gameData).state;
    const r = applyChoice(s, "win_strategy", 0, gameData);
    expect(r.followUps.map((e) => e.id)).toEqual(["theme_stocks"]);
    expect(r.state.pendingChoices[0]).toBe("theme_stocks");
  });

  it("주식 공격형을 고르면 대표 종목 3개가 생긴다", () => {
    const s = afterWin("T2", 0, 0);
    const stocks = s.holdings.filter((h) => h.cls === "stocks").map((h) => h.id);
    expect(stocks.sort()).toEqual(["battery", "lev3", "meme"]);
    expect(classValue(s.holdings, "stocks")).toBeGreaterThan(s.wallet.cash);
  });

  it("테크마다 보유 항목이 생긴다", () => {
    const expected: Record<number, string> = { 0: "stocks", 1: "realEstate", 2: "flex", 3: "business", 4: "safe" };
    for (const [idx, cls] of Object.entries(expected)) {
      const s = afterWin("T3", Number(idx), 1);
      expect(s.holdings.some((h) => h.cls === cls)).toBe(true);
    }
    const mixed = afterWin("T3", 5);
    for (const cls of ["stocks", "realEstate", "safe"]) expect(mixed.holdings.some((h) => h.cls === cls)).toBe(true);
  });

  it("해가 지나면 종목별 수익률과 기록이 쌓인다", () => {
    let s = afterWin("T4", 0, 0);
    for (let i = 0; i < 3 && s.alive; i++) {
      s = stepYear(s, gameData).state;
      while (s.pendingChoices.length) s = choose(s, s.pendingChoices[0], 0);
    }
    if (!s.alive) return;
    for (const h of s.holdings.filter((x) => x.value > 0)) expect(h.history.length).toBeGreaterThan(0);
  });
});

describe("이벤트 체인", () => {
  it("협박 → 무시 → 실패하면 유포 이벤트가 연달아가 아니라 다음 질문 차례에 나온다", () => {
    let found = false;
    for (let i = 0; i < 60 && !found; i++) {
      let s = afterWin(`B${i}`, 4, 0);
      s = { ...s, pendingChoices: ["blackmail"], wallet: { ...s.wallet, cash: 100000 } };
      const r = applyChoice(s, "blackmail", 1, gameData);
      if (!r.state.scheduled.includes("deepfake_leak")) continue;
      found = true;
      expect(r.followUps).toEqual([]);
      expect(r.state.pendingChoices).toEqual([]);
      let t = r.state;
      while (t.alive && !t.pendingChoices.includes("deepfake_leak")) {
        t = stepYear(t, gameData).state;
        while (t.pendingChoices.length && !t.pendingChoices.includes("deepfake_leak")) {
          const ev = gameData.events.find((e) => e.id === t.pendingChoices[0])!;
          t = applyChoice(t, ev.id, availableChoices(t, ev)[0], gameData).state;
        }
      }
      if (t.alive) {
        expect(t.flags).toContain("leaked");
        expect(t.age).toBeGreaterThanOrEqual(s.nextQuestionAge);
      }
    }
    expect(found).toBe(true);
  });
});

describe("돈과 능력치", () => {
  it("현금이 마이너스가 되지 않고, 능력치는 0~100", () => {
    for (let i = 0; i < 150; i++) {
      const s = simulateWholeLife(`M${i}`, { age: 25, jobId: "parttime", wealthId: "tight" }, gameData, i % 6);
      expect(s.wallet.cash).toBeGreaterThanOrEqual(0);
      for (const h of s.holdings) expect(h.value).toBeGreaterThanOrEqual(0);
      for (const v of Object.values(s.stats)) {
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThanOrEqual(100);
      }
    }
  });

  it("입력 상태를 바꾸지 않는다", () => {
    const state = afterWin("PURE", 0, 0);
    const snapshot = JSON.stringify(state);
    stepYear(state, gameData);
    expect(JSON.stringify(state)).toBe(snapshot);
  });

  it("조건식", () => {
    const s = createLife("COND", SETUP, gameData).state;
    expect(meetsCondition(s, { employed: true, yearsSinceWin: "=0" })).toBe(true);
    expect(meetsCondition(s, { anyFlags: ["x", "y"] })).toBe(false);
    expect(meetsCondition(s, { cash: ">=90000" })).toBe(true);
  });

  it("평균 수명이 그럴듯하다 (35세 시작)", () => {
    let total = 0;
    const n = 400;
    for (let i = 0; i < n; i++) total += simulateWholeLife(`L${i}`, SETUP, gameData, i % 4).age;
    expect(total / n).toBeGreaterThan(76);
    expect(total / n).toBeLessThan(90);
  }, 20000);
});

describe("데이터 검사", () => {
  const ids = new Set(gameData.events.map((e) => e.id));

  it("이벤트 id가 겹치지 않고, next·테마·애니메이션이 모두 존재한다", () => {
    expect(ids.size).toBe(gameData.events.length);
    for (const e of gameData.events) {
      if (e.animation) expect(ANIMATIONS[e.animation], `${e.id} 애니메이션 ${e.animation}`).toBeTruthy();
      if (e.type === "pause") expect(e.choices?.length).toBeGreaterThan(0);
      if (e.manual) expect(e.choices?.length, `${e.id}`).toBeGreaterThan(0);
      if (e.choices?.length) expect(e.choices.some((c) => !c.condition), `${e.id}: 조건 없는 선택지가 하나는 있어야 함`).toBe(true);
      for (const c of e.choices ?? []) {
        const nexts = [c.next, c.gamble?.success.next, c.gamble?.fail.next, ...(c.outcomes ?? []).map((o) => o.next)].filter(Boolean) as string[];
        for (const n of nexts) expect(ids.has(n), `${e.id} → ${n}`).toBe(true);
        if (c.gamble) expect(c.gamble.chance).toBeLessThan(1);
        for (const eff of [c.effect, c.gamble?.success.effect, c.gamble?.fail.effect, ...(c.outcomes ?? []).map((o) => o.effect)]) {
          for (const [cls, opt] of Object.entries(eff?.theme ?? {})) {
            const theme = gameData.themes.find((t) => t.cls === cls);
            expect(theme?.options.some((o) => o.id === opt), `${e.id} 테마 ${cls}/${opt}`).toBe(true);
          }
        }
      }
    }
  });

  it("테크마다 테마가 있고 기본 선택지가 존재한다", () => {
    for (const cls of ASSET_CLASSES) {
      const t = gameData.themes.find((x) => x.cls === cls);
      expect(t, cls).toBeTruthy();
      expect(t!.options.some((o) => o.id === t!.defaultOption)).toBe(true);
    }
  });

  it("커뮤니티 글 id가 겹치지 않는다", () => {
    const p = gameData.posts.map((x) => x.id);
    expect(new Set(p).size).toBe(p.length);
  });
});

describe("한국어 조사", () => {
  it("로/으로", () => {
    expect(withRo("회사원")).toBe("회사원으로");
    expect(withRo("프리랜서")).toBe("프리랜서로");
    expect(withRo("심장 질환")).toBe("심장 질환으로");
    expect(withRo("사고")).toBe("사고로");
  });
});

describe("속도와 다양성", () => {
  it("질문은 한 번에 하나, 질문끼리는 최소 minGap년 간격 (파산만 예외)", () => {
    const { minGap } = gameData.lottery.pacing;
    let total = 0;
    let years = 0;
    for (let i = 0; i < 40; i++) {
      let s = afterWin(`P${i}`, i % 6, 0);
      const ages: number[] = [];
      while (s.alive) {
        s = stepYear(s, gameData).state;
        expect(s.pendingChoices.length).toBeLessThanOrEqual(1);
        while (s.pendingChoices.length) {
          const id = s.pendingChoices[0];
          const ev = gameData.events.find((e) => e.id === id)!;
          if (!ev.urgent && !ev.inline) ages.push(s.age);
          s = applyChoice(s, id, availableChoices(s, ev)[0], gameData).state;
        }
      }
      for (let k = 1; k < ages.length; k++) expect(ages[k] - ages[k - 1]).toBeGreaterThanOrEqual(minGap);
      total += ages.length;
      years += s.age - SETUP.age;
    }
    // 2~4년마다 하나 → 대략 3년에 하나
    expect(years / total).toBeGreaterThan(2);
    expect(years / total).toBeLessThan(4.5);
  });

  it("판마다 만나는 이벤트가 꽤 다르다", () => {
    const seen = new Map<string, number>();
    const n = 60;
    for (let i = 0; i < n; i++) {
      const s = simulateWholeLife(`V${i}`, SETUP, gameData, i % 3);
      for (const id of new Set(s.happened)) seen.set(id, (seen.get(id) ?? 0) + 1);
    }
    // 해마다 반복되는 알림이나 누구에게나 오는 일(부모님과의 이별)은 빼고, 한 번뿐인 선택 이벤트만 본다
    const random = gameData.events.filter((e) => e.type !== "pause" && !e.manual && !e.repeatable && e.choices?.length);
    const tooCommon = random.filter((e) => (seen.get(e.id) ?? 0) / n > 0.6).map((e) => e.id);
    expect(tooCommon).toEqual([]);
  });

  it("같은 선택이라도 결과 글이 여러 가지로 나온다", () => {
    const texts = new Set<string>();
    for (let i = 0; i < 30; i++) {
      const s = { ...createLife(`R${i}`, SETUP, gameData).state, pendingChoices: ["win_job"] };
      const r = applyChoice(s, "win_job", 1, gameData);
      texts.add(r.outcome.text);
    }
    expect(texts.size).toBeGreaterThan(1);
  });
});

describe("플레이어 행동", () => {
  it("행동은 해마다 한 번씩, 시간은 흐르지 않는다", () => {
    let s = afterWin("ACT", 4, 0);
    const age = s.age;
    const r = applyAction(s, "ticket", gameData);
    expect(r.state.age).toBe(age);
    expect(r.outcome.text.length).toBeGreaterThan(0);
    const ticket = gameData.actions.find((a) => a.id === "ticket")!;
    expect(canAct(r.state, ticket)).toBe(false);
    expect(() => applyAction(r.state, "ticket", gameData)).toThrow();
    s = stepYear(r.state, gameData).state;
    if (s.alive && s.pendingChoices.length === 0) expect(canAct(s, ticket)).toBe(true);
  });

  it("복권갤 글쓰기는 내 글을 피드에 올린다", () => {
    const s = afterWin("POST", 4, 0);
    const r = applyAction(s, "post", gameData);
    expect(r.state.feed[0].nick).toBe("ㅇㅇ(나)");
    expect(r.outcome.post).toBeTruthy();
  });

  it("같은 시드 + 같은 행동 = 같은 결과", () => {
    const a = applyAction(afterWin("SAME", 3, 0), "flex", gameData);
    const b = applyAction(afterWin("SAME", 3, 0), "flex", gameData);
    expect(a.state).toEqual(b.state);
  });
});

describe("밸런스 (docs/BALANCE.md는 npm run balance)", () => {
  it("무난한 선택도 30%쯤은 당첨금을 못 지키고, 위험할수록 더 못 지킨다", () => {
    const rows = Object.fromEntries(measureBalance(gameData, 150, undefined, ["theme_stocks:1", "theme_safe:0", "win_strategy:5", "theme_stocks:0", "theme_flex:2"]).map((r) => [r.key, r.grew]));
    for (const k of ["theme_stocks:1", "theme_safe:0", "win_strategy:5"]) {
      expect(rows[k]).toBeGreaterThan(0.55);
      expect(rows[k]).toBeLessThan(0.82);
    }
    expect(rows["theme_stocks:0"]).toBeLessThan(rows["theme_stocks:1"]);
    expect(rows["theme_flex:2"]).toBeLessThan(rows["theme_stocks:0"]);
  }, 30000);

  it("투자 비중이 크면 악재 운, 플렉스를 고르면 호재 운", () => {
    const s = createLife("LUCK", SETUP, gameData).state;
    expect(luckOf(s, gameData)).toMatchObject({ good: 1, bad: 1 });
    const invested = applyChoice(s, "win_strategy", 4, gameData);
    const inv = applyChoice(invested.state, invested.followUps[0].id, 0, gameData).state;
    expect(luckOf(inv, gameData).bad).toBeGreaterThan(1);
    const flex = applyChoice(s, "win_strategy", 2, gameData).state;
    expect(luckOf(flex, gameData).good).toBeGreaterThan(1);
  });

  it("물가가 오르면 생활비도 오른다", () => {
    let s = afterWin("INF", 4, 0);
    for (let i = 0; i < 10 && s.alive; i++) {
      s = stepYear(s, gameData).state;
      while (s.pendingChoices.length) {
        const ev = gameData.events.find((e) => e.id === s.pendingChoices[0])!;
        s = applyChoice(s, ev.id, availableChoices(s, ev)[0], gameData).state;
      }
    }
    expect(s.priceLevel).toBeGreaterThan(1.15);
  });
});

