# 천상 — 그림 제작 목록

그래픽은 B. 일러스트형(수묵 담채풍)으로 확정. 아래 그림들을 AI 이미지 생성 도구로 만들어 `cheonsang/assets/` 폴더에 넣으면 된다.
그림이 없는 항목은 게임에서 임시 그림으로 보이므로, 한 번에 다 만들 필요는 없다. 우선순위 1부터 만든다.

## 1. 통일감을 위한 규칙

- 모든 프롬프트 끝에 아래 **공통 스타일 문구**를 그대로 붙인다
- 같은 도구, 같은 모델로 만든다 (도구를 바꾸면 화풍이 달라짐)
- 마음에 드는 첫 장이 나오면, 그 그림을 스타일 참조 이미지로 지정해서 나머지를 만든다 (도구가 지원하는 경우)
- 글자, 워터마크, 테두리가 들어간 그림은 버린다

**공통 스타일 문구 (초상화)**

```
ink wash painting style with soft watercolor color, muted earth tones, 16th century East Asia, half body portrait, facing slightly to the side, plain dark background, game character card art, no text, no border, vertical 2:3
```

**공통 스타일 문구 (도시 배경)**

```
ink wash painting style with soft watercolor color, muted earth tones, 16th century East Asia, wide landscape, atmospheric, game background art, no people in foreground, no text, horizontal 16:9
```

## 2. 파일 규격

| 종류 | 비율 | 저장 크기 | 형식 | 폴더 |
|---|---|---|---|---|
| 초상화 | 2:3 | 512×768 | WebP (100KB 이하 권장) | `assets/portraits/` |
| 도시 배경 | 16:9 | 1280×720 | WebP (200KB 이하 권장) | `assets/cities/` |

PNG나 JPG로 받아도 괜찮다. 넣어 주시면 변환과 크기 조정은 Claude가 한다. 파일 이름만 아래 표대로 맞춘다.

## 3. 그림 목록

### 3.1 도시 배경 6장 — 우선순위 1

| 파일 이름 | 도시 | 프롬프트 (앞부분) |
|---|---|---|
| `hanyang.webp` | 한양 | Hanyang, capital of Joseon, palace roofs and city walls below mountains, morning mist |
| `busanpo.webp` | 부산포 | Busan harbor in Joseon, wooden ships and thatched houses, sunset |
| `beijing.webp` | 북경 | Beijing in the Ming dynasty, grand city gate and red walls, busy market street, dusk |
| `hangzhou.webp` | 항주 | Hangzhou in the Ming dynasty, West Lake with willow trees and stone bridges, merchant boats, spring |
| `kyoto.webp` | 교토 | Kyoto in the Sengoku period, wooden temples and pagoda, maple trees, autumn |
| `nagasaki.webp` | 나가사키 | Nagasaki port in the 16th century, Japanese houses and a Portuguese carrack ship in the bay, clear day |

### 3.1b 변방 도시 배경 3장 — 우선순위 2

| 파일 이름 | 도시 | 프롬프트 (앞부분) |
|---|---|---|
| `geonju.webp` | 건주 | Jurchen settlement in Manchuria, wooden palisade and yurts, birch forest and snowy mountains, winter |
| `naha.webp` | 나하 | Naha port of the Ryukyu Kingdom, red tiled roofs and Shuri castle on a hill, turquoise sea, tropical trees |
| `luzon.webp` | 마닐라 | 16th century Manila bay, Chinese junks and a Spanish galleon, nipa huts and palm trees, humid afternoon |

### 3.2 병종 용병 8장 — 우선순위 1

| 파일 이름 | 용병 | 프롬프트 (앞부분) |
|---|---|---|
| `joseon_archer.webp` | 조선 궁수 | Joseon dynasty archer, black gat hat, blue robe, holding a traditional Korean bow |
| `joseon_monk.webp` | 조선 승병 | Joseon Buddhist warrior monk, shaved head, grey robe, holding a long staff |
| `ming_spearman.webp` | 명 창병 | Ming dynasty spearman, red military uniform and helmet, holding a long spear |
| `ming_shield.webp` | 명 등패수 | Ming dynasty rattan shield soldier, round rattan shield and short sword |
| `ming_taoist.webp` | 명 도사 | Ming dynasty Taoist priest, yin yang robe, holding a paper talisman and a whisk |
| `japan_gunner.webp` | 일본 철포병 | Japanese ashigaru arquebusier, conical jingasa hat, holding a matchlock gun |
| `japan_samurai.webp` | 일본 무사 | Japanese samurai swordsman, dark lacquered armor, katana at the side |
| `jurchen_rider.webp` | 여진 기마궁수 | Jurchen horse archer, fur hat, leather armor, bow on the back, steppe warrior |

