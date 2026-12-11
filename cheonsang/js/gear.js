// 능력치 v0.14: 공통(체력·공격·방어·속도·치명·회피) + 역할 고유 능력치, 역할 전용 무기, 부가 옵션, 세트
// DOM 없음. data.js만 읽는다.
import { UNITS, CHARMS, roleOf, CRIT_MULT } from './data.js';

// 역할 고유 능력치
export const ROLE_STAT = {
  grd: { k: 'block',  name: '막기',     desc: '공격을 막을 확률. 막으면 피해가 절반',            per: 0.03 },
  asl: { k: 'pierce', name: '관통',     desc: '때릴 때 적 방어를 무시하는 비율',                 per: 0.03 },
  sht: { k: 'cdmg',   name: '치명피해', desc: '치명타가 터질 때 피해 배율',                      per: 0.10 },
  tac: { k: 'weak',   name: '약화력',   desc: '때린 적의 방어를 깎는 비율 (공격은 그 절반)',     per: 0.02 },
  med: { k: 'heal',   name: '치유력',   desc: '한 번에 치료하는 양 (공격력의 배수)',             per: 0.12 },
};
// 보여 주는 방법
export const STAT_FMT = {
  crit: v => `${Math.round(v * 100)}%`, eva: v => `${Math.round(v * 100)}%`,
  block: v => `${Math.round(v * 100)}%`, pierce: v => `${Math.round(v * 100)}%`, weak: v => `${Math.round(v * 100)}%`,
  cdmg: v => `×${(Math.round(v * 100) / 100).toFixed(2)}`, heal: v => `×${(Math.round(v * 100) / 100).toFixed(2)}`,
};
export const SUB_NAME = { crit: '치명', eva: '회피', block: '막기', pierce: '관통', cdmg: '치명피해', weak: '약화력', heal: '치유력' };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// 병종 기본값: 공통은 역할과 속도로, 역할 고유는 그 병종의 체격·힘으로 갈린다.
// 예) 등패수(방어 11)는 막기가 높고, 철포병(느림)은 치명피해가, 궁수(빠름)는 치명 확률이 높다.
export function baseSub(D, rarity = 1) {
  const r = roleOf(D), up = 1 + 0.05 * Math.max(0, rarity - 1);
  const o = {
    crit: 0.05 + (r === 'sht' ? 0.03 + Math.max(0, D.spd - 9) * 0.02 : r === 'asl' ? 0.02 : 0),
    eva: r === 'grd' ? 0 : clamp(0.02 + (D.spd - 9) * 0.015, 0, 0.12),
    cdmg: CRIT_MULT, block: 0, pierce: 0, weak: 0, heal: 0,
  };
  if (r === 'grd') o.block = clamp(0.25 + (D.def - 8) * 0.015, 0.2, 0.4) * up;
  if (r === 'asl') o.pierce = clamp(0.1 + Math.max(0, D.atk - 12) * 0.01, 0.1, 0.25) * up;
  if (r === 'sht') o.cdmg = (1.8 + Math.max(0, 10 - D.spd) * 0.1) * up;
  if (r === 'tac') o.weak = clamp(0.2 + Math.max(0, D.atk - 12) * 0.01, 0.2, 0.3) * up;
  if (r === 'med') o.heal = (1.8 + Math.max(0, D.hp - 100) / 250) * up;
  if (D.sub) Object.assign(o, D.sub);
  return o;
}

// 역할 전용 무기 이름
export function weaponName(T) {
  const r = roleOf(T);
  if (r === 'grd') return '방패';
  if (r === 'tac') return '병서';
  if (r === 'med') return '약상자';
  if (r === 'sht') return /[銃南砲]/.test(T.mark || '') || /총|포/.test(T.name) ? '총' : '활';
  return T.cls === 'cav' ? '창' : '칼';
}
// 무기 등급 1마다 역할 고유 능력치가 오른다
export const roleGearBonus = (T, tier) => tier * ROLE_STAT[roleOf(T)].per;

