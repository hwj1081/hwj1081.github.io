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
  if (tid.startsWith('hero_') || U.rarity !== 1) continue;   // 신화는 일반 병종과 주인공만
  const LF = D.LEGEND_FORM[tid];
  const kind = U.rarity === 4 ? '요괴' : U.rarity === 3 ? '고수' : '병종';
  const who = U.rarity === 4 ? `the yokai ${tid.replace(/_/g, ' ')} awakened as a great divine spirit` : LF ? `${LF.name} (legendary form of the ${tid.replace(/_/g, ' ')})` : `${U.name} master (${tid.replace(/_/g, ' ')})`;
  rows.push({ key: tid + '_myth', group: D.FACTIONS[U.nation]?.name || '요괴', name: `${U.name}${LF ? ` · ${LF.name}` : ''}`, mark: U.mark, kind, ref: ref(tid),
    prompt: `NEW artwork, 5th and highest MYTHIC tier (not the existing legend art). Same character and face as the reference image, ${who}, ${NATION_LOOK[U.nation] || NATION_LOOK.yokai}. ${U.rarity === 4 ? MYTH_YOKAI : MYTH_LOOK}` });
}
const JOB_LOOK = { sword: 'merchant-swordsman leader of a great trading house', bow: 'merchant-archer leader of a great trading house', taoist: 'merchant-taoist sage leader of a great trading house' };
for (const g of ['m', 'f']) for (const j of Object.keys(D.JOBS)) {
  const b = `hero_${g}_${j}`, r = [b + '_legend', b + '_hero', b + '_elite', b].find(k => have.has(k)) || b;
  rows.push({ key: b + '_myth', group: '주인공', name: `주인공 ${g === 'm' ? '남' : '여'} · ${D.JOBS[j].name}`, mark: '商', kind: '주인공', ref: r,
    prompt: `NEW artwork, 5th and highest MYTHIC tier (not the existing legend art). Same character and face as the reference image, the protagonist ${g === 'm' ? 'man' : 'woman'}, ${JOB_LOOK[j]}, now called "Cheonsang" (heavenly merchant), robes of gold-thread silk with a merchant seal and abacus charm, ${MYTH_LOOK}` });
}
const need = rows.filter(r => !have.has(r.key)), done = rows.filter(r => have.has(r.key));

const md = `# 천상 — 신화 그림 요청서 (새 시대)

\`node tools/myth_art.mjs\`가 assets/portraits를 보고 만든 목록이다. **여기 '그려야 할 그림'에 있는 것만 그린다.** 손으로 고치지 말고, 그림을 넣은 뒤 다시 돌린다.
**남은 그림 ${need.length}장 / 전체 ${rows.length}장** (일반 병종 ${rows.length - 6}장 + 주인공 6장)

그림이 오기 전에는 게임이 **전설 그림 + 금빛 테두리·빛 효과**로 대신 보여 준다. 그림 파일이 들어오면 곧바로 신화 용병에게 쓰인다 (\`art.js\`의 \`_myth\`).

## GPT에게 줄 때 붙일 말

> 무리(나라)별 묶음 \`myth_<무리>.zip\`을 쓰면 편하다: 참조 그림(\`ref_….png\`)과 이 무리의 요청문(\`요청.txt\`)이 들어 있다.
> 묶음은 \`sh tools/myth_pack.sh <폴더>\`로 만든다. 요청문을 붙이고 참조 그림을 함께 올리면 된다.

\`\`\`
지금부터 그릴 것은 모두 "아직 한 번도 그린 적 없는 새 그림"이다.
게임에는 용병마다 기본·정예·영웅·전설 4단계 그림이 이미 있다. 이번에 그릴 것은 그 위의 5번째이자 가장 높은 "신화(MYTHIC)" 단계 그림이다.
함께 올리는 ref_ 그림은 이미 있는 그림이고, 얼굴·인물·화풍을 맞추기 위한 참고일 뿐이다.
참조 그림을 그대로 돌려주거나 조금만 고치지 말고, 같은 인물이 신으로 오른 듯한 새 장면을 새로 그려 줘 (금빛·붉은 기운, 더 화려한 갑옷과 의상, 빛과 먹구름).
한 번에 한 장씩, 세로 2:3, 글자·워터마크·테두리·서명 없이. 얼굴은 위쪽 1/3 안에.
실존 게임·작품의 캐릭터를 따라 그리지 마.
프롬프트 = 목록의 "그림 설명" + 공통 스타일 문구.
파일 이름은 목록의 파일 이름 그대로 (예: banten_sumpit_myth.png). 반드시 _myth로 끝나야 한다.
\`\`\`

공통 스타일 문구 (초상화, 세로 2:3):

\`\`\`
textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette with luminous gold highlights, dark warm brown background, 16th century East Asia, half body portrait, low angle, dramatic rim light, no text, no watermark, no border
\`\`\`

## 받은 그림 넣는 법 (천상 쪽)

그림 파일을 Claude에게 올리면 \`python3 tools/add_art.py <파일> <파일 이름>\`으로 넣고, \`node tools/myth_art.mjs\`를 다시 돌려 이 목록을 줄인다.

## 그려야 할 그림 (${need.length}장)

| # | 무리 | 용병 | 표식 | 새로 그릴 파일 이름 | 참조 그림 (이미 있음, 얼굴 참고용) |
|---|---|---|---|---|---|
${need.map((r, i) => `| ${i + 1} | ${r.group} | ${r.name} (${r.kind}) | ${r.mark} | \`${r.key}\` | \`${r.ref}\` |`).join('\n')}