### 3.2b 변방 용병 3장 — 우선순위 2

| 파일 이름 | 용병 | 프롬프트 (앞부분) |
|---|---|---|
| `jurchen_axe.webp` | 여진 도끼병 | Jurchen axe warrior, fur hat, heavy leather and iron armor, holding a large battle axe |
| `ryukyu_staff.webp` | 류큐 봉술가 | Ryukyu martial artist, simple cotton clothes and headband, holding a long bo staff |
| `namman_gunner.webp` | 남만 총수 | Southeast Asian mercenary musketeer in 16th century Manila, morion helmet, holding a long musket |

### 3.2c 새 일반 병종 11장 — 우선순위 2

| 파일 이름 | 용병 | 프롬프트 (앞부분) |
|---|---|---|
| `joseon_cavalry.webp` | 조선 기병 | Joseon dynasty cavalryman, red-tasseled helmet, quilted armor, holding a lance, on horseback |
| `joseon_cannon.webp` | 조선 화포수 | Joseon dynasty gunner beside a small bronze cannon and a hwacha rocket cart, cotton armor, lit fuse |
| `ming_cavalry.webp` | 명 철기 | Ming dynasty heavy cavalryman, iron lamellar armor, round helmet, saber, armored horse |
| `ming_navy.webp` | 명 수군 포수 | Ming dynasty naval gunner on a warship deck, light armor, bronze breech-loading cannon |
| `japan_spear.webp` | 일본 창병 | Japanese ashigaru spearman, jingasa hat, simple armor, very long yari spear |
| `japan_ninja.webp` | 일본 닌자 | Japanese shinobi in dark grey clothes, face mask, holding shuriken, smoke around |
| `japan_cavalry.webp` | 일본 기마무사 | Japanese mounted samurai, lacquered armor, horo cloak on the back, spear, war horse |
| `joseon_infantry.webp` | 조선 보병 | Joseon dynasty infantryman, red-tasseled helmet, padded armor, long spear (changchang) |
| `joseon_militia.webp` | 조선 의병 | Joseon righteous army volunteer on horseback, scholar's robe with red sash, sword, determined look |
| `ming_marine.webp` | 명 수군 창병 | Ming dynasty marine on a warship deck, light armor, boarding spear, rope and sails behind |
| `luzon_kris.webp` | 루손 칼잡이 | 16th century Philippine warrior, red headcloth, tattooed arms, wielding a long kampilan sword and wooden shield |

### 3.3 이순신·곽재우·척계광

이제 주점에서 고용하지 않고, 조선 궁수 · 조선 의병 · 명 등패수가 전설로 전직하면 이 인물이 된다.
이미 있는 `yi_sunsin.webp`, `gwak_jaeu.webp`, `qi_jiguang.webp`가 그 전설 단계 그림으로 쓰인다 (따로 `*_legend` 그림을 넣으면 그것이 먼저).

### 3.4 전설 요괴 9장 (보스 겸용) — 우선순위 2

| 파일 이름 | 요괴 | 프롬프트 (앞부분) |
|---|---|---|
| `gumiho.webp` | 구미호 | nine-tailed fox spirit in the form of a beautiful woman, white hanbok, nine glowing white tails, fox ears, mysterious smile |
| `dokkaebi.webp` | 도깨비 대장 | Korean dokkaebi goblin chief, horns, wild hair, holding a magic club, mischievous grin |
| `tengu.webp` | 텐구 | Japanese tengu mountain spirit, long red nose, crow wings, yamabushi robes, holding a feather fan |

