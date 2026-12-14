// 빈 그림 요청서: node tools/art_req.mjs [--refs <json 파일>]  →  ART_REQ.md (GPT에 그대로 붙여 넣는 요청문)
// 그림이 아직 없는 것만 모은다: 주인공 신화(_myth), 떠돌이·견문 장수·전설 요괴 각성(_awake), 들판 우두머리(fb_).
// 그림을 넣은 뒤 다시 돌리면 목록이 줄어든다. --refs를 주면 묶음용 참조 그림 목록(JSON)도 쓴다 (tools/art_req_pack.py).
import { readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const D = await import(join(ROOT, 'js/data.js'));
const have = new Set(readdirSync(join(ROOT, 'assets/portraits')).filter(f => f.endsWith('.webp')).map(f => f.slice(0, -5)));

const STYLE = 'textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette, dark warm brown background, 16th century East Asia, half body portrait, low angle, dramatic rim light, no text, no watermark, no border, vertical 2:3';
const NATION_LOOK = {
  joseon: 'Joseon Korea, white and indigo silk', ming: 'Ming China, crimson and gold brocade', japan: 'Sengoku Japan, black lacquer and vermilion',
  jurchen: 'Jurchen steppe, fur and bronze scale', ryukyu: 'Ryukyu kingdom, coral red and sea blue', luzon: 'Luzon islands, woven gold and red',
  daiviet: 'Đại Việt, lacquered bronze and jade', siam: 'Ayutthaya Siam, gilded gold and deep green', portugal: 'Portuguese, burnished steel and crimson velvet',
  banten: 'Banten sultanate, batik indigo and gold', yokai: 'ancient East Asian spirit realm, swirling ink-black and ghostly gold',
};
const FAM_LOOK = { beast: 'a monstrous wild beast', thief: 'a feared bandit chief', pirate: 'a feared pirate captain', yokai: 'a terrifying yokai spirit' };
const rows = [];
const add = (group, key, name, ref, prompt) => { if (!have.has(key)) rows.push({ group, key, name, ref: have.has(ref) ? ref : null, prompt }); };

// 1. 주인공 신화
const JOB_LOOK = { sword: 'merchant-swordsman', bow: 'merchant-archer', taoist: 'merchant-taoist sage' };
for (const g of ['m', 'f']) for (const j of Object.keys(D.JOBS)) {
  const b = `hero_${g}_${j}`;
  add('주인공 신화', b + '_myth', `주인공 ${g === 'm' ? '남' : '여'} · ${D.JOBS[j].name} · 신화`, b + '_legend',
    `NEW artwork, the 5th and highest MYTHIC tier (not the reference legend art). Same face as the reference, the protagonist ${g === 'm' ? 'man' : 'woman'}, ${JOB_LOOK[j]} and leader of a great trading house, now called "Cheonsang" (heavenly merchant), robes of gold-thread silk with a merchant seal and abacus charm, transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence`);
}
// 2. 각성 (Lv120): 떠돌이 장수·견문 장수(★3), 전설 요괴(★4)
for (const [t, U] of Object.entries(D.UNITS)) {
  if (t.startsWith('hero_') || !D.AWAKEN.mult[U.rarity]) continue;
  const yokai = U.rarity === 4, base = have.has(t) ? t : U.artAlt || t;
  add(yokai ? '각성 · 전설 요괴' : '각성 · 떠돌이·견문 장수', t + '_awake', `${U.name} · 각성`, base, yokai
    ? `NEW artwork, AWAKENED form of the same creature as the reference (${U.name}, ${t.replace(/_/g, ' ')}), its true power unsealed: larger and more majestic, glowing azure-and-silver spirit fire, ancient talismans breaking apart around it, ${NATION_LOOK.yokai}, menacing yet sacred`
    : `NEW artwork, AWAKENED form of the same person as the reference (${U.name}, ${t.replace(/_/g, ' ')}), inner power awakened: glowing azure-and-silver qi aura, wind-swept robes, upgraded gear with silver inlay, ${NATION_LOOK[U.nation] || ''}, focused fierce gaze`);
}
// 3. 들판 우두머리 (fb_): 바탕 적을 크게 키운 무리의 왕
for (const [k, E] of Object.entries(D.ENEMIES)) {
  if (!E.fb) continue;
  add('들판 우두머리', k, `${E.name} (바탕: ${D.ENEMIES[E.artAlt]?.name || E.artAlt})`, E.artAlt,
    `NEW artwork, a field boss: "${E.name}", ${FAM_LOOK[E.fam] || 'a fearsome boss'}, a huge battle-scarred elder version of the reference creature/person (${String(E.artAlt).replace(/_/g, ' ')}), ruler of its territory, scars, trophies and a crude crown or mark of dominance, standing over its lair, menacing glare`);
}

const groups = {};
for (const r of rows) (groups[r.group] ||= []).push(r);
let n = 0;
const md = `# 천상 — 그려야 할 그림 요청 (${rows.length}장)

\`node tools/art_req.mjs\`가 assets/portraits를 보고 만든 목록이다. 그림을 넣은 뒤 다시 돌리면 줄어든다.

## 꼭 지켜 줄 것

- 모두 아직 없는 새 그림이다. 함께 올리는 \`ref_\` 그림은 얼굴·인물·화풍을 맞추는 참고용일 뿐, 그대로 돌려주거나 조금만 고치지 마.
- 한 번에 한 장씩, 세로 2:3. 글자·워터마크·테두리·서명 없이. 얼굴은 위쪽 1/3 안에.
- 실존 게임·작품의 캐릭터를 따라 그리지 마.
- 프롬프트 = 아래 "그림 설명" + 공통 스타일 문구.
- 파일 이름은 목록에 적힌 그대로 (예: \`baekun_awake.png\`, \`fb_bukhansan.png\`).
- 같은 묶음 안에서는 화풍을 고르게 맞춰 줘.

## 공통 스타일 문구 (모든 그림 설명 끝에 붙인다)

\`\`\`
${STYLE}
\`\`\`

${Object.entries(groups).map(([g, list]) => `## ${g} (${list.length}장)

${list.map(r => `### ${++n}. \`${r.key}.png\` — ${r.name}

- 참조 그림: ${r.ref ? `\`ref_${r.key}.png\`` : '없음 (설명만 보고 그린다)'}
- 그림 설명: ${r.prompt}`).join('\n\n')}`).join('\n\n')}
`;
writeFileSync(join(ROOT, 'ART_REQ.md'), md);
const ri = process.argv.indexOf('--refs');
if (ri > 0) writeFileSync(process.argv[ri + 1], JSON.stringify(Object.entries(groups).map(([g, list]) => ({ group: g, md: md, items: list.map(r => ({ key: r.key, ref: r.ref })) }))));
console.log(`그려야 할 그림 ${rows.length}장:`, Object.entries(groups).map(([g, l]) => `${g} ${l.length}`).join(' · '));
