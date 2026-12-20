// 기록은 서버 없이 브라우저(localStorage)에만 남긴다.

import type { SetupChoice } from "../engine/types";

export interface LifeRecord {
  seed: string;
  setup: SetupChoice;
  age: number;
  cause: string;
  prize: number;
  bankrupt: boolean;
  peakNetWorth: number;
  finalNetWorth: number;
  endedAt: string; // ISO
}

const KEY = "lotto-life:records:v2";
// v2: 1배속 1년 = 40초로 바뀌어서 예전 속도 설정은 버린다
const SETTINGS_KEY = "lotto-life:settings:v2";

export function loadRecords(): LifeRecord[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]");
  } catch {
    return [];
  }
}

export function saveRecord(r: LifeRecord): LifeRecord[] {
  const all = [r, ...loadRecords()].slice(0, 50);
  localStorage.setItem(KEY, JSON.stringify(all));
  return all;
}

export interface Settings {
  autoSkipCutscenes: boolean;
  speed: Speed;
}

export const SPEEDS = [1, 2, 4, 8, 16] as const;
export type Speed = (typeof SPEEDS)[number];

export function loadSettings(): Settings {
  try {
    return { autoSkipCutscenes: false, speed: 4, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? "{}") };
  } catch {
    return { autoSkipCutscenes: false, speed: 4 };
  }
}

export function saveSettings(s: Settings): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
}
