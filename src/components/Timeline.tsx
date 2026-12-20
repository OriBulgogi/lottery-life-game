import { AnimatePresence, motion } from "framer-motion";
import type { LogEntry } from "../engine/types";

export function Timeline({ log, limit }: { log: LogEntry[]; limit?: number }) {
  const items = [...log].reverse().slice(0, limit ?? log.length);
  return (
    <ol className="timeline">
      <AnimatePresence initial={false}>
        {items.map((e) => (
          <motion.li
            key={`${e.age}-${e.title}-${e.text}`}
            layout
            className={e.tone ? `tone-${e.tone}` : undefined}
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0 }}
          >
            <span className="tl-age">{e.age}세</span>
            <span className="tl-text">
              {e.turning && <span className="turn-tag">⚡변곡점</span>}
              <b>{e.title}</b> {e.text}
            </span>
          </motion.li>
        ))}
      </AnimatePresence>
    </ol>
  );
}
