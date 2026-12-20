import { motion } from "framer-motion";
import { withRo } from "../engine/korean";
import type { LifeState } from "../engine/types";

// 죽음 연출: 화면이 어두워지고 촛불 하나가 켜졌다가 조용히 꺼진다.

export function Death({ life, onDone }: { life: LifeState; onDone: () => void }) {
  return (
    <motion.div
      className="death"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 1.2 }}
    >
      <motion.div
        className="candle"
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.8, duration: 1.2 }}
      >
        <motion.div
          className="flame"
          animate={{ scaleY: [1, 1.15, 0.92, 1.1, 1], rotate: [0, 2, -2, 1, 0], opacity: [1, 1, 1, 1, 0] }}
          transition={{ duration: 4.5, times: [0, 0.25, 0.5, 0.75, 1], delay: 1.2 }}
        />
        <div className="wax" />
      </motion.div>

      <motion.p className="death-age" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.8 }}>
        {life.age}세
      </motion.p>
      <motion.p className="death-cause" initial={{ opacity: 0 }} animate={{ opacity: 0.75 }} transition={{ delay: 2.6 }}>
        {withRo(life.causeOfDeath ?? "")} 세상을 떠났습니다.
      </motion.p>

      <motion.button
        className="primary"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 3.6 }}
        onClick={onDone}
      >
        삶을 돌아보기
      </motion.button>
    </motion.div>
  );
}
