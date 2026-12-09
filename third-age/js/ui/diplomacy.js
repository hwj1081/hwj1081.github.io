// 외교 화면: 세력 목록, 제안, 세력별 행동
import { tip } from './advisor.js';
import { h, icon, fmt, modal, toast, fill } from './dom.js';
import { FACTIONS, factionById } from '../data/factions.js';
import { officerById } from '../data/officers.js';
import { portrait, emblem } from '../art.js';
import { factionCities } from '../engine/state.js';
import { rulerOf } from '../engine/officers.js';
import {
  link, level, levelName, PERSONA, PERSONA_NAME, PERSONA_DESC, strength, fname,
  GIFTS, giftGain, gift, tradeRate, canTrade, trade, allyChance, proposeAlliance, truceChance, truceCost, proposeTruce,
  MARRY_COST, marriageable, marry, sendHostage, recallHostage, breakAlliance, answer,
} from '../engine/diplomacy.js';
import { j } from '../josa.js';

const pct = p => Math.round(p * 100) + '%';
const badge = (st, f) => { const lv = level(st, st.player, f); return h('span', { class: 'rel ' + lv }, levelName(lv)); };

export function diplomacyScreen(st, { onChange } = {}) {
  tip(st, 'diplomacy');
  const box = h('div', { class: 'dipl' });
  let close;
  const changed = () => { draw(); onChange?.(); };
  function proposals() {
    if (!st.proposals?.length) return null;
    const KIND = { ally: '동맹', truce: '휴전', tribute: '공물 요구' };
    return h('div', { class: 'props' }, h('h4', { class: 'sec-h' }, '들어온 제안'),
      st.proposals.map((p, i) => h('div', { class: 'prop' },
        h('img', { class: 'emb-m', src: emblem(p.from), alt: '' }),
        h('div', {}, h('b', {}, `${fname(p.from)} — ${KIND[p.type]}`),
          h('small', {}, p.type === 'ally' ? '함께 그림자에 맞서자고 한다.' : p.type === 'truce' ? `금 ${fmt(p.gold)}을 바치며 12달 휴전을 청한다.` : `금 ${fmt(p.gold)}을 바치면 6달 동안 건드리지 않겠다고 한다.`)),
        h('div', { class: 'yn' },
          h('button', { class: 'btn small gold', onclick: () => { toast(answer(st, i, true)); changed(); } }, '수락'),
          h('button', { class: 'btn small', onclick: () => { toast(answer(st, i, false)); changed(); } }, '거절')))));
  }
  function draw() {
    const rows = FACTIONS.filter(f => f.id !== st.player).map(f => {
      const alive = st.factions[f.id].alive, L = link(st, st.player, f.id);
      return h('button', { class: 'frow' + (alive ? '' : ' dead'), disabled: !alive, onclick: () => factionPanel(st, f.id, changed) },
        h('img', { class: 'emb-m', src: emblem(f.id), alt: '' }),
        h('div', { class: 'fn' }, h('b', {}, f.name), h('small', {}, alive ? `성 ${factionCities(st, f.id).length} · 병력 ${fmt(strength(st, f.id))} · ${PERSONA_NAME[PERSONA[f.id]]}` : '멸망')),
        alive ? h('div', { class: 'fr' }, badge(st, f.id), h('span', { class: 'meter rv' }, h('i', { style: { width: (L.v + 100) / 2 + '%' } })),
          L.truce > 0 ? h('small', {}, `휴전 ${L.truce}달`) : null) : null);
    });
    const me = st.factions[st.player];
    fill(box, 
      h('h2', {}, '외교'),
      h('p', { class: 'note' }, `우리: 성 ${factionCities(st, st.player).length} · 병력 ${fmt(strength(st, st.player))} · 금 ${fmt(me.gold)} · 식량 ${fmt(me.food)}`),
      proposals(),
      h('div', { class: 'flist' }, rows),
      h('p', { class: 'note' }, '관계는 매달 제자리로 조금씩 돌아간다. 진영이 다른 세력과는 우호까지만 오를 수 있다. 동맹이나 휴전 중인 세력은 칠 수 없다.'));
  }
  draw();
  close = modal(box, { cls: 'tall' });
}

