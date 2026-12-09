// 연대기: 플레이어 세력과 세상에 일어난 큰 일을 날짜와 함께 남긴다. DOM을 쓰지 않는다.
// fid: 플레이어와 관련 있으면 그 세력 id (플레이어 것만 남긴다), null 이면 세상의 큰 일
export function chron(st, fid, title, text) {
  if (fid && fid !== st.player) return;
  (st.chronicle ||= []).push({ date: { ...st.date }, title, text, world: !fid });
  if (st.chronicle.length > 400) st.chronicle.splice(0, st.chronicle.length - 400);
}
