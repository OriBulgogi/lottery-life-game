// 인생 엔진: 1년씩 진행하고, 무슨 일이 일어났는지만 EngineEvent로 알린다.
// React·DOM과 무관한 순수 로직. 입력 상태를 바꾸지 않고 새 상태를 돌려준다.
// 돈 단위는 만 원.

import { meetsCondition, pickNarrative, pickQuestion, pickUrgent } from "./eventPicker";
import { fill, pickPosts } from "./feed";
import { withRo } from "./korean";
import { stateNetWorth } from "./metrics";
import { Rng } from "./random";
import {
  ASSET_CLASSES,
  type ActionDef,
  type Luck,
  type LuckRule,
  type Choice,
  type Outcome,
  type ShownEvent,
  type Text,
  type AssetClass,
  type CountryData,
  type Effect,
  type EngineEvent,
  type EventDef,
  type FeedPost,
  type Job,
  type LifeState,
  type LotteryRules,
  type MarketMove,
  type PostDef,
  type SetupChoice,
  type ThemeDef,
  type ThemeOption,
  type WealthTier,
  type WinInfo,
} from "./types";

export interface GameData {
  country: CountryData;
  events: EventDef[];
  posts: PostDef[];
  actions: ActionDef[];
  themes: ThemeDef[];
  lottery: LotteryRules;
  jobs: Job[];
  wealth: WealthTier[];
}

export interface StepResult {
  state: LifeState;
  events: EngineEvent[];
}

export const CASH_RATE = 0.01; // 입출금 통장 이자
export const DEBT_RATE = 0.06;
/** 현금이 모자랄 때 파는 순서 */
const SELL_ORDER: AssetClass[] = ["safe", "stocks", "realEstate", "business", "flex"];
const BIG_MOVE = 0.2; // 이보다 크게 움직이면 지나가는 알림

const clampStat = (v: number) => Math.max(0, Math.min(100, Math.round(v * 10) / 10));
const won = (v: number) => Math.round(v);

function clone(s: LifeState): LifeState {
  return {
    ...s,
    stats: { ...s.stats },
    wallet: { ...s.wallet },
    holdings: s.holdings.map((h) => ({ ...h, history: [...h.history] })),
    themes: { ...s.themes },
    flags: [...s.flags],
    happened: [...s.happened],
    usedPosts: [...s.usedPosts],
    feed: [...s.feed],
    log: [...s.log],
    pendingChoices: [...s.pendingChoices],
    actionsUsed: [...s.actionsUsed],
    scheduled: [...s.scheduled],
    history: [...s.history],
  };
}

/** 평균 0, 표준편차 약 1인 난수 (균등분포 3개 합) */
function normal(rng: Rng): number {
  return (rng.next() + rng.next() + rng.next() - 1.5) * 2;
}

/** 여러 버전의 글 중 하나를 고르고 {job} 같은 칸을 채운다 */
export function pickText(t: Text, state: LifeState, rng?: Rng): string {
  const s = Array.isArray(t) ? t[rng ? rng.int(0, t.length - 1) : 0] : t;
  return fill(s, state);
}

function showEvent(ev: EventDef, state: LifeState, rng?: Rng): ShownEvent {
  return { ...ev, text: pickText(ev.text, state, rng) };
}

/** 지금 고를 수 있는 선택지 번호 (조건 없는 선택지는 항상) */
export function availableChoices(state: LifeState, ev: { choices?: Choice[] }): number[] {
  return (ev.choices ?? []).flatMap((c, i) => (meetsCondition(state, c.condition) ? [i] : []));
}

/** 로또 1등 세금: 3억 이하 22%, 초과분 33% */
export function netPrize(gross: number): number {
  const base = Math.min(gross, 30000);
  return won(gross - base * 0.22 - Math.max(0, gross - 30000) * 0.33);
}

export function themeOption(data: GameData, cls: AssetClass, optionId?: string): ThemeOption {
  const def = data.themes.find((t) => t.cls === cls);
  if (!def) throw new Error(`테마 없음: ${cls}`);
  const id = optionId ?? def.defaultOption;
  const opt = def.options.find((o) => o.id === id);
  if (!opt) throw new Error(`테마 선택지 없음: ${cls}/${id}`);
  return opt;
}

