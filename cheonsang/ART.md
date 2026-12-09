# 천상 — 그림 제작 목록

그래픽은 수묵 담채풍 일러스트로 확정. 그림은 **마지막에 한 번에** 받아서 넣는다.
그림이 없는 항목은 게임에서 임시 그림으로 보이므로 일부만 먼저 넣어도 된다. 표의 ✓는 이미 들어간 그림, ✓(대체)는 다른 이름의 그림으로 대신 쓰고 있는 것.

## 0. 한눈에 보기

| 종류 | 전체 | 들어감 | 남음 | 우선순위 |
|---|---|---|---|---|
| 지도 | 1 | 1 | 0 | 1 |
| 도시 배경 | 19 | 19 | 0 | 1 |
| 일반 병종 | 33 | 26 | 7 | 1 |
| 주인공 | 6 | 6 | 0 | 3 |
| 떠돌이 장수 | 6 | 0 | 6 | 2 |
| 전설 요괴(보스) | 16 | 4 | 12 | 2 |
| 정예 전직 | 33 | 0 | 33 | 2 |
| 영웅 전직 | 33 | 0 | 33 | 3 |
| 전설 전직(역사 인물) | 33 | 3 | 30 | 3 |
| 적 | 55 | 0 | 55 | 4 (선택) |
| **합계** | **235** | **59** | **176** | |

받는 방법: 파일 이름을 아래 표대로 맞춰 대화창에 한꺼번에 올리면 Claude가 규격에 맞게 잘라 넣고, 지도는 그림을 보면서 도시 위치를 다시 잡는다.

## 1. 통일감을 위한 규칙

- 모든 프롬프트 끝에 아래 **공통 스타일 문구**를 그대로 붙인다
- 같은 도구, 같은 모델로 만든다 (도구를 바꾸면 화풍이 달라짐)
- 마음에 드는 첫 장이 나오면 그 그림을 스타일 참조 이미지로 지정해서 나머지를 만든다
- **기준 화풍(v0.12)**: 이미 들어간 `tengu`, `gumiho`, `dokkaebi`, `hero_f_taoist` 네 장. 새 그림을 만들 때 이 중 한두 장을 스타일 참조로 함께 올린다. 거친 한지 결, 목판 같은 잔 결, 쪽빛·주홍·크림·놋쇠색, 어두운 갈색 바탕, 아래에서 올려다본 반신.
- 글자, 워터마크, 테두리가 들어간 그림은 버린다 (지도도 글자 없이)

**공통 스타일 문구 (초상화)**

```
textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette, dark warm brown background, 16th century East Asia, half body portrait, low angle, dramatic pose, facing slightly to the side, plain dark background, game character card art, no text, no border, vertical 2:3
```

**공통 스타일 문구 (도시 배경)**

```
textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette, 16th century East Asia, wide landscape, atmospheric, game background art, no people in foreground, no text, horizontal 16:9
```

## 2. 파일 규격

| 종류 | 비율 | 저장 크기 | 형식 | 폴더 |
|---|---|---|---|---|
| 지도 | 세로 9:17 | 1080×2040 이상 | WebP (600KB 이하 권장) | `assets/map.webp` |
| 초상화 | 2:3 | 512×768 | WebP (100KB 이하 권장) | `assets/portraits/` |
| 도시 배경 | 16:9 | 1280×720 | WebP (200KB 이하 권장) | `assets/cities/` |

PNG나 JPG로 받아도 괜찮다. 변환과 크기 조정은 Claude가 한다. 파일 이름만 표대로 맞춘다.

## 3. 그림 목록

### 3.0 지도 1장 — 우선순위 1

지금 지도(선으로 그린 땅)를 이 그림으로 바꾼다. 그림 위에는 도시 점·이름·교역로·전쟁 표시만 게임이 그린다.

- **파일 이름:** `map` (예: `map.png`)
- **범위:** 위쪽 만주(건주·압록강)부터 아래쪽 자바섬(반텐)까지, 서쪽 아유타야(시암만)부터 동쪽 에도까지
- **들어가야 할 땅:** 만주, 한반도, 일본(규슈~간토), 중국 해안(북경~광주), 대만, 류큐(오키나와), 루손(필리핀 북부), 해남도, 베트남 해안, 시암만과 말레이 반도 북부, 자바섬
- **꼭 지킬 것:** 글자·지명·도시 표시·국경선 없음. 해안선이 실제 지도와 대략 맞을 것 (많이 일그러지면 도시가 바다에 뜬다)
- 한 장에 다 넣기 어려우면 위(만주~대만)·아래(대만~자바) 두 장도 된다. Claude가 이어 붙인다
- 도시 19곳(그림 위에 게임이 표시): 한양, 부산포, 평양, 의주, 북경, 남경, 항주, 광주, 나가사키, 오사카, 교토, 에도, 건주, 나하, 마닐라, 마카오, 호이안, 아유타야, 반텐

```
An antique East Asian ink-wash painted map, vertical portrait 9:17,
covering Manchuria and Korea at the top, Japan on the right (to Edo/Tokyo),
the China coast down the left, Taiwan, Ryukyu, Luzon (Philippines),
Vietnam, the Gulf of Siam and Ayutthaya on the lower left, and Java at the very bottom.
Aged mulberry paper texture, sepia and muted indigo sea, subtle brush waves,
soft mountain ranges in ink, faint compass rose in a corner.
Geographically recognizable coastlines. No text, no labels, no city markers, no borders.
```

