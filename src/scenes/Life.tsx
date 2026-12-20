import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import { ActionBar } from "../components/ActionBar";
import { QuestionPopup } from "../components/QuestionPopup";
import { YearProgress } from "../components/YearProgress";
import { AssetPanels } from "../components/AssetPanels";
import { CommunityFeed } from "../components/CommunityFeed";
import { Cutscene } from "../components/Cutscene";
import { LifeChart } from "../components/LifeChart";
import { LotteryDraw } from "../components/LotteryDraw";
import { StatBar } from "../components/StatBar";
import { Timeline } from "../components/Timeline";
import { Toasts, type Toast } from "../components/Toasts";
import { WalletPanel } from "../components/WalletPanel";
import { WinnerCard } from "../components/WinnerCard";
import { YearGrid } from "../components/YearGrid";
import { formatWonShort } from "../engine/lifeEngine";
import { gameData } from "../data";
import { CutsceneQueue, useQueue, type Beat } from "../director/cutsceneQueue";
import { preloadUpcoming } from "../director/preload";
import { applyAction, applyChoice, luckOf, availableChoices, createLife, stepYear, type OutcomeShown } from "../engine/lifeEngine";
import type { EngineEvent, LifeState, SetupChoice, ShownEvent } from "../engine/types";
import { SPEEDS, type Settings } from "../storage/records";
import { useWide } from "../hooks/useWide";

interface Props {
  seed: string;
  setup: SetupChoice;
  settings: Settings;
  onSettings: (s: Settings) => void;
  onDeath: (state: LifeState) => void;
}

/** 1배속에서 1년이 흐르는 시간 (4배속 10초, 질문은 2~4년마다 → 4배속 20~40초마다) */
const YEAR_MS = 40000;
const TOAST_MS = 3600;
const RESULT_MS = 5200;

let toastSeq = 0;

/**
 * 이벤트 하나를 연출 비트로.
 * - 큰 변곡점(turning)만 화면 전체 컷신을 쓴다. 나머지는 지나가는 알림.
 * - 멈춤 질문은 전체 화면, 일반 선택지는 아래에 붙는 작은 카드 (인생 화면이 계속 보인다).
 */
function eventBeats(ev: ShownEvent, age: number, skip: boolean, toast: (t: Toast) => void): Beat[] {
  const beats: Beat[] = [];
  const hasChoices = (ev.choices?.length ?? 0) > 0;
  const cinematic = !skip && ev.turning && ev.type !== "pause" && ev.display !== "toast" && ev.animation;
  if (cinematic) {
    beats.push({ kind: "cutscene", animation: ev.animation!, title: ev.title, text: ev.text, age });
  } else if (!hasChoices) {
    const down = ev.effect?.change && Object.values(ev.effect.change)[0]! < 0;
    toast({ id: `ev-${++toastSeq}`, emoji: "📣", title: ev.title, text: ev.text, tone: down ? "down" : "info" });
  }
  if (hasChoices) beats.push(ev.type === "pause" ? { kind: "pause", event: ev } : { kind: "choice", event: ev });
  return beats;
}

