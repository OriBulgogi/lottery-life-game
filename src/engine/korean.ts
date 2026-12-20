/** 받침에 맞춰 "로"/"으로"를 붙인다. ㄹ 받침은 "로" (예: 회사원으로, 질환으로, 노환으로, 사고로) */
export function withRo(word: string): string {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  if (code < 0 || code > 11171) return `${word}(으)로`;
  const jong = code % 28;
  return jong === 0 || jong === 8 ? `${word}로` : `${word}으로`;
}