function investInto(state: LifeState, cls: AssetClass, amount: number, data: GameData): void {
  if (amount <= 0) return;
  const opt = themeOption(data, cls, state.themes[cls]);
  const total = opt.items.reduce((s, i) => s + i.weight, 0);
  for (const item of opt.items) {
    const amt = (amount * item.weight) / total;
    let h = state.holdings.find((x) => x.id === item.id);
    if (!h) {
      h = {
        id: item.id, cls, name: item.name, emoji: item.emoji,
        value: 0, cost: 0, prevValue: 0, mean: item.mean, sd: item.sd, yield: item.yield,
        lastReturn: 0, lastIncome: 0, history: [1],
      };
      state.holdings.push(h);
    }
    h.value += amt;
    h.cost += amt;
    h.prevValue += amt;
  }
  state.wallet.cash -= amount;
}

function sellFrom(state: LifeState, cls: AssetClass, ratio: number): number {
  const r = Math.min(1, Math.max(0, ratio));
  let got = 0;
  for (const h of state.holdings) {
    if (h.cls !== cls) continue;
    const amt = h.value * r;
    h.value -= amt;
    h.cost *= 1 - r;
    h.prevValue *= 1 - r;
    got += amt;
  }
  state.holdings = state.holdings.filter((h) => h.cost > 0.5 || h.value > 0.5);
  state.wallet.cash += got;
  return got;
}

function classTotal(state: LifeState, cls: AssetClass): number {
  return state.holdings.reduce((s, h) => (h.cls === cls ? s + h.value : s), 0);
}

/** 현금이 모자라면 자산을 팔고, 그래도 모자라면 빚. 현금이 남으면 빚부터 갚는다. */
function settle(state: LifeState): void {
  const w = state.wallet;
  for (const cls of SELL_ORDER) {
    if (w.cash >= 0) break;
    const have = classTotal(state, cls);
    if (have <= 0) continue;
    sellFrom(state, cls, Math.min(1, -w.cash / have));
  }
  if (w.cash < 0) {
    w.debt += -w.cash;
    w.cash = 0;
  }
  if (w.cash > 0 && w.debt > 0) {
    const pay = Math.min(w.cash, w.debt);
    w.cash -= pay;
    w.debt -= pay;
  }
  w.cash = won(w.cash);
  w.debt = won(w.debt);
  for (const h of state.holdings) {
    h.value = won(h.value);
    h.cost = won(h.cost);
  }
  state.peakNetWorth = Math.max(state.peakNetWorth, stateNetWorth(state));
}

export function applyEffect(state: LifeState, effect: Effect | undefined, data: GameData, rng?: Rng): void {
  if (!effect) return;
  const w = state.wallet;
  if (effect.health) state.stats.health = clampStat(state.stats.health + effect.health);
  if (effect.happiness) state.stats.happiness = clampStat(state.stats.happiness + effect.happiness);
  if (effect.relations) state.stats.relations = clampStat(state.stats.relations + effect.relations);
  if (effect.theme) Object.assign(state.themes, effect.theme);
  if (effect.change) {
    for (const h of state.holdings) {
      const x = effect.change[h.cls];
      if (x) h.value = Math.max(0, h.value * (1 + x));
    }
  }
  if (effect.sell) for (const cls of ASSET_CLASSES) if (effect.sell[cls]) sellFrom(state, cls, effect.sell[cls]!);
  if (effect.cashPct) w.cash += Math.max(0, w.cash) * effect.cashPct;
  if (effect.cash) w.cash += effect.cash;
  if (effect.cashRand) {
    const [lo, hi] = effect.cashRand;
    w.cash += rng ? rng.int(Math.min(lo, hi), Math.max(lo, hi)) : (lo + hi) / 2;
  }
  if (effect.invest) {
    const pool = Math.max(0, w.cash);
    for (const cls of ASSET_CLASSES) {
      const r = effect.invest[cls];
      if (r) investInto(state, cls, pool * Math.min(1, r), data);
    }
  }
  if (effect.lifestyle) state.lifestyle = Math.max(0, state.lifestyle + effect.lifestyle);
  if (effect.followers) state.followers = Math.max(0, Math.round(state.followers + effect.followers));
  if (effect.job === "quit") state.employed = false;
  if (effect.job === "resume") state.employed = true;
  for (const f of effect.addFlags ?? []) if (!state.flags.includes(f)) state.flags.push(f);
  if (effect.removeFlags) state.flags = state.flags.filter((f) => !effect.removeFlags!.includes(f));
  settle(state);
}