### 3.1 도시 배경 19장 — 우선순위 1

도시 화면 위쪽과 그 도시 근처 전투의 배경. 공통 스타일 문구(도시 배경)를 붙인다.

| | 파일 이름 | 도시 | 프롬프트 (앞부분) |
|---|---|---|---|
| ✓ | `hanyang` | 한양 | Hanyang, capital of Joseon, palace roofs and city walls below mountains, morning mist |
| ✓ | `busanpo` | 부산포 | Busan harbor in Joseon, wooden ships and thatched houses, sunset |
| ✓ | `pyongyang` | 평양 | Pyongyang walled city on the Taedong river, pavilion on a cliff, willow trees, Joseon era |
| ✓ | `uiju` | 의주 | Uiju border fortress town on the Yalu river, gate tower, traders crossing with carts, cold morning |
| ✓ | `beijing` | 북경 | Beijing in the Ming dynasty, grand city gate and red walls, busy market street, dusk |
| ✓ | `nanjing` | 남경 | Ming southern capital Nanjing, massive city walls, Qinhuai river canal boats, lanterns |
| ✓ | `hangzhou` | 항주 | Hangzhou in the Ming dynasty, West Lake with willow trees and stone bridges, merchant boats, spring |
| ✓ | `guangzhou` | 광주 | Ming Guangzhou river port, crowded junks on the Pearl river, warehouses, humid haze |
| ✓ | `nagasaki` | 나가사키 | Nagasaki port in the 16th century, Japanese houses and a Portuguese carrack ship in the bay, clear day |
| ✓ | `osaka` | 오사카 | Osaka castle town under construction, merchant streets, river barges, late 16th century |
| ✓ | `kyoto` | 교토 | Kyoto in the Sengoku period, wooden temples and pagoda, maple trees, autumn |
| ✓ | `edo` | 에도 | small riverside castle town Edo with marshes and Mount Fuji far away, late 16th century |
| ✓ | `geonju` | 건주 | Jurchen settlement in Manchuria, wooden palisade and yurts, birch forest and snowy mountains, winter |
| ✓ | `naha` | 나하 | Naha port of the Ryukyu Kingdom, red tiled roofs and Shuri castle on a hill, turquoise sea, tropical trees |
| ✓ | `luzon` | 마닐라 | 16th century Manila bay, Chinese junks and a Spanish galleon, nipa huts and palm trees, humid afternoon |
| ✓ | `macau` | 마카오 | small Portuguese trading post on a Chinese peninsula, white church on a hill, carracks and junks |
| ✓ | `hoian` | 호이안 | Hoi An trading port, yellow walls, wooden houses, covered bridge, lanterns, Chinese and Japanese ships |
| ✓ | `ayutthaya` | 아유타야 | Ayutthaya island capital, golden stupas and prangs, rivers with boats, war elephants |
| ✓ | `banten` | 반텐 | Banten pepper port on Java, mosque with tiered roof, pepper sacks, many foreign ships |

### 3.2 일반 병종 33장 — 우선순위 1

