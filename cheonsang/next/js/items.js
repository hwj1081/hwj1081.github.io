// 장비 2판 (v0.18): 얻는 장비 + 만드는 장비. DOM 없음.
// 장비 = { id, slot: w|h|a, g: 등급 0~4, ilv: 장비 레벨, pw: 힘(옛 '제작 등급'과 같은 눈금), plus, set, ax: 부가 옵션, nm: 이름, role·wk(무기), nat(나라 모양), uq(명품), lock }
// 장신구(r)는 예전대로 { kind, plus } (종류마다 효과가 정해진 노리개·부적).
import { UNITS, CHARMS, MATS, CITIES, roleOf, toOldLv, toNewLv, v1Lv, MAX_LEVEL } from './data.js';
import { ROLE_STAT, AFFIX, weaponName, SET_ORDER } from './gear.js';

export const SLOTS = { w: '무기', h: '투구', a: '갑옷', r: '장신구' };
export const SLOT_ORDER = ['w', 'h', 'a', 'r'];
export const GRADES = [
  { name: '흔함', adj: '낡은',   color: '#a8a29a', pw: 1.0, ax: 0 },
  { name: '좋음', adj: '튼튼한', color: '#7cc47f', pw: 1.6, ax: 1 },
  { name: '희귀', adj: '정교한', color: '#5fa2e0', pw: 2.3, ax: 2 },
  { name: '영웅', adj: '이름난', color: '#b47de0', pw: 3.1, ax: 2 },
  { name: '전설', adj: '전설의', color: '#f0bd45', pw: 4.0, ax: 3 },
  { name: '신화', adj: '신화의', color: '#ff6b6b', pw: 5.0, ax: 3 },   // 새 시대: 전설보다 힘 +25%와 신화 효과 하나. 대요괴·탑 꼭대기·원정에서만, 선물 불가
];
// 신화 장비의 고유 효과 (칸마다 둘 중 하나)
export const MYTH_FX = {
  payong:  { name: '파천',   slot: 'w', eff: { atk: 0.15 }, desc: '공격 +15%' },
  noejeong:{ name: '뇌정',   slot: 'w', eff: { crit: 0.1, spd: 0.05 }, desc: '치명 +10% · 속도 +5%' },
  hyeolyong:{ name: '혈룡',  slot: 'w', eff: { drain: 0.1, atk: 0.05 }, desc: '흡혈 +10% · 공격 +5%' },
  cheonmyeong:{ name: '청명', slot: 'h', eff: { sp: 0.25 }, desc: '필살 게이지 +25%' },
  cheollian:{ name: '천리안', slot: 'h', eff: { eva: 0.08, crit: 0.05 }, desc: '회피 +8% · 치명 +5%' },
  geumgang:{ name: '금강',   slot: 'a', eff: { def: 0.15, ward: 0.08 }, desc: '방어 +15% · 받는 피해 −8%' },
  yongrin: { name: '용린',   slot: 'a', eff: { hp: 0.2 }, desc: '체력 +20%' },
};
export const isMyth = it => gradeOf(it) === 5;
// 장비 레벨이 높을수록 같은 등급도 세다 (옛 레벨 1 → ×0.5, 옛 60 → ×1.04, 옛 100 → ×1.4)
export const lvF = ilv => 0.5 + 0.9 * toOldLv(Math.max(1, ilv)) / 100;
export const itemPw = (g, ilv, roll = 1) => Math.round(GRADES[g].pw * lvF(ilv) * roll * 100) / 100;
export const LV_GAP = 5;   // 용병 레벨이 장비 레벨−5 이상이면 낀다
export const gradeOf = it => it ? (it.g ?? (it.kind ? (CHARMS[it.kind]?.legend ? 4 : 2) : Math.min(4, it.tier || 0))) : -1;
export const pwOf = it => it ? (it.pw ?? it.tier ?? 0) : 0;

