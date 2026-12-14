// 신화 그림 요청서 만들기: node tools/myth_art.mjs  →  MYTH_ART.md
// 새 시대 신화 전직(Lv160)의 용병 그림 <병종>_myth, 주인공 hero_<성별>_<직업>_myth.
// assets/portraits 를 보고 이미 있는 그림은 '있음'으로 빼고, 그려야 할 것만 표에 남긴다. 그림을 넣은 뒤 다시 돌리면 된다.
import { readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const D = await import(join(ROOT, 'next/js/data.js'));
const have = new Set(readdirSync(join(ROOT, 'assets/portraits')).filter(f => f.endsWith('.webp')).map(f => f.slice(0, -5)));

const NATION_LOOK = {
  joseon: 'Joseon Korea, white and indigo silk, phoenix and crane motifs',
  ming: 'Ming China, crimson and gold brocade, coiling dragon motifs',
  japan: 'Sengoku Japan, black lacquer and vermilion, rising wave and flame motifs',
  jurchen: 'Jurchen steppe, fur and bronze scale, wolf and eagle motifs',
  ryukyu: 'Ryukyu kingdom, coral red and sea blue, shisa lion motifs',
  luzon: 'Luzon islands, woven gold and red, sun and sea-serpent motifs',
  daiviet: 'Đại Việt, lacquered bronze and jade, Lạc bird and dragon motifs',
  siam: 'Ayutthaya Siam, gilded pagoda gold and deep green, naga serpent motifs',
  portugal: 'Portuguese, burnished steel and crimson velvet, compass rose and cross motifs',
  banten: 'Banten sultanate, batik indigo and gold, garuda and kris motifs',
  yokai: 'ancient East Asian spirit realm, swirling ink-black and ghostly gold, eerie divine aura',
};
const MYTH_YOKAI = 'MYTHIC ascension: the same creature awakened into a great divine spirit, radiant gold-and-crimson aura, glowing sacred markings, ink-brush clouds and sparks of light swirling around, majestic and terrifying';
const MYTH_LOOK = 'MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence';

// 참조로 함께 올릴 그림: 가장 높은 단계의 이미 있는 그림
const ref = tid => {
  const LF = D.LEGEND_FORM[tid]?.art;
  for (const k of [tid + '_legend', LF, tid + '_hero', tid + '_elite', tid]) if (k && have.has(k)) return k;
  return tid;
};
const rows = [];
for (const [tid, U] of Object.entries(D.UNITS)) {
  if (tid.startsWith('hero_')) continue;
  const LF = D.LEGEND_FORM[tid];
  const kind = U.rarity === 4 ? '요괴' : U.rarity === 3 ? '고수' : '병종';
  const who = U.rarity === 4 ? `the yokai ${tid.replace(/_/g, ' ')} awakened as a great divine spirit` : LF ? `${LF.name} (legendary form of the ${tid.replace(/_/g, ' ')})` : `${U.name} master (${tid.replace(/_/g, ' ')})`;
  rows.push({ key: tid + '_myth', group: D.FACTIONS[U.nation]?.name || '요괴', name: `${U.name}${LF ? ` · ${LF.name}` : ''}`, mark: U.mark, kind, ref: ref(tid),
    prompt: `same character as the reference image, ${who}, ${NATION_LOOK[U.nation] || NATION_LOOK.yokai}. ${U.rarity === 4 ? MYTH_YOKAI : MYTH_LOOK}` });
}
const JOB_LOOK = { sword: 'merchant-swordsman leader of a great trading house', bow: 'merchant-archer leader of a great trading house', taoist: 'merchant-taoist sage leader of a great trading house' };
for (const g of ['m', 'f']) for (const j of Object.keys(D.JOBS)) {
  const b = `hero_${g}_${j}`, r = [b + '_legend', b + '_hero', b + '_elite', b].find(k => have.has(k)) || b;
  rows.push({ key: b + '_myth', group: '주인공', name: `주인공 ${g === 'm' ? '남' : '여'} · ${D.JOBS[j].name}`, mark: '商', kind: '주인공', ref: r,
    prompt: `same character as the reference image, the protagonist ${g === 'm' ? 'man' : 'woman'}, ${JOB_LOOK[j]}, now called "Cheonsang" (heavenly merchant), robes of gold-thread silk with a merchant seal and abacus charm, ${MYTH_LOOK}` });
}
const need = rows.filter(r => !have.has(r.key)), done = rows.filter(r => have.has(r.key));

const md = `# 천상 — 신화 그림 요청서 (새 시대)

\`node tools/myth_art.mjs\`가 assets/portraits를 보고 만든 목록이다. **여기 '그려야 할 그림'에 있는 것만 그린다.** 손으로 고치지 말고, 그림을 넣은 뒤 다시 돌린다.
**남은 그림 ${need.length}장 / 전체 ${rows.length}장** (병종·고수·요괴 ${rows.length - 6}장 + 주인공 6장)

그림이 오기 전에는 게임이 **전설 그림 + 금빛 테두리·빛 효과**로 대신 보여 준다. 그림 파일이 들어오면 곧바로 신화 용병에게 쓰인다 (\`art.js\`의 \`_myth\`).

## GPT에게 줄 때 붙일 말

\`\`\`
아래 표의 그림만 한 번에 한 장씩 그려 줘. 각 그림마다 "참조 그림" 칸의 그림을 함께 올릴 테니,
같은 인물·같은 얼굴·같은 화풍으로, 신화 단계로 오른 모습으로 그려 줘.
프롬프트 = "그림 설명" + 아래 공통 스타일 문구. 세로 2:3, 글자·워터마크·테두리·서명은 넣지 마.
얼굴은 그림 위쪽 1/3 안에 오게 해 줘 (카드 아래가 잘릴 수 있다). 실존 게임·작품의 캐릭터를 따라 그리지 마.
파일 이름은 표의 "파일 이름" 그대로 (예: joseon_archer_myth.png).
\`\`\`

공통 스타일 문구 (초상화, 세로 2:3):

\`\`\`
textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette with luminous gold highlights, dark warm brown background, 16th century East Asia, half body portrait, low angle, dramatic rim light, no text, no watermark, no border
\`\`\`

## 받은 그림 넣는 법 (천상 쪽)

그림 파일을 Claude에게 올리면 \`python3 tools/add_art.py <파일> <파일 이름>\`으로 넣고, \`node tools/myth_art.mjs\`를 다시 돌려 이 목록을 줄인다.

## 그려야 할 그림 (${need.length}장)

| # | 무리 | 용병 | 표식 | 파일 이름 | 참조 그림 |
|---|---|---|---|---|---|
${need.map((r, i) => `| ${i + 1} | ${r.group} | ${r.name} (${r.kind}) | ${r.mark} | \`${r.key}\` | \`${r.ref}\` |`).join('\n')}

## 그림 설명 (영문 프롬프트)

${need.map(r => `- \`${r.key}\`: ${r.prompt}`).join('\n')}

## 이미 있음 — 다시 그리지 말 것 (${done.length}장)

${done.length ? done.map(r => `- \`${r.key}\``).join('\n') : '없음'}
`;
writeFileSync(join(ROOT, 'MYTH_ART.md'), md);
console.log(`MYTH_ART.md: 남은 ${need.length} / 전체 ${rows.length}`);
