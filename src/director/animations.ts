// 컷신 프리셋. 지금은 이모지 + Framer Motion으로 그린 일러스트 연출.
// 디자이너가 만든 Lottie/Rive 파일이 생기면 src에 경로를 넣고 Cutscene 컴포넌트에서 재생하면 된다.

export type Motion = "pop" | "rise" | "fall" | "pulse" | "shake" | "drift";

export interface AnimationPreset {
  bg: [string, string];
  main: string; // 가운데 큰 그림
  props?: string[]; // 주변에 흩날리는 작은 그림
  motion: Motion;
  durationMs: number;
  src?: string; // 예: "/animations/first_job.lottie"
}

const DEFAULT: AnimationPreset = { bg: ["#2a2540", "#151320"], main: "✨", motion: "pop", durationMs: 2200 };

export const ANIMATIONS: Record<string, AnimationPreset> = {
  birth: { bg: ["#ffd6c9", "#f4a3a8"], main: "👶", props: ["💗", "✨", "🍼"], motion: "pulse", durationMs: 2800 },
  pause: { bg: ["#1d2b53", "#0f1530"], main: "⏳", props: ["✦", "✧"], motion: "drift", durationMs: 1800 },
  first_word: { bg: ["#ffe9a8", "#ffc46b"], main: "🗣️", props: ["💬", "엄", "마"], motion: "pop", durationMs: 2000 },
  school: { bg: ["#bfe3ff", "#7fb8f0"], main: "🎒", props: ["✏️", "📚", "🌸"], motion: "rise", durationMs: 2200 },
  friend: { bg: ["#c8f2d4", "#7fd1a0"], main: "🤝", props: ["⭐", "😆", "🎈"], motion: "pop", durationMs: 2000 },
  accident: { bg: ["#ff9a8b", "#b83a3a"], main: "🚑", props: ["💥", "⚠️"], motion: "shake", durationMs: 2000 },
  exam: { bg: ["#e2e2ee", "#9a9ab8"], main: "📝", props: ["⏰", "💯", "😰"], motion: "shake", durationMs: 2200 },
  job: { bg: ["#d7f0c2", "#8cc56a"], main: "💼", props: ["💵", "☕", "🏢"], motion: "rise", durationMs: 2200 },
  military: { bg: ["#a9b78b", "#56633b"], main: "🪖", props: ["⭐", "🥾"], motion: "rise", durationMs: 2200 },
  graduation: { bg: ["#c9c3ff", "#7a6ee0"], main: "🎓", props: ["🎉", "🎊", "📜"], motion: "rise", durationMs: 2200 },
  love: { bg: ["#ffc4dd", "#ff7aa8"], main: "💕", props: ["💗", "💖", "🌹"], motion: "pulse", durationMs: 2400 },
  wedding: { bg: ["#fff1f6", "#ffbfd4"], main: "💍", props: ["🤍", "💐", "🕊️"], motion: "pop", durationMs: 2400 },
  baby: { bg: ["#ffe5d4", "#ffb48a"], main: "🍼", props: ["👶", "💗", "🧸"], motion: "pulse", durationMs: 2400 },
  house: { bg: ["#ffe2b8", "#e3a25c"], main: "🏠", props: ["🔑", "🪴"], motion: "rise", durationMs: 2200 },
  burnout: { bg: ["#4a4a5a", "#22222e"], main: "🫠", props: ["💤", "☁️"], motion: "fall", durationMs: 2200 },
  layoff: { bg: ["#5a6073", "#2b2f3d"], main: "📦", props: ["📄", "🍂"], motion: "fall", durationMs: 2200 },
  money: { bg: ["#fff3a8", "#f2c94c"], main: "💰", props: ["💵", "🪙", "📈"], motion: "rise", durationMs: 2200 },
  lottery: { bg: ["#fff3a8", "#ff9f43"], main: "🎰", props: ["💵", "🎉", "🪙", "✨"], motion: "shake", durationMs: 2600 },
  hospital: { bg: ["#dff5f5", "#8fd0d0"], main: "🏥", props: ["🩺", "💊"], motion: "pop", durationMs: 2000 },
  farewell: { bg: ["#3a3550", "#1a1726"], main: "🕯️", props: ["🤍", "🌙"], motion: "drift", durationMs: 2600 },
  pet: { bg: ["#ffe7c4", "#f5b971"], main: "🐶", props: ["🦴", "🐾", "💗"], motion: "pop", durationMs: 2000 },
  retire: { bg: ["#ffd9b0", "#f08a5d"], main: "💐", props: ["🌅", "👏"], motion: "rise", durationMs: 2200 },
  start: { bg: ["#d9e4ff", "#8ea6e8"], main: "🎟️", props: ["🍀", "🏢", "☕"], motion: "pop", durationMs: 2400 },
  office: { bg: ["#e5e7ef", "#a4a9bd"], main: "🏢", props: ["📄", "⏰", "☕"], motion: "rise", durationMs: 2000 },
  secret: { bg: ["#3b3456", "#17142a"], main: "🤫", props: ["🔒", "💭"], motion: "pop", durationMs: 2000 },
  promotion: { bg: ["#d7f0c2", "#8cc56a"], main: "📈", props: ["👔", "💵", "🎉"], motion: "rise", durationMs: 2000 },
  dream: { bg: ["#ffe7a3", "#ffb5c5"], main: "🐷", props: ["✨", "💤", "🎟️"], motion: "pulse", durationMs: 2200 },
  scam: { bg: ["#5a2a3a", "#1f0f16"], main: "🕳️", props: ["💸", "💸", "⚠️"], motion: "fall", durationMs: 2200 },
  stocks_up: { bg: ["#ffd1d1", "#ff6b6b"], main: "📈", props: ["🚀", "🔥", "💵"], motion: "rise", durationMs: 2200 },
  stocks_down: { bg: ["#cfe3ff", "#3d7bd9"], main: "📉", props: ["😱", "💧", "🩸"], motion: "fall", durationMs: 2200 },
  building: { bg: ["#f2e3c9", "#c49a6c"], main: "🏢", props: ["🔑", "🏗️", "📜"], motion: "rise", durationMs: 2200 },
  business: { bg: ["#ffe2b8", "#ff9f43"], main: "🏪", props: ["🧾", "👥", "💵"], motion: "pop", durationMs: 2200 },
  relatives: { bg: ["#f5e1d0", "#c99a7a"], main: "📞", props: ["👨‍👩‍👧", "💬", "🙏"], motion: "shake", durationMs: 2000 },
  news: { bg: ["#eeeeee", "#9e9e9e"], main: "📰", props: ["📸", "🎤", "📸"], motion: "shake", durationMs: 2000 },
  flex: { bg: ["#fff3a8", "#ffb000"], main: "🏎️", props: ["💎", "👜", "✨"], motion: "rise", durationMs: 2200 },
  empty: { bg: ["#4a4a5a", "#22222e"], main: "🪑", props: ["🌫️", "🕰️"], motion: "drift", durationMs: 2400 },
  donate: { bg: ["#d9f7e8", "#6fcf97"], main: "🤲", props: ["💗", "🎓", "✨"], motion: "pop", durationMs: 2200 },
  bankrupt: { bg: ["#3a1f1f", "#0d0606"], main: "📉", props: ["🧾", "💔", "🧾"], motion: "fall", durationMs: 2600 },
  tax: { bg: ["#e9e4d4", "#a39a7c"], main: "🧾", props: ["💸", "🏛️", "😩"], motion: "fall", durationMs: 2200 },
  cult: { bg: ["#ffffff", "#d9d2f5"], main: "🕊️", props: ["🙏", "✨", "👁️"], motion: "pulse", durationMs: 2400 },
  youtube: { bg: ["#ffd6d6", "#e74c3c"], main: "▶️", props: ["👍", "💬", "🔔"], motion: "pop", durationMs: 2200 },
  rat: { bg: ["#d8cbb6", "#7d6b52"], main: "🐀", props: ["💵", "💵", "🧀"], motion: "shake", durationMs: 2200 },
  blackmail: { bg: ["#2b2b3a", "#0e0e16"], main: "📱", props: ["😈", "💬", "⚠️"], motion: "shake", durationMs: 2400 },
  deepfake: { bg: ["#4a0f1f", "#12030a"], main: "📹", props: ["😱", "📢", "🔥"], motion: "shake", durationMs: 2600 },
  family_chat: { bg: ["#fff4c2", "#f5c542"], main: "💬", props: ["👨‍👩‍👧‍👦", "🙏", "🔔"], motion: "pop", durationMs: 2200 },
  lotto_shop: { bg: ["#ffe9a8", "#ff9f43"], main: "🎟️", props: ["🍀", "🏪", "✨"], motion: "pop", durationMs: 2000 },
  bank: { bg: ["#dfe9ff", "#7b9be0"], main: "🏦", props: ["🙇", "💰", "☕"], motion: "rise", durationMs: 2200 },
};

export function getAnimation(key: string | undefined): AnimationPreset {
  if (!key) return DEFAULT;
  // "first_job.lottie" 처럼 파일명으로 와도 프리셋 이름으로 찾는다
  return ANIMATIONS[key.replace(/\.(lottie|json|riv)$/, "")] ?? DEFAULT;
}
