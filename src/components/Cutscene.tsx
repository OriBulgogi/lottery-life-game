import { motion, type TargetAndTransition } from "framer-motion";
import { useEffect } from "react";
import { getAnimation, type Motion } from "../director/animations";

interface Props {
  animation: string;
  title: string;
  text: string;
  age: number;
  speed: number;
  onDone: () => void;
  onSkipAll: () => void;
}

const MAIN_MOTION: Record<Motion, { initial: TargetAndTransition; animate: TargetAndTransition }> = {
  pop: {
    initial: { scale: 0, rotate: -20 },
    animate: { scale: [0, 1.25, 1], rotate: [-20, 8, 0], transition: { duration: 0.7 } },
  },
  rise: {
    initial: { y: 140, opacity: 0 },
    animate: { y: [140, -12, 0], opacity: 1, transition: { duration: 0.8 } },
  },
  fall: {
    initial: { y: -160, opacity: 0, rotate: 0 },
    animate: { y: [-160, 10, 0], opacity: 1, rotate: [0, 0, -8], transition: { duration: 1 } },
  },
  pulse: {
    initial: { scale: 0.4, opacity: 0 },
    animate: {
      scale: [0.4, 1.1, 0.95, 1.08, 1],
      opacity: 1,
      transition: { duration: 1.4, times: [0, 0.3, 0.5, 0.7, 1] },
    },
  },
  shake: {
    initial: { scale: 0.6, opacity: 0 },
    animate: {
      scale: 1,
      opacity: 1,
      x: [0, -14, 14, -10, 10, -4, 0],
      transition: { duration: 0.8 },
    },
  },
  drift: {
    initial: { opacity: 0, y: 20 },
    animate: { opacity: 1, y: [20, -6, 0], transition: { duration: 1.6, ease: "easeOut" } },
  },
};

// 시드와 무관한 연출용 위치 (매번 같은 배치)
const SPOTS = [
  [-120, -90], [120, -110], [-140, 60], [140, 70], [-60, -150], [70, 150], [0, 170], [-170, -10],
];

export function Cutscene({ animation, title, text, age, speed, onDone, onSkipAll }: Props) {
  const preset = getAnimation(animation);
  const duration = preset.durationMs / Math.sqrt(speed); // 컷신은 배속을 반만 반영 (16배여도 읽을 수 있게)

  useEffect(() => {
    const t = setTimeout(onDone, duration);
    return () => clearTimeout(t);
  }, [duration, onDone]);

  const main = MAIN_MOTION[preset.motion];
  const props = preset.props ?? [];

  return (
    <motion.div
      className="cutscene"
      style={{ background: `radial-gradient(circle at 50% 40%, ${preset.bg[0]}, ${preset.bg[1]})` }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.25 } }}
      onClick={onDone}
    >
      <div className="cut-stage">
        {SPOTS.map(([x, y], i) => {
          const p = props[i % Math.max(props.length, 1)];
          if (!p) return null;
          return (
            <motion.span
              key={i}
              className="cut-prop"
              initial={{ x: 0, y: 0, opacity: 0, scale: 0.3 }}
              animate={{
                x: [0, x],
                y: [0, y, y - 20],
                opacity: [0, 1, 0.85],
                scale: [0.3, 1, 0.9],
                rotate: [0, (i % 2 ? 1 : -1) * 20],
              }}
              transition={{ delay: 0.25 + i * 0.07, duration: 1.4 / Math.sqrt(speed), ease: "easeOut" }}
            >
              {p}
            </motion.span>
          );
        })}
        <motion.div className="cut-main" initial={main.initial} animate={main.animate}>
          {preset.main}
        </motion.div>
      </div>

      <motion.div
        className="cut-caption"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.35 / speed }}
      >
        <div className="cut-age">{age}세</div>
        <div className="cut-title">{title}</div>
        <div className="cut-text">{text}</div>
      </motion.div>

      <motion.div
        className="cut-progress"
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: duration / 1000, ease: "linear" }}
      />

      <button
        className="skip"
        onClick={(e) => {
          e.stopPropagation();
          onSkipAll();
        }}
      >
        건너뛰기 ⏭
      </button>
    </motion.div>
  );
}