| | 파일 이름 | 용병 | 프롬프트 (앞부분) |
|---|---|---|---|
| ✓ | `joseon_archer` | 조선 궁수 | Joseon dynasty archer, black gat hat, blue robe, holding a traditional Korean bow |
| ✓ | `joseon_monk` | 조선 승병 | Joseon Buddhist warrior monk, shaved head, grey robe, holding a long staff |
| ✓ | `ming_spearman` | 명 창병 | Ming dynasty spearman, red military uniform and helmet, holding a long spear |
| ✓ | `ming_shield` | 명 등패수 | Ming dynasty rattan shield soldier, round rattan shield and short sword |
| ✓ | `ming_taoist` | 명 도사 | Ming dynasty Taoist priest, yin yang robe, holding a paper talisman and a whisk |
| ✓ | `japan_gunner` | 일본 철포병 | Japanese ashigaru arquebusier, conical jingasa hat, holding a matchlock gun |
| ✓ | `japan_samurai` | 일본 무사 | Japanese samurai swordsman, dark lacquered armor, katana at the side |
| ✓ | `jurchen_axe` | 여진 도끼병 | Jurchen axe warrior, fur hat, heavy leather and iron armor, holding a large battle axe |
| ✓ | `ryukyu_staff` | 류큐 봉술가 | Ryukyu martial artist, simple cotton clothes and headband, holding a long bo staff |
| ✓ | `namman_gunner` | 남만 총수 | Southeast Asian mercenary musketeer in 16th century Manila, morion helmet, holding a long musket |
| ✓ | `joseon_infantry` | 조선 보병 | Joseon dynasty infantryman, red-tasseled helmet, padded armor, long spear (changchang) |
| ✓ | `joseon_militia` | 조선 의병 | Joseon righteous army volunteer on horseback, scholar's robe with red sash, sword, determined look |
| ✓ | `ming_marine` | 명 수군 창병 | Ming dynasty marine on a warship deck, light armor, boarding spear, rope and sails behind |
| ✓ | `joseon_cavalry` | 조선 기병 | Joseon dynasty cavalryman, red-tasseled helmet, quilted armor, holding a lance, on horseback |
| ✓ | `joseon_cannon` | 조선 화포수 | Joseon dynasty gunner beside a small bronze cannon and a hwacha rocket cart, cotton armor, lit fuse |
| ✓ | `ming_cavalry` | 명 철기 | Ming dynasty heavy cavalryman, iron lamellar armor, round helmet, saber, armored horse |
| ✓ | `ming_navy` | 명 수군 포수 | Ming dynasty naval gunner on a warship deck, light armor, bronze breech-loading cannon |
| ✓ | `japan_spear` | 일본 창병 | Japanese ashigaru spearman, jingasa hat, simple armor, very long yari spear |
| ✓ | `japan_ninja` | 일본 닌자 | Japanese shinobi in dark grey clothes, face mask, holding shuriken, smoke around |
| ✓ | `japan_cavalry` | 일본 기마무사 | Japanese mounted samurai, lacquered armor, horo cloak on the back, spear, war horse |
| ✓ | `daiviet_crossbow` | 대월 쇠뇌수 | Dai Viet crossbowman, conical palm-leaf hat, indigo tunic, holding a repeating crossbow |
| ✓ | `siam_elephant` | 시암 코끼리병 | Siamese war elephant rider, gilded headdress, holding a long ngaw glaive, war elephant behind |
| ✓ | `portugal_halberd` | 포르투갈 미늘창병 | 16th century Portuguese soldier in Asia, morion helmet, breastplate, holding a halberd |
| ✓ | `banten_pikeman` | 반텐 창병 | Javanese spearman of the Banten sultanate, batik headcloth, kris at the waist, long spear |
| ✓ | `luzon_kris` | 루손 칼잡이 | 16th century Philippine warrior, red headcloth, tattooed arms, wielding a long kampilan sword and wooden shield |
| ✓ | `jurchen_rider` | 여진 기마궁수 | Jurchen horse archer, fur hat, leather armor, bow on the back, steppe warrior |
|  | `joseon_strategist` | 조선 참모 | Joseon military staff officer, black gat hat, dark blue scholar robe over light armor, holding a folding fan and a rolled campaign map |
|  | `ming_strategist` | 명 모사 | Ming dynasty strategist, black scholar cap, long grey robe, holding a feather fan, abacus and war map on a table |
|  | `japan_shield` | 일본 죽속병 | Japanese ashigaru behind a bundle of bamboo shields (takeba), jingasa hat, simple armor, short spear |
|  | `japan_yamabushi` | 일본 야마부시 | Japanese yamabushi mountain ascetic, small black tokin cap, checkered robe with pompoms, conch shell horn, herb pouch |
|  | `jurchen_ironclad` | 여진 철갑기병 | Jurchen heavy armored cavalry, iron lamellar covering rider and horse, fur-trimmed helmet, big round shield and mace |
|  | `ryukyu_noro` | 류큐 노로 | Ryukyu noro priestess, white robe, sacred bead necklace, headband of leaves, holding a fan at a sacred grove |
|  | `luzon_babaylan` | 루손 바바이란 | Philippine babaylan shaman, woven cloth, gold earrings, holding a ritual staff, smoke of offerings |

### 3.3 주인공 6장 — 우선순위 3

| | 파일 이름 | 주인공 | 프롬프트 (앞부분) |
|---|---|---|---|
| ✓ | `hero_m_sword` | 남, 검객 | young East Asian male swordsman merchant, travel cloak, sword at the side |
| ✓ | `hero_m_bow` | 남, 궁사 | young East Asian male archer merchant, quiver on the back, travel clothes |
| ✓ | `hero_m_taoist` | 남, 도사 | young East Asian male Taoist mage merchant, talismans, wide sleeves |
| ✓ | `hero_f_sword` | 여, 검객 | young East Asian female swordswoman merchant, travel cloak, sword at the side |
| ✓ | `hero_f_bow` | 여, 궁사 | young East Asian female archer merchant, quiver on the back, travel clothes |
| ✓ | `hero_f_taoist` | 여, 도사 | young East Asian female Taoist mage merchant, talismans, wide sleeves |

### 3.4 떠돌이 장수 6장 — 우선순위 2

지어낸 인물. 주점에 드물게 나온다.

| | 파일 이름 | 장수 | 프롬프트 (앞부분) |
|---|---|---|---|
|  | `baekun` | 백운 검객 | wandering Korean swordsman in white robes, long hair tied back, cloud-patterned sword, mountain clouds |
|  | `lan_xu` | 남허 도인 | Chinese wandering Taoist sage, blue robes with star patterns, horsetail whisk, floating seven-star talismans |
|  | `mumyo` | 무명 검호 | nameless Japanese ronin sword master, straw hat, plain dark kimono, hand on katana, falling leaves |
|  | `haedong` | 해동청 기수 | Jurchen falconer horseman, fur hat, gyrfalcon on the arm, bow, snowy steppe |
|  | `nodo` | 노도 봉술사 | Ryukyu staff fighter by the sea, headband, sleeveless cotton clothes, long bo staff, crashing waves |
|  | `forte` | 포르테 포수장 | mixed-heritage gunnery captain in Manila, plumed hat, bandolier, small bronze cannon beside |

### 3.5 전설 요괴 16장 (사냥터 보스 겸 봉인 해제 용병) — 우선순위 2