export function annualDeathProbability(country: CountryData, age: number, health: number): number {
  let q = country.mortality[0].q;
  for (const band of country.mortality) if (age >= band.fromAge) q = band.q;
  const mult = health < 20 ? 3 : health < 40 ? 1.8 : health < 60 ? 1.2 : health < 80 ? 1 : 0.85;
  return Math.min(1, q * mult);
}

function pickCause(country: CountryData, age: number, rng: Rng): string {
  const pool = country.deathCauses.filter((c) => age >= (c.minAge ?? 0) && age <= (c.maxAge ?? 200));
  return rng.weighted(pool.map((c) => ({ value: c.cause, weight: c.weight })));
}

/** 1년치 시장: 보유 항목마다 가치가 움직이고 현금 수익(월세, 배당, 이자)이 들어온다 */
function yearlyMarket(state: LifeState, rng: Rng): MarketMove[] {
  const moves: MarketMove[] = [];
  // 작년에 0이 된 항목(상장폐지, 폐업)은 이제 목록에서 뺀다
  state.holdings = state.holdings.filter((h) => h.value > 0 || h.prevValue > 0);
  for (const h of state.holdings) {
    const before = h.value;
    h.prevValue = before;
    if (before <= 0) {
      h.lastReturn = 0;
      h.lastIncome = 0;
      continue;
    }
    const r = h.mean + h.sd * normal(rng);
    h.value = Math.max(0, before * (1 + r));
    const wiped = h.value < before * 0.02 && h.sd > 0;
    if (wiped) h.value = 0;
    h.lastReturn = h.value / before - 1;
    h.lastIncome = won(before * h.yield);
    state.wallet.cash += h.lastIncome;
    h.history.push(h.cost > 0 ? h.value / h.cost : 1);
    if (h.history.length > 20) h.history.shift();
    if (wiped || Math.abs(h.lastReturn) >= BIG_MOVE) {
      moves.push({ id: h.id, name: h.name, emoji: h.emoji, cls: h.cls, ret: h.lastReturn, wiped });
    }
  }
  return moves;
}

/** 지금 적용되는 운 (lottery.json luck 규칙 중 조건이 맞는 것들의 곱) */
export function luckOf(state: LifeState, data: GameData): Luck & { rules: LuckRule[] } {
  const rules = data.lottery.luck.filter((r) => meetsCondition(state, r.condition));
  return {
    good: rules.reduce((a, r) => a * (r.good ?? 1), 1),
    bad: rules.reduce((a, r) => a * (r.bad ?? 1), 1),
    rules,
  };
}

function yearlyMoney(state: LifeState, data: GameData): void {
  const w = state.wallet;
  const { job } = state;
  const { inflation, richLivingCost } = data.lottery.economy;
  state.priceLevel *= 1 + inflation;
  const p = state.priceLevel;
  if (state.employed && state.age >= job.retireAge) {
    state.employed = false;
    if (!state.flags.includes("retired")) state.flags.push("retired");
  }
  const income = (state.employed ? job.income : state.age >= 65 ? job.pension : 0) * p;
  const interest = Math.max(0, w.cash) * CASH_RATE;
  w.debt *= 1 + DEBT_RATE;
  w.cash += income + interest - (job.livingCost * richLivingCost + state.lifestyle) * p;
  settle(state);
}

