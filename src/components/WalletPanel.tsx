import { AnimatePresence, motion } from "framer-motion";
import { formatWon, formatWonShort } from "../engine/lifeEngine";
import { stateNetWorth } from "../engine/metrics";
import type { LifeState } from "../engine/types";

export function WalletPanel({ life }: { life: LifeState }) {
  const total = stateNetWorth(life);
  const delta = total - life.lastYearNetWorth;
  const vsPrize = total / life.winner.net;
  return (
    <div className="wallet rich">
      <div className="wallet-head">
        <span>순자산 · 당첨금 대비 {Math.round(vsPrize * 100)}%</span>
        <AnimatePresence mode="popLayout" initial={false}>
          {delta !== 0 && (
            <motion.span
              key={life.age}
              className={delta > 0 ? "delta up" : "delta down"}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              {delta > 0 ? "▲" : "▼"} {formatWonShort(Math.abs(delta))}
            </motion.span>
          )}
        </AnimatePresence>
      </div>
      <motion.div key={Math.round(total / 1000)} className={total < 0 ? "networth minus" : "networth"} initial={{ scale: 0.97 }} animate={{ scale: 1 }}>
        {formatWon(total)}
      </motion.div>
      <div className="parts">
        <span className="part">💵 현금 {formatWonShort(life.wallet.cash)}</span>
        {life.wallet.debt > 0 && <span className="part debt">🧾 빚 {formatWonShort(life.wallet.debt)}</span>}
        {life.lifestyle > 0 && <span className="part">🛍️ 사치비 연 {formatWonShort(life.lifestyle)}</span>}
        {life.followers >= 1000 && <span className="part">📸 팔로워 {(life.followers / 10000).toFixed(1)}만</span>}
      </div>
    </div>
  );
}
