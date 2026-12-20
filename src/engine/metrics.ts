import type { AssetClass, Holding, LifeState, Metric, Wallet } from "./types";

export function classValue(holdings: Holding[], cls: AssetClass): number {
  let v = 0;
  for (const h of holdings) if (h.cls === cls) v += h.value;
  return v;
}

export function classCost(holdings: Holding[], cls: AssetClass): number {
  let v = 0;
  for (const h of holdings) if (h.cls === cls) v += h.cost;
  return v;
}

/** 작년 한 해 그 테크의 가치 변화율 (가치 가중 평균) */
export function classLastReturn(holdings: Holding[], cls: AssetClass): number {
  let before = 0;
  let after = 0;
  for (const h of holdings) {
    if (h.cls !== cls) continue;
    after += h.value;
    before += h.prevValue;
  }
  return before > 0 ? after / before - 1 : 0;
}

export function netWorth(wallet: Wallet, holdings: Holding[]): number {
  let v = wallet.cash - wallet.debt;
  for (const h of holdings) v += h.value;
  return v;
}

export const stateNetWorth = (s: LifeState) => netWorth(s.wallet, s.holdings);

export function metric(state: LifeState, m: Metric): number {
  switch (m) {
    case "netWorth": return stateNetWorth(state);
    case "cash": return state.wallet.cash;
    case "debt": return state.wallet.debt;
    case "lifestyle": return state.lifestyle;
    case "followers": return state.followers;
    case "safe": case "stocks": case "realEstate": case "business": case "flex":
      return classValue(state.holdings, m);
    case "stockReturn": return classLastReturn(state.holdings, "stocks") * 100;
    case "health": case "happiness": case "relations":
      return state.stats[m];
    case "yearsSinceWin": return state.age - state.winner.age;
    case "age": return state.age;
    case "investedPct": case "flexPct": {
      // 가진 것(현금 + 자산) 중 투자(예금·주식·부동산·사업) 또는 플렉스 비율 (%)
      const assets = Math.max(0, state.wallet.cash) + state.holdings.reduce((a, h) => a + h.value, 0);
      if (assets <= 0) return 0;
      const part = m === "flexPct" ? classValue(state.holdings, "flex") : state.holdings.reduce((a, h) => a + (h.cls === "flex" ? 0 : h.value), 0);
      return (part / assets) * 100;
    }
  }
}