| | 파일 이름 | 요괴 | 프롬프트 (앞부분) |
|---|---|---|---|
| ✓ | `gumiho` | 구미호 | nine-tailed fox spirit in the form of a beautiful woman, white hanbok, nine glowing white tails, fox ears, mysterious smile |
| ✓ | `dokkaebi` | 도깨비 대장 | Korean dokkaebi goblin chief, horns, wild hair, holding a magic club, mischievous grin |
| ✓ | `sangun` | 산군 | giant spirit tiger of Mount Baekdu, white and black fur, glowing eyes, mountain mist and pine trees |
| ✓ | `tengu` | 텐구 | Japanese tengu mountain spirit, long red nose, crow wings, yamabushi robes, holding a feather fan |
|  | `gangsi` | 강시왕 | Chinese jiangshi king, Qing-style official robe and hat, paper talisman on forehead, pale green skin, arms outstretched, graveyard fog |
|  | `baeksa` | 백사 | great white snake spirit by West Lake, coils around a pagoda, half shown as a woman in white robes, rising flood waves |
|  | `umibozu` | 우미보즈 | colossal dark sea monk rising from black waves, round bald head, glowing eyes, tiny ship below in a storm |
|  | `kijimuna` | 키지무나 | Ryukyuan kijimuna tree spirit, child-sized, wild red hair, living in a banyan tree, holding blue fire, mischievous |
|  | `bulgasari` | 불가사리 | Korean iron-eating monster Bulgasari, bear-like beast with iron spines, eating swords, sparks |
|  | `jiutou` | 구두조 | nine-headed bird demon from Chinese folklore, dark feathers, nine heads screeching, stormy sky over a tomb |
|  | `tsuchigumo` | 쓰치구모 | giant earth spider yokai, tiger-striped legs, glowing eyes, webs across a mountain shrine |
|  | `thuongluong` | 투엉루엉 | Vietnamese water dragon serpent, scaled coils in a muddy river, whirlpool, lightning |
|  | `naga` | 나가 왕 | multi-headed naga serpent king, jeweled hoods, temple ruins in a jungle, glowing gem |
|  | `orochi` | 야마타노오로치 | Yamata no Orochi, colossal eight-headed eight-tailed serpent, red eyes, stormy mountains |
|  | `banaspati` | 바나스파티 | Javanese fire spirit Banaspati, flaming head walking on hands, volcano erupting behind |
|  | `aswang` | 아스왕 | Philippine aswang shapeshifter in a jungle night, half human half beast, long tongue, red eyes, moonlight |

### 3.6 정예 전직 33장 — 우선순위 2

일반 용병이 Lv15에 정예로 전직하면 이 그림으로 바뀐다. 없으면 원래 그림을 쓴다.
**같은 인물로 보이게 만드는 법:** 원래 그림(예: `joseon_archer`)을 함께 올리고 "이 그림과 같은 인물, 같은 화풍으로, 더 높은 계급의 노련한 모습"이라고 한 뒤 아래 프롬프트를 붙인다.

정예 문구(앞에 붙임): `same character as the reference image, veteran elite officer version, more ornate armor and gear, confident battle-hardened expression, subtle golden accents,`

| | 파일 이름 | 정예 | 프롬프트 (앞부분) |
|---|---|---|---|
|  | `joseon_archer_elite` | 정예 조선 궁수 | Joseon royal guard archer commander, black gat with red tassel and feather, dark blue armored robe with brass studs, ornate horn bow, full quiver |
|  | `joseon_monk_elite` | 정예 조선 승병 | Joseon warrior monk leader, grey robe over iron scale vest, prayer beads, iron-capped long staff, stern calm eyes |
|  | `ming_spearman_elite` | 정예 명 창병 | Ming dynasty spear captain, red lacquered lamellar armor, plumed helmet, long spear with red tassel |
|  | `ming_shield_elite` | 정예 명 등패수 | Ming rattan shield veteran, painted tiger face on the round rattan shield, broadsword, padded armor with metal plates |
|  | `ming_taoist_elite` | 정예 명 도사 | Ming high Taoist priest, purple and gold robes with yin yang and star patterns, glowing talismans floating, crown-like Taoist hat |
|  | `japan_gunner_elite` | 정예 일본 철포병 | Japanese arquebus squad leader, lacquered jingasa with clan crest, armored vest, ornate matchlock with gold inlay, smoking fuse |
|  | `japan_samurai_elite` | 정예 일본 무사 | Japanese samurai commander, full lacquered armor with crested kabuto, sashimono banner on the back, katana drawn |
|  | `jurchen_axe_elite` | 정예 여진 도끼병 | Jurchen banner warrior chief, heavy iron lamellar armor with fur mantle, huge double-bladed axe, braided queue |
|  | `ryukyu_staff_elite` | 정예 류큐 봉술가 | Ryukyu royal court martial arts master, red and gold kingdom robes, hachimaki, lacquered bo staff, ocean wind |
|  | `namman_gunner_elite` | 정예 남만 총수 | veteran Manila mercenary musketeer sergeant, polished morion helmet with plume, breastplate, bandolier, long musket |
|  | `joseon_infantry_elite` | 정예 조선 보병 | Joseon infantry officer, studded armor, long spear with banner |
|  | `joseon_militia_elite` | 정예 조선 의병 | Joseon righteous army captain, red robe over light armor, on horseback |
|  | `ming_marine_elite` | 정예 명 수군 창병 | Ming marine officer, lamellar armor, ornate boarding spear, ship deck |
|  | `joseon_cavalry_elite` | 정예 조선 기병 | Joseon cavalry officer, ornate helmet with red plume, studded armor, lance with banner |
|  | `joseon_cannon_elite` | 정예 조선 화포수 | Joseon artillery officer, armored robe, commanding a hwacha rocket cart |
|  | `ming_cavalry_elite` | 정예 명 철기 | Ming heavy cavalry captain, gleaming iron armor, red cape, heavy saber |
|  | `ming_navy_elite` | 정예 명 수군 포수 | Ming naval gunnery officer, armored coat, ornate bronze cannon, sea spray |
|  | `japan_spear_elite` | 정예 일본 창병 | Japanese spear squad leader, lacquered armor, long ornate yari, clan banner |
|  | `japan_ninja_elite` | 정예 일본 닌자 | veteran shinobi leader, dark armor under black cloth, kusarigama, piercing eyes |
|  | `japan_cavalry_elite` | 정예 일본 기마무사 | Japanese mounted samurai captain, crested kabuto, red horo cloak, spear |
|  | `daiviet_crossbow_elite` | 정예 대월 쇠뇌수 | Dai Viet crossbow captain, lacquered armor over indigo robe, ornate repeating crossbow |
|  | `siam_elephant_elite` | 정예 시암 코끼리병 | Siamese elephant corps officer, gold-trimmed armor, ornate glaive, decorated war elephant |
|  | `portugal_halberd_elite` | 정예 포르투갈 미늘창병 | Portuguese veteran sergeant, plumed morion, polished breastplate, ornate halberd |
|  | `banten_pikeman_elite` | 정예 반텐 창병 | Banten royal spear officer, gold-trimmed batik, ornate spear and kris |
|  | `luzon_kris_elite` | 정예 루손 칼잡이 | veteran Philippine warrior chief, gold armbands, kampilan sword, carved shield |
|  | `jurchen_rider_elite` | 정예 여진 기마궁수 | Jurchen elite horse archer captain, fur-trimmed iron helmet with tall spike, lamellar armor, composite bow, eagle feather |
|  | `joseon_strategist_elite` | 정예 조선 참모 | seasoned Joseon staff officer, red-tasseled gat, armor plates on the robe, commander baton and map case |
|  | `ming_strategist_elite` | 정예 명 모사 | senior Ming strategist, embroidered official robe, crane fan, scrolls of stratagems |
|  | `japan_shield_elite` | 정예 일본 죽속병 | veteran ashigaru captain, lacquered armor, sashimono banner, reinforced bamboo shield wall |
|  | `japan_yamabushi_elite` | 정예 일본 야마부시 | veteran yamabushi, iron-tipped staff, rosary, medicine box on the back, mountain mist |
|  | `jurchen_ironclad_elite` | 정예 여진 철갑기병 | elite Jurchen armored horseman, gilded lamellar, armored warhorse, banner pole |
|  | `ryukyu_noro_elite` | 정예 류큐 노로 | senior noro priestess, white and gold robe, jade magatama necklace, offering bowl |
|  | `luzon_babaylan_elite` | 정예 루손 바바이란 | senior babaylan, beaded headdress, gold ornaments, ancestral carved staff |