// ---------- 무기 종류와 나라별 이름 ----------
export const WK = { shield: '방패', sword: '칼', spear: '창', bow: '활', gun: '총', book: '병서', med: '약상자' };
const WK_ROLE = { shield: 'grd', sword: 'asl', spear: 'asl', bow: 'sht', gun: 'sht', book: 'tac', med: 'med' };
export const wkOf = T => ({ '방패': 'shield', '병서': 'book', '약상자': 'med', '총': 'gun', '활': 'bow', '창': 'spear', '칼': 'sword' })[weaponName(T)] || 'sword';
const NAMES = {
  w: {
    shield: { joseon: '등패', ming: '원패', japan: '데타테', _: '방패' },
    sword:  { joseon: '환도', ming: '묘도', japan: '타치', _: '칼' },
    spear:  { joseon: '장창', ming: '낭선', japan: '야리', _: '창' },
    bow:    { joseon: '각궁', ming: '장궁', japan: '유미', _: '활' },
    gun:    { joseon: '승자총통', ming: '삼안총', japan: '뎃포', _: '화승총' },
    book:   { joseon: '병학통', ming: '기효신서', japan: '군학서', _: '병서' },
    med:    { joseon: '침통', ming: '약상자', japan: '약롱', _: '약상자' },
  },
  h: { joseon: '간주형 투구', ming: '첨주', japan: '카부토', _: '투구' },
  a: { joseon: '두정갑', ming: '면갑', japan: '오도로이', _: '갑옷' },
};
export const NAT = { joseon: '조선', ming: '명', japan: '일본', _: '남방' };
export const natOf = f => (f === 'joseon' || f === 'ming' || f === 'japan') ? f : '_';
const baseName = it => (it.slot === 'w' ? NAMES.w[it.wk || 'sword']?.[it.nat || '_'] : NAMES[it.slot]?.[it.nat || '_']) || SLOTS[it.slot] || '장비';

// ---------- 명품 (고유 이름·고유 효과, 전설 등급) ----------
// eff 키: hp·atk·def·spd(%), crit·eva, sp(필살 게이지), drain(흡혈), ward(받는 피해−), exp, role(역할 능력치 +, 그 역할 단위)
export const UNIQUE = {
  heuk_scale:  { name: '흑룡 비늘 갑옷', slot: 'a', eff: { ward: 0.08, hp: 0.06 }, from: ['heukryong'], tale: '검은 용의 비늘을 엮은 갑옷. 칼날이 미끄러진다.' },
  eung_wing:   { name: '응룡 깃 투구', slot: 'h', eff: { sp: 0.15, spd: 0.04 }, from: ['eungryong'], tale: '날개 달린 옛 용의 깃을 꽂은 투구.' },
  giant_helm:  { name: '거인 뼈 투구', slot: 'h', eff: { hp: 0.12, def: 0.06 }, from: ['daidara'], tale: '산을 옮긴 거인의 뼛조각으로 두드려 만들었다.' },
  garuda_bow:  { name: '금시조 깃 활', slot: 'w', wk: 'bow', eff: { crit: 0.08, role: 0.3 }, from: ['garuda'], tale: '금빛 큰 새의 깃을 시위에 매었다.' },
  dk_club:     { name: '도깨비 방망이', slot: 'w', wk: 'sword', eff: { atk: 0.08, drain: 0.04 }, from: ['dokkaebi'], tale: '두드리면 금 나와라 뚝딱… 이 아니라 적이 쓰러진다.' },
  fox_fan:     { name: '구미호 꼬리 부채', slot: 'w', wk: 'book', eff: { sp: 0.12, eva: 0.04 }, from: ['gumiho'], tale: '아홉 꼬리 털로 엮은 부채. 펼치면 눈이 흐려진다.' },
  gangsi_mail: { name: '강시왕 철갑', slot: 'a', eff: { ward: 0.06, def: 0.06 }, from: ['gangsi'], tale: '죽어서도 벗지 않았다는 쇠 갑옷.' },
  tengu_cap:   { name: '텐구 깃 투구', slot: 'h', eff: { spd: 0.06, eva: 0.04 }, from: ['tengu'], tale: '산 요괴의 깃이 바람을 부른다.' },
  sangun_hide: { name: '산군 가죽 갑옷', slot: 'a', eff: { atk: 0.05, crit: 0.05 }, from: ['sangun'], tale: '산의 임금, 큰 범의 가죽.' },
  snake_shield:{ name: '백사 비늘 방패', slot: 'w', wk: 'shield', eff: { role: 0.06, ward: 0.04 }, from: ['baeksa'], tale: '흰 뱀 비늘이 화살을 튕겨 낸다.' },
  orochi_spear:{ name: '오로치 송곳니 창', slot: 'w', wk: 'spear', eff: { role: 0.06, drain: 0.05 }, from: ['orochi'], tale: '여덟 머리 뱀의 송곳니를 창날로 삼았다.' },
  naga_box:    { name: '나가 보주 약상자', slot: 'w', wk: 'med', eff: { role: 0.3, hp: 0.06 }, from: ['naga'], tale: '뱀 왕의 보주가 상처를 아물게 한다.' },
  bozu_hat:    { name: '바다중 삿갓', slot: 'h', eff: { ward: 0.05, hp: 0.06 }, from: ['umibozu'], tale: '파도 속 거인의 삿갓. 물보라도 막는다.' },
  spider_gun:  { name: '거미줄 화승총', slot: 'w', wk: 'gun', eff: { crit: 0.06, spd: 0.03 }, from: ['tsuchigumo'], tale: '거미 요괴의 실로 감은 총. 불이 꺼지지 않는다.' },
};
export const UNIQUE_BY_BOSS = Object.fromEntries(Object.entries(UNIQUE).flatMap(([k, U]) => U.from.map(b => [b, k])));
export const EFF_NAME = { hp: '체력', atk: '공격', def: '방어', spd: '속도', crit: '치명', eva: '회피', sp: '필살 게이지', drain: '흡혈', ward: '받는 피해 −', exp: '경험치' };
export function effText(eff, role) {
  return Object.entries(eff || {}).map(([k, v]) => {
    if (k === 'role') { const R = role && ROLE_STAT[role]; return R ? `${R.name} +${R.k === 'cdmg' || R.k === 'heal' ? v.toFixed(2) : Math.round(v * 100) + '%'}` : '역할 능력치 +'; }
    return `${EFF_NAME[k]} ${k === 'ward' ? '' : '+'}${Math.round(v * 100)}%`;
  }).join(' · ');
}