| `sangun.webp` | 산군 | giant spirit tiger of Mount Baekdu, white and black fur, glowing eyes, mountain mist and pine trees |
| `gangsi.webp` | 강시왕 | Chinese jiangshi king, Qing-style official robe and hat, paper talisman on forehead, pale green skin, arms outstretched, graveyard fog |
| `baeksa.webp` | 백사 | great white snake spirit by West Lake, coils around a pagoda, half shown as a woman in white robes, rising flood waves |
| `umibozu.webp` | 우미보즈 | colossal dark sea monk rising from black waves, round bald head, glowing eyes, tiny ship below in a storm |
| `kijimuna.webp` | 키지무나 | Ryukyuan kijimuna tree spirit, child-sized, wild red hair, living in a banyan tree, holding blue fire, mischievous |
| `aswang.webp` | 아스왕 | Philippine aswang shapeshifter in a jungle night, half human half beast, long tongue, red eyes, moonlight |

### 3.5 주인공 6장 — 우선순위 3

| 파일 이름 | 주인공 | 프롬프트 (앞부분) |
|---|---|---|
| `hero_m_sword.webp` | 남, 검객 | young East Asian male swordsman merchant, travel cloak, sword at the side |
| `hero_f_sword.webp` | 여, 검객 | young East Asian female swordswoman merchant, travel cloak, sword at the side |
| `hero_m_bow.webp` | 남, 궁사 | young East Asian male archer merchant, quiver on the back, travel clothes |
| `hero_f_bow.webp` | 여, 궁사 | young East Asian female archer merchant, quiver on the back, travel clothes |
| `hero_m_taoist.webp` | 남, 도사 | young East Asian male Taoist mage merchant, talismans, wide sleeves |
| `hero_f_taoist.webp` | 여, 도사 | young East Asian female Taoist mage merchant, talismans, wide sleeves |

### 3.6 전직(정예) 모습 11장 — 우선순위 2

일반 용병이 Lv10에 전직하면 이 그림으로 바뀐다. 그림이 없는 용병은 원래 그림을 그대로 쓴다.
**같은 인물로 보이게 만드는 법:** ChatGPT에 원래 그림(예: `joseon_archer.webp`)을 함께 올리고
"이 그림과 같은 인물, 같은 화풍으로, 더 높은 계급의 노련한 모습으로 그려 줘"라고 한 뒤 아래 프롬프트를 붙인다.

공통 문구 앞에 붙일 정예 문구: `same character as the reference image, veteran elite officer version, more ornate armor and gear, confident battle-hardened expression, subtle golden accents,`

| 파일 이름 | 정예 | 프롬프트 (앞부분) |
|---|---|---|
| `joseon_archer_elite.webp` | 정예 조선 궁수 | Joseon royal guard archer commander, black gat with red tassel and feather, dark blue armored robe with brass studs, ornate horn bow, full quiver |
| `joseon_monk_elite.webp` | 정예 조선 승병 | Joseon warrior monk leader, grey robe over iron scale vest, prayer beads, iron-capped long staff, stern calm eyes |
| `ming_spearman_elite.webp` | 정예 명 창병 | Ming dynasty spear captain, red lacquered lamellar armor, plumed helmet, long spear with red tassel |
| `ming_shield_elite.webp` | 정예 명 등패수 | Ming rattan shield veteran, painted tiger face on the round rattan shield, broadsword, padded armor with metal plates |
| `ming_taoist_elite.webp` | 정예 명 도사 | Ming high Taoist priest, purple and gold robes with yin yang and star patterns, glowing talismans floating, crown-like Taoist hat |
| `japan_gunner_elite.webp` | 정예 일본 철포병 | Japanese arquebus squad leader, lacquered jingasa with clan crest, armored vest, ornate matchlock with gold inlay, smoking fuse |
| `japan_samurai_elite.webp` | 정예 일본 무사 | Japanese samurai commander, full lacquered armor with crested kabuto, sashimono banner on the back, katana drawn |
| `jurchen_axe_elite.webp` | 정예 여진 도끼병 | Jurchen banner warrior chief, heavy iron lamellar armor with fur mantle, huge double-bladed axe, braided queue |
| `ryukyu_staff_elite.webp` | 정예 류큐 봉술가 | Ryukyu royal court martial arts master, red and gold kingdom robes, hachimaki, lacquered bo staff, ocean wind |
| `namman_gunner_elite.webp` | 정예 남만 총수 | veteran Manila mercenary musketeer sergeant, polished morion helmet with plume, breastplate, bandolier, long musket |
| `jurchen_rider_elite.webp` | 정예 여진 기마궁수 | Jurchen elite horse archer captain, fur-trimmed iron helmet with tall spike, lamellar armor, composite bow, eagle feather |
| `joseon_cavalry_elite.webp` | 정예 조선 기병 | Joseon cavalry officer, ornate helmet with red plume, studded armor, lance with banner |
| `joseon_cannon_elite.webp` | 정예 조선 화포수 | Joseon artillery officer, armored robe, commanding a hwacha rocket cart |
| `ming_cavalry_elite.webp` | 정예 명 철기 | Ming heavy cavalry captain, gleaming iron armor, red cape, heavy saber |
| `ming_navy_elite.webp` | 정예 명 수군 포수 | Ming naval gunnery officer, armored coat, ornate bronze cannon, sea spray |
| `japan_spear_elite.webp` | 정예 일본 창병 | Japanese spear squad leader, lacquered armor, long ornate yari, clan banner |
| `japan_ninja_elite.webp` | 정예 일본 닌자 | veteran shinobi leader, dark armor under black cloth, kusarigama, piercing eyes |
| `japan_cavalry_elite.webp` | 정예 일본 기마무사 | Japanese mounted samurai captain, crested kabuto, red horo cloak, spear |
| `luzon_kris_elite.webp` | 정예 루손 칼잡이 | veteran Philippine warrior chief, gold armbands, kampilan sword, carved shield |
| `joseon_infantry_elite.webp` | 정예 조선 보병 | Joseon infantry officer, studded armor, long spear with banner |
| `joseon_militia_elite.webp` | 정예 조선 의병 | Joseon righteous army captain, red robe over light armor, on horseback |
| `ming_marine_elite.webp` | 정예 명 수군 창병 | Ming marine officer, lamellar armor, ornate boarding spear, ship deck |

