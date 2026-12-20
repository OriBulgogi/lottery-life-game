import { motion } from "framer-motion";
import { gameData } from "../data";
import { formatWonShort, themeOption } from "../engine/lifeEngine";
import { classCost, classLastReturn, classValue } from "../engine/metrics";
import { ASSET_CLASSES, type AssetClass, type Holding, type LifeState } from "../engine/types";

// 테크별 진행 화면: 내가 고른 테마의 종목·건물·가게·소장품이 수익률과 함께 보인다.

const pct = (x: number) => `${x >= 0 ? "+" : ""}${(x * 100).toFixed(1)}%`;
const tone = (x: number) => (x > 0.0005 ? "up" : x < -0.0005 ? "down" : "flat");

function Spark({ data }: { data: number[] }) {
  if (data.length < 2) return <svg className="spark" viewBox="0 0 60 20" />;
  const min = Math.min(...data, 1);
  const max = Math.max(...data, 1);
  const span = max - min || 1;
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * 60},${20 - ((v - min) / span) * 18 - 1}`).join(" ");
  const base = 20 - ((1 - min) / span) * 18 - 1;
  const last = data[data.length - 1];
  return (
    <svg className={`spark ${last >= 1 ? "up" : "down"}`} viewBox="0 0 60 20" preserveAspectRatio="none">
      <line x1="0" x2="60" y1={base} y2={base} className="spark-base" />
      <polyline points={pts} />
    </svg>
  );
}

function stars(r: number): string {
  const n = Math.max(1, Math.min(5, Math.round(3 + r * 6)));
  return "★".repeat(n) + "☆".repeat(5 - n);
}

/** 테크마다 다른 한 줄 요약 */
function extra(cls: AssetClass, items: Holding[], life: LifeState): string[] {
  const income = items.reduce((s, h) => s + h.lastIncome, 0);
  const value = classValue(items, cls);
  const cost = classCost(items, cls);
  switch (cls) {
    case "stocks":
      return [`평가손익 ${formatWonShort(value - cost)}`, `배당 연 ${formatWonShort(Math.max(0, income))}`];
    case "realEstate":
      return [`월세 월 ${formatWonShort(Math.round(income / 12))}`, life.flags.includes("re:land") ? "🐸 개구리 다수 서식" : (items[0]?.lastReturn ?? 0) < -0.05 ? "공실 1칸 😰" : "공실 없음"];
    case "business": {
      const main = items[0];
      return [
        `작년 순이익 ${formatWonShort(income)}`,
        `평점 ${stars(main?.lastReturn ?? 0)}`,
        `직원 ${Math.max(1, Math.round(value / 1500))}명`,
      ];
    }
    case "flex": {
      const burn = life.job.livingCost + life.lifestyle - (life.employed ? life.job.income : life.age >= 65 ? life.job.pension : 0);
      const liquid = life.wallet.cash + classValue(life.holdings, "safe") + classValue(life.holdings, "stocks");
      const years = burn > 0 ? liquid / burn : Infinity;
      return [
        `연 카드값 ${formatWonShort(life.lifestyle)}`,
        years === Infinity ? "통장 무한동력 ♾️" : `이대로면 ${years.toFixed(1)}년 버팀`,
        `팔로워 ${life.followers.toLocaleString("ko-KR")}`,
      ];
    }
    case "safe":
      return life.flags.includes("safe:mattress")
        ? ["연 이자 0원 (장판은 이자를 안 줌)", "쥐 출몰 위험 🐭🐭🐭"]
        : [`연 이자 ${formatWonShort(income)}`, "원금 손실 걱정 없음 😴"];
  }
}

export function AssetPanels({ life }: { life: LifeState }) {
  const classes = ASSET_CLASSES.filter((c) => life.holdings.some((h) => h.cls === c));
  if (classes.length === 0) {
    return <div className="asset-empty">💵 아직 전부 현금이다. 통장을 볼 때마다 웃음이 난다.</div>;
  }
  return (
    <div className="assets">
      {classes.map((cls) => {
        const def = gameData.themes.find((t) => t.cls === cls)!;
        const opt = themeOption(gameData, cls, life.themes[cls]);
        const items = life.holdings.filter((h) => h.cls === cls);
        const value = classValue(items, cls);
        const cost = classCost(items, cls);
        const total = cost > 0 ? value / cost - 1 : 0;
        const year = classLastReturn(items, cls);
        return (
          <motion.section key={cls} className={`asset-card cls-${cls}`} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <header>
              <div className="asset-title">
                <span>{def.emoji} {def.title}</span>
                <span className="theme-chip">{opt.emoji} {opt.label}</span>
              </div>
              <div className="asset-sum">
                <b>{formatWonShort(value)}</b>
                <motion.span key={`${life.age}-${total.toFixed(3)}`} className={`ret big ${tone(total)}`} initial={{ scale: 1.25 }} animate={{ scale: 1 }}>
                  {pct(total)}
                </motion.span>
              </div>
            </header>
            <div className="asset-year">
              올해 <span className={`ret ${tone(year)}`}>{pct(year)}</span>
              {extra(cls, items, life).map((t) => (
                <span key={t} className="asset-extra">· {t}</span>
              ))}
            </div>
            <ul className="holdings">
              {items.map((h) => {
                const r = h.cost > 0 ? h.value / h.cost - 1 : 0;
                const dead = h.value <= 0 && h.cost > 0;
                return (
                  <motion.li
                    key={h.id}
                    className={dead ? "dead" : ""}
                    animate={Math.abs(h.lastReturn) >= 0.2 ? { backgroundColor: [h.lastReturn > 0 ? "rgba(255,90,90,.28)" : "rgba(80,140,255,.28)", "rgba(255,255,255,0)"] } : {}}
                    transition={{ duration: 1.2 }}
                  >
                    <span className="h-name">{h.emoji} {h.name}</span>
                    <Spark data={h.history} />
                    <span className="h-val">{dead ? (cls === "stocks" ? "상장폐지" : "0원") : formatWonShort(h.value)}</span>
                    <span className={`ret ${tone(r)}`}>{pct(r)}</span>
                  </motion.li>
                );
              })}
            </ul>
          </motion.section>
        );
      })}
    </div>
  );
}