### 3.7 영웅 전직 33장 — 우선순위 3

정예가 Lv35에 영웅으로 전직하면 이 그림. 없으면 정예 그림(그것도 없으면 원래 그림)을 쓴다. 정예 그림을 참조로 올린다.

영웅 문구(앞에 붙임): `same character as the reference image, legendary hero version, majestic and awe-inspiring, finest ornate armor, faint golden aura, dramatic lighting,`

| | 파일 이름 | 영웅 | 프롬프트 (앞부분) |
|---|---|---|---|
|  | `joseon_archer_hero` | 신궁 | legendary Joseon divine archer, flowing dark robes with golden embroidery, drawing a glowing bow, wind swirling |
|  | `joseon_monk_hero` | 호국 대사 | legendary Joseon guardian abbot, golden kasaya over armor, radiant halo, holding a ringed monk staff |
|  | `ming_spearman_hero` | 철창 장군 | legendary Ming spear general, gleaming red and gold armor, dragon-engraved spear, flowing cape |
|  | `ming_shield_hero` | 철벽 장군 | legendary Ming iron wall general, massive tiger-faced shield reinforced with gold, imposing stance |
|  | `ming_taoist_hero` | 천사 | legendary Celestial Master Taoist, white and gold robes, floating talismans in a circle of light, long white beard |
|  | `japan_gunner_hero` | 철포 대장 | legendary Japanese gunnery commander, black and gold armor, ornate golden matchlock, smoke and sparks |
|  | `japan_samurai_hero` | 검성 | legendary Japanese sword saint, simple elegant armor, serene eyes, katana gleaming with light |
|  | `jurchen_axe_hero` | 도끼 장군 | legendary Jurchen axe general, banner army armor with gold trim, giant gleaming battle axe, fur cloak |
|  | `ryukyu_staff_hero` | 봉술 종사 | legendary Ryukyu staff grandmaster, royal red and gold garments, spinning staff leaving a trail of light, sea spray |
|  | `namman_gunner_hero` | 남만 포병대장 | legendary Manila artillery captain, gilded breastplate and plumed helmet, ornate long musket, cannon smoke |
|  | `joseon_infantry_hero` | 수성 장군 | legendary Joseon fortress-defense general, gleaming armor, spear, fortress wall behind |
|  | `joseon_militia_hero` | 홍의 의병장 | legendary Joseon militia leader in flowing red robes, charging on horseback |
|  | `ming_marine_hero` | 수군 노장 | legendary veteran Ming marine commander, grey beard, golden armor, burning ships behind |
|  | `joseon_cavalry_hero` | 철기 장군 | legendary Joseon cavalry general, shining armor, charging lance, wind-blown banner |
|  | `joseon_cannon_hero` | 화차 대장 | legendary Joseon artillery general, golden-trimmed armor, hwacha rockets firing behind |
|  | `ming_cavalry_hero` | 철기 총병 | legendary Ming cavalry commander, gilded iron armor, huge saber, armored war horse |
|  | `ming_navy_hero` | 수군 유격 | legendary Ming naval commander, golden armor, standing on a warship prow, cannons firing |
|  | `japan_spear_hero` | 창의 달인 | legendary Japanese spear master, black and gold armor, gleaming long spear |
|  | `japan_ninja_hero` | 그림자 두령 | legendary shinobi master, shadowy aura, twin blades, moonlit smoke |
|  | `japan_cavalry_hero` | 붉은 기마대장 | legendary Japanese red-armored cavalry commander, crimson armor, war horse rearing |
|  | `daiviet_crossbow_hero` | 대월 노수장 | legendary Dai Viet crossbow general, golden armor, giant crossbow, river and junks behind |
|  | `siam_elephant_hero` | 전상 대장 | legendary Siamese elephant general, golden armor, towering war elephant in battle dress |
|  | `portugal_halberd_hero` | 카피탕 호위장 | legendary Portuguese captain guard, gilded armor and red sash, halberd gleaming, carrack behind |
|  | `banten_pikeman_hero` | 술탄 친위대장 | legendary Banten royal guard commander, golden armor, spear, palace of Banten behind |
|  | `luzon_kris_hero` | 섬의 용사 | legendary Philippine island hero, gold ornaments, twin kampilan swords, ocean behind |
|  | `jurchen_rider_hero` | 바투르 | legendary Jurchen hero horse archer, golden lamellar armor, eagle on the shoulder, powerful composite bow |
|  | `joseon_strategist_hero` | 체찰 막료 | legendary Joseon war council officer, crimson robe with armor, commanding troops with a fan, beacon fires behind |
|  | `ming_strategist_hero` | 신산 군사 | legendary Ming master strategist, flowing robe, star charts glowing, feather fan raised |
|  | `japan_shield_hero` | 죽속 대장 | legendary ashigaru general, bamboo shield fortress, banners, unshakeable stance |
|  | `japan_yamabushi_hero` | 대선달 | legendary yamabushi master, blowing a great conch shell, mountain peaks and clouds |
|  | `jurchen_ironclad_hero` | 철갑 바야라 | legendary Jurchen elite guard, black iron armor, armored horse, wall of shields behind |
|  | `ryukyu_noro_hero` | 큰 노로 | legendary Ryukyu high priestess, sacred grove light, wind and sea spray, ritual fan |
|  | `luzon_babaylan_hero` | 큰 바바이란 | legendary Philippine shaman, ancestral spirits swirling, ritual staff glowing |