## 그림 설명 (영문 프롬프트)

${need.map(r => `- \`${r.key}\`: ${r.prompt}`).join('\n')}

## 이미 있음 — 다시 그리지 말 것 (${done.length}장)

${done.length ? done.map(r => `- \`${r.key}\``).join('\n') : '없음'}
`;
writeFileSync(join(ROOT, 'MYTH_ART.md'), md);

// GPT에게 그대로 보낼 파일 (게임 안쪽 설명 없이 요청만)
{
  const head = md.slice(md.indexOf('```\n') + 4, md.indexOf('\n```', md.indexOf('```\n') + 4));
  const style = md.match(/공통 스타일 문구 \(초상화[^`]*```\n([^`]*)\n```/)[1];
  const groups = {};
  for (const r of need) (groups[r.group] ||= []).push(r);
  let n = 0;
  const gpt = `# 천상 — 신화 단계 초상화 요청 (${need.length}장)

## 꼭 지켜 줄 것

${head.split('\n').map(l => '- ' + l).join('\n')}

## 공통 스타일 문구 (모든 그림 프롬프트 끝에 붙인다)

\`\`\`
${style}
\`\`\`

## 진행 방법

1. 내가 무리(나라) 하나씩 참조 그림(\`ref_<파일 이름>.png\`)을 올린다.
2. 아래 목록 순서대로 한 장씩 그린다. 참조 그림이 없으면 그림 설명만 보고 그린다.
3. 한 장 끝날 때마다 파일 이름을 알려 주고 다음 장으로 넘어간다.

${Object.entries(groups).map(([g, list]) => `## ${g} (${list.length}장)

${list.map(r => `### ${++n}. \`${r.key}.png\` — ${r.name}

- 참조 그림: \`ref_${r.key}.png\` (이미 있는 그림, 얼굴·화풍 참고용)
- 그림 설명: ${r.prompt}`).join('\n\n')}`).join('\n\n')}
`;
  writeFileSync(join(ROOT, 'MYTH_GPT.md'), gpt);
}

// --pack <폴더>: 무리별로 참조 그림 목록과 요청문을 만든다 (그림 변환·압축은 tools/myth_pack.sh)
const pi = process.argv.indexOf('--pack');
if (pi > 0) {
  const out = process.argv[pi + 1], { mkdirSync } = await import('node:fs');
  const head = md.slice(md.indexOf('```\n') + 4, md.indexOf('\n```', md.indexOf('```\n') + 4));
  const style = md.match(/공통 스타일 문구 \(초상화[^`]*```\n([^`]*)\n```/)[1];
  const groups = {};
  for (const r of need) (groups[r.group] ||= []).push(r);
  for (const [g, list] of Object.entries(groups)) {
    const d = join(out, g); mkdirSync(d, { recursive: true });
    writeFileSync(join(d, 'refs.txt'), list.map(r => `${r.ref} ${r.key}`).join('\n') + '\n');
    writeFileSync(join(d, '요청.txt'), `${head}\n\n공통 스타일 문구:\n${style}\n\n이번 묶음: ${g} ${list.length}장\n\n` +
      list.map((r, i) => `${i + 1}. 새로 그릴 파일: ${r.key}.png\n   참조 그림: ref_${r.key}.png (이미 있는 ${r.name}의 전설 그림)\n   그림 설명: ${r.prompt}`).join('\n\n') + '\n');
  }
  console.log('묶음:', Object.keys(groups).map(g => `${g} ${groups[g].length}`).join(', '));
}
console.log(`MYTH_ART.md: 남은 ${need.length} / 전체 ${rows.length}`);
