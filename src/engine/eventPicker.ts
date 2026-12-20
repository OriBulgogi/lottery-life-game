import { metric } from "./metrics";
import { Rng } from "./random";
import { METRICS, type Condition, type EventDef, type LifeState, type Luck } from "./types";

const NO_LUCK: Luck = { good: 1, bad: 1 };

/** 악재·호재 이벤트에 운 배수를 곱한 확률 */
export function eventOdds(e: EventDef, luck: Luck = NO_LUCK): number {
  const p = e.probability ?? 0;
  return e.omen === "bad" ? p * luck.bad : e.omen === "good" ? p * luck.good : p;
}

export function compare(actual: number, expr: string): boolean {
  const m = expr.trim().match(/^(>=|<=|>|<|=)?\s*(-?\d+(?:\.\d+)?)$/);
  if (!m) throw new Error(`잘못된 조건식: ${expr}`);
  const v = Number(m[2]);
  switch (m[1] ?? "=") {
    case ">=": return actual >= v;
    case "<=": return actual <= v;
    case ">": return actual > v;
    case "<": return actual < v;
    default: return actual === v;
  }
}

export function meetsCondition(state: LifeState, cond: Condition | undefined): boolean {
  if (!cond) return true;
  if (cond.sex && state.sex !== cond.sex) return false;
  if (cond.employed !== undefined && state.employed !== cond.employed) return false;
  if (cond.flags && !cond.flags.every((f) => state.flags.includes(f))) return false;
  if (cond.anyFlags && !cond.anyFlags.some((f) => state.flags.includes(f))) return false;
  if (cond.notFlags && cond.notFlags.some((f) => state.flags.includes(f))) return false;
  for (const m of METRICS) {
    const expr = cond[m];
    if (expr !== undefined && !compare(metric(state, m), expr)) return false;
  }
  return true;
}

/** 이 나이에 일어날 수 있는 이벤트 (확률 굴리기 전) */
export function eligibleEvents(state: LifeState, events: EventDef[], age = state.age): EventDef[] {
  return events.filter(
    (e) =>
      !e.manual &&
      age >= (e.minAge ?? 0) &&
      age <= (e.maxAge ?? 200) &&
      (e.repeatable || !state.happened.includes(e.id)) &&
      meetsCondition(state, e.condition),
  );
}

const isQuestion = (e: EventDef) => (e.choices?.length ?? 0) > 0;

/** 간격을 무시하고 바로 나와야 하는 질문 (파산 등) */
export function pickUrgent(state: LifeState, events: EventDef[]): EventDef | undefined {
  return eligibleEvents(state, events).find((e) => e.urgent && isQuestion(e));
}

/**
 * 질문 차례가 됐을 때 낼 질문 하나.
 * - 정기 질문(type: pause)이 있으면 events.json 순서대로 먼저.
 * - 없으면 조건이 맞는 질문 중 probability를 가중치로 하나 (질문 차례에는 반드시 하나 나온다).
 */
export function pickQuestion(state: LifeState, events: EventDef[], rng: Rng, luck: Luck = NO_LUCK): EventDef | undefined {
  const pool = eligibleEvents(state, events).filter((e) => isQuestion(e) && !e.urgent);
  const pause = pool.find((e) => e.type === "pause");
  if (pause) return pause;
  const random = pool.filter((e) => (e.probability ?? 0) > 0);
  if (random.length === 0) return undefined;
  return rng.weighted(random.map((e) => ({ value: e, weight: eventOdds(e, luck) })));
}

/** 질문 없는 사건 (지나가는 알림): 섞은 뒤 각자 확률을 굴려 처음 걸린 하나 */
export function pickNarrative(state: LifeState, events: EventDef[], rng: Rng, luck: Luck = NO_LUCK): EventDef | undefined {
  const pool = eligibleEvents(state, events).filter((e) => !isQuestion(e));
  for (const e of rng.shuffle(pool)) if (rng.chance(Math.min(1, eventOdds(e, luck)))) return e;
  return undefined;
}