### 3.8 전설 전직(역사 인물) 33장 — 우선순위 3

영웅이 Lv60에 전설 시험을 통과해 전직하면 역사 인물이 된다. 실제 초상과 똑같을 필요는 없고 시대 복식과 분위기만 맞춘다.
이순신·곽재우·척계광은 이미 있는 `yi_sunsin`·`gwak_jaeu`·`qi_jiguang` 그림을 대신 쓰고 있다(✓(대체)). `_legend` 그림을 넣으면 그것이 먼저.

전설 문구(앞에 붙임): `legendary historical figure, heroic and dignified, the finest period armor or robes, radiant golden aura, epic atmosphere,`

| | 파일 이름 | 전설 | 프롬프트 (앞부분) |
|---|---|---|---|
| ✓(대체) | `joseon_archer_legend` | 이순신 | (없으면 `yi_sunsin.webp` 사용) Joseon admiral Yi Sun-sin, general's armor and helmet, on the deck of a panokseon |
|  | `joseon_monk_legend` | 사명대사 | Joseon warrior monk master Samyeong, grey and brown kasaya, long beard, prayer beads and staff, calm and fearless |
|  | `ming_spearman_legend` | 이여송 | Ming dynasty general Li Rusong, ornate Ming armor with red cape, long spear, war horse in the background |
| ✓(대체) | `ming_shield_legend` | 척계광 | (없으면 `qi_jiguang.webp` 사용) Ming general Qi Jiguang, ornate armor, rattan-shield soldiers in formation behind |
|  | `ming_taoist_legend` | 이시진 | Ming physician and herbalist Li Shizhen, scholar robes, medicine basket with herbs, holding a book, wise old man |
|  | `japan_gunner_legend` | 사이카 마고이치 | Saika Magoichi, legendary Japanese arquebus mercenary captain, crow crest, black armor, matchlock with smoke |
|  | `japan_samurai_legend` | 미야모토 무사시 | Miyamoto Musashi, wandering swordsman with two swords, simple dark kimono, wild hair, piercing gaze |
|  | `jurchen_axe_legend` | 에이두 | Jurchen warlord Eidu, heavy banner armor with fur, enormous battle axe, fierce bearded face |
|  | `ryukyu_staff_legend` | 자나 우에카타 | Ryukyu kingdom noble minister Jana Ueekata, red court robes and hachimaki, holding a staff, loyal and resolute, sea and castle behind |
|  | `namman_gunner_legend` | 라자 술레이만 | Rajah Sulayman, 16th century ruler of Maynila, gold ornaments, red and gold garments, kris dagger and musket, bay of Manila behind |
|  | `joseon_infantry_legend` | 권율 | Joseon dynasty commander-in-chief Gwon Yul, general's armor and helmet, commanding from a mountain fortress wall |
| ✓(대체) | `joseon_militia_legend` | 곽재우 | (없으면 `gwak_jaeu.webp` 사용) Joseon righteous army leader Gwak Jae-u, red robe over armor, on horseback |
|  | `ming_marine_legend` | 등자룡 | elderly Ming naval general Deng Zilong, white beard, battle-worn armor, boarding spear, burning warships behind |
|  | `joseon_cavalry_legend` | 정기룡 | Joseon cavalry general Jeong Gi-ryong, heroic armor, charging on horseback with a spear |
|  | `joseon_cannon_legend` | 김시민 | Joseon magistrate general Kim Si-min, armor over official robes, defending a fortress wall with cannons |
|  | `ming_cavalry_legend` | 유정 | Ming general Liu Ting, massive great sword, heavy ornate armor, powerful build |
|  | `ming_navy_legend` | 진린 | Ming admiral Chen Lin, admiral's armor, on a flagship deck at night battle, cannons flashing |
|  | `japan_spear_legend` | 혼다 다다카쓰 | Honda Tadakatsu, black armor with antler helmet, legendary long spear |
|  | `japan_ninja_legend` | 핫토리 한조 | Hattori Hanzo, samurai leader of Iga warriors, dark armor, spear and shadows |
|  | `japan_cavalry_legend` | 사나다 유키무라 | Sanada Yukimura, crimson armor with antler helmet, six coins crest, cavalry charge |
|  | `daiviet_crossbow_legend` | 응우옌 호앙 | Nguyen Hoang, 16th century Vietnamese lord of the south, mandarin robes with armor, Hoi An port behind |
|  | `siam_elephant_legend` | 나레쑤언 | King Naresuan of Ayutthaya, golden royal armor, riding a war elephant, raised glaive in an elephant duel |
|  | `portugal_halberd_legend` | 페르낭 멘데스 핀투 | Fernao Mendes Pinto, weathered Portuguese adventurer, travel-worn doublet and sword, journal in hand, Asian seas behind |
|  | `banten_pikeman_legend` | 하사누딘 | Sultan Hasanuddin, founder of Banten, royal Javanese garments, kris, mosque and pepper port behind |
|  | `luzon_kris_legend` | 라푸라푸 | Lapulapu, chieftain of Mactan, tattoos, gold ornaments, kampilan sword, shoreline battle |
|  | `jurchen_rider_legend` | 누르하치 | Nurhaci, founder of the Eight Banners, Jurchen khan in golden armor with fur hat, bow, banners in the wind |
|  | `joseon_strategist_legend` | 류성룡 | Ryu Seong-ryong, Joseon prime minister and war strategist, official robe, writing a war record, battle map |
|  | `ming_strategist_legend` | 서광계 | Xu Guangqi, Ming scholar official, black cap, astronomy instruments and a western cannon behind |
|  | `japan_shield_legend` | 도리이 모토타다 | Torii Mototada, old samurai commander defending Fushimi castle gate, armor, spear, burning castle behind |
|  | `japan_yamabushi_legend` | 마나세 도산 | Manase Dosan, Japanese physician, dark robe, taking a pulse, medicine shelves |
|  | `jurchen_ironclad_legend` | 피옹돈 | Fiongdon, Jurchen veteran general in heavy iron armor with fur hat, armored horse, banners |
|  | `ryukyu_noro_legend` | 기코에오오기미 | Kikoe-ogimi, Ryukyu chief priestess in white and gold, sacred Sefa-utaki grove, sea wind |
|  | `luzon_babaylan_legend` | 라칸둘라 | Lakandula, king of Tondo, gold ornaments, red headcloth, harbor of boats behind |

