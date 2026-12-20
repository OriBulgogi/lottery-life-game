// 연출 큐: 엔진이 알린 일을 줄 세워 하나씩 보여준다.
// 큐가 비어 있지 않으면(busy) 인생 타이머는 멈춘다.

import { useSyncExternalStore } from "react";
import type { ShownEvent, WinInfo } from "../engine/types";

export type Beat =
  | { kind: "cutscene"; animation: string; title: string; text: string; age: number }
  | { kind: "lottery"; win: WinInfo }
  | { kind: "choice"; event: ShownEvent }
  | { kind: "pause"; event: ShownEvent }
  | { kind: "death"; age: number; cause: string };

export class CutsceneQueue {
  private items: Beat[] = [];
  private listeners = new Set<() => void>();
  private version = 0;

  enqueue(...beats: Beat[]): void {
    if (beats.length === 0) return;
    this.items.push(...beats);
    this.emit();
  }

  get current(): Beat | undefined {
    return this.items[0];
  }

  get busy(): boolean {
    return this.items.length > 0;
  }

  /** 맨 앞에 끼워 넣는다 (선택 직후 바로 이어지는 이벤트) */
  pushFront(...beats: Beat[]): void {
    if (beats.length === 0) return;
    this.items.unshift(...beats);
    this.emit();
  }

  /** 지금 재생 중인 것을 끝내고 다음으로 */
  done(): void {
    this.items.shift();
    this.emit();
  }

  /** 남은 일반 컷신을 모두 건너뛴다 (당첨 연출·선택지·죽음은 남긴다) */
  skipCutscenes(): void {
    const before = this.items.length;
    this.items = this.items.filter((b) => b.kind !== "cutscene");
    if (this.items.length !== before) this.emit();
  }

  clear(): void {
    this.items = [];
    this.emit();
  }

  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  };

  getVersion = () => this.version;

  private emit() {
    this.version++;
    this.listeners.forEach((l) => l());
  }
}

export function useQueue(queue: CutsceneQueue): Beat | undefined {
  useSyncExternalStore(queue.subscribe, queue.getVersion);
  return queue.current;
}