export function Life({ seed, setup, settings, onSettings, onDeath }: Props) {
  const queue = useRef(new CutsceneQueue()).current;
  const beat = useQueue(queue);
  const [life, setLife] = useState<LifeState>(() => createLife(seed, setup, gameData).state);
  const lifeRef = useRef(life);
  const [userPaused, setUserPaused] = useState(false);
  const [tab, setTab] = useState<"life" | "feed">("life");
  const [seenPosts, setSeenPosts] = useState(0);
  const [toasts, setToasts] = useState<Toast[]>([]);
  /** 질문 팝업을 잠시 내려 뒀는지 */
  const [qHidden, setQHidden] = useState(false);
  /** 올해 흐른 시간 (배속 반영, ms) */
  const elapsed = useRef(0);
  const settingsRef = useRef(settings);
  const wide = useWide();
  settingsRef.current = settings;

  const commit = (s: LifeState) => {
    lifeRef.current = s;
    setLife(s);
  };

  const pushToast = useCallback((t: Toast, ms = TOAST_MS) => {
    setToasts((ts) => [...ts.slice(-1), t]);
    setTimeout(() => setToasts((ts) => ts.filter((x) => x.id !== t.id)), ms / Math.sqrt(settingsRef.current.speed));
  }, []);

  /** 내가 고른 것의 결과를 잠깐 보여준다 */
  const showOutcome = useCallback(
    (title: string, o: OutcomeShown) => {
      pushToast(
        { id: `res-${++toastSeq}`, emoji: o.tone === "good" ? "🎉" : o.tone === "bad" ? "💥" : "📝", title, text: o.text, tone: o.tone ?? "info" },
        RESULT_MS,
      );
      if (o.post) {
        const post = o.post;
        setTimeout(() => pushToast({ id: `mypost-${++toastSeq}`, emoji: "💬", title: `내 글 👍 ${post.likes}`, text: post.title, tone: "post" }), 900);
      }
    },
    [pushToast],
  );

  const toBeats = useCallback(
    (events: EngineEvent[], state: LifeState): Beat[] => {
      const skip = settingsRef.current.autoSkipCutscenes;
      const beats: Beat[] = [];
      // 추첨 전에는 결과를 미리 보여주지 않는다
      let postToasted = events.some((e) => e.kind === "lottery");
      for (const e of events) {
        if (e.kind === "start" && !skip) {
          beats.push({ kind: "cutscene", animation: "start", title: "평범한 퇴근길", text: state.log[0].text, age: state.age });
        } else if (e.kind === "lottery") {
          beats.push({ kind: "lottery", win: e.win });
        } else if (e.kind === "market") {
          // 한 해의 큰 등락은 알림 하나로 묶는다
          const wiped = e.moves.filter((m) => m.wiped);
          const up = e.moves.filter((m) => !m.wiped && m.ret > 0).length;
          const first = wiped[0] ?? e.moves[0];
          const text = e.moves
            .map((m) => (m.wiped ? `${m.name} 0원` : `${m.name} ${m.ret > 0 ? "+" : ""}${(m.ret * 100).toFixed(0)}%`))
            .join(" · ");
          pushToast({
            id: `mkt-${state.age}-${++toastSeq}`,
            emoji: first.emoji,
            title: wiped.length ? `💀 ${first.cls === "stocks" ? "상장폐지" : "가치 증발"}` : up * 2 >= e.moves.length ? "📈 올해 급등" : "📉 올해 급락",
            text: wiped.length ? `${text} — 화면을 몇 번 새로고침했다.` : text,
            tone: wiped.length || up * 2 < e.moves.length ? "down" : "up",
          });
        } else if (e.kind === "post" && !postToasted) {
          postToasted = true;
          pushToast({ id: e.post.id, emoji: "💬", title: `${e.post.board} 새 글`, text: e.post.title, tone: "post" });
        } else if (e.kind === "event" || e.kind === "pause") {
          beats.push(...eventBeats(e.event, state.age, skip, pushToast));
        } else if (e.kind === "death") {
          beats.push({ kind: "death", age: e.age, cause: e.cause });
        }
      }
      return beats;
    },
    [pushToast],
  );

  // 시작: 퇴근길 → 1등 추첨 → 당첨 직후 질문 (StrictMode에서 두 번 실행돼도 한 번만)
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const { state, events } = createLife(seed, setup, gameData);
    commit(state);
    queue.enqueue(...toBeats(events, state));
    preloadUpcoming(state, gameData.events);
  }, [seed, setup, queue, toBeats]);

  // 인생 타이머: 연출이 없고 질문을 기다리지 않을 때만 시간이 흐른다.
  // 멈췄다가 다시 흐르면 올해 남은 시간부터 이어서 흐른다.
  const running = !userPaused && !beat && life.alive && life.pendingChoices.length === 0;
  useEffect(() => {
    if (!running) return;
    let last = performance.now();
    const id = setInterval(() => {
      const now = performance.now();
      elapsed.current += (now - last) * settingsRef.current.speed;
      last = now;
      if (elapsed.current < YEAR_MS) return;
      const cur = lifeRef.current;
      if (queue.busy || !cur.alive || cur.pendingChoices.length > 0) return;
      elapsed.current = 0;
      const { state, events } = stepYear(cur, gameData);
      commit(state);
      queue.enqueue(...toBeats(events, state));
      preloadUpcoming(state, gameData.events);
    }, 100);
    return () => clearInterval(id);
  }, [running, queue, toBeats]);
  const yearProgress = useCallback(() => Math.min(1, elapsed.current / YEAR_MS), []);

  // 새 질문이 뜨면 팝업을 연다
  const questionKey = beat?.kind === "choice" || beat?.kind === "pause" ? `${beat.event.id}-${life.age}` : "";
  useEffect(() => {
    if (questionKey) setQHidden(false);
  }, [questionKey]);

  useEffect(() => {
    if (beat?.kind !== "death") return;
    const t = setTimeout(() => onDeath(lifeRef.current), 700);
    return () => clearTimeout(t);
  }, [beat, onDeath]);

  useEffect(() => {
    if (tab === "feed") setSeenPosts(life.feed.length);
  }, [tab, life.feed.length]);

  /** 같은 비트를 두 번 끝내지 않도록 (클릭 + 타이머) */
  const finish = useCallback(
    (b: Beat) => {
      if (queue.current === b) queue.done();
    },
    [queue],
  );

  const pick = (b: Beat, index: number) => {
    if (b.kind !== "choice" && b.kind !== "pause") return;
    if (queue.current !== b) return;
    const { state, outcome, followUps } = applyChoice(lifeRef.current, b.event.id, index, gameData);
    commit(state);
    queue.done();
    showOutcome(b.event.title, outcome);
    const skip = settingsRef.current.autoSkipCutscenes;
    queue.pushFront(...followUps.flatMap((ev) => eventBeats(ev, state.age, skip, pushToast)));
  };

  const isQuestion = beat?.kind === "choice" || beat?.kind === "pause";
  /** 메인 화면을 쓸 수 있는지: 연출이 없거나, 질문을 내려 둔 상태 */
  const mainUsable = life.alive && (!beat || (isQuestion && qHidden));

  const act = (actionId: string) => {
    if (!mainUsable) return;
    const action = gameData.actions.find((a) => a.id === actionId)!;
    const { state, outcome } = applyAction(lifeRef.current, actionId, gameData);
    commit(state);
    showOutcome(`${action.emoji} ${action.label}`, outcome);
  };

  // 숫자키 1~9로 고르기, Esc로 내려 두기/다시 열기
  useEffect(() => {
    if (beat?.kind !== "choice" && beat?.kind !== "pause") return;
    const b = beat;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setQHidden((h) => !h);
        return;
      }
      if (qHidden) return;
      const n = Number(e.key);
      if (!Number.isInteger(n) || n < 1) return;
      const avail = availableChoices(lifeRef.current, b.event);
      if (avail[n - 1] !== undefined) pick(b, avail[n - 1]);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const { stats } = life;
  const years = life.age - life.winner.age;
  const unread = Math.max(0, life.feed.length - seenPosts);
  const questionBeat = beat?.kind === "choice" || beat?.kind === "pause" ? beat : undefined;
  const luckRules = luckOf(life, gameData).rules;
  const luckChips = luckRules.length > 0 && (
    <div className="luck-chips">
      {luckRules.map((r) => (
        <span key={r.id} className={`luck-chip ${r.bad ? "bad" : "good"}`} title={r.bad ? `악재 이벤트·나쁜 결과 ×${r.bad}` : `호재 이벤트·성공 확률 ×${r.good}`}>
          {r.bad ? "⚠️" : "🍀"} {r.label} <b>{r.bad ? `악재 ×${r.bad}` : `호재 ×${r.good}`}</b>
        </span>
      ))}
    </div>
  );

  const statBars = (
    <>
      <StatBar label="건강" icon="❤️" value={stats.health} color="linear-gradient(90deg,#84fab0,#4fc3a1)" />
      <StatBar label="행복" icon="😊" value={stats.happiness} color="linear-gradient(90deg,#a1c4fd,#c2a9ff)" />
      <StatBar label="관계" icon="🤝" value={stats.relations} color="linear-gradient(90deg,#f6d365,#fda085)" />
    </>
  );
  const nextSpeed = () => onSettings({ ...settings, speed: SPEEDS[(SPEEDS.indexOf(settings.speed) + 1) % SPEEDS.length] });
  const timeState = !life.alive ? "" : running ? `▶ ${settings.speed}배속` : questionBeat ? "⏸ 결정 대기" : userPaused ? "⏸ 멈춤" : "⏸ 연출 중";

  const overlays = (
    <>
      <AnimatePresence>
        {beat?.kind === "cutscene" && (
          <Cutscene
            key={`cut-${beat.age}-${beat.title}`}
            animation={beat.animation}
            title={beat.title}
            text={beat.text}
            age={beat.age}
            speed={settings.speed}
            onDone={() => finish(beat)}
            onSkipAll={() => queue.skipCutscenes()}
          />
        )}
        {beat?.kind === "lottery" && <LotteryDraw key="draw" win={beat.win} seed={life.seed} speed={settings.speed} onDone={() => finish(beat)} />}
      </AnimatePresence>
      {questionBeat && (
        <QuestionPopup
          event={questionBeat.event}
          kind={questionBeat.kind}
          life={life}
          available={availableChoices(life, questionBeat.event)}
          hidden={qHidden}
          onHide={() => setQHidden(true)}
          onShow={() => setQHidden(false)}
          onPick={(i) => pick(questionBeat, i)}
        />
      )}
    </>
  );

  if (wide) {
    const thisYear = life.log.filter((l) => l.age === life.age).slice(-3).reverse();
    const delta = life.history.length > 1 ? life.history[life.history.length - 1].netWorth - life.history[life.history.length - 2].netWorth : 0;
    return (
      <motion.div className="life pc" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
        <header className="pc-top">
          <span className="pc-brand">로또 1등에 <b>당첨된다면</b></span>
          <span className="pc-age">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.b key={life.age} initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -20, opacity: 0 }}>
                {life.age}
              </motion.b>
            </AnimatePresence>
            세
          </span>
          <span className="pc-sub">
            🏆 1등 당첨 {years === 0 ? "첫해" : `${years}년째`} · 운명 코드 {life.seed}
            <span className={`time-state${running ? " on" : ""}`}>{timeState}</span>
          </span>
          <div className="pc-controls">
            <button className={userPaused ? "on" : ""} onClick={() => setUserPaused((p) => !p)}>
              {userPaused ? "▶ 계속" : "⏸ 멈춤"}
            </button>
            {SPEEDS.map((sp) => (
              <button key={sp} className={settings.speed === sp ? "on" : ""} onClick={() => onSettings({ ...settings, speed: sp })}>
                {sp}×
              </button>
            ))}
            <button className={settings.autoSkipCutscenes ? "on" : ""} onClick={() => onSettings({ ...settings, autoSkipCutscenes: !settings.autoSkipCutscenes })}>
              🎬 컷신 {settings.autoSkipCutscenes ? "끔" : "켬"}
            </button>
          </div>
        </header>
        <YearProgress progress={yearProgress} running={running} />

        <div className="pc-grid">
          <aside className="pc-col">
            <WinnerCard life={life} />
            <section className="card">
              <h4>상태 <small>0~100</small></h4>
              <div className="pc-stats">{statBars}</div>
            </section>
            <WalletPanel life={life} />
          </aside>

          <main className="pc-col">
            <section className={`card focus${questionBeat && qHidden ? " waiting" : ""}`}>
              <div className="decision-head">
                <span>{questionBeat && qHidden ? "결정 대기 중" : "올해의 초점"}</span>
                <span>
                  {life.age}세 · 순자산 <b className={delta >= 0 ? "ret up" : "ret down"}>{delta >= 0 ? "▲" : "▼"} {formatWonShort(Math.abs(delta))}</b>
                </span>
              </div>
              {luckChips}
              {questionBeat && qHidden ? (
                <p>
                  <b>{questionBeat.event.title}</b> 질문을 내려 뒀어요. 답할 때까지 시간이 멈춰 있어요.{" "}
                  <button className="link-btn" onClick={() => setQHidden(false)}>다시 보기 ▲</button>
                </p>
              ) : thisYear.length ? (
                thisYear.map((l, i) => (
                  <p key={i}>
                    <b>{l.title}</b> {l.text}
                  </p>
                ))
              ) : (
                <p className="muted">조용한 한 해. 통장만 조용히 움직였다. 아래 '올해 할 일'로 뭔가 해볼까?</p>
              )}
            </section>

            <section className="card">
              <h4>인생 그래프 <small>순자산 · ● 변곡점</small></h4>
              <LifeChart history={life.history} log={life.log} noList compact={life.history.length < 2} />
            </section>

            <ActionBar life={life} enabled={mainUsable} onAct={act} inline />

            <section className="card">
              <h4>인생 기록 <small>최근 순</small></h4>
              <div className="log">
                <Timeline log={life.log} limit={40} />
              </div>
            </section>
          </main>

          <aside className="pc-col">
            <AssetPanels life={life} />
            <section className="card">
              <h4>💬 복권갤 실시간 <small>{life.feed.length}개</small></h4>
              <CommunityFeed posts={life.feed} limit={6} />
            </section>
            <section className="card">
              <h4>인생 연표 <small>한 칸 = 1년</small></h4>
              <YearGrid life={life} />
            </section>
          </aside>
        </div>

        <Toasts toasts={toasts} />
        {overlays}
      </motion.div>
    );
  }

  return (
    <motion.div className="life" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <header className="life-head">
        <div className="age-wrap">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span key={life.age} className="age" initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -30, opacity: 0 }} transition={{ duration: 0.25 }}>
              {life.age}
            </motion.span>
          </AnimatePresence>
          <span className="age-unit">세</span>
        </div>
        <div className="who">
          {life.sex === "M" ? "남자" : "여자"} · {life.employed ? life.job.label : life.flags.includes("retired") ? "은퇴" : "백수(부자)"}
          <div className="ticket won">🏆 1등 당첨 {years === 0 ? "첫해" : `${years}년째`}</div>
          <div className={`time-state${running ? " on" : ""}`}>{timeState}</div>
        </div>
        <div className="controls">
          <button className="ghost" onClick={() => setUserPaused((p) => !p)} aria-label="일시정지">
            {userPaused ? "▶" : "⏸"}
          </button>
          <button className="ghost" onClick={nextSpeed}>
            {settings.speed}×
          </button>
        </div>
      </header>
      <YearProgress progress={yearProgress} running={running} />

      <div className="life-scroll">
        <WalletPanel life={life} />
        {luckChips}
        <div className="mini-chart">
          <LifeChart history={life.history} log={life.log} compact />
        </div>
        <AssetPanels life={life} />

        <section className="stats mini">{statBars}</section>

        <div className="tabs">
          <button className={tab === "life" ? "on" : ""} onClick={() => setTab("life")}>📜 내 인생</button>
          <button className={tab === "feed" ? "on" : ""} onClick={() => setTab("feed")}>
            💬 복권갤 {unread > 0 && <span className="badge-dot">{unread}</span>}
          </button>
        </div>
        <section className="log">
          {tab === "life" ? <Timeline log={life.log} limit={20} /> : <CommunityFeed posts={life.feed} limit={15} />}
        </section>
      </div>

      <ActionBar life={life} enabled={mainUsable} onAct={act} />

      <Toasts toasts={toasts} />
      {overlays}
    </motion.div>
  );
}