### 3.7 영웅 전직 모습 11장 — 우선순위 3

정예 용병이 Lv20에 영웅으로 전직하면 이 그림으로 바뀐다. 없으면 정예 그림(그것도 없으면 원래 그림)을 쓴다.
정예 그림(`*_elite`)을 참조 이미지로 함께 올리고 "같은 인물이 전설적인 장수가 된 모습"이라고 하면 이어지는 느낌이 난다.

공통 문구 앞에 붙일 영웅 문구: `same character as the reference image, legendary hero version, majestic and awe-inspiring, finest ornate armor, faint golden aura, dramatic lighting,`

| 파일 이름 | 영웅 | 프롬프트 (앞부분) |
|---|---|---|
| `joseon_archer_hero.webp` | 신궁 | legendary Joseon divine archer, flowing dark robes with golden embroidery, drawing a glowing bow, wind swirling |
| `joseon_monk_hero.webp` | 호국 대사 | legendary Joseon guardian abbot, golden kasaya over armor, radiant halo, holding a ringed monk staff |
| `ming_spearman_hero.webp` | 철창 장군 | legendary Ming spear general, gleaming red and gold armor, dragon-engraved spear, flowing cape |
| `ming_shield_hero.webp` | 철벽 장군 | legendary Ming iron wall general, massive tiger-faced shield reinforced with gold, imposing stance |
| `ming_taoist_hero.webp` | 천사 | legendary Celestial Master Taoist, white and gold robes, floating talismans in a circle of light, long white beard |
| `japan_gunner_hero.webp` | 철포 대장 | legendary Japanese gunnery commander, black and gold armor, ornate golden matchlock, smoke and sparks |
| `japan_samurai_hero.webp` | 검성 | legendary Japanese sword saint, simple elegant armor, serene eyes, katana gleaming with light |
| `jurchen_axe_hero.webp` | 도끼 장군 | legendary Jurchen axe general, banner army armor with gold trim, giant gleaming battle axe, fur cloak |
| `ryukyu_staff_hero.webp` | 봉술 종사 | legendary Ryukyu staff grandmaster, royal red and gold garments, spinning staff leaving a trail of light, sea spray |
| `namman_gunner_hero.webp` | 남만 포병대장 | legendary Manila artillery captain, gilded breastplate and plumed helmet, ornate long musket, cannon smoke |
| `jurchen_rider_hero.webp` | 바투르 | legendary Jurchen hero horse archer, golden lamellar armor, eagle on the shoulder, powerful composite bow |
| `joseon_cavalry_hero.webp` | 철기 장군 | legendary Joseon cavalry general, shining armor, charging lance, wind-blown banner |
| `joseon_cannon_hero.webp` | 화차 대장 | legendary Joseon artillery general, golden-trimmed armor, hwacha rockets firing behind |
| `ming_cavalry_hero.webp` | 철기 총병 | legendary Ming cavalry commander, gilded iron armor, huge saber, armored war horse |
| `ming_navy_hero.webp` | 수군 유격 | legendary Ming naval commander, golden armor, standing on a warship prow, cannons firing |
| `japan_spear_hero.webp` | 창의 달인 | legendary Japanese spear master, black and gold armor, gleaming long spear |
| `japan_ninja_hero.webp` | 그림자 두령 | legendary shinobi master, shadowy aura, twin blades, moonlit smoke |
| `japan_cavalry_hero.webp` | 붉은 기마대장 | legendary Japanese red-armored cavalry commander, crimson armor, war horse rearing |
| `luzon_kris_hero.webp` | 섬의 용사 | legendary Philippine island hero, gold ornaments, twin kampilan swords, ocean behind |
| `joseon_infantry_hero.webp` | 수성 장군 | legendary Joseon fortress-defense general, gleaming armor, spear, fortress wall behind |
| `joseon_militia_hero.webp` | 홍의 의병장 | legendary Joseon militia leader in flowing red robes, charging on horseback |
| `ming_marine_hero.webp` | 수군 노장 | legendary veteran Ming marine commander, grey beard, golden armor, burning ships behind |