// ---------- 만들기 ----------
const R = () => Math.random();
const pickW = (w, rnd = R) => { const t = w.reduce((a, b) => a + b, 0); let x = rnd() * t; for (let i = 0; i < w.length; i++) { x -= w[i]; if (x < 0) return i; } return w.length - 1; };
let idSeq = 0;
const newId = () => Date.now().toString(36) + (idSeq++).toString(36) + Math.floor(R() * 1296).toString(36);
// 부가 옵션: 등급마다 개수, 값은 힘(pw)에 비례. 역할 옵션은 무기에만 (역할이 정해져 있으니 값을 바로 적는다)
export function rollAx(g, pw, slot, role, rnd = R) {
  const keys = Object.keys(AFFIX).filter(k => k !== 'role' || (slot === 'w' && role));
  const n = GRADES[g].ax, out = [];   // v0.19: 등급마다 옵션 수 고정
  while (out.length < Math.min(n, keys.length)) {
    const k = keys[Math.floor(rnd() * keys.length)];
    if (out.some(x => x[0] === k)) continue;
    const per = k === 'role' ? ROLE_STAT[role].per * AFFIX.role.per : AFFIX[k].per;
    out.push([k, Math.round(per * pw * (0.6 + 0.4 * rnd()) * 1000) / 1000]);
  }
  return out;
}
export function makeItem({ slot, g = 0, ilv = 1, role, wk, nat = '_', uq, set, roll } = {}) {
  if (uq) { const U = UNIQUE[uq]; slot = U.slot; g = 4; wk = U.wk || wk; }
  if (slot === 'w') { wk ??= ({ grd: 'shield', asl: R() < 0.5 ? 'sword' : 'spear', sht: R() < 0.6 ? 'bow' : 'gun', tac: 'book', med: 'med' })[role || 'asl']; role = WK_ROLE[wk]; }
  ilv = Math.max(1, Math.min(MAX_LEVEL, Math.round(ilv)));
  const pw = itemPw(g, ilv, roll ?? (0.92 + 0.16 * R()));
  const it = { id: newId(), slot, g, ilv, pw, plus: 0, set: set || SET_ORDER[Math.floor(R() * 3)], ax: rollAx(g, pw, slot, role), nat };
  if (slot === 'w') { it.wk = wk; it.role = role; }
  if (uq) it.uq = uq;
  if (g === 5) { const L = Object.keys(MYTH_FX).filter(k => MYTH_FX[k].slot === slot); it.mf = L[Math.floor(R() * L.length)]; it.bound = true; }
  it.nm = uq ? UNIQUE[uq].name : g === 5 ? `${MYTH_FX[it.mf].name} ${baseName(it)}` : `${GRADES[g].adj} ${baseName(it)}`;
  return it;
}
export const itemName = it => !it ? '' : it.kind ? (CHARMS[it.kind]?.name || '장신구') : it.box ? (BOX[it.box]?.name || '상자') : it.nm || `${GRADES[gradeOf(it)]?.adj || ''} ${baseName({ wk: 'sword', nat: '_', ...it })}`;
// 낄 수 있나: 레벨, 무기는 역할
export function canWear(u, it) {
  if (!u || !it) return '장비가 없습니다';
  if (it.slot === 'r') return null;
  if ((it.ilv || 1) - LV_GAP > u.lv) return `Lv${(it.ilv || 1) - LV_GAP} 이상이어야 낀다`;
  if (it.slot === 'w' && it.role && it.role !== roleOf(UNITS[u.tid])) return `${WK[it.wk] || '이 무기'}는 이 용병의 역할에 맞지 않는다`;
  return null;
}

