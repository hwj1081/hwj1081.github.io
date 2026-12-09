// 받침에 따라 조사를 고른다: j('에오메르', '이/가') → '에오메르가'
export function j(word, pair) {
  const ch = String(word).trim().slice(-1), code = ch.charCodeAt(0) - 0xac00;
  const [a, b] = pair.split('/');
  if (code < 0 || code > 11171) return word + b; // 한글이 아니면 받침 없는 쪽
  const jong = code % 28;
  if (pair === '으로/로') return word + (jong === 0 || jong === 8 ? '로' : '으로'); // ㄹ받침은 '로'
  return word + (jong ? a : b);
}
