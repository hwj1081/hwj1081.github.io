# 천상 — 신화 그림 요청서 (새 시대)

`node tools/myth_art.mjs`가 assets/portraits를 보고 만든 목록이다. **여기 '그려야 할 그림'에 있는 것만 그린다.** 손으로 고치지 말고, 그림을 넣은 뒤 다시 돌린다.
**남은 그림 6장 / 전체 47장** (일반 병종 41장 + 주인공 6장)

그림이 오기 전에는 게임이 **전설 그림 + 금빛 테두리·빛 효과**로 대신 보여 준다. 그림 파일이 들어오면 곧바로 신화 용병에게 쓰인다 (`art.js`의 `_myth`).

## GPT에게 줄 때 붙일 말

> 무리(나라)별 묶음 `myth_<무리>.zip`을 쓰면 편하다: 참조 그림(`ref_….png`)과 이 무리의 요청문(`요청.txt`)이 들어 있다.
> 묶음은 `sh tools/myth_pack.sh <폴더>`로 만든다. 요청문을 붙이고 참조 그림을 함께 올리면 된다.

```
지금부터 그릴 것은 모두 "아직 한 번도 그린 적 없는 새 그림"이다.
게임에는 용병마다 기본·정예·영웅·전설 4단계 그림이 이미 있다. 이번에 그릴 것은 그 위의 5번째이자 가장 높은 "신화(MYTHIC)" 단계 그림이다.
함께 올리는 ref_ 그림은 이미 있는 그림이고, 얼굴·인물·화풍을 맞추기 위한 참고일 뿐이다.
참조 그림을 그대로 돌려주거나 조금만 고치지 말고, 같은 인물이 신으로 오른 듯한 새 장면을 새로 그려 줘 (금빛·붉은 기운, 더 화려한 갑옷과 의상, 빛과 먹구름).
한 번에 한 장씩, 세로 2:3, 글자·워터마크·테두리·서명 없이. 얼굴은 위쪽 1/3 안에.
실존 게임·작품의 캐릭터를 따라 그리지 마.
프롬프트 = 목록의 "그림 설명" + 공통 스타일 문구.
파일 이름은 목록의 파일 이름 그대로 (예: banten_sumpit_myth.png). 반드시 _myth로 끝나야 한다.
```

공통 스타일 문구 (초상화, 세로 2:3):

```
textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette with luminous gold highlights, dark warm brown background, 16th century East Asia, half body portrait, low angle, dramatic rim light, no text, no watermark, no border
```

## 받은 그림 넣는 법 (천상 쪽)

그림 파일을 Claude에게 올리면 `python3 tools/add_art.py <파일> <파일 이름>`으로 넣고, `node tools/myth_art.mjs`를 다시 돌려 이 목록을 줄인다.

## 그려야 할 그림 (6장)

| # | 무리 | 용병 | 표식 | 새로 그릴 파일 이름 | 참조 그림 (이미 있음, 얼굴 참고용) |
|---|---|---|---|---|---|
| 1 | 주인공 | 주인공 남 · 검객 (주인공) | 商 | `hero_m_sword_myth` | `hero_m_sword_legend` |
| 2 | 주인공 | 주인공 남 · 궁사 (주인공) | 商 | `hero_m_bow_myth` | `hero_m_bow_legend` |
| 3 | 주인공 | 주인공 남 · 도사 (주인공) | 商 | `hero_m_taoist_myth` | `hero_m_taoist_legend` |
| 4 | 주인공 | 주인공 여 · 검객 (주인공) | 商 | `hero_f_sword_myth` | `hero_f_sword_legend` |
| 5 | 주인공 | 주인공 여 · 궁사 (주인공) | 商 | `hero_f_bow_myth` | `hero_f_bow_legend` |
| 6 | 주인공 | 주인공 여 · 도사 (주인공) | 商 | `hero_f_taoist_myth` | `hero_f_taoist_legend` |

## 그림 설명 (영문 프롬프트)

- `hero_m_sword_myth`: NEW artwork, 5th and highest MYTHIC tier (not the existing legend art). Same character and face as the reference image, the protagonist man, merchant-swordsman leader of a great trading house, now called "Cheonsang" (heavenly merchant), robes of gold-thread silk with a merchant seal and abacus charm, MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence
- `hero_m_bow_myth`: NEW artwork, 5th and highest MYTHIC tier (not the existing legend art). Same character and face as the reference image, the protagonist man, merchant-archer leader of a great trading house, now called "Cheonsang" (heavenly merchant), robes of gold-thread silk with a merchant seal and abacus charm, MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence
- `hero_m_taoist_myth`: NEW artwork, 5th and highest MYTHIC tier (not the existing legend art). Same character and face as the reference image, the protagonist man, merchant-taoist sage leader of a great trading house, now called "Cheonsang" (heavenly merchant), robes of gold-thread silk with a merchant seal and abacus charm, MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence
- `hero_f_sword_myth`: NEW artwork, 5th and highest MYTHIC tier (not the existing legend art). Same character and face as the reference image, the protagonist woman, merchant-swordsman leader of a great trading house, now called "Cheonsang" (heavenly merchant), robes of gold-thread silk with a merchant seal and abacus charm, MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence
- `hero_f_bow_myth`: NEW artwork, 5th and highest MYTHIC tier (not the existing legend art). Same character and face as the reference image, the protagonist woman, merchant-archer leader of a great trading house, now called "Cheonsang" (heavenly merchant), robes of gold-thread silk with a merchant seal and abacus charm, MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence
- `hero_f_taoist_myth`: NEW artwork, 5th and highest MYTHIC tier (not the existing legend art). Same character and face as the reference image, the protagonist woman, merchant-taoist sage leader of a great trading house, now called "Cheonsang" (heavenly merchant), robes of gold-thread silk with a merchant seal and abacus charm, MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence

## 이미 있음 — 다시 그리지 말 것 (41장)

- `joseon_archer_myth`
- `joseon_monk_myth`
- `ming_spearman_myth`
- `ming_shield_myth`
- `ming_taoist_myth`
- `japan_gunner_myth`
- `japan_samurai_myth`
- `jurchen_axe_myth`
- `ryukyu_staff_myth`
- `namman_gunner_myth`
- `joseon_infantry_myth`
- `joseon_militia_myth`
- `ming_marine_myth`
- `joseon_cavalry_myth`
- `joseon_cannon_myth`
- `ming_cavalry_myth`
- `ming_navy_myth`
- `japan_spear_myth`
- `japan_ninja_myth`
- `japan_cavalry_myth`
- `daiviet_crossbow_myth`
- `siam_elephant_myth`
- `portugal_halberd_myth`
- `banten_pikeman_myth`
- `luzon_kris_myth`
- `jurchen_rider_myth`
- `joseon_strategist_myth`
- `ming_strategist_myth`
- `japan_shield_myth`
- `japan_yamabushi_myth`
- `jurchen_ironclad_myth`
- `ryukyu_noro_myth`
- `luzon_babaylan_myth`
- `daiviet_marine_myth`
- `daiviet_herbal_myth`
- `siam_krabi_myth`
- `siam_hora_myth`
- `portugal_musket_myth`
- `portugal_friar_myth`
- `banten_sumpit_myth`
- `banten_dukun_myth`