### 3.8 전설 전직 모습 11장 (역사 인물) — 우선순위 3

영웅 용병이 Lv25에 전설로 전직하면 역사 인물이 된다. 없으면 한 단계 아래 그림을 쓴다.
역사 인물이라 실제 초상과 똑같이 그릴 필요는 없다. 시대 복식과 분위기만 맞추고, 앞 단계 그림을 참조로 올리면 이어지는 느낌이 난다.

공통 문구 앞에 붙일 전설 문구: `legendary historical figure, heroic and dignified, the finest period armor or robes, radiant golden aura, epic atmosphere,`

| 파일 이름 | 전설 | 프롬프트 (앞부분) |
|---|---|---|
| `joseon_archer_legend.webp` | 이순신 | (없으면 `yi_sunsin.webp` 사용) Joseon admiral Yi Sun-sin, general's armor and helmet, on the deck of a panokseon |
| `joseon_infantry_legend.webp` | 권율 | Joseon dynasty commander-in-chief Gwon Yul, general's armor and helmet, commanding from a mountain fortress wall |
| `joseon_militia_legend.webp` | 곽재우 | (없으면 `gwak_jaeu.webp` 사용) Joseon righteous army leader Gwak Jae-u, red robe over armor, on horseback |
| `joseon_monk_legend.webp` | 사명대사 | Joseon warrior monk master Samyeong, grey and brown kasaya, long beard, prayer beads and staff, calm and fearless |
| `ming_spearman_legend.webp` | 이여송 | Ming dynasty general Li Rusong, ornate Ming armor with red cape, long spear, war horse in the background |
| `ming_shield_legend.webp` | 척계광 | (없으면 `qi_jiguang.webp` 사용) Ming general Qi Jiguang, ornate armor, rattan-shield soldiers in formation behind |
| `ming_marine_legend.webp` | 등자룡 | elderly Ming naval general Deng Zilong, white beard, battle-worn armor, boarding spear, burning warships behind |
| `ming_taoist_legend.webp` | 이시진 | Ming physician and herbalist Li Shizhen, scholar robes, medicine basket with herbs, holding a book, wise old man |
| `japan_gunner_legend.webp` | 사이카 마고이치 | Saika Magoichi, legendary Japanese arquebus mercenary captain, crow crest, black armor, matchlock with smoke |
| `japan_samurai_legend.webp` | 미야모토 무사시 | Miyamoto Musashi, wandering swordsman with two swords, simple dark kimono, wild hair, piercing gaze |
| `jurchen_axe_legend.webp` | 에이두 | Jurchen warlord Eidu, heavy banner armor with fur, enormous battle axe, fierce bearded face |
| `ryukyu_staff_legend.webp` | 자나 우에카타 | Ryukyu kingdom noble minister Jana Ueekata, red court robes and hachimaki, holding a staff, loyal and resolute, sea and castle behind |
| `namman_gunner_legend.webp` | 라자 술레이만 | Rajah Sulayman, 16th century ruler of Maynila, gold ornaments, red and gold garments, kris dagger and musket, bay of Manila behind |
| `jurchen_rider_legend.webp` | 누르하치 | Nurhaci, founder of the Eight Banners, Jurchen khan in golden armor with fur hat, bow, banners in the wind |
| `joseon_cavalry_legend.webp` | 정기룡 | Joseon cavalry general Jeong Gi-ryong, heroic armor, charging on horseback with a spear |
| `joseon_cannon_legend.webp` | 김시민 | Joseon magistrate general Kim Si-min, armor over official robes, defending a fortress wall with cannons |
| `ming_cavalry_legend.webp` | 유정 | Ming general Liu Ting, massive great sword, heavy ornate armor, powerful build |
| `ming_navy_legend.webp` | 진린 | Ming admiral Chen Lin, admiral's armor, on a flagship deck at night battle, cannons flashing |
| `japan_spear_legend.webp` | 혼다 다다카쓰 | Honda Tadakatsu, black armor with antler helmet, legendary long spear |
| `japan_ninja_legend.webp` | 핫토리 한조 | Hattori Hanzo, samurai leader of Iga warriors, dark armor, spear and shadows |
| `japan_cavalry_legend.webp` | 사나다 유키무라 | Sanada Yukimura, crimson armor with antler helmet, six coins crest, cavalry charge |
| `luzon_kris_legend.webp` | 라푸라푸 | Lapulapu, chieftain of Mactan, tattoos, gold ornaments, kampilan sword, shoreline battle |