function yearlyMood(state: LifeState): void {
  const { stats, age, wallet } = state;
  if (age >= 40) stats.health = clampStat(stats.health - (0.3 + (age - 40) * 0.04));
  if (state.lifestyle > 5000) stats.health = clampStat(stats.health - 0.4);
  if (state.flags.includes("health_care")) stats.health = clampStat(stats.health + 0.4);
  // 쾌락 적응: 큰 기쁨도 큰 슬픔도 원래 수준으로 돌아온다
  const baseline =
    52 + (stats.relations - 50) * 0.25 - (wallet.debt > 0 ? 8 : 0) + Math.min(state.lifestyle / 1500, 5);
  stats.happiness = clampStat(stats.happiness + (baseline - stats.happiness) * 0.1);
  stats.relations = clampStat(stats.relations + (50 - stats.relations) * 0.03);
  // 팔로워: 플렉스할수록 늘고, 가만히 있으면 빠진다
  const gain = state.lifestyle * (state.flags.includes("flex:influencer") ? 8 : 1.5);
  state.followers = Math.max(0, Math.round(state.followers * 0.85 + gain));
}

function addPosts(state: LifeState, data: GameData, rng: Rng, events: EngineEvent[], max: number): void {
  for (const post of pickPosts(state, data.posts, rng, max)) {
    state.feed.unshift(post);
    events.push({ kind: "post", post });
  }
  if (state.feed.length > 40) state.feed.length = 40;
}

/** 조건이 맞는 이벤트를 상태에 반영하고 EngineEvent로 알린다 */
function runEvents(state: LifeState, evs: EventDef[], data: GameData, events: EngineEvent[], rng: Rng): void {
  for (const ev of evs) {
    const shown = showEvent(ev, state, rng);
    state.happened.push(ev.id);
    applyEffect(state, ev.effect, data, rng);
    if (ev.choices && availableChoices(state, ev).length > 0) {
      state.pendingChoices.push(ev.id);
    } else {
      state.log.push({ age: state.age, title: ev.title, text: shown.text, eventId: ev.id, turning: ev.turning });
    }
    events.push({ kind: ev.type === "pause" ? "pause" : "event", event: shown });
  }
}

function pushMyPost(state: LifeState, post: NonNullable<Outcome["post"]>, rng: Rng): FeedPost {
  const p: FeedPost = {
    id: `me-${state.age}-${state.feed.length}-${rng.int(0, 99999)}`,
    age: state.age,
    board: "복권 갤러리",
    nick: "ㅇㅇ(나)",
    title: fill(post.title, state),
    likes: Math.round(rng.next() ** 3 * 2000),
    comments: (post.comments ?? []).map((c) => fill(c, state)),
  };
  state.feed.unshift(p);
  if (state.feed.length > 40) state.feed.length = 40;
  return p;
}

export interface OutcomeShown {
  text: string;
  tone?: "good" | "bad";
  post?: FeedPost;
}

/** 결과 하나를 적용한다 */
function applyOutcome(state: LifeState, o: Outcome, data: GameData, rng: Rng): OutcomeShown {
  applyEffect(state, o.effect, data, rng);
  const text = pickText(o.result, state, rng);
  const post = o.post ? pushMyPost(state, o.post, rng) : undefined;
  return { text, tone: o.tone, post };
}

function pickOutcome(outcomes: Outcome[], rng: Rng, luck: Luck = { good: 1, bad: 1 }): Outcome {
  const mult = (o: Outcome) => (o.tone === "good" ? luck.good : o.tone === "bad" ? luck.bad : 1);
  return rng.weighted(outcomes.map((o) => ({ value: o, weight: (o.weight ?? 1) * mult(o) })));
}