### 3.9 적 55장 — 우선순위 4 (선택)

없으면 무리별 색(도적 갈색, 해적 청록, 짐승 녹색, 요괴 자주)의 임시 그림이 나온다. 파일 이름이 곧 적 id.

**도적**

| | 파일 이름 | 적 | 프롬프트 (앞부분) |
|---|---|---|---|
|  | `bandit` | 산적 | mountain bandit, ragged clothes, rusty sword |
|  | `bandit_bow` | 산적 궁수 | mountain bandit archer, short bow, rocky slope |
|  | `bandit_horse` | 마적 | horse bandit, fur cloak, saber, galloping |
|  | `hwajeok` | 화적 | Joseon bandit with a torch, ragged clothes, burning village behind |
|  | `greenwood` | 녹림 도적 | Ming forest outlaw with a spear, headband, bamboo forest |
|  | `greenwood_bow` | 녹림 노수 | Ming outlaw crossbowman, poison bolts, hiding in tall grass |
|  | `nobushi` | 노부시 | Japanese masterless bandit warrior, scavenged mismatched armor, nodachi |
|  | `nobushi_gun` | 노부시 철포 | Japanese bandit with a matchlock, straw hat, ruined temple |
|  | `mazeok_archer` | 마적 궁기병 | Manchurian horse bandit archer, fur hat, galloping horse |
|  | `ronin` | 낭인 | Japanese ronin, worn kimono, katana, rain |
|  | `bandit_chief` | 산적 두목 | burly bandit chief, scarred face, big saber, fur vest |
|  | `den_yalu` | 압록 철기 두령 | armored horse bandit lord by a frozen river, lamellar armor, lance |
|  | `den_jiri` | 흑호 두령 | bandit king wearing a black tiger pelt, mountain fortress, torches |
|  | `den_mazeok` | 장백 마적왕 | horse bandit king, wolf-fur hat, recurve bow, snowy pine forest |

**해적**

