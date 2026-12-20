import { AnimatePresence, motion } from "framer-motion";

// 지나가는 이벤트 창: 화면을 가리지 않고 위에서 잠깐 보였다 사라진다. 시간은 계속 흐른다.

export interface Toast {
  id: string;
  emoji: string;
  title: string;
  text: string;
  tone?: "up" | "down" | "info" | "post" | "good" | "bad";
}

export function Toasts({ toasts, docked }: { toasts: Toast[]; docked?: boolean }) {
  return (
    <div className={`toasts${docked ? " top" : ""}`}>
      <AnimatePresence initial={false}>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            layout
            className={`toast ${t.tone ?? "info"}`}
            initial={{ x: 320, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -320, opacity: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
          >
            <span className="toast-emoji">{t.emoji}</span>
            <span className="toast-body">
              <b>{t.title}</b>
              <span>{t.text}</span>
            </span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
