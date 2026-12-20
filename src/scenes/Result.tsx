import { motion } from "framer-motion";
import { CommunityFeed } from "../components/CommunityFeed";
import { LifeChart } from "../components/LifeChart";
import { Timeline } from "../components/Timeline";
import { gameData } from "../data";
import { withRo } from "../engine/korean";
import { formatWon, themeOption } from "../engine/lifeEngine";
import { stateNetWorth } from "../engine/metrics";
import type { AssetClass, LifeState } from "../engine/types";
import type { LifeRecord } from "../storage/records";

interface Props {
  life: LifeState;
  records: LifeRecord[];
  onReplay: () => void;
  onNew: () => void;
}

const PATHS: Record<string, { label: string; cls?: AssetClass }> = {
  path_stocks: { label: "📈 주식", cls: "stocks" },
  path_realestate: { label: "🏢 부동산", cls: "realEstate" },
  path_flex: { label: "💎 플렉스", cls: "flex" },
  path_business: { label: "🏪 사업", cls: "business" },
  path_safe: { label: "🏦 안전하게", cls: "safe" },
  path_mixed: { label: "⚖️ 골고루" },
};

const BADGES: { flag: string; label: string }[] = [
  { flag: "quit_on_win", label: "✉️ 당첨 다음 날 사표" },
  { flag: "kept_job", label: "🏢 18억 들고 출근" },
  { flag: "secret", label: "🤫 비밀 유지" },
  { flag: "public", label: "📢 단톡방 영수증" },
  { flag: "blackmailed", label: "😈 협박당함" },
  { flag: "leaked", label: "📹 딥페이크 피해자" },
  { flag: "therapy", label: "🛋️ 상담 졸업" },
  { flag: "lover_ran", label: "🏃 애인 도주" },
  { flag: "cult_leader", label: "🕊️ 교주" },
  { flag: "famous", label: "🎟️ 명당 등신대" },
  { flag: "donor", label: "🤲 기부자" },
  { flag: "bankrupt", label: "💔 파산" },
  { flag: "married", label: "💍 결혼" },
  { flag: "divorced", label: "📄 이혼" },
  { flag: "abroad", label: "✈️ 이민" },
  { flag: "pet", label: "🐶 반려동물" },
];

function verdict(life: LifeState): string {
  const nw = stateNetWorth(life);
  const net = life.winner.net;
  if (life.flags.includes("bankrupt")) return nw > 0 ? "모든 걸 잃었다가, 다시 일어섰다." : "당첨금은 결국 빚으로 끝났다. 복권갤에 박제됐다.";
  if (nw >= net * 5) return "운을 실력으로 불렸다. 복권갤에서 '그분'으로 불린다.";
  if (nw >= net * 1.5) return "당첨금보다 훨씬 큰 부자가 됐다.";
  if (nw >= net * 0.7) return "당첨금을 지키며 넉넉하게 살았다.";
  if (nw > 0) return "당첨금의 상당 부분이 사라졌지만, 그럭저럭 살았다.";
  return "돈은 남지 않았다. 추억은… 좀 남았다.";
}

export function Result({ life, records, onReplay, onNew }: Props) {
  const nw = stateNetWorth(life);
  const pathFlag = life.flags.find((f) => f in PATHS);
  const path = pathFlag ? PATHS[pathFlag] : undefined;
  const themeLabel = path?.cls && life.themes[path.cls] ? (() => {
    const o = themeOption(gameData, path.cls!, life.themes[path.cls!]);
    return `${o.emoji} ${o.label}`;
  })() : "";

  return (
    <motion.div className="result" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.h2 initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
        1등 당첨자의 인생
      </motion.h2>
      <p className="sub">
        {life.startAge}세 {withRo(life.job.label)} 시작 · {life.age}세 {life.causeOfDeath}
      </p>

      <motion.div className="big-card" initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.2 }}>
        {verdict(life)}
      </motion.div>

      <h3>인생 그래프 (순자산)</h3>
      <LifeChart history={life.history} log={life.log} />

      <div className="summary">
        <div><span>세후 당첨금</span><b>{formatWon(life.winner.net)}</b></div>
        <div><span>선택한 길</span><b>{path ? `${path.label} ${themeLabel}` : "-"}</b></div>
        <div><span>최고 순자산</span><b>{formatWon(life.peakNetWorth)}</b></div>
        <div><span>마지막 순자산</span><b className={nw < 0 ? "minus" : ""}>{formatWon(nw)}</b></div>
        <div><span>당첨 후 산 기간</span><b>{life.age - life.winner.age}년</b></div>
        <div><span>마지막 행복 · 관계</span><b>{Math.round(life.stats.happiness)} · {Math.round(life.stats.relations)}</b></div>
      </div>

      <div className="badges">
        {BADGES.filter((b) => life.flags.includes(b.flag)).map((b, i) => (
          <motion.span key={b.flag} className="badge" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.4 + i * 0.08, type: "spring" }}>
            {b.label}
          </motion.span>
        ))}
      </div>

      {records.length > 1 && (
        <p className="hint">
          지금까지 {records.length}번의 인생 · 가장 큰 부자 {formatWon(Math.max(...records.map((r) => r.finalNetWorth)))} · 파산 {records.filter((r) => r.bankrupt).length}번
        </p>
      )}

      <h3>복권갤 반응 베스트</h3>
      <div className="log full">
        <CommunityFeed posts={[...life.feed].sort((a, b) => b.likes - a.likes)} limit={3} />
      </div>

      <h3>지나온 길</h3>
      <div className="log full">
        <Timeline log={life.log} />
      </div>

      <div className="result-actions">
        <button className="ghost wide" onClick={onReplay}>
          같은 운명으로 다른 선택 해보기 ({life.seed})
        </button>
        <button className="primary" onClick={onNew}>
          새로운 인생
        </button>
      </div>
    </motion.div>
  );
}
