// 돈 단위는 전부 "만 원".

export type Sex = "M" | "F";

export interface Stats {
  health: number; // 0~100
  happiness: number; // 0~100
  relations: number; // 0~100 인간관계
}

/** 테크(자산 종류). 각 테크는 여러 개의 보유 항목(Holding)으로 이뤄진다. */
export const ASSET_CLASSES = ["safe", "stocks", "realEstate", "business", "flex"] as const;
export type AssetClass = (typeof ASSET_CLASSES)[number];

/** 테마 선택지 안의 항목 하나 (종목, 건물, 가게, 소장품, 예금 상품) */
export interface ThemeItem {
  id: string;
  name: string;
  emoji: string;
  weight: number; // 이 테마에 넣는 돈 중 비율
  mean: number; // 연 평균 가치 변화율
  sd: number; // 변동성
  yield: number; // 연 현금 수익률 (월세, 배당, 이자, 광고수익). 음수면 돈을 태운다
}

export interface ThemeOption {
  id: string;
  label: string;
  emoji: string;
  desc: string;
  items: ThemeItem[];
}

export interface ThemeDef {
  cls: AssetClass;
  title: string;
  emoji: string;
  defaultOption: string;
  options: ThemeOption[];
}

export interface Holding {
  id: string;
  cls: AssetClass;
  name: string;
  emoji: string;
  value: number; // 평가 금액
  cost: number; // 넣은 돈
  mean: number;
  sd: number;
  yield: number;
  prevValue: number; // 작년 이맘때 평가 금액 (작년 중 추가 투자분 포함)
  lastReturn: number; // 작년 가치 변화율
  lastIncome: number; // 작년 현금 수익
  history: number[]; // 해마다 value/cost (최근 20년)
}

export interface Wallet {
  cash: number;
  debt: number;
}

export interface Job {
  id: string;
  label: string;
  income: number;
  livingCost: number;
  retireAge: number;
  pension: number;
}

/** 조건식에 쓸 수 있는 숫자 지표 */
export const METRICS = [
  "netWorth", "cash", "debt", "lifestyle", "followers",
  "safe", "stocks", "realEstate", "business", "flex",
  "stockReturn", "health", "happiness", "relations", "yearsSinceWin", "age",
  "investedPct", "flexPct",
] as const;
export type Metric = (typeof METRICS)[number];

export type Condition = {
  flags?: string[]; // 모두 있어야 함
  anyFlags?: string[]; // 하나라도 있으면 됨
  notFlags?: string[]; // 하나도 없어야 함
  sex?: Sex;
  employed?: boolean;
} & Partial<Record<Metric, string>>; // 예: "cash": ">=10000"

export type ClassRatios = Partial<Record<AssetClass, number>>;

export interface Effect {
  health?: number;
  happiness?: number;
  relations?: number;
  cash?: number; // 현금 증감 (만 원)
  cashRand?: [number, number]; // 현금 증감을 이 범위에서 무작위로 (만 원)
  cashPct?: number; // 현금의 비율만큼 증감 (-0.2 = 현금 20% 잃음)
  theme?: Partial<Record<AssetClass, string>>; // 테마 고르기 (투자 전에 적용)
  invest?: ClassRatios; // 현금의 비율만큼 그 테크에 넣음
  sell?: ClassRatios; // 보유분의 비율만큼 현금으로
  change?: ClassRatios; // 가치 변동 (+0.3 = 30% 상승)
  lifestyle?: number; // 연 사치비 증감
  followers?: number; // 인스타 팔로워 증감
  job?: "quit" | "resume";
  addFlags?: string[];
  removeFlags?: string[];
}

/** 글 한 줄, 또는 여러 버전 중 하나를 무작위로 ({job} {age} {prize} {years} 치환) */
export type Text = string | string[];

export interface Outcome {
  /** outcomes 안에서의 가중치 (기본 1) */
  weight?: number;
  effect?: Effect;
  result: Text;
  tone?: "good" | "bad";
  next?: string; // 바로 이어지는 이벤트 id
  /** 복권갤에 내 글이 올라간다 */
  post?: { title: string; comments?: string[] };
}

export interface Choice {
  label: string;
  /** 이 조건이 맞을 때만 보이는 선택지 */
  condition?: Condition;
  effect?: Effect;
  result?: Text;
  next?: string; // 바로 이어지는 이벤트 id
  /** 여러 결과 중 가중치로 하나 (gamble보다 뒤) */
  outcomes?: Outcome[];
  /** 확률 결과: chance 확률로 success, 아니면 fail */
  gamble?: { chance: number; success: Outcome; fail: Outcome };
}

