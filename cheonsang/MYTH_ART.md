# 천상 — 신화 그림 요청서 (새 시대)

`node tools/myth_art.mjs`가 assets/portraits를 보고 만든 목록이다. **여기 '그려야 할 그림'에 있는 것만 그린다.** 손으로 고치지 말고, 그림을 넣은 뒤 다시 돌린다.
**남은 그림 79장 / 전체 79장** (병종·고수·요괴 73장 + 주인공 6장)

그림이 오기 전에는 게임이 **전설 그림 + 금빛 테두리·빛 효과**로 대신 보여 준다. 그림 파일이 들어오면 곧바로 신화 용병에게 쓰인다 (`art.js`의 `_myth`).

## GPT에게 줄 때 붙일 말

```
아래 표의 그림만 한 번에 한 장씩 그려 줘. 각 그림마다 "참조 그림" 칸의 그림을 함께 올릴 테니,
같은 인물·같은 얼굴·같은 화풍으로, 신화 단계로 오른 모습으로 그려 줘.
프롬프트 = "그림 설명" + 아래 공통 스타일 문구. 세로 2:3, 글자·워터마크·테두리·서명은 넣지 마.
얼굴은 그림 위쪽 1/3 안에 오게 해 줘 (카드 아래가 잘릴 수 있다). 실존 게임·작품의 캐릭터를 따라 그리지 마.
파일 이름은 표의 "파일 이름" 그대로 (예: joseon_archer_myth.png).
```

공통 스타일 문구 (초상화, 세로 2:3):

```
textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette with luminous gold highlights, dark warm brown background, 16th century East Asia, half body portrait, low angle, dramatic rim light, no text, no watermark, no border
```

## 받은 그림 넣는 법 (천상 쪽)

그림 파일을 Claude에게 올리면 `python3 tools/add_art.py <파일> <파일 이름>`으로 넣고, `node tools/myth_art.mjs`를 다시 돌려 이 목록을 줄인다.

## 그려야 할 그림 (79장)