// ---------- 부가 옵션 ----------
// 제작할 때 1~2개가 붙는다. 값은 등급에 비례. 대장간에서 다시 뽑을 수 있다.
export const AFFIX = {
  hp:   { name: '체력',   per: 0.03,  fmt: v => `체력 +${Math.round(v * 100)}%` },
  atk:  { name: '공격',   per: 0.025, fmt: v => `공격 +${Math.round(v * 100)}%` },
  def:  { name: '방어',   per: 0.03,  fmt: v => `방어 +${Math.round(v * 100)}%` },
  spd:  { name: '속도',   per: 0.02,  fmt: v => `속도 +${Math.round(v * 100)}%` },
  crit: { name: '치명',   per: 0.015, fmt: v => `치명 +${Math.round(v * 100)}%` },
  eva:  { name: '회피',   per: 0.01,  fmt: v => `회피 +${Math.round(v * 100)}%` },
  role: { name: '역할',   per: 0.5 },   // 역할 고유 능력치: 무기 등급 보너스의 절반 × 등급
};
export function affixText(T, [k, v]) {
  if (k !== 'role') return AFFIX[k].fmt(v);
  const R = ROLE_STAT[roleOf(T)];
  return `${R.name} +${R.k === 'cdmg' || R.k === 'heal' ? (Math.round(v * 100) / 100).toFixed(2) : Math.round(v * 100) + '%'}`;
}
export function rollAffixes(T, tier, rnd = Math.random) {
  const keys = Object.keys(AFFIX), n = rnd() < 0.4 ? 2 : 1, out = [];
  while (out.length < n) {
    const k = keys[Math.floor(rnd() * keys.length)];
    if (out.some(x => x[0] === k)) continue;
    const per = k === 'role' ? ROLE_STAT[roleOf(T)].per * AFFIX.role.per : AFFIX[k].per;
    out.push([k, Math.round(per * tier * (0.6 + 0.4 * rnd()) * 1000) / 1000]);
  }
  return out;
}
export const REROLL = { cost: tier => 200 * tier, mat: tier => tier >= 3 ? 'spirit' : 'hide' };

// ---------- 세트 ----------
// 무기·갑옷은 만들 때 계열을 고르고, 장신구는 종류마다 계열이 정해져 있다. 같은 계열 2개·3개에 효과
export const SETS = {
  tiger:  { name: '맹호', icon: '虎', two: { atk: 0.06 }, three: { crit: 0.08, cdmg: 0.2 }, desc2: '공격 +6%', desc3: '치명 +8%, 치명피해 +0.2' },
  turtle: { name: '현무', icon: '龜', two: { def: 0.08 }, three: { hp: 0.1, ward: 0.06 }, desc2: '방어 +8%', desc3: '체력 +10%, 받는 피해 −6%' },
  crane:  { name: '청학', icon: '鶴', two: { spd: 0.06 }, three: { sp: 0.2, eva: 0.05 }, desc2: '속도 +6%', desc3: '필살 게이지 +20%, 회피 +5%' },
};
export const SET_ORDER = ['tiger', 'turtle', 'crane'];
const CHARM_SET = {
  claw: 'tiger', tiger_fang: 'tiger', kiji_ember: 'tiger', spider_knot: 'tiger', dk_bell: 'tiger', leech: 'tiger', fox_bead: 'tiger',
  turtle: 'turtle', jiang_tal: 'turtle', bulga_iron: 'turtle', sea_conch: 'turtle', jiao_scale: 'turtle',
  wind: 'crane', dragon: 'crane', scholar: 'crane', tengu_fan: 'crane', nine_feather: 'crane', white_pearl: 'crane',
};
export const charmSet = kind => CHARM_SET[kind] || (CHARMS[kind] ? SET_ORDER[Object.keys(CHARMS).indexOf(kind) % 3] : null);
export const itemSet = (it, slot) => !it ? null : (slot === 'r' || it.kind) ? charmSet(it.kind) : it.set || null;
// 역할에 맞는 기본 계열 (옛 장비 옮길 때, 처음 만들 때)
export const defaultSet = T => ({ grd: 'turtle', med: 'crane', tac: 'crane' })[roleOf(T)] || 'tiger';
export function setCount(eq) {
  const n = {};
  for (const k of ['w', 'h', 'a', 'r']) { const x = itemSet(eq?.[k], k); if (x) n[x] = (n[x] || 0) + 1; }
  return n;
}
// 켜진 세트 효과 합계와 설명
export function setBonus(eq) {
  const n = setCount(eq), o = {}, on = [];
  for (const [k, c] of Object.entries(n)) {
    if (c < 2) continue;
    const S = SETS[k]; on.push({ k, c });
    for (const part of c >= 3 ? [S.two, S.three] : [S.two]) for (const [x, v] of Object.entries(part)) o[x] = (o[x] || 0) + v;
  }
  return { o, on, n };
}

// 옛 저장: 계열 없는 무기·갑옷에 역할 기본 계열을 준다
export function migrateGear(s) {
  for (const u of s.units || []) {
    const T = UNITS[u.tid]; if (!T || !u.eq) continue;
    for (const k of ['w', 'a']) if (u.eq[k] && !u.eq[k].set) u.eq[k].set = defaultSet(T);
  }
  for (const it of s.player?.bag || []) if ((it.slot === 'w' || it.slot === 'a') && !it.set) it.set = 'tiger';
}