| | 파일 이름 | 적 | 프롬프트 (앞부분) |
|---|---|---|---|
|  | `wako` | 왜구 | wokou pirate raider, mixed armor, curved sword, burning coastal village |
|  | `wako_gun` | 왜구 철포수 | wokou pirate with a matchlock on a ship deck |
|  | `water_bandit` | 수적 | river pirate with a boat hook, small sampan, misty river |
|  | `renegade` | 탈영 용병 | deserter mercenary musketeer, torn European clothes, tropical port |
|  | `pirate_chief` | 해적 선장 | pirate captain, long coat, cutlass, flag of skulls |
|  | `den_nanhai` | 남해 해적왕 | South China Sea pirate king, red sash, cutlass, junk with battened sails |
|  | `den_macau` | 흑선 밀수왕 | smuggler lord in a dark cloak, pistols, black-hulled ship, moonlit harbor |
|  | `den_taihu` | 태호 수적왕 | lake pirate king among reeds, harpoon, flat-bottom boats |

**짐승**

| | 파일 이름 | 적 | 프롬프트 (앞부분) |
|---|---|---|---|
|  | `wolf` | 늑대 | grey wolf baring teeth, snowy forest |
|  | `tiger` | 호랑이 | Korean tiger crouching, pine forest |
|  | `bear` | 곰 | huge black bear standing on hind legs, mountain cave |
|  | `boar` | 멧돼지 | wild boar charging, tusks, autumn forest |
|  | `python` | 구렁이 | giant python coiled around a tree |
|  | `habu` | 하부 독사 | Okinawan habu viper striking, tropical leaves |
|  | `croc` | 악어 | saltwater crocodile emerging from a swamp |
|  | `wild_elephant` | 들코끼리 | wild Asian elephant trumpeting, jungle |
|  | `cobra` | 코브라 | king cobra raised with hood spread |
|  | `leopard` | 표범 | leopard leaping from a branch, jungle night |
|  | `monkey` | 원숭이 떼 | troop of macaques screaming in trees |

**요괴**

| | 파일 이름 | 적 | 프롬프트 (앞부분) |
|---|---|---|---|
|  | `ghost` | 잡귀 | wispy Korean ghost spirit, pale glow |
|  | `imp` | 꼬마 도깨비 | small Korean dokkaebi goblin with a club, mischievous |
|  | `maiden` | 처녀귀신 | Korean maiden ghost in white hanbok, long black hair covering the face |
|  | `jiangshi` | 강시 | Chinese hopping vampire jiangshi, Qing official hat, talisman on forehead |
|  | `fox_spirit` | 여우 요괴 | fox spirit with three tails, foxfire |
|  | `kappa` | 갓파 | Japanese kappa river imp, water dish on head |
|  | `oni` | 오니 | red Japanese oni ogre with an iron club |
|  | `crow_tengu` | 까마귀 텐구 | karasu tengu, crow-headed warrior with wings and sword |
|  | `funayurei` | 후나유레이 | drowned ship ghosts rising from dark sea with ladles |
|  | `mazimun` | 마지문 | Ryukyuan evil spirit, shadowy shape with glowing eyes |
|  | `tikbalang` | 틱발랑 | Philippine tikbalang, tall horse-headed creature, bamboo grove |
|  | `manananggal` | 마나낭갈 | Philippine manananggal, winged upper body flying at night |
|  | `ma_da` | 마다(물귀신) | Vietnamese drowned water ghost reaching from a river |
|  | `phi_pop` | 피 폽 | Thai phi pop ghost possessing a villager, eerie glow |
|  | `kuntilanak` | 쿤틸라낙 | Javanese kuntilanak ghost woman in white, long hair, banana trees |
|  | `wisp` | 도깨비 불덩이 | floating ball of ghost fire |
|  | `spiderling` | 새끼 거미 | giant spiderling yokai, hairy legs |
|  | `mana_upper` | 마나낭갈 상체 | severed winged upper half of a manananggal, bat wings, night sky |
|  | `heukryong` | 천지 흑룡 (신화) | colossal black dragon rising from a volcanic crater lake on a snowy mountain, lightning storm |
|  | `eungryong` | 응룡 (신화) | ancient winged Chinese dragon descending through storm clouds over mountains, rain and wind |
|  | `daidara` | 다이다라봇치 (신화) | towering mountain-sized giant striding beside Mount Fuji, tiny villages at its feet |
|  | `garuda` | 가루다 (신화) | enormous golden divine bird with spread wings over a volcanic island and stormy sea |

## 4. 완성 프롬프트 예시

표의 앞부분 뒤에 공통 스타일 문구를 붙이면 된다.

```
Joseon dynasty archer, black gat hat, blue robe, holding a traditional Korean bow, textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette, dark warm brown background, 16th century East Asia, half body portrait, low angle, dramatic pose, facing slightly to the side, plain dark background, game character card art, no text, no border, vertical 2:3
```

## 5. 넣는 방법

1. 만든 그림의 파일 이름을 표대로 바꾼다 (PNG, JPG, WebP 아무거나. 크기도 상관없음)
2. 대화창에 한꺼번에 올린다 → Claude가 변환해 넣고 커밋한다 (지도는 도시 위치까지 맞춘다)
3. 직접 넣을 때: `python3 tools/add_art.py <그림 파일> <이름>` (Pillow 필요). `--list`로 넣을 수 있는 이름과 이미 들어간 그림을, `--scan`으로 목록 다시 쓰기
- 초상화는 얼굴이 잘리지 않게 위쪽 기준으로, 도시 배경은 가운데 기준으로 자른다
