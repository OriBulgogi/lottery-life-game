import { motion } from "framer-motion";
import type { Choice } from "../engine/types";

interface Props {
  choices: Choice[];
  /** 지금 고를 수 있는 선택지 번호 (없으면 전부) */
  available?: number[];
  compact?: boolean;
  /** 번호 붙이기 (키보드 1~9로 고를 수 있음) */
  numbered?: boolean;
  onPick: (index: number) => void;
}

export function ChoiceCards({ choices, available, compact, numbered, onPick }: Props) {
  const shown = choices.map((c, i) => ({ c, i })).filter(({ i }) => !available || available.includes(i));
  return (
    <div className={`choices${compact ? " compact" : ""}${numbered ? " numbered" : ""}`}>
      {shown.map(({ c, i }, k) => (
        <motion.button
          key={`${i}-${c.label}`}
          className={`choice${c.condition ? " special" : ""}`}
          initial={{ opacity: 0, y: 16, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ delay: 0.1 + k * 0.07, type: "spring", stiffness: 260, damping: 22 }}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.97 }}
          onClick={() => onPick(i)}
        >
          {numbered && <span className="choice-num">{k + 1}</span>}
          {c.condition && <span className="special-tag">✨ 지금만</span>}
          {c.label}
        </motion.button>
      ))}
    </div>
  );
}
