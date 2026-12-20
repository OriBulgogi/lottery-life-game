import { AnimatePresence, animate, motion, useMotionValue, useTransform } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import { formatWon } from "../engine/lifeEngine";
import { Rng } from "../engine/random";
import type { WinInfo } from "../engine/types";

// 1등 추첨 연출. 내 복권 번호가 아래에 깔리고, 공이 하나씩 나올 때마다 번호에 동그라미가 쳐진다.
// 5개가 맞은 뒤 마지막 공은 심장 소리와 함께 한참 뜸을 들인다.

/** 추첨 회차 (운명 코드로 정해짐) */
export const drawRound = (seed: string) => 1100 + Math.floor(Rng.fromSeed(seed).next() * 400);

const BALL_COLORS = ["#f7c948", "#4a90e2", "#e8534a", "#9aa0a6", "#4caf50"];
const ballColor = (n: number) => BALL_COLORS[Math.min(4, Math.floor((n - 1) / 10))];
export const ballBg = (n: number) => `radial-gradient(circle at 35% 30%, #fffa, ${ballColor(n)} 45%)`;

/** 단계: 0 시작, 1~5 공 공개, 6 마지막 공 뜸 들이기, 7 1등!, 8 금액, 9 수령 안내 */
const SCHEDULE = [1.6, 3.0, 4.4, 6.0, 7.8, 9.6, 13.4, 14.4, 17.2, 19.8];

const CAPTIONS = [
  "",
  "1개 일치",
  "2개 일치… 어?",
  "3개 일치! 5등 확정 (5,000원)",
  "4개!! 4등 확정 (5만 원)",
  "5개!!! 최소 3등 (약 150만 원)",
];
const SUSPENSE = ["마지막 공…", "제발", "제발 제발", "아 제발 제발 제발", "숨 참아"];

interface Props {
  win: WinInfo;
  seed: string;
  speed: number;
  onDone: () => void;
}

