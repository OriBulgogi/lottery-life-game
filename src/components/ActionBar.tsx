import { motion } from "framer-motion";
import { gameData } from "../data";
import { canAct } from "../engine/lifeEngine";
import type { LifeState } from "../engine/types";

// 내 행동: 해마다 하나씩 해볼 수 있는 것들. 누르는 순간 결과가 나오고 시간은 흐르지 않는다.

export function ActionBar({ life, enabled, onAct, inline }: { life: LifeState; enabled: boolean; onAct: (id: string) => void; inline?: boolean }) {
  return (
    <nav className={`action-bar${inline ? " inline" : ""}`} aria-label="내 행동">
      <span className="action-label">올해 할 일{inline && <small> · 해마다 각각 한 번, 시간은 흐르지 않아요</small>}</span>
      <div className="action-row">
        {gameData.actions.map((a) => {
          const used = life.actionsUsed.includes(a.id);
          const ok = enabled && canAct(life, a);
          return (
            <motion.button
              key={a.id}
              className={`action${used ? " used" : ""}`}
              disabled={!ok}
              title={a.desc}
              whileTap={ok ? { scale: 0.92 } : undefined}
              onClick={() => onAct(a.id)}
            >
              <span className="action-emoji">{used ? "✅" : a.emoji}</span>
              <span>{a.label}</span>
            </motion.button>
          );
        })}
      </div>
    </nav>
  );
}