/** 시작: 복권을 사자마자 1등. 당첨 직후 질문들이 바로 이어진다. */
export function createLife(seed: string, setup: SetupChoice, data: GameData): StepResult {
  const rng = Rng.fromSeed(seed);
  const job = data.jobs.find((j) => j.id === setup.jobId);
  const tier = data.wealth.find((t) => t.id === setup.wealthId);
  if (!job || !tier) throw new Error(`잘못된 설정: ${setup.jobId}/${setup.wealthId}`);
  const sex = rng.chance(0.5) ? "M" : "F";
  const vary = () => 0.8 + rng.next() * 0.4;
  const age = setup.age;
  const retired = age >= job.retireAge;

  const { grossMin, grossMax } = data.lottery;
  const gross = Math.round((grossMin + rng.next() * (grossMax - grossMin)) / 100) * 100;
  const numbers = rng.shuffle(Array.from({ length: 45 }, (_, i) => i + 1)).slice(0, 6);
  const winner: WinInfo = { age, gross, net: netPrize(gross), numbers };

  const state: LifeState = {
    seed,
    rngState: 0,
    sex,
    startAge: age,
    wealthId: tier.id,
    age,
    alive: true,
    stats: { health: clampStat(88 - Math.max(0, age - 25) * 0.45), happiness: 85, relations: 55 },
    wallet: { cash: won(tier.cash * vary()) + winner.net, debt: won(tier.debt * vary()) },
    holdings: [],
    themes: {},
    job,
    employed: !retired,
    lifestyle: 0,
    followers: Math.round(80 + rng.next() * 300),
    flags: retired ? ["retired"] : [],
    happened: [],
    usedPosts: [],
    feed: [],
    log: [
      { age, title: "시작", text: `${age}세 ${sex === "M" ? "남자" : "여자"}, ${job.label}. ${tier.desc} 퇴근길에 복권을 한 장 샀다.` },
      { age, title: "1등 당첨", text: `로또 1등에 당첨됐다! 세후 ${formatWon(winner.net)}.`, tone: "big", turning: true },
    ],
    pendingChoices: [],
    priceLevel: 1,
    nextQuestionAge: age,
    scheduled: [],
    actionsUsed: [],
    winner,
    peakNetWorth: 0,
    lastYearNetWorth: 0,
    history: [],
  };
  settle(state);
  state.lastYearNetWorth = stateNetWorth(state);
  state.history.push({ age, netWorth: state.lastYearNetWorth, happiness: state.stats.happiness });

  const events: EngineEvent[] = [{ kind: "start", state }, { kind: "lottery", win: winner }];
  // 시작하자마자 첫 질문 하나 (당첨금을 어떻게 쓸까)
  const first = pickQuestion(state, data.events, rng);
  if (first) {
    runEvents(state, [first], data, events, rng);
    scheduleNext(state, data, rng);
  }
  addPosts(state, data, rng, events, 2);
  state.rngState = rng.getState();
  return { state, events };
}

/** 1년을 흘려보낸다. 선택을 기다리는 중이면 호출하면 안 된다. */
export function stepYear(prev: LifeState, data: GameData): StepResult {
  if (!prev.alive) return { state: prev, events: [] };
  if (prev.pendingChoices.length > 0) throw new Error("선택을 기다리는 중에는 시간이 흐르지 않습니다");

  const state = clone(prev);
  const rng = new Rng(state.rngState);
  const events: EngineEvent[] = [];
  state.lastYearNetWorth = stateNetWorth(state);
  state.age += 1;
  state.actionsUsed = [];
  events.push({ kind: "year", age: state.age });

  // 1) 죽음 판정: 방금 살아낸 1년(age-1세)의 사망확률과 건강 기준
  if (rng.chance(annualDeathProbability(data.country, state.age - 1, state.stats.health))) {
    const cause = pickCause(data.country, state.age, rng);
    state.alive = false;
    state.causeOfDeath = cause;
    state.log.push({ age: state.age, title: "죽음", text: `${state.age}세, ${withRo(cause)} 세상을 떠났다.`, tone: "bad" });
    state.rngState = rng.getState();
    events.push({ kind: "death", age: state.age, cause });
    return { state, events };
  }

  // 2) 시장, 돈, 기분
  const moves = yearlyMarket(state, rng);
  if (moves.length) events.push({ kind: "market", moves });
  for (const m of moves) {
    if (m.wiped) {
      state.log.push({
        age: state.age,
        title: m.cls === "stocks" ? "상장폐지" : m.cls === "business" ? "폐업" : "증발",
        text: `${m.emoji} ${m.name}의 가치가 0이 됐다.`,
        tone: "bad",
      });
    }
  }
  yearlyMoney(state, data);
  yearlyMood(state);

  // 3) 이벤트, 커뮤니티
  // 질문은 한 해에 최대 하나. 질문 차례(nextQuestionAge)가 됐을 때만, 이어지는 이벤트가 먼저.
  const luck = luckOf(state, data);
  let question = pickUrgent(state, data.events);
  if (!question && state.age >= state.nextQuestionAge) {
    const id = state.scheduled.shift();
    question = id ? data.events.find((e) => e.id === id) : pickQuestion(state, data.events, rng, luck);
  }
  const narrative = pickNarrative(state, data.events, rng, luck);
  runEvents(state, [question, narrative].filter((e): e is EventDef => !!e), data, events, rng);
  if (question) scheduleNext(state, data, rng);
  addPosts(state, data, rng, events, 2);

  state.history.push({ age: state.age, netWorth: stateNetWorth(state), happiness: state.stats.happiness });
  state.rngState = rng.getState();
  return { state, events };
}