## 4. 완성 프롬프트 예시

표의 앞부분 뒤에 공통 스타일 문구를 붙이면 된다.

```
Joseon dynasty archer, black gat hat, blue robe, holding a traditional Korean bow, ink wash painting style with soft watercolor color, muted earth tones, 16th century East Asia, half body portrait, facing slightly to the side, plain dark background, game character card art, no text, no border, vertical 2:3
```

## 5. 넣는 방법

1. 만든 그림의 파일 이름을 표대로 바꾼다 (PNG, JPG, WebP 아무거나. 크기도 상관없음)
2. 둘 중 하나로 넣는다
   - 대화창에 그림 파일을 올린다 → Claude가 변환해 넣고 커밋한다
   - 직접: `python3 tools/add_art.py <그림 파일> <이름>` (Pillow 필요). 규격에 맞춰 자르고 WebP로 저장한 뒤 `js/art-list.js`에 이름을 적는다
3. `python3 tools/add_art.py --list`로 넣을 수 있는 이름과 이미 들어간 그림(✓)을 본다
4. GitHub에서 `assets/`에 `.webp`를 직접 올렸다면 `python3 tools/add_art.py --scan`으로 목록만 다시 쓴다

- 초상화는 얼굴이 잘리지 않게 위쪽 기준으로, 도시 배경은 가운데 기준으로 자른다
- 그림이 없는 이름은 지금처럼 임시 그림(먹 실루엣)으로 나온다. 한 장씩 넣어도 된다
- 적(도적, 늑대, 호랑이, 원귀, 갓파, 낭인 등)도 같은 방법으로 초상화를 넣을 수 있다 (선택)

### 3.9 적 39장 — 우선순위 4 (선택)

없으면 무리별 색(도적 갈색, 해적 청록, 짐승 녹색, 요괴 자주)의 임시 그림이 나온다. 파일 이름이 곧 적 id다.
같은 스타일 앞부분에 아래를 이어 쓴다.