| # | 무리 | 용병 | 표식 | 파일 이름 | 참조 그림 |
|---|---|---|---|---|---|
| 1 | 조선 | 조선 궁수 · 이순신 (병종) | 弓 | `joseon_archer_myth` | `yi_sunsin` |
| 2 | 조선 | 조선 승병 · 사명대사 (병종) | 僧 | `joseon_monk_myth` | `joseon_monk_legend` |
| 3 | 명 | 명 창병 · 이여송 (병종) | 槍 | `ming_spearman_myth` | `ming_spearman_legend` |
| 4 | 명 | 명 등패수 · 척계광 (병종) | 盾 | `ming_shield_myth` | `ming_shield_legend` |
| 5 | 명 | 명 도사 · 이시진 (병종) | 道 | `ming_taoist_myth` | `ming_taoist_legend` |
| 6 | 일본 | 일본 철포병 · 사이카 마고이치 (병종) | 銃 | `japan_gunner_myth` | `japan_gunner_legend` |
| 7 | 일본 | 일본 무사 · 미야모토 무사시 (병종) | 劍 | `japan_samurai_myth` | `japan_samurai_legend` |
| 8 | 여진 | 여진 도끼병 · 에이두 (병종) | 斧 | `jurchen_axe_myth` | `jurchen_axe_legend` |
| 9 | 류큐 | 류큐 봉술가 · 자나 우에카타 (병종) | 棒 | `ryukyu_staff_myth` | `ryukyu_staff_legend` |
| 10 | 루손 | 남만 화승총병 · 라자 술레이만 (병종) | 南 | `namman_gunner_myth` | `namman_gunner_legend` |
| 11 | 조선 | 조선 보병 · 권율 (병종) | 兵 | `joseon_infantry_myth` | `joseon_infantry_legend` |
| 12 | 조선 | 조선 의병 · 곽재우 (병종) | 義 | `joseon_militia_myth` | `joseon_militia_legend` |
| 13 | 명 | 명 수군 창병 · 등자룡 (병종) | 水 | `ming_marine_myth` | `ming_marine_legend` |
| 14 | 조선 | 조선 기병 · 정기룡 (병종) | 馬 | `joseon_cavalry_myth` | `joseon_cavalry_legend` |
| 15 | 조선 | 조선 화포수 · 김시민 (병종) | 火 | `joseon_cannon_myth` | `joseon_cannon_legend` |
| 16 | 명 | 명 철기 · 유정 (병종) | 鐵 | `ming_cavalry_myth` | `ming_cavalry_legend` |
| 17 | 명 | 명 수군 포수 · 진린 (병종) | 船 | `ming_navy_myth` | `ming_navy_legend` |
| 18 | 일본 | 일본 창병 · 혼다 다다카쓰 (병종) | 鑓 | `japan_spear_myth` | `japan_spear_legend` |
| 19 | 일본 | 일본 닌자 · 핫토리 한조 (병종) | 忍 | `japan_ninja_myth` | `japan_ninja_legend` |
| 20 | 일본 | 일본 기마무사 · 사나다 유키무라 (병종) | 騎 | `japan_cavalry_myth` | `japan_cavalry_legend` |
| 21 | 대월 | 대월 쇠뇌수 · 응우옌 호앙 (병종) | 弩 | `daiviet_crossbow_myth` | `daiviet_crossbow_legend` |
| 22 | 시암 | 시암 코끼리병 · 나레쑤언 (병종) | 象 | `siam_elephant_myth` | `siam_elephant_legend` |
| 23 | 포르투갈 | 포르투갈 미늘창병 · 페르낭 멘데스 핀투 (병종) | 戟 | `portugal_halberd_myth` | `portugal_halberd_legend` |
| 24 | 반텐 | 반텐 창병 · 하사누딘 (병종) | 槍 | `banten_pikeman_myth` | `banten_pikeman_legend` |
| 25 | 루손 | 루손 칼잡이 · 라푸라푸 (병종) | 刃 | `luzon_kris_myth` | `luzon_kris_legend` |
| 26 | 여진 | 여진 기마궁수 · 누르하치 (병종) | 騎 | `jurchen_rider_myth` | `jurchen_rider_legend` |
| 27 | 조선 | 조선 참모 · 류성룡 (병종) | 策 | `joseon_strategist_myth` | `joseon_strategist_legend` |
| 28 | 명 | 명 모사 · 서광계 (병종) | 謀 | `ming_strategist_myth` | `ming_strategist_legend` |
| 29 | 일본 | 일본 죽속병 · 도리이 모토타다 (병종) | 竹 | `japan_shield_myth` | `japan_shield_legend` |
| 30 | 일본 | 일본 야마부시 · 마나세 도산 (병종) | 山 | `japan_yamabushi_myth` | `japan_yamabushi_legend` |
| 31 | 여진 | 여진 철갑기병 · 피옹돈 (병종) | 甲 | `jurchen_ironclad_myth` | `jurchen_ironclad_legend` |
| 32 | 류큐 | 류큐 노로 · 기코에오오기미 (병종) | 祝 | `ryukyu_noro_myth` | `ryukyu_noro_legend` |
| 33 | 루손 | 루손 바바이란 · 라칸둘라 (병종) | 巫 | `luzon_babaylan_myth` | `luzon_babaylan_legend` |
| 34 | 대월 | 대월 수군 · 막당중 (병종) | 舟 | `daiviet_marine_myth` | `daiviet_marine_legend` |
| 35 | 대월 | 대월 약사 · 뚜에띤 (병종) | 藥 | `daiviet_herbal_myth` | `daiviet_herbal_legend` |
| 36 | 시암 | 시암 쌍검사 · 쑤리요타이 (병종) | 劍 | `siam_krabi_myth` | `siam_krabi_legend` |
| 37 | 시암 | 시암 점성가 · 프라 호라티보디 (병종) | 星 | `siam_hora_myth` | `siam_hora_legend` |
| 38 | 포르투갈 | 포르투갈 머스킷총병 · 아폰수 드 알부케르크 (병종) | 銃 | `portugal_musket_myth` | `portugal_musket_legend` |
| 39 | 포르투갈 | 포르투갈 수도사 · 프란시스코 하비에르 (병종) | 祈 | `portugal_friar_myth` | `portugal_friar_legend` |
| 40 | 반텐 | 반텐 취관수 · 마울라나 유숩 (병종) | 吹 | `banten_sumpit_myth` | `banten_sumpit_legend` |
| 41 | 반텐 | 반텐 두쿤 · 술탄 아궁 티르타야사 (병종) | 呪 | `banten_dukun_myth` | `banten_dukun_legend` |
| 42 | 조선 | 백운 검객 (고수) | 雲 | `baekun_myth` | `baekun` |
| 43 | 명 | 남허 도인 (고수) | 星 | `lan_xu_myth` | `lan_xu` |
| 44 | 일본 | 무명 검호 (고수) | 無 | `mumyo_myth` | `mumyo` |
| 45 | 여진 | 해동청 기수 (고수) | 鷹 | `haedong_myth` | `haedong` |
| 46 | 류큐 | 노도 봉술사 (고수) | 濤 | `nodo_myth` | `nodo` |
| 47 | 루손 | 포르테 포수장 (고수) | 砲 | `forte_myth` | `forte` |
| 48 | 요괴 | 구미호 (요괴) | 狐 | `gumiho_myth` | `gumiho` |
| 49 | 요괴 | 도깨비 대장 (요괴) | 鬼 | `dokkaebi_myth` | `dokkaebi` |
| 50 | 요괴 | 산군 (요괴) | 虎 | `sangun_myth` | `sangun` |
| 51 | 요괴 | 텐구 (요괴) | 天 | `tengu_myth` | `tengu` |
| 52 | 요괴 | 강시왕 (요괴) | 屍 | `gangsi_myth` | `gangsi` |
| 53 | 요괴 | 백사 (요괴) | 蛇 | `baeksa_myth` | `baeksa` |
| 54 | 요괴 | 우미보즈 (요괴) | 海 | `umibozu_myth` | `umibozu` |
| 55 | 요괴 | 키지무나 (요괴) | 樹 | `kijimuna_myth` | `kijimuna` |
| 56 | 요괴 | 불가사리 (요괴) | 鐵 | `bulgasari_myth` | `bulgasari` |
| 57 | 요괴 | 구두조 (요괴) | 九 | `jiutou_myth` | `jiutou` |
| 58 | 요괴 | 쓰치구모 (요괴) | 蛛 | `tsuchigumo_myth` | `tsuchigumo` |
| 59 | 요괴 | 투엉루엉 (요괴) | 蛟 | `thuongluong_myth` | `thuongluong` |
| 60 | 요괴 | 나가 왕 (요괴) | 龍 | `naga_myth` | `naga` |
| 61 | 요괴 | 야마타노오로치 (요괴) | 八 | `orochi_myth` | `orochi` |
| 62 | 요괴 | 바나스파티 (요괴) | 炎 | `banaspati_myth` | `banaspati` |
| 63 | 요괴 | 아스왕 (요괴) | 血 | `aswang_myth` | `aswang` |
| 64 | 조선 | 무예청 교련관 (고수) | 武 | `ex_joseon_myth` | `ex_joseon` |
| 65 | 명 | 금의위 밀정 (고수) | 錦 | `ex_ming_myth` | `ex_ming` |
| 66 | 일본 | 구라마 검술 사범 (고수) | 鞍 | `ex_japan_myth` | `ex_japan` |
| 67 | 여진 | 백두산 포수 (고수) | 獵 | `ex_jurchen_myth` | `ex_jurchen` |
| 68 | 류큐 | 삼선 악사 (고수) | 弦 | `ex_ryukyu_myth` | `ex_ryukyu` |
| 69 | 루손 | 갈레온 항해사 (고수) | 航 | `ex_luzon_myth` | `ex_luzon` |
| 70 | 포르투갈 | 예수회 천문가 (고수) | 天 | `ex_portugal_myth` | `ex_portugal` |
| 71 | 대월 | 등불 무녀 (고수) | 燈 | `ex_daiviet_myth` | `ex_daiviet` |
| 72 | 시암 | 아유타야 권사 (고수) | 拳 | `ex_siam_myth` | `ex_siam` |
| 73 | 반텐 | 크리스 장인 (고수) | 劍 | `ex_banten_myth` | `ex_banten` |
| 74 | 주인공 | 주인공 남 · 검객 (주인공) | 商 | `hero_m_sword_myth` | `hero_m_sword_legend` |
| 75 | 주인공 | 주인공 남 · 궁사 (주인공) | 商 | `hero_m_bow_myth` | `hero_m_bow_legend` |
| 76 | 주인공 | 주인공 남 · 도사 (주인공) | 商 | `hero_m_taoist_myth` | `hero_m_taoist_legend` |
| 77 | 주인공 | 주인공 여 · 검객 (주인공) | 商 | `hero_f_sword_myth` | `hero_f_sword_legend` |
| 78 | 주인공 | 주인공 여 · 궁사 (주인공) | 商 | `hero_f_bow_myth` | `hero_f_bow_legend` |
| 79 | 주인공 | 주인공 여 · 도사 (주인공) | 商 | `hero_f_taoist_myth` | `hero_f_taoist_legend` |

