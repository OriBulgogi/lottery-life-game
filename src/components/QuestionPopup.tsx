import { AnimatePresence, motion } from "framer-motion";
import { formatWon } from "../engine/lifeEngine";
import { stateNetWorth } from "../engine/metrics";
import type { LifeState, ShownEvent } from "../engine/types";
import { ChoiceCards } from "./ChoiceCards";

// 질문 팝업. 뒤의 인생 화면이 반투명하게 비쳐 보인다.
// "잠시 내려 두기"를 누르면(또는 바깥을 누르거나 Esc) 아래 작은 알약으로 접히고, 그동안 메인 화면을 쓸 수 있다.
// 질문이 떠 있는 동안에는 (내려 둬도) 시간이 멈춘다.

interface Props {
  event: ShownEvent;
  /** pause: 인생의 갈림길 (정기 질문), choice: 올해의 결정 */
  kind: "pause" | "choice";
  life: LifeState;
  available: number[];
  hidden: boolean;
  onHide: () => void;
  onShow: () => void;
  onPick: (index: number) => void;
}

export function QuestionPopup({ event, kind, life, available, hidden, onHide, onShow, onPick }: Props) {
  return (
    <AnimatePresence mode="wait">
      {hidden ? (
        <motion.button
          key="pill"
          className="q-pill"
          initial={{ y: 40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 40, opacity: 0 }}
          onClick={onShow}
        >
          <span className="q-pill-dot" />
          <span className="q-pill-label">⏸ 결정 대기 중</span>
          <b>{event.title}</b>
          <span className="q-pill-open">다시 보기 ▲</span>
        </motion.button>
      ) : (
        <motion.div
          key="popup"
          className="q-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.2 } }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onHide();
          }}
        >
          <motion.div
            className={`q-card q-${kind}`}
            role="dialog"
            aria-modal="true"
            aria-label={event.title}
            initial={{ y: 30, scale: 0.96, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ y: 30, opacity: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 28 }}
          >
            <div className="q-head">
              <span className="q-kind">{kind === "pause" ? "⏳ 인생의 갈림길" : "올해의 결정"}</span>
              <span className="q-age">{life.age}세 · 시간 멈춤</span>
              <button className="q-hide" onClick={onHide}>
                잠시 내려 두기 ▾
              </button>
            </div>
            <motion.h3 key={`title-${event.id}`} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }}>
              {event.title}
            </motion.h3>
            <p className="q-text">{event.text}</p>
            {kind === "pause" && (
              <p className="q-money">
                현금 {formatWon(life.wallet.cash)} · 순자산 {formatWon(stateNetWorth(life))}
              </p>
            )}
            <ChoiceCards key={`choices-${event.id}`} choices={event.choices ?? []} available={available} numbered onPick={onPick} />
            <p className="q-foot">숫자키 1~{available.length}로 고를 수 있어요 · 내려 두면 화면을 둘러볼 수 있어요 (시간은 멈춘 채)</p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