export interface EventDef {
  id: string;
  /** pause: 조건이 맞으면 반드시 나오는 멈춤 질문 */
  type?: "event" | "pause";
  /** 악재/호재: lottery.json luck 규칙의 배수를 받는다 */
  omen?: "good" | "bad";
  /** toast: 화면을 가리지 않고 지나가는 알림으로 보여준다 (선택지가 있으면 아래 시트) */
  display?: "cutscene" | "toast";
  /** next로만 불려 나오는 이벤트 (저절로 일어나지 않음) */
  manual?: boolean;
  /** 인생의 변곡점으로 표시 */
  turning?: boolean;
  /** next로 불렸을 때 다음 질문 차례를 기다리지 않고 같은 팝업에서 바로 이어진다 (예: 투자 테마 고르기) */
  inline?: boolean;
  /** 질문 간격을 무시하고 바로 나온다 (예: 파산) */
  urgent?: boolean;
  minAge?: number;
  maxAge?: number;
  probability?: number;
  condition?: Condition;
  animation?: string;
  title: string;
  text: Text;
  effect?: Effect;
  choices?: Choice[];
  repeatable?: boolean;
}

/** 화면에 보여줄 이벤트: 글 버전이 하나로 정해진 것 */
export type ShownEvent = Omit<EventDef, "text"> & { text: string };

/** 플레이어가 아무 때나 할 수 있는 행동 (해마다 각각 한 번) */
export interface ActionDef {
  id: string;
  emoji: string;
  label: string;
  desc: string;
  condition?: Condition;
  outcomes: Outcome[];
}

export interface Pacing {
  /** 질문과 질문 사이 간격 (년). 이 범위에서 무작위로 */
  minGap: number;
  maxGap: number;
}

export interface PostDef {
  id: string;
  condition?: Condition;
  probability: number;
  repeatable?: boolean;
  board?: string;
  nick: string;
  title: string;
  comments?: string[];
}

export interface FeedPost {
  id: string;
  age: number;
  board: string;
  nick: string;
  title: string;
  likes: number;
  comments: string[];
}

export interface CountryData {
  code: string;
  name: string;
  mortality: { fromAge: number; q: number }[];
  deathCauses: { cause: string; weight: number; minAge?: number; maxAge?: number }[];
}

export interface Economy {
  /** 해마다 물가 상승률. 생활비·사치비·월급·연금이 같이 오른다 (자산 수익률은 그대로) */
  inflation: number;
  /** 당첨 뒤 생활비 배수 (집·차·경조사·밥값이 다 오른다) */
  richLivingCost: number;
}

/** 조건이 맞으면 악재(omen: bad)·호재(omen: good) 이벤트와 결과가 더 잘 나온다 */
export interface LuckRule {
  id: string;
  label: string;
  condition: Condition;
  /** 호재 이벤트 확률, 좋은 결과 가중치, 성공 확률 배수 */
  good?: number;
  /** 악재 이벤트 확률, 나쁜 결과 가중치, 실패 확률 배수 */
  bad?: number;
}

export interface Luck {
  good: number;
  bad: number;
}

export interface LotteryRules {
  grossMin: number;
  grossMax: number;
  pacing: Pacing;
  economy: Economy;
  luck: LuckRule[];
}

export interface SetupChoice {
  age: number;
  jobId: string;
  wealthId: string;
}

export interface WealthTier {
  id: string;
  label: string;
  desc: string;
  cash: number;
  debt: number;
}

export interface LogEntry {
  age: number;
  title: string;
  text: string;
  eventId?: string;
  tone?: "good" | "bad" | "big";
  turning?: boolean;
}

export interface WinInfo {
  age: number;
  gross: number;
  net: number;
  numbers: number[]; // 추첨 순서대로
}

export interface YearPoint {
  age: number;
  netWorth: number;
  happiness: number;
}

export interface LifeState {
  seed: string;
  rngState: number;
  sex: Sex;
  startAge: number;
  wealthId: string;
  age: number;
  alive: boolean;
  stats: Stats;
  wallet: Wallet;
  holdings: Holding[];
  themes: Partial<Record<AssetClass, string>>;
  job: Job;
  employed: boolean;
  lifestyle: number;
  followers: number;
  flags: string[];
  happened: string[];
  usedPosts: string[];
  feed: FeedPost[];
  log: LogEntry[];
  pendingChoices: string[];
  /** 물가 (당첨 해 = 1) */
  priceLevel: number;
  /** 이 나이가 되면 다음 질문이 나올 수 있다 */
  nextQuestionAge: number;
  /** 다음 질문 차례에 나올 이어지는 이벤트들 (협박 → 유포 등) */
  scheduled: string[];
  /** 올해 이미 한 행동 */
  actionsUsed: string[];
  winner: WinInfo;
  peakNetWorth: number;
  lastYearNetWorth: number;
  history: YearPoint[];
  causeOfDeath?: string;
}

export interface MarketMove {
  id: string;
  name: string;
  emoji: string;
  cls: AssetClass;
  ret: number; // 올해 변화율
  wiped: boolean; // 0이 됨 (상장폐지, 폐업)
}

export type EngineEvent =
  | { kind: "start"; state: LifeState }
  | { kind: "lottery"; win: WinInfo }
  | { kind: "year"; age: number }
  | { kind: "market"; moves: MarketMove[] }
  | { kind: "post"; post: FeedPost }
  | { kind: "event"; event: ShownEvent }
  | { kind: "pause"; event: ShownEvent }
  | { kind: "death"; age: number; cause: string };