## 그림 설명 (영문 프롬프트)

- `joseon_archer_myth`: same character as the reference image, 이순신 (legendary form of the joseon archer), Joseon Korea, white and indigo silk, phoenix and crane motifs. MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence
- `joseon_monk_myth`: same character as the reference image, 사명대사 (legendary form of the joseon monk), Joseon Korea, white and indigo silk, phoenix and crane motifs. MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence
- `ming_spearman_myth`: same character as the reference image, 이여송 (legendary form of the ming spearman), Ming China, crimson and gold brocade, coiling dragon motifs. MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence
- `ming_shield_myth`: same character as the reference image, 척계광 (legendary form of the ming shield), Ming China, crimson and gold brocade, coiling dragon motifs. MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence
- `ming_taoist_myth`: same character as the reference image, 이시진 (legendary form of the ming taoist), Ming China, crimson and gold brocade, coiling dragon motifs. MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence
- `japan_gunner_myth`: same character as the reference image, 사이카 마고이치 (legendary form of the japan gunner), Sengoku Japan, black lacquer and vermilion, rising wave and flame motifs. MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence
- `japan_samurai_myth`: same character as the reference image, 미야모토 무사시 (legendary form of the japan samurai), Sengoku Japan, black lacquer and vermilion, rising wave and flame motifs. MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence
- `jurchen_axe_myth`: same character as the reference image, 에이두 (legendary form of the jurchen axe), Jurchen steppe, fur and bronze scale, wolf and eagle motifs. MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence
- `ryukyu_staff_myth`: same character as the reference image, 자나 우에카타 (legendary form of the ryukyu staff), Ryukyu kingdom, coral red and sea blue, shisa lion motifs. MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence
- `namman_gunner_myth`: same character as the reference image, 라자 술레이만 (legendary form of the namman gunner), Luzon islands, woven gold and red, sun and sea-serpent motifs. MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence
- `joseon_infantry_myth`: same character as the reference image, 권율 (legendary form of the joseon infantry), Joseon Korea, white and indigo silk, phoenix and crane motifs. MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence
- `joseon_militia_myth`: same character as the reference image, 곽재우 (legendary form of the joseon militia), Joseon Korea, white and indigo silk, phoenix and crane motifs. MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence
- `ming_marine_myth`: same character as the reference image, 등자룡 (legendary form of the ming marine), Ming China, crimson and gold brocade, coiling dragon motifs. MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence
- `joseon_cavalry_myth`: same character as the reference image, 정기룡 (legendary form of the joseon cavalry), Joseon Korea, white and indigo silk, phoenix and crane motifs. MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence
- `joseon_cannon_myth`: same character as the reference image, 김시민 (legendary form of the joseon cannon), Joseon Korea, white and indigo silk, phoenix and crane motifs. MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence
- `ming_cavalry_myth`: same character as the reference image, 유정 (legendary form of the ming cavalry), Ming China, crimson and gold brocade, coiling dragon motifs. MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence
- `ming_navy_myth`: same character as the reference image, 진린 (legendary form of the ming navy), Ming China, crimson and gold brocade, coiling dragon motifs. MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence
- `japan_spear_myth`: same character as the reference image, 혼다 다다카쓰 (legendary form of the japan spear), Sengoku Japan, black lacquer and vermilion, rising wave and flame motifs. MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence
- `japan_ninja_myth`: same character as the reference image, 핫토리 한조 (legendary form of the japan ninja), Sengoku Japan, black lacquer and vermilion, rising wave and flame motifs. MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence
- `japan_cavalry_myth`: same character as the reference image, 사나다 유키무라 (legendary form of the japan cavalry), Sengoku Japan, black lacquer and vermilion, rising wave and flame motifs. MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence
- `daiviet_crossbow_myth`: same character as the reference image, 응우옌 호앙 (legendary form of the daiviet crossbow), Đại Việt, lacquered bronze and jade, Lạc bird and dragon motifs. MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence
- `siam_elephant_myth`: same character as the reference image, 나레쑤언 (legendary form of the siam elephant), Ayutthaya Siam, gilded pagoda gold and deep green, naga serpent motifs. MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence
- `portugal_halberd_myth`: same character as the reference image, 페르낭 멘데스 핀투 (legendary form of the portugal halberd), Portuguese, burnished steel and crimson velvet, compass rose and cross motifs. MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence
- `banten_pikeman_myth`: same character as the reference image, 하사누딘 (legendary form of the banten pikeman), Banten sultanate, batik indigo and gold, garuda and kris motifs. MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence
- `luzon_kris_myth`: same character as the reference image, 라푸라푸 (legendary form of the luzon kris), Luzon islands, woven gold and red, sun and sea-serpent motifs. MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence
- `jurchen_rider_myth`: same character as the reference image, 누르하치 (legendary form of the jurchen rider), Jurchen steppe, fur and bronze scale, wolf and eagle motifs. MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence
- `joseon_strategist_myth`: same character as the reference image, 류성룡 (legendary form of the joseon strategist), Joseon Korea, white and indigo silk, phoenix and crane motifs. MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence
- `ming_strategist_myth`: same character as the reference image, 서광계 (legendary form of the ming strategist), Ming China, crimson and gold brocade, coiling dragon motifs. MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence
- `japan_shield_myth`: same character as the reference image, 도리이 모토타다 (legendary form of the japan shield), Sengoku Japan, black lacquer and vermilion, rising wave and flame motifs. MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence
- `japan_yamabushi_myth`: same character as the reference image, 마나세 도산 (legendary form of the japan yamabushi), Sengoku Japan, black lacquer and vermilion, rising wave and flame motifs. MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence
- `jurchen_ironclad_myth`: same character as the reference image, 피옹돈 (legendary form of the jurchen ironclad), Jurchen steppe, fur and bronze scale, wolf and eagle motifs. MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence
- `ryukyu_noro_myth`: same character as the reference image, 기코에오오기미 (legendary form of the ryukyu noro), Ryukyu kingdom, coral red and sea blue, shisa lion motifs. MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence
- `luzon_babaylan_myth`: same character as the reference image, 라칸둘라 (legendary form of the luzon babaylan), Luzon islands, woven gold and red, sun and sea-serpent motifs. MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence
- `daiviet_marine_myth`: same character as the reference image, 막당중 (legendary form of the daiviet marine), Đại Việt, lacquered bronze and jade, Lạc bird and dragon motifs. MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence
- `daiviet_herbal_myth`: same character as the reference image, 뚜에띤 (legendary form of the daiviet herbal), Đại Việt, lacquered bronze and jade, Lạc bird and dragon motifs. MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence
- `siam_krabi_myth`: same character as the reference image, 쑤리요타이 (legendary form of the siam krabi), Ayutthaya Siam, gilded pagoda gold and deep green, naga serpent motifs. MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence
- `siam_hora_myth`: same character as the reference image, 프라 호라티보디 (legendary form of the siam hora), Ayutthaya Siam, gilded pagoda gold and deep green, naga serpent motifs. MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence
- `portugal_musket_myth`: same character as the reference image, 아폰수 드 알부케르크 (legendary form of the portugal musket), Portuguese, burnished steel and crimson velvet, compass rose and cross motifs. MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence
- `portugal_friar_myth`: same character as the reference image, 프란시스코 하비에르 (legendary form of the portugal friar), Portuguese, burnished steel and crimson velvet, compass rose and cross motifs. MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence
- `banten_sumpit_myth`: same character as the reference image, 마울라나 유숩 (legendary form of the banten sumpit), Banten sultanate, batik indigo and gold, garuda and kris motifs. MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence
- `banten_dukun_myth`: same character as the reference image, 술탄 아궁 티르타야사 (legendary form of the banten dukun), Banten sultanate, batik indigo and gold, garuda and kris motifs. MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence
- `baekun_myth`: same character as the reference image, 백운 검객 master (baekun), Joseon Korea, white and indigo silk, phoenix and crane motifs. MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence
- `lan_xu_myth`: same character as the reference image, 남허 도인 master (lan xu), Ming China, crimson and gold brocade, coiling dragon motifs. MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence
- `mumyo_myth`: same character as the reference image, 무명 검호 master (mumyo), Sengoku Japan, black lacquer and vermilion, rising wave and flame motifs. MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence
- `haedong_myth`: same character as the reference image, 해동청 기수 master (haedong), Jurchen steppe, fur and bronze scale, wolf and eagle motifs. MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence
- `nodo_myth`: same character as the reference image, 노도 봉술사 master (nodo), Ryukyu kingdom, coral red and sea blue, shisa lion motifs. MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence
- `forte_myth`: same character as the reference image, 포르테 포수장 master (forte), Luzon islands, woven gold and red, sun and sea-serpent motifs. MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence
- `gumiho_myth`: same character as the reference image, the yokai gumiho awakened as a great divine spirit, ancient East Asian spirit realm, swirling ink-black and ghostly gold, eerie divine aura. MYTHIC ascension: the same creature awakened into a great divine spirit, radiant gold-and-crimson aura, glowing sacred markings, ink-brush clouds and sparks of light swirling around, majestic and terrifying
- `dokkaebi_myth`: same character as the reference image, the yokai dokkaebi awakened as a great divine spirit, ancient East Asian spirit realm, swirling ink-black and ghostly gold, eerie divine aura. MYTHIC ascension: the same creature awakened into a great divine spirit, radiant gold-and-crimson aura, glowing sacred markings, ink-brush clouds and sparks of light swirling around, majestic and terrifying
- `sangun_myth`: same character as the reference image, the yokai sangun awakened as a great divine spirit, ancient East Asian spirit realm, swirling ink-black and ghostly gold, eerie divine aura. MYTHIC ascension: the same creature awakened into a great divine spirit, radiant gold-and-crimson aura, glowing sacred markings, ink-brush clouds and sparks of light swirling around, majestic and terrifying
- `tengu_myth`: same character as the reference image, the yokai tengu awakened as a great divine spirit, ancient East Asian spirit realm, swirling ink-black and ghostly gold, eerie divine aura. MYTHIC ascension: the same creature awakened into a great divine spirit, radiant gold-and-crimson aura, glowing sacred markings, ink-brush clouds and sparks of light swirling around, majestic and terrifying
- `gangsi_myth`: same character as the reference image, the yokai gangsi awakened as a great divine spirit, ancient East Asian spirit realm, swirling ink-black and ghostly gold, eerie divine aura. MYTHIC ascension: the same creature awakened into a great divine spirit, radiant gold-and-crimson aura, glowing sacred markings, ink-brush clouds and sparks of light swirling around, majestic and terrifying
- `baeksa_myth`: same character as the reference image, the yokai baeksa awakened as a great divine spirit, ancient East Asian spirit realm, swirling ink-black and ghostly gold, eerie divine aura. MYTHIC ascension: the same creature awakened into a great divine spirit, radiant gold-and-crimson aura, glowing sacred markings, ink-brush clouds and sparks of light swirling around, majestic and terrifying
- `umibozu_myth`: same character as the reference image, the yokai umibozu awakened as a great divine spirit, ancient East Asian spirit realm, swirling ink-black and ghostly gold, eerie divine aura. MYTHIC ascension: the same creature awakened into a great divine spirit, radiant gold-and-crimson aura, glowing sacred markings, ink-brush clouds and sparks of light swirling around, majestic and terrifying
- `kijimuna_myth`: same character as the reference image, the yokai kijimuna awakened as a great divine spirit, ancient East Asian spirit realm, swirling ink-black and ghostly gold, eerie divine aura. MYTHIC ascension: the same creature awakened into a great divine spirit, radiant gold-and-crimson aura, glowing sacred markings, ink-brush clouds and sparks of light swirling around, majestic and terrifying
- `bulgasari_myth`: same character as the reference image, the yokai bulgasari awakened as a great divine spirit, ancient East Asian spirit realm, swirling ink-black and ghostly gold, eerie divine aura. MYTHIC ascension: the same creature awakened into a great divine spirit, radiant gold-and-crimson aura, glowing sacred markings, ink-brush clouds and sparks of light swirling around, majestic and terrifying
- `jiutou_myth`: same character as the reference image, the yokai jiutou awakened as a great divine spirit, ancient East Asian spirit realm, swirling ink-black and ghostly gold, eerie divine aura. MYTHIC ascension: the same creature awakened into a great divine spirit, radiant gold-and-crimson aura, glowing sacred markings, ink-brush clouds and sparks of light swirling around, majestic and terrifying
- `tsuchigumo_myth`: same character as the reference image, the yokai tsuchigumo awakened as a great divine spirit, ancient East Asian spirit realm, swirling ink-black and ghostly gold, eerie divine aura. MYTHIC ascension: the same creature awakened into a great divine spirit, radiant gold-and-crimson aura, glowing sacred markings, ink-brush clouds and sparks of light swirling around, majestic and terrifying
- `thuongluong_myth`: same character as the reference image, the yokai thuongluong awakened as a great divine spirit, ancient East Asian spirit realm, swirling ink-black and ghostly gold, eerie divine aura. MYTHIC ascension: the same creature awakened into a great divine spirit, radiant gold-and-crimson aura, glowing sacred markings, ink-brush clouds and sparks of light swirling around, majestic and terrifying
- `naga_myth`: same character as the reference image, the yokai naga awakened as a great divine spirit, ancient East Asian spirit realm, swirling ink-black and ghostly gold, eerie divine aura. MYTHIC ascension: the same creature awakened into a great divine spirit, radiant gold-and-crimson aura, glowing sacred markings, ink-brush clouds and sparks of light swirling around, majestic and terrifying
- `orochi_myth`: same character as the reference image, the yokai orochi awakened as a great divine spirit, ancient East Asian spirit realm, swirling ink-black and ghostly gold, eerie divine aura. MYTHIC ascension: the same creature awakened into a great divine spirit, radiant gold-and-crimson aura, glowing sacred markings, ink-brush clouds and sparks of light swirling around, majestic and terrifying
- `banaspati_myth`: same character as the reference image, the yokai banaspati awakened as a great divine spirit, ancient East Asian spirit realm, swirling ink-black and ghostly gold, eerie divine aura. MYTHIC ascension: the same creature awakened into a great divine spirit, radiant gold-and-crimson aura, glowing sacred markings, ink-brush clouds and sparks of light swirling around, majestic and terrifying
- `aswang_myth`: same character as the reference image, the yokai aswang awakened as a great divine spirit, ancient East Asian spirit realm, swirling ink-black and ghostly gold, eerie divine aura. MYTHIC ascension: the same creature awakened into a great divine spirit, radiant gold-and-crimson aura, glowing sacred markings, ink-brush clouds and sparks of light swirling around, majestic and terrifying
- `ex_joseon_myth`: same character as the reference image, 무예청 교련관 master (ex joseon), Joseon Korea, white and indigo silk, phoenix and crane motifs. MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence
- `ex_ming_myth`: same character as the reference image, 금의위 밀정 master (ex ming), Ming China, crimson and gold brocade, coiling dragon motifs. MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence
- `ex_japan_myth`: same character as the reference image, 구라마 검술 사범 master (ex japan), Sengoku Japan, black lacquer and vermilion, rising wave and flame motifs. MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence
- `ex_jurchen_myth`: same character as the reference image, 백두산 포수 master (ex jurchen), Jurchen steppe, fur and bronze scale, wolf and eagle motifs. MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence
- `ex_ryukyu_myth`: same character as the reference image, 삼선 악사 master (ex ryukyu), Ryukyu kingdom, coral red and sea blue, shisa lion motifs. MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence
- `ex_luzon_myth`: same character as the reference image, 갈레온 항해사 master (ex luzon), Luzon islands, woven gold and red, sun and sea-serpent motifs. MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence
- `ex_portugal_myth`: same character as the reference image, 예수회 천문가 master (ex portugal), Portuguese, burnished steel and crimson velvet, compass rose and cross motifs. MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence
- `ex_daiviet_myth`: same character as the reference image, 등불 무녀 master (ex daiviet), Đại Việt, lacquered bronze and jade, Lạc bird and dragon motifs. MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence
- `ex_siam_myth`: same character as the reference image, 아유타야 권사 master (ex siam), Ayutthaya Siam, gilded pagoda gold and deep green, naga serpent motifs. MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence
- `ex_banten_myth`: same character as the reference image, 크리스 장인 master (ex banten), Banten sultanate, batik indigo and gold, garuda and kris motifs. MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence
- `hero_m_sword_myth`: same character as the reference image, the protagonist man, merchant-swordsman leader of a great trading house, now called "Cheonsang" (heavenly merchant), robes of gold-thread silk with a merchant seal and abacus charm, MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence
- `hero_m_bow_myth`: same character as the reference image, the protagonist man, merchant-archer leader of a great trading house, now called "Cheonsang" (heavenly merchant), robes of gold-thread silk with a merchant seal and abacus charm, MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence
- `hero_m_taoist_myth`: same character as the reference image, the protagonist man, merchant-taoist sage leader of a great trading house, now called "Cheonsang" (heavenly merchant), robes of gold-thread silk with a merchant seal and abacus charm, MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence
- `hero_f_sword_myth`: same character as the reference image, the protagonist woman, merchant-swordsman leader of a great trading house, now called "Cheonsang" (heavenly merchant), robes of gold-thread silk with a merchant seal and abacus charm, MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence
- `hero_f_bow_myth`: same character as the reference image, the protagonist woman, merchant-archer leader of a great trading house, now called "Cheonsang" (heavenly merchant), robes of gold-thread silk with a merchant seal and abacus charm, MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence
- `hero_f_taoist_myth`: same character as the reference image, the protagonist woman, merchant-taoist sage leader of a great trading house, now called "Cheonsang" (heavenly merchant), robes of gold-thread silk with a merchant seal and abacus charm, MYTHIC ascension: the same person transcended into a living legend, radiant gold-and-crimson aura, ornate ceremonial armour with gold filigree, ink-brush clouds and sparks of light swirling around, calm overwhelming presence

## 이미 있음 — 다시 그리지 말 것 (0장)

없음