| 무리 | 파일 이름 · 적 |
|---|---|
| 도적 | `bandit` 산적, `bandit_bow` 산적 궁수, `bandit_horse` 마적, `hwajeok` 화적(횃불), `greenwood` 녹림 도적(창), `greenwood_bow` 녹림 노수(쇠뇌), `nobushi` 노부시(떠돌이 무사 도적), `nobushi_gun` 노부시 철포, `mazeok_archer` 마적 궁기병, `ronin` 낭인, `bandit_chief` 산적 두목 |
| 산채 두령 | `den_jiri` 흑호 두령(검은 호랑이 가죽), `den_taihu` 태호 수적왕(갈대밭, 작살), `den_mazeok` 장백 마적왕(늑대 털모자, 활) |
| 해적 | `wako` 왜구, `wako_gun` 왜구 철포수, `water_bandit` 수적(갈고리), `pirate_chief` 해적 선장 |
| 짐승 | `wolf` 늑대, `tiger` 호랑이, `bear` 곰, `boar` 멧돼지, `python` 구렁이, `habu` 하부 독사, `croc` 악어, `monkey` 원숭이 떼 |
| 요괴 | `ghost` 잡귀, `imp` 꼬마 도깨비, `maiden` 처녀귀신, `jiangshi` 강시, `fox_spirit` 여우 요괴, `kappa` 갓파, `oni` 오니, `crow_tengu` 까마귀 텐구, `funayurei` 후나유레이(바다 망령), `mazimun` 마지문(류큐 악령), `tikbalang` 틱발랑(말머리 거인), `manananggal` 마나낭갈(날개 달린 흡혈 요괴), `mana_upper` 마나낭갈 상체 |

넣는 법: `python3 tools/add_art.py <그림 파일> <파일 이름>` (예: `... oni.png oni`)

### 3.10 v0.9 새 도시 배경 10장 — 우선순위 2 (1280x720)

없으면 이웃 도시와 같은 실루엣의 임시 그림이 나온다.

| 파일 이름 | 도시 | 프롬프트 (앞부분) |
|---|---|---|
| `pyongyang` | 평양 | Pyongyang walled city on the Taedong river, pavilion on a cliff, willow trees, Joseon era |
| `uiju` | 의주 | Uiju border fortress town on the Yalu river, gate tower, traders crossing with carts, cold morning |
| `nanjing` | 남경 | Ming southern capital Nanjing, massive city walls, Qinhuai river canal boats, lanterns |
| `guangzhou` | 광주 | Ming Guangzhou river port, crowded junks on the Pearl river, warehouses, humid haze |
| `macau` | 마카오 | small Portuguese trading post on a Chinese peninsula, white church on a hill, carracks and junks |
| `osaka` | 오사카 | Osaka castle town under construction, merchant streets, river barges, late 16th century |
| `edo` | 에도 | small riverside castle town Edo with marshes and Mount Fuji far away, late 16th century |
| `hoian` | 호이안 | Hoi An trading port, yellow walls, wooden houses, covered bridge, lanterns, Chinese and Japanese ships |
| `ayutthaya` | 아유타야 | Ayutthaya island capital, golden stupas and prangs, rivers with boats, war elephants |
| `banten` | 반텐 | Banten pepper port on Java, mosque with tiered roof, pepper sacks, many foreign ships |

### 3.11 v0.9 새 병종 4종 + 전직 (각 4장)

`<이름>.webp`(일반), `_elite`, `_hero`, `_legend`. 이름: `daiviet_crossbow` 대월 쇠뇌수(→응우옌 호앙), `siam_elephant` 시암 코끼리병(→나레쑤언), `portugal_halberd` 포르투갈 미늘창병(→페르낭 멘데스 핀투), `banten_pikeman` 반텐 창병(→하사누딘).

### 3.12 v0.9 새 보스 7장, 새 적 9장 (선택)

보스: `bulgasari` 불가사리(쇠를 먹는 괴수), `jiutou` 구두조(머리 아홉 새), `tsuchigumo` 쓰치구모(거대 거미), `thuongluong` 투엉루엉(물의 교룡), `naga` 나가 왕(머리 여럿 뱀 왕), `orochi` 야마타노오로치(머리 여덟 큰 뱀), `banaspati` 바나스파티(불꽃 요괴).
적: `renegade` 탈영 용병, `wild_elephant` 들코끼리, `cobra` 코브라, `leopard` 표범, `ma_da` 마다(물귀신), `phi_pop` 피 폽, `kuntilanak` 쿤틸라낙, `wisp` 도깨비 불덩이, `spiderling` 새끼 거미.