export function LotteryDraw({ win, seed, speed, onDone }: Props) {
  const k = 1 / Math.sqrt(speed); // 배속은 반만 반영: 당첨 순간은 천천히
  const [step, setStep] = useState(0);
  const [sus, setSus] = useState(0);
  const ticket = useMemo(() => [...win.numbers].sort((a, b) => a - b), [win.numbers]);
  const round = useMemo(() => drawRound(seed), [seed]);
  const drumBalls = useMemo(() => {
    const rng = Rng.fromSeed(`${seed}-drum`);
    return Array.from({ length: 16 }, (_, i) => ({
      n: rng.int(1, 45),
      path: Array.from({ length: 5 }, () => [rng.int(-62, 62), rng.int(-62, 62)]),
      dur: 0.9 + rng.next() * 0.7,
      i,
    }));
  }, [seed]);

  useEffect(() => {
    const timers = SCHEDULE.map((t, i) =>
      setTimeout(() => (i === SCHEDULE.length - 1 ? onDone() : setStep(i + 1)), t * k * 1000),
    );
    return () => timers.forEach(clearTimeout);
  }, [k, onDone]);

  useEffect(() => {
    if (step !== 6) return;
    const id = setInterval(() => setSus((s) => s + 1), 750 * k);
    return () => clearInterval(id);
  }, [step, k]);

  const revealed = Math.min(step, 5) + (step >= 7 ? 1 : 0);
  const drawn = win.numbers.slice(0, revealed);
  const suspense = step === 6;
  const won = step >= 7;

  const money = useMotionValue(0);
  const moneyText = useTransform(money, (v) => formatWon(Math.round(v)));
  useEffect(() => {
    if (step !== 8) return;
    const c = animate(money, win.net, { duration: 2.2 * k, ease: [0.15, 0.7, 0.3, 1] });
    return () => c.stop();
  }, [step, money, win.net, k]);

  const caption = won ? "6개 일치" : suspense ? SUSPENSE[sus % SUSPENSE.length] : CAPTIONS[revealed];

  return (
    <motion.div
      className={`draw${suspense ? " suspense" : ""}`}
      initial={{ opacity: 1 }}
      animate={won && step === 7 ? { opacity: 1, x: [0, -14, 12, -10, 8, -4, 0] } : { opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.3 } }}
      transition={{ duration: 0.5 }}
    >
      <div className="tv-head">
        <span className="live">● LIVE</span> 제 {round}회 로또 6/45 추첨
      </div>

      {/* 추첨기 */}
      <motion.div
        className="drum"
        animate={suspense ? { scale: [1, 1.06, 1], rotate: [0, 2, -2, 0] } : won ? { scale: 0.9, opacity: 0.35 } : { scale: 1 }}
        transition={suspense ? { duration: 0.75 * k, repeat: Infinity } : { duration: 0.4 }}
      >
        {drumBalls.map((b) => (
          <motion.span
            key={b.i}
            className="drum-ball"
            style={{ background: ballBg(b.n) }}
            animate={{ x: b.path.map((p) => p[0]), y: b.path.map((p) => p[1]) }}
            transition={{ duration: (suspense ? b.dur * 0.35 : b.dur) * k, repeat: Infinity, repeatType: "mirror", ease: "easeInOut" }}
          />
        ))}
        {suspense && (
          <motion.span
            className="drum-ball final"
            animate={{ rotate: 360 * 6, scale: [1, 1.3, 1] }}
            transition={{ duration: 3.6 * k, ease: "easeIn" }}
          >
            ?
          </motion.span>
        )}
      </motion.div>

      {/* 나온 공 */}
      <div className="slots">
        {Array.from({ length: 6 }, (_, i) => {
          const n = drawn[i];
          return (
            <span key={i} className={`slot${i === 5 ? " last" : ""}`}>
              <AnimatePresence>
                {n !== undefined && (
                  <motion.span
                    className="ball"
                    style={{ background: ballBg(n) }}
                    initial={{ y: -120, scale: 0.3, rotate: -540 }}
                    animate={{ y: [-120, 6, 0], scale: i === 5 ? [0.3, 1.6, 1] : 1, rotate: 0 }}
                    transition={{ duration: (i === 5 ? 0.9 : 0.6) * k }}
                  >
                    {n}
                  </motion.span>
                )}
              </AnimatePresence>
            </span>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        <motion.p
          key={caption}
          className={`draw-caption${won ? " won" : ""}${suspense ? " shaking" : ""}`}
          initial={{ opacity: 0, y: 8, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: suspense ? [1, 1.12, 1] : 1 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.25 }}
        >
          {caption}
        </motion.p>
      </AnimatePresence>

      {won && (
        <motion.div
          className="stamp"
          initial={{ scale: 5, opacity: 0, rotate: -30 }}
          animate={{ scale: 1, opacity: 1, rotate: -8 }}
          transition={{ type: "spring", stiffness: 320, damping: 13 }}
        >
          1등 당첨
        </motion.div>
      )}

      {step >= 8 && (
        <motion.div className="draw-money" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <small>세금 떼고 통장에 들어올 돈</small>
          <motion.b>{moneyText}</motion.b>
          <small className="gross">당첨금 {formatWon(win.gross)} · 세금 {formatWon(win.gross - win.net)}</small>
        </motion.div>
      )}

      {step >= 9 && (
        <motion.p className="draw-joke" initial={{ opacity: 0 }} animate={{ opacity: 0.85 }}>
          ※ 1등 당첨금은 농협 본점에서 수령. 모자·마스크·선글라스 필수.
        </motion.p>
      )}

      {/* 내 복권 */}
      <motion.div
        className="ticket-paper"
        initial={{ y: 140, rotate: -4 }}
        animate={step >= 8 ? { y: 220, rotate: 6, opacity: 0 } : { y: 0, rotate: suspense ? [-2, 2, -2] : -2 }}
        transition={suspense ? { duration: 0.18, repeat: Infinity } : step >= 8 ? { duration: 0.6 } : { delay: 0.4, type: "spring", stiffness: 120 }}
      >
        <div className="ticket-top">
          <b>로또 6/45</b>
          <span>자동 · 5,000원 중 1게임</span>
        </div>
        <div className="ticket-nums">
          {ticket.map((n) => {
            const hit = drawn.includes(n);
            const isLast = suspense && !hit;
            return (
              <motion.span
                key={n}
                className={`tnum${hit ? " hit" : ""}`}
                animate={isLast ? { scale: [1, 1.25, 1], color: ["#222", "#d33", "#222"] } : hit ? { scale: [1.5, 1] } : {}}
                transition={isLast ? { duration: 0.75 * k, repeat: Infinity } : { duration: 0.3 }}
              >
                {n}
                {hit && (
                  <motion.i className="ring" initial={{ scale: 2, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.25 }} />
                )}
              </motion.span>
            );
          })}
        </div>
      </motion.div>

      {/* 심장 소리 비네트 */}
      {suspense && (
        <motion.div
          className="heartbeat"
          animate={{ opacity: [0.35, 0.85, 0.35, 0.7, 0.35] }}
          transition={{ duration: 0.75 * k, repeat: Infinity, times: [0, 0.15, 0.3, 0.45, 1] }}
        />
      )}
      {suspense && (
        <motion.div className="dugeun" animate={{ scale: [1, 1.4, 1, 1.25, 1], opacity: [0.4, 1, 0.4, 0.9, 0.4] }} transition={{ duration: 0.75 * k, repeat: Infinity }}>
          두근
        </motion.div>
      )}

      {/* 당첨 순간 섬광 */}
      {step === 7 && <motion.div className="flash" initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ duration: 0.9 }} />}

      {won &&
        Array.from({ length: 36 }, (_, i) => (
          <motion.span
            key={i}
            className="confetti"
            style={{ left: `${(i * 37) % 100}%`, background: BALL_COLORS[i % 5] }}
            initial={{ y: -40, opacity: 0 }}
            animate={{ y: 900, opacity: [0, 1, 1, 0], rotate: 540 * (i % 2 ? 1 : -1) }}
            transition={{ delay: (i % 9) * 0.1, duration: 2.6 + (i % 5) * 0.3, ease: "easeIn" }}
          />
        ))}

      <button className="skip" onClick={onDone}>
        건너뛰기 ⏭
      </button>
    </motion.div>
  );
}
