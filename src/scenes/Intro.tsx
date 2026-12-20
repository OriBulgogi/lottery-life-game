import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";

// 인트로: 수많은 점(복권을 산 사람들)이 하나씩 켜지고, 그중 하나에 불이 붙어 화면이 그 점으로 빨려 들어간다.

const LINES = [
  "로또 1등 확률은 814만 분의 1.",
  "하지만 오늘, 그 1이 당신입니다.",
  "자, 이제 어떻게 살겠습니까?",
];

const COLS = 18;
const ROWS = 26;
const CHOSEN = Math.floor((ROWS / 2) * COLS + COLS / 2);

export function Intro({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState(0); // 0~2 문장, 3 확대, 4 끝

  useEffect(() => {
    const times = [2600, 2600, 2400, 1400];
    if (step >= times.length) {
      onDone();
      return;
    }
    const t = setTimeout(() => setStep((s) => s + 1), times[step]);
    return () => clearTimeout(t);
  }, [step, onDone]);

  const delays = useMemo(
    () => Array.from({ length: ROWS * COLS }, (_, i) => ((i * 7919) % 997) / 997),
    [],
  );

  return (
    <motion.div className="intro" exit={{ opacity: 0 }} onClick={() => step < 3 && setStep((s) => s + 1)}>
      <motion.div
        className="dots"
        style={{ gridTemplateColumns: `repeat(${COLS}, 1fr)` }}
        animate={step >= 3 ? { scale: 14, opacity: 0 } : { scale: 1, opacity: 1 }}
        transition={step >= 3 ? { duration: 1.3, ease: [0.7, 0, 0.84, 0] } : undefined}
      >
        {delays.map((d, i) => (
          <motion.span
            key={i}
            className={i === CHOSEN && step >= 2 ? "dot chosen" : "dot"}
            initial={{ opacity: 0, scale: 0 }}
            animate={{ opacity: i === CHOSEN && step >= 2 ? 1 : 0.55, scale: i === CHOSEN && step >= 2 ? 2.2 : 1 }}
            transition={{ delay: i === CHOSEN && step >= 2 ? 0 : d * 3, duration: 0.5 }}
          />
        ))}
      </motion.div>

      <div className="intro-text">
        <AnimatePresence mode="wait">
          {step < LINES.length && (
            <motion.p
              key={step}
              initial={{ opacity: 0, y: 12, filter: "blur(6px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: -10, filter: "blur(6px)" }}
              transition={{ duration: 0.7 }}
            >
              {LINES[step]}
            </motion.p>
          )}
        </AnimatePresence>
      </div>

      <button
        className="skip"
        onClick={(e) => {
          e.stopPropagation();
          onDone();
        }}
      >
        건너뛰기 ⏭
      </button>
    </motion.div>
  );
}