export interface ChoiceResult {
  state: LifeState;
  /** 고른 결과 (화면에 잠깐 보여줌) */
  outcome: OutcomeShown;
  /** 선택 때문에 바로 이어지는 이벤트들 */
  followUps: ShownEvent[];
}

/** 선택지를 고른다. 확률 결과(gamble)도 시드 랜덤을 쓰므로 같은 시드 + 같은 선택 = 같은 인생. */
export function applyChoice(prev: LifeState, eventId: string, choiceIndex: number, data: GameData): ChoiceResult {
  const ev = data.events.find((e) => e.id === eventId);
  if (!ev || !ev.choices) throw new Error(`선택지가 없는 이벤트: ${eventId}`);
  if (!prev.pendingChoices.includes(eventId)) throw new Error(`기다리는 선택이 아님: ${eventId}`);
  const choice = ev.choices[choiceIndex];
  if (!choice) throw new Error(`없는 선택지: ${eventId}[${choiceIndex}]`);
  if (!meetsCondition(prev, choice.condition)) throw new Error(`지금은 고를 수 없는 선택지: ${eventId}[${choiceIndex}]`);

  const state = clone(prev);
  const rng = new Rng(state.rngState);
  applyEffect(state, choice.effect, data, rng);
  let shown: OutcomeShown = { text: choice.result ? pickText(choice.result, state, rng) : choice.label };
  let next = choice.next;
  const luck = luckOf(prev, data);
  if (choice.gamble) {
    // 운: 성공 확률 × good, 실패 확률 × bad (둘 다 5~95% 안에서)
    let chance = choice.gamble.chance;
    if (luck.good !== 1) chance = Math.min(0.95, chance * luck.good);
    if (luck.bad !== 1) chance = Math.max(0.05, 1 - Math.min(0.95, (1 - chance) * luck.bad));
    const ok = rng.chance(chance);
    const o = ok ? choice.gamble.success : choice.gamble.fail;
    shown = applyOutcome(state, o, data, rng);
    shown.tone = o.tone ?? (ok ? "good" : "bad");
    next = o.next ?? next;
  } else if (choice.outcomes?.length) {
    const o = pickOutcome(choice.outcomes, rng, luck);
    shown = applyOutcome(state, o, data, rng);
    next = o.next ?? next;
  }
  state.pendingChoices = state.pendingChoices.filter((id) => id !== eventId);
  state.log.push({ age: state.age, title: ev.title, text: shown.text, eventId, tone: shown.tone, turning: ev.turning || ev.type === "pause" });

  const followUps: ShownEvent[] = [];
  const nextDef = next ? data.events.find((e) => e.id === next) : undefined;
  if (next && !nextDef) throw new Error(`없는 다음 이벤트: ${next}`);
  if (nextDef && !nextDef.inline) {
    // 이어지는 사건은 바로 연달아 묻지 않고 다음 질문 차례에 나온다
    state.scheduled.push(nextDef.id);
  } else if (nextDef) {
    const nextEv = nextDef;
    const nextShown = showEvent(nextEv, state, rng);
    state.happened.push(nextEv.id);
    applyEffect(state, nextEv.effect, data, rng);
    if (availableChoices(state, nextEv).length) state.pendingChoices.unshift(nextEv.id);
    else state.log.push({ age: state.age, title: nextEv.title, text: nextShown.text, eventId: nextEv.id, turning: nextEv.turning });
    followUps.push(nextShown);
  }
  touchHistory(state);
  state.rngState = rng.getState();
  return { state, outcome: shown, followUps };
}

