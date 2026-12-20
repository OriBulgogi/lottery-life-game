// 다음에 나올 수 있는 애니메이션을 미리 불러온다.
// 컷신 직전에 파일을 받으면 끊겨 보이기 때문.

import { eligibleEvents } from "../engine/eventPicker";
import type { EventDef, LifeState } from "../engine/types";
import { getAnimation } from "./animations";

const cache = new Map<string, Promise<unknown>>();

export function preloadAnimation(key: string | undefined): Promise<unknown> {
  const preset = getAnimation(key);
  if (!preset.src) return Promise.resolve(); // 내장 연출은 받을 파일이 없다
  let p = cache.get(preset.src);
  if (!p) {
    p = fetch(preset.src).then((r) => r.arrayBuffer()).catch(() => cache.delete(preset.src!));
    cache.set(preset.src, p);
  }
  return p;
}

/** 내년에 일어날 수 있는 이벤트들의 애니메이션을 미리 받는다 */
export function preloadUpcoming(state: LifeState, events: EventDef[]): void {
  for (const e of eligibleEvents(state, events, state.age + 1)) preloadAnimation(e.animation);
}