// ---------- 떨어지는 장비 ----------
// 등급 가중치 [흔함, 좋음, 희귀, 영웅, 전설]
export const DROP = {
  field: { chance: 0.12, per: 0.04, w: [60, 30, 9, 1, 0] },        // 길 위·사냥 (두목 하나마다 +4%)
  war:   { chance: 0.2, per: 0.03, w: [35, 42, 19, 4, 0] },
  den:   { chance: 1, w: [5, 40, 38, 16, 1] },                     // 산채 두령
  boss:  { chance: 1, w: [0, 25, 45, 26, 4], uq: 0.12 },           // 전설 요괴 보스 (고유 명품 12%)
};
export const BOX = {
  1: { name: '나무 상자', w: [0, 60, 35, 5, 0] },
  2: { name: '쇠 상자', w: [0, 0, 62, 32, 6] },
  3: { name: '금 상자', w: [0, 0, 0, 72, 28], uq: 0.15 },
};
// 무엇을 떨어뜨릴지: 칸은 무기 40·투구 30·갑옷 30, 무기 역할은 70%가 파티 안 역할
export function rollItem({ w, ilv, roles = [], nat = '_', uqFrom, uqChance = 0 }) {
  const g = pickW(w);
  if (g === 4 || uqChance) {
    const uq = uqFrom && UNIQUE_BY_BOSS[uqFrom] ? UNIQUE_BY_BOSS[uqFrom] : null;
    if (uqChance && R() < uqChance) {
      const pool = uq ? [uq] : Object.keys(UNIQUE);
      return makeItem({ uq: pool[Math.floor(R() * pool.length)], ilv, nat });
    }
  }
  const slot = ['w', 'w', 'w', 'w', 'h', 'h', 'h', 'a', 'a', 'a'][Math.floor(R() * 10)];
  const role = slot === 'w' ? (roles.length && R() < 0.7 ? roles[Math.floor(R() * roles.length)] : ['grd', 'asl', 'sht', 'tac', 'med'][Math.floor(R() * 5)]) : null;
  return makeItem({ slot, g, ilv, role, nat });
}

// ---------- 분해·팔기 ----------
const ENH_MAT = { 0: 'iron', 1: 'iron', 2: 'iron', 3: 'spirit', 4: 'spirit', 5: 'star' };
export function salvageOf(it) {
  if (it.slot === 'r' || it.kind) return CHARMS[it.kind]?.legend ? { spirit: 5 } : { iron: 1 + Math.floor((it.plus || 0) / 2), spirit: (it.plus || 0) >= 3 ? 1 : 0 };
  const g = gradeOf(it);
  const out = [{ iron: 1 }, { iron: 3 }, { iron: 4 }, { iron: 2, spirit: 1 }, { spirit: 3, star: 1 }, { star: 3, dragon: 1 }][g];
  const o = { ...out }, m = ENH_MAT[g];
  if (it.plus) o[m] = (o[m] || 0) + Math.floor(it.plus / 2);
  return o;
}
export function sellOf(it) {
  if (it.slot === 'r' || it.kind) return CHARMS[it.kind]?.legend ? 6000 : 400 + (it.plus || 0) * 100;
  return Math.round(((20 + Math.round(v1Lv(it.ilv || 1)) * 4) * [1, 2, 4, 8, 16, 32][gradeOf(it)] + (it.plus || 0) * 60) / 10) * 10;
}
export const enhMat = it => ENH_MAT[gradeOf(it)] || 'iron';

// ---------- 옛 장비 옮기기 ----------
// 예전 제작 등급(철제·강철·명품·전설 = 1~4)은 등급 좋음~전설로, 힘은 그대로(pw = 옛 등급).
export function migrateItem(it, slot, u, nat) {
  if (!it || it.g != null || it.kind || slot === 'r') return it;
  const T = u ? UNITS[u.tid] : null, tier = Math.max(1, Math.min(4, it.tier || 1));
  const o = { ...it, id: it.id || newId(), slot, g: tier, ilv: u ? u.lv : 1, pw: tier, nat: nat || '_' };
  if (slot === 'w') { o.wk = T ? wkOf(T) : 'sword'; o.role = T ? roleOf(T) : null; }   // 가방에 있던 옛 무기는 아무 역할이나
  delete o.tier;
  o.nm = `${GRADES[o.g].adj} ${baseName(o)}`;
  return o;
}