/** 다음 질문은 minGap~maxGap년 뒤 */
function scheduleNext(state: LifeState, data: GameData, rng: Rng): void {
  const { minGap, maxGap } = data.lottery.pacing;
  state.nextQuestionAge = state.age + rng.int(minGap, maxGap);
}

function touchHistory(state: LifeState): void {
  if (state.history.length) {
    state.history[state.history.length - 1] = { age: state.age, netWorth: stateNetWorth(state), happiness: state.stats.happiness };
  }
}

/** 지금 할 수 있는 행동인지 (올해 아직 안 했고 조건이 맞는지) */
export function canAct(state: LifeState, action: ActionDef): boolean {
  // 질문을 잠시 내려 두고도 할 수 있다 (시간은 멈춘 채)
  return state.alive && !state.actionsUsed.includes(action.id) && meetsCondition(state, action.condition);
}

export interface ActionResult {
  state: LifeState;
  outcome: OutcomeShown;
}

/** 플레이어 행동 (복권 한 장, 추가 매수, 소소한 플렉스 등). 시간은 흐르지 않는다. */
export function applyAction(prev: LifeState, actionId: string, data: GameData): ActionResult {
  const action = data.actions.find((a) => a.id === actionId);
  if (!action) throw new Error(`없는 행동: ${actionId}`);
  if (!canAct(prev, action)) throw new Error(`지금은 할 수 없는 행동: ${actionId}`);
  const state = clone(prev);
  const rng = new Rng(state.rngState);
  state.actionsUsed.push(action.id);
  const outcome = applyOutcome(state, pickOutcome(action.outcomes, rng, luckOf(prev, data)), data, rng);
  state.log.push({ age: state.age, title: `${action.emoji} ${action.label}`, text: outcome.text, tone: outcome.tone });
  touchHistory(state);
  state.rngState = rng.getState();
  return { state, outcome };
}

/** 만 원 단위 → "12억 3,400만 원" */
export function formatWon(man: number): string {
  const sign = man < 0 ? "-" : "";
  const v = Math.abs(Math.round(man));
  const eok = Math.floor(v / 10000);
  const rest = v % 10000;
  if (eok === 0) return `${sign}${rest.toLocaleString("ko-KR")}만 원`;
  if (rest === 0) return `${sign}${eok.toLocaleString("ko-KR")}억 원`;
  return `${sign}${eok.toLocaleString("ko-KR")}억 ${rest.toLocaleString("ko-KR")}만 원`;
}

/** 짧은 금액: "12.3억", "4,500만" */
export function formatWonShort(man: number): string {
  const sign = man < 0 ? "-" : "";
  const v = Math.abs(man);
  if (v >= 10000) return `${sign}${(v / 10000).toFixed(v >= 1000000 ? 0 : 1)}억`;
  return `${sign}${Math.round(v).toLocaleString("ko-KR")}만`;
}

/** 테스트·밸런싱용: 사람 대신 항상 같은 번호의 선택지를 고르며 끝까지 산다 */
export function simulateWholeLife(seed: string, setup: SetupChoice, data: GameData, pick = 0): LifeState {
  let state = createLife(seed, setup, data).state;
  while (state.alive) {
    while (state.pendingChoices.length > 0) {
      const id = state.pendingChoices[0];
      const ev = data.events.find((e) => e.id === id)!;
      const avail = availableChoices(state, ev);
      state = applyChoice(state, id, avail[Math.min(pick, avail.length - 1)], data).state;
    }
    state = stepYear(state, data).state;
    if (state.age > 130) throw new Error("끝나지 않는 인생");
  }
  return state;
}
