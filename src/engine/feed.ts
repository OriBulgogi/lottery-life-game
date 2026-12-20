// 커뮤니티(복권 갤러리) 글: 조건이 맞는 글 중 해마다 몇 개를 골라 피드에 올린다.

import { meetsCondition } from "./eventPicker";
import { Rng } from "./random";
import type { FeedPost, LifeState, PostDef } from "./types";

export function fill(text: string, s: LifeState): string {
  const eok = Math.round(s.winner.net / 10000);
  return text
    .replaceAll("{job}", s.job.label)
    .replaceAll("{age}", String(s.age))
    .replaceAll("{prize}", `${eok}억`)
    .replaceAll("{years}", String(s.age - s.winner.age))
    .replaceAll("{sex}", s.sex === "M" ? "남자" : "여자");
}

export function pickPosts(state: LifeState, posts: PostDef[], rng: Rng, max: number): FeedPost[] {
  const candidates = posts.filter(
    (p) => (p.repeatable || !state.usedPosts.includes(p.id)) && meetsCondition(state, p.condition),
  );
  const out: FeedPost[] = [];
  for (const p of rng.shuffle(candidates)) {
    if (out.length >= max) break;
    if (!rng.chance(p.probability)) continue;
    if (!p.repeatable) state.usedPosts.push(p.id);
    out.push({
      id: `${p.id}-${state.age}`,
      age: state.age,
      board: p.board ?? "복권 갤러리",
      nick: p.nick,
      title: fill(p.title, state),
      likes: Math.round(3 + rng.next() ** 2 * 900),
      comments: (p.comments ?? []).map((c) => fill(c, state)),
    });
  }
  return out;
}