function factionPanel(st, fid, changed) {
  const f = factionById[fid];
  const box = h('div', { class: 'fpanel' });
  let close;
  const act = msg => { if (msg) toast(typeof msg === 'string' ? msg : msg.text); draw(); changed(); };
  function pickOfficer(title, done) {
    const ids = Object.keys(st.officers).filter(id => marriageable(st, id)).sort((a, b) => st.officers[b].level - st.officers[a].level);
    let c2;
    c2 = modal(h('div', {}, h('h2', {}, title),
      ids.length ? ids.map(id => h('button', { class: 'cmd', onclick: () => { c2(); done(id); } },
        h('span', { class: 'cn' }, h('img', { class: 'face-s', src: portrait(officerById[id], true), alt: '' }), officerById[id].name, h('em', {}, `Lv${st.officers[id].level}`)),
        h('span', { class: 'cs' }, `충성 ${st.officers[id].loyalty}`))) : h('p', { class: 'empty' }, '보낼 수 있는 장수가 없다.')));
  }
  function draw() {
    const L = link(st, st.player, fid), lv = level(st, st.player, fid), F = st.factions[st.player];
    const rid = rulerOf(st, fid), ruler = rid && officerById[rid];
    const done = a => st.dipDone?.[fid + ':' + a] === st.date.y * 12 + st.date.m;
    const rate = tradeRate(st, fid);
    const ac = allyChance(st, fid), tc = truceChance(st, fid), tcost = truceCost(st, fid);
    const line = (label, why, ...btns) => h('div', { class: 'act' }, h('div', {}, h('b', {}, label), why ? h('small', {}, why) : null), h('div', { class: 'ab' }, btns));
    const btn = (text, ok, fn, cls = '') => h('button', { class: 'btn small ' + cls, disabled: !ok, onclick: fn }, text);
    const sameSide = f.side === factionById[st.player].side;
    const marriedTo = L.marriage && officerById[L.marriage];
    const hostage = L.hostage?.[st.player] && officerById[L.hostage[st.player]];
    fill(box, 
      h('div', { class: 'fp-head', style: { '--fc': f.color } },
        ruler ? h('img', { class: 'fp-ruler', src: portrait(ruler, true), alt: '' }) : null,
        h('div', {}, h('h2', {}, h('img', { class: 'emb-s', src: emblem(fid), alt: '' }), f.name),
          h('small', {}, `${ruler ? '군주 ' + ruler.name + ' · ' : ''}${f.side === 'free' ? '자유 진영' : '어둠 진영'} · ${PERSONA_NAME[PERSONA[fid]]}`),
          h('p', { class: 'pd' }, PERSONA_DESC[PERSONA[fid]]))),
      h('div', { class: 'relbox' }, badge(st, fid), h('span', { class: 'meter rv big' }, h('i', { style: { width: (L.v + 100) / 2 + '%' } })), h('b', {}, L.v),
        L.truce > 0 ? h('small', {}, `휴전 ${L.truce}달 남음`) : null),
      L.ally && (marriedTo || hostage) ? h('p', { class: 'note' }, `동맹${marriedTo ? ` · 혼인: ${marriedTo.name}` : ''}${hostage ? ` · 인질: ${hostage.name}` : ''}`) : null,
      line('선물', done('gift') ? '이번 달에는 이미 보냈다' : `관계 +${giftGain(st, fid, GIFTS[0])} / +${giftGain(st, fid, GIFTS[1])}`,
        ...GIFTS.map(g => btn(`금 ${g}`, !done('gift') && F.gold >= g, () => act(gift(st, fid, g))))),
      line('교역', ['ally', 'friend'].includes(lv) ? (done('trade') ? '이번 달에는 이미 했다' : '한 달 한 번') : '우호 이상이어야 한다',
        btn(`금 500 → 식량 ${fmt(rate.food)}`, canTrade(st, fid) && F.gold >= 500, () => act(trade(st, fid, 'buy'))),
        btn(`식량 1000 → 금 ${rate.gold}`, canTrade(st, fid) && F.food >= 1000, () => act(trade(st, fid, 'sell')))),
      !L.ally ? line('동맹 제안', !sameSide ? '진영이 달라 동맹을 맺을 수 없다' : done('ally') ? '이번 달에는 이미 청했다' : ac ? `받아들일 확률 ${pct(ac)}` : '관계가 55 이상이어야 한다',
        btn('사신 보내기', !!ac && !done('ally'), () => act(proposeAlliance(st, fid)), 'gold')) : null,
      lv === 'hostile' && !(L.truce > 0) ? line('휴전 제안', done('truce') ? '이번 달에는 이미 청했다' : `12달 · 받아들일 확률 ${pct(tc)} · 성공하면 금 ${fmt(tcost)}`,
        btn('사신 보내기', !!tc && !done('truce') && F.gold >= tcost, () => act(proposeTruce(st, fid)))) : null,
      L.ally ? line('혼인', marriedTo ? `${marriedTo.name}의 혼인으로 맺어져 있다` : `우리 장수 한 명이 ${f.name} 왕가와 혼례를 올린다. 관계 +20, 그 장수의 충성이 70 아래로 내려가지 않는다. 금 ${MARRY_COST}`,
        btn('혼례 올리기', !L.marriage && F.gold >= MARRY_COST, () => pickOfficer('누가 혼례를 올릴까', id => act(marry(st, fid, id))), 'gold')) : null,
      L.ally ? line('인질', hostage ? `${j(hostage.name, '이/가')} 인질로 가 있다. 불러오면 관계 −10` : '장수를 담보로 보낸다. 관계 +15, 상대가 동맹을 깨지 않는다. 우리가 동맹을 깨면 인질은 갇힌다.',
        hostage ? btn('불러오기', true, () => act(recallHostage(st, fid))) : btn('인질 보내기', true, () => pickOfficer('누구를 보낼까', id => act(sendHostage(st, fid, id))))) : null,
      line(L.ally || L.truce > 0 ? (L.ally ? '동맹 파기' : '휴전 파기') : '선전 포고', L.ally || L.truce > 0 ? '같은 진영 세력들의 신뢰가 떨어지고, 보낸 인질은 갇힌다.' : lv === 'hostile' ? '이미 전쟁 중이다' : '관계가 적대로 떨어진다.',
        btn(L.ally ? '동맹 깨기' : L.truce > 0 ? '휴전 깨기' : '선전 포고', lv !== 'hostile' || L.truce > 0, () => {
          const c3 = modal(h('div', { class: 'confirm' }, h('p', {}, `정말 ${j(f.name, '과/와')}의 관계를 끊고 전쟁을 하겠습니까?`),
            h('div', { class: 'row2' }, h('button', { class: 'btn', onclick: () => c3() }, '그만두기'),
              h('button', { class: 'btn danger', onclick: () => { c3(); const out = breakAlliance(st, fid); act(out[0] || `${j(f.name, '과/와')} 전쟁에 들어갔다.`); } }, '전쟁'))));
        }, 'danger')));
  }
  draw();
  close = modal(box, { cls: 'tall' });
}
