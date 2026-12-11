# 천상 — 그림 제작 목록

그래픽은 수묵 담채풍 일러스트로 확정. 그림은 **마지막에 한 번에** 받아서 넣는다.
그림이 없는 항목은 게임에서 임시 그림으로 보이므로 일부만 먼저 넣어도 된다.

> **GPT 등에 그림을 맡길 때는 [ART_TODO.md](ART_TODO.md)만 넘긴다.** 아직 없는 그림만 모아 둔 목록이라 있는 그림을 또 그릴 일이 없다.
>
> - 표마다 **⬜ 그려야 할 그림**과 **✅ 이미 있음 — 다시 그리지 말 것**으로 나뉘어 있다. 있는 그림의 프롬프트는 접어 두었다(참고용).
> - 🔁 대체 = 다른 이름의 그림(이순신 `yi_sunsin` 등)을 이미 쓰고 있어 그리지 않아도 되는 것.
> - 이 표시는 손으로 고치지 않는다. 그림을 넣을 때(`tools/add_art.py`) 또는 `python3 tools/art_status.py`를 돌리면 `assets/` 폴더를 보고 ART.md와 ART_TODO.md가 자동으로 다시 정리된다.

## 0. 한눈에 보기

| 종류 | 전체 | ✅ 있음 | ⬜ 그려야 함 | 우선순위 |
|---|---|---|---|---|
| 지도 | 1 | 1 | 0 | 1 |
| 도시 배경 | 19 | 19 | 0 | 1 |
| 일반 병종 | 33 | 33 | 0 | 1 |
| 주인공 | 6 | 6 | 0 | 3 |
| 떠돌이 장수 | 6 | 6 | 0 | 2 |
| 전설 요괴 | 16 | 16 | 0 | 2 |
| 정예 전직 | 33 | 33 | 0 | 2 |
| 영웅 전직 | 33 | 33 | 0 | 3 |
| 전설 전직(역사 인물) | 33 | 33 | 0 | 3 |
| 적 | 55 | 55 | 0 | 4 (선택) |
| 장면 그림 | 23 | 23 | 0 | 5 |
| 견문 장수 | 10 | 10 | 0 | 2 |
| **합계** | **268** | **268** | **0** | |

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
| 지도 | 세로 10:17 | 1020×1734 (`tools/map_guide.png` 배치 그대로) | WebP (450KB 이하) | `assets/map.webp` |
| 초상화 | 2:3 | 512×768 | WebP (100KB 이하 권장) | `assets/portraits/` |
| 도시 배경 | 16:9 | 1280×720 | WebP (200KB 이하 권장) | `assets/cities/` |
| 장면 | 16:9 | 1280×720 | WebP (200KB 이하 권장) | `assets/scenes/` (이름 앞 `scene_`은 빼고 저장) |

PNG나 JPG로 받아도 괜찮다. 변환과 크기 조정은 Claude가 한다. 파일 이름만 표대로 맞춘다.

## 3. 그림 목록

### 3.0 지도 1장 — 우선순위 1

> 지도 상태: **✅ 이미 있음 (assets/map.webp) — 다시 그리지 말 것**

지금 지도는 `tools/make_map.cjs`로 그린 **임시 지도**다 (v0.27: 조선·명·일본을 크게, 남방을 아래에 줄여 붙인 게임 지도). 이 배치 그대로 더 아름답게 그린 그림으로 바꾼다. 그림 위에 도시 점·이름·나라 이름·교역로는 게임이 그린다.

- **파일 이름:** `map` (예: `map.png`)
- **꼭 함께 올릴 참고 그림:** `tools/map_guide.png` — 땅 모양과 도시 자리(빨간 점)가 그려진 배치도. **이 배치를 그대로 따라야 도시가 바다에 뜨지 않는다**
- **크기:** 세로 1020×1734 (비율 10:17). 자르지 않고 늘려 맞추므로 비율을 지킨다
- **꼭 지킬 것:** 글자·지명·도시 표시 없음. 해안선·섬 자리는 참고 그림과 같게
- 넣는 법: `python3 tools/add_art.py map.png map`

```
A fantasy-style game world map of 16th-century East Asia, painted in ink and watercolor on aged mulberry paper, vertical portrait 10:17.
Follow the attached layout image exactly: same coastlines, same island positions, same proportions.
The Korean peninsula, the China coast and the Japanese islands are drawn very large in the upper two-thirds;
Taiwan, the Ryukyu islands, Luzon, Vietnam, Siam, Borneo and Java are compressed into the lower third.
Soft ink mountain ranges, thin rivers, a faint Great Wall line north of Beijing, subtle brush waves on an indigo-teal sea,
gentle colored washes for each country's land (Joseon blue-gray, Ming ochre-red, Japan muted purple, Manchuria olive),
a small compass rose in the lower right sea. No text, no labels, no city markers, no border lines thicker than a hairline.
```

### 3.1 도시 배경 19장 — 우선순위 1

도시 화면 위쪽과 그 도시 근처 전투의 배경. 공통 스타일 문구(도시 배경)를 붙인다.

<!-- art:table 도시 -->
**모두 들어 있음 — 이 표는 그리지 않는다**

**✅ 이미 있음 — 다시 그리지 말 것 (19장):** `hanyang`, `busanpo`, `pyongyang`, `uiju`, `beijing`, `nanjing`, `hangzhou`, `guangzhou`, `nagasaki`, `osaka`, `kyoto`, `edo`, `geonju`, `naha`, `luzon`, `macau`, `hoian`, `ayutthaya`, `banten`

<details><summary>이미 있는 그림의 프롬프트 보기 (참고용, 그리지 말 것)</summary>

| 상태 | 파일 이름 | 도시 | 프롬프트 (앞부분) |
|---|---|---|---|
| ✅ 있음 | `hanyang` | 한양 | Hanyang, capital of Joseon, palace roofs and city walls below mountains, morning mist |
| ✅ 있음 | `busanpo` | 부산포 | Busan harbor in Joseon, wooden ships and thatched houses, sunset |
| ✅ 있음 | `pyongyang` | 평양 | Pyongyang walled city on the Taedong river, pavilion on a cliff, willow trees, Joseon era |
| ✅ 있음 | `uiju` | 의주 | Uiju border fortress town on the Yalu river, gate tower, traders crossing with carts, cold morning |
| ✅ 있음 | `beijing` | 북경 | Beijing in the Ming dynasty, grand city gate and red walls, busy market street, dusk |
| ✅ 있음 | `nanjing` | 남경 | Ming southern capital Nanjing, massive city walls, Qinhuai river canal boats, lanterns |
| ✅ 있음 | `hangzhou` | 항주 | Hangzhou in the Ming dynasty, West Lake with willow trees and stone bridges, merchant boats, spring |
| ✅ 있음 | `guangzhou` | 광주 | Ming Guangzhou river port, crowded junks on the Pearl river, warehouses, humid haze |
| ✅ 있음 | `nagasaki` | 나가사키 | Nagasaki port in the 16th century, Japanese houses and a Portuguese carrack ship in the bay, clear day |
| ✅ 있음 | `osaka` | 오사카 | Osaka castle town under construction, merchant streets, river barges, late 16th century |
| ✅ 있음 | `kyoto` | 교토 | Kyoto in the Sengoku period, wooden temples and pagoda, maple trees, autumn |
| ✅ 있음 | `edo` | 에도 | small riverside castle town Edo with marshes and Mount Fuji far away, late 16th century |
| ✅ 있음 | `geonju` | 건주 | Jurchen settlement in Manchuria, wooden palisade and yurts, birch forest and snowy mountains, winter |
| ✅ 있음 | `naha` | 나하 | Naha port of the Ryukyu Kingdom, red tiled roofs and Shuri castle on a hill, turquoise sea, tropical trees |
| ✅ 있음 | `luzon` | 마닐라 | 16th century Manila bay, Chinese junks and a Spanish galleon, nipa huts and palm trees, humid afternoon |
| ✅ 있음 | `macau` | 마카오 | small Portuguese trading post on a Chinese peninsula, white church on a hill, carracks and junks |
| ✅ 있음 | `hoian` | 호이안 | Hoi An trading port, yellow walls, wooden houses, covered bridge, lanterns, Chinese and Japanese ships |
| ✅ 있음 | `ayutthaya` | 아유타야 | Ayutthaya island capital, golden stupas and prangs, rivers with boats, war elephants |
| ✅ 있음 | `banten` | 반텐 | Banten pepper port on Java, mosque with tiered roof, pepper sacks, many foreign ships |

</details>
<!-- /art:table -->

### 3.2 일반 병종 33장 — 우선순위 1

<!-- art:table 용병 -->
**모두 들어 있음 — 이 표는 그리지 않는다**

**✅ 이미 있음 — 다시 그리지 말 것 (33장):** `joseon_strategist`, `ming_strategist`, `japan_shield`, `japan_yamabushi`, `jurchen_ironclad`, `ryukyu_noro`, `luzon_babaylan`, `joseon_archer`, `joseon_monk`, `ming_spearman`, `ming_shield`, `ming_taoist`, `japan_gunner`, `japan_samurai`, `jurchen_axe`, `ryukyu_staff`, `namman_gunner`, `joseon_infantry`, `joseon_militia`, `ming_marine`, `joseon_cavalry`, `joseon_cannon`, `ming_cavalry`, `ming_navy`, `japan_spear`, `japan_ninja`, `japan_cavalry`, `daiviet_crossbow`, `siam_elephant`, `portugal_halberd`, `banten_pikeman`, `luzon_kris`, `jurchen_rider`

<details><summary>이미 있는 그림의 프롬프트 보기 (참고용, 그리지 말 것)</summary>

| 상태 | 파일 이름 | 용병 | 프롬프트 (앞부분) |
|---|---|---|---|
| ✅ 있음 | `joseon_strategist` | 조선 참모 | Joseon military staff officer, black gat hat, dark blue scholar robe over light armor, holding a folding fan and a rolled campaign map |
| ✅ 있음 | `ming_strategist` | 명 모사 | Ming dynasty strategist, black scholar cap, long grey robe, holding a feather fan, abacus and war map on a table |
| ✅ 있음 | `japan_shield` | 일본 죽속병 | Japanese ashigaru behind a bundle of bamboo shields (takeba), jingasa hat, simple armor, short spear |
| ✅ 있음 | `japan_yamabushi` | 일본 야마부시 | Japanese yamabushi mountain ascetic, small black tokin cap, checkered robe with pompoms, conch shell horn, herb pouch |
| ✅ 있음 | `jurchen_ironclad` | 여진 철갑기병 | Jurchen heavy armored cavalry, iron lamellar covering rider and horse, fur-trimmed helmet, big round shield and mace |
| ✅ 있음 | `ryukyu_noro` | 류큐 노로 | Ryukyu noro priestess, white robe, sacred bead necklace, headband of leaves, holding a fan at a sacred grove |
| ✅ 있음 | `luzon_babaylan` | 루손 바바이란 | Philippine babaylan shaman, woven cloth, gold earrings, holding a ritual staff, smoke of offerings |
| ✅ 있음 | `joseon_archer` | 조선 궁수 | Joseon dynasty archer, black gat hat, blue robe, holding a traditional Korean bow |
| ✅ 있음 | `joseon_monk` | 조선 승병 | Joseon Buddhist warrior monk, shaved head, grey robe, holding a long staff |
| ✅ 있음 | `ming_spearman` | 명 창병 | Ming dynasty spearman, red military uniform and helmet, holding a long spear |
| ✅ 있음 | `ming_shield` | 명 등패수 | Ming dynasty rattan shield soldier, round rattan shield and short sword |
| ✅ 있음 | `ming_taoist` | 명 도사 | Ming dynasty Taoist priest, yin yang robe, holding a paper talisman and a whisk |
| ✅ 있음 | `japan_gunner` | 일본 철포병 | Japanese ashigaru arquebusier, conical jingasa hat, holding a matchlock gun |
| ✅ 있음 | `japan_samurai` | 일본 무사 | Japanese samurai swordsman, dark lacquered armor, katana at the side |
| ✅ 있음 | `jurchen_axe` | 여진 도끼병 | Jurchen axe warrior, fur hat, heavy leather and iron armor, holding a large battle axe |
| ✅ 있음 | `ryukyu_staff` | 류큐 봉술가 | Ryukyu martial artist, simple cotton clothes and headband, holding a long bo staff |
| ✅ 있음 | `namman_gunner` | 남만 총수 | Southeast Asian mercenary musketeer in 16th century Manila, morion helmet, holding a long musket |
| ✅ 있음 | `joseon_infantry` | 조선 보병 | Joseon dynasty infantryman, red-tasseled helmet, padded armor, long spear (changchang) |
| ✅ 있음 | `joseon_militia` | 조선 의병 | Joseon righteous army volunteer on horseback, scholar's robe with red sash, sword, determined look |
| ✅ 있음 | `ming_marine` | 명 수군 창병 | Ming dynasty marine on a warship deck, light armor, boarding spear, rope and sails behind |
| ✅ 있음 | `joseon_cavalry` | 조선 기병 | Joseon dynasty cavalryman, red-tasseled helmet, quilted armor, holding a lance, on horseback |
| ✅ 있음 | `joseon_cannon` | 조선 화포수 | Joseon dynasty gunner beside a small bronze cannon and a hwacha rocket cart, cotton armor, lit fuse |
| ✅ 있음 | `ming_cavalry` | 명 철기 | Ming dynasty heavy cavalryman, iron lamellar armor, round helmet, saber, armored horse |
| ✅ 있음 | `ming_navy` | 명 수군 포수 | Ming dynasty naval gunner on a warship deck, light armor, bronze breech-loading cannon |
| ✅ 있음 | `japan_spear` | 일본 창병 | Japanese ashigaru spearman, jingasa hat, simple armor, very long yari spear |
| ✅ 있음 | `japan_ninja` | 일본 닌자 | Japanese shinobi in dark grey clothes, face mask, holding shuriken, smoke around |
| ✅ 있음 | `japan_cavalry` | 일본 기마무사 | Japanese mounted samurai, lacquered armor, horo cloak on the back, spear, war horse |
| ✅ 있음 | `daiviet_crossbow` | 대월 쇠뇌수 | Dai Viet crossbowman, conical palm-leaf hat, indigo tunic, holding a repeating crossbow |
| ✅ 있음 | `siam_elephant` | 시암 코끼리병 | Siamese war elephant rider, gilded headdress, holding a long ngaw glaive, war elephant behind |
| ✅ 있음 | `portugal_halberd` | 포르투갈 미늘창병 | 16th century Portuguese soldier in Asia, morion helmet, breastplate, holding a halberd |
| ✅ 있음 | `banten_pikeman` | 반텐 창병 | Javanese spearman of the Banten sultanate, batik headcloth, kris at the waist, long spear |
| ✅ 있음 | `luzon_kris` | 루손 칼잡이 | 16th century Philippine warrior, red headcloth, tattooed arms, wielding a long kampilan sword and wooden shield |
| ✅ 있음 | `jurchen_rider` | 여진 기마궁수 | Jurchen horse archer, fur hat, leather armor, bow on the back, steppe warrior |

</details>
<!-- /art:table -->

### 3.3 주인공 6장 — 우선순위 3

<!-- art:table 주인공 -->
**모두 들어 있음 — 이 표는 그리지 않는다**

**✅ 이미 있음 — 다시 그리지 말 것 (6장):** `hero_m_sword`, `hero_m_bow`, `hero_m_taoist`, `hero_f_sword`, `hero_f_bow`, `hero_f_taoist`

<details><summary>이미 있는 그림의 프롬프트 보기 (참고용, 그리지 말 것)</summary>

| 상태 | 파일 이름 | 주인공 | 프롬프트 (앞부분) |
|---|---|---|---|
| ✅ 있음 | `hero_m_sword` | 남, 검객 | young East Asian male swordsman merchant, travel cloak, sword at the side |
| ✅ 있음 | `hero_m_bow` | 남, 궁사 | young East Asian male archer merchant, quiver on the back, travel clothes |
| ✅ 있음 | `hero_m_taoist` | 남, 도사 | young East Asian male Taoist mage merchant, talismans, wide sleeves |
| ✅ 있음 | `hero_f_sword` | 여, 검객 | young East Asian female swordswoman merchant, travel cloak, sword at the side |
| ✅ 있음 | `hero_f_bow` | 여, 궁사 | young East Asian female archer merchant, quiver on the back, travel clothes |
| ✅ 있음 | `hero_f_taoist` | 여, 도사 | young East Asian female Taoist mage merchant, talismans, wide sleeves |

</details>
<!-- /art:table -->

### 3.4 떠돌이 장수 6장 — 우선순위 2

지어낸 인물. 주점에 드물게 나온다.

<!-- art:table 장수 -->
**모두 들어 있음 — 이 표는 그리지 않는다**

**✅ 이미 있음 — 다시 그리지 말 것 (6장):** `baekun`, `lan_xu`, `mumyo`, `haedong`, `nodo`, `forte`

<details><summary>이미 있는 그림의 프롬프트 보기 (참고용, 그리지 말 것)</summary>

| 상태 | 파일 이름 | 장수 | 프롬프트 (앞부분) |
|---|---|---|---|
| ✅ 있음 | `baekun` | 백운 검객 | wandering Korean swordsman in white robes, long hair tied back, cloud-patterned sword, mountain clouds |
| ✅ 있음 | `lan_xu` | 남허 도인 | Chinese wandering Taoist sage, blue robes with star patterns, horsetail whisk, floating seven-star talismans |
| ✅ 있음 | `mumyo` | 무명 검호 | nameless Japanese ronin sword master, straw hat, plain dark kimono, hand on katana, falling leaves |
| ✅ 있음 | `haedong` | 해동청 기수 | Jurchen falconer horseman, fur hat, gyrfalcon on the arm, bow, snowy steppe |
| ✅ 있음 | `nodo` | 노도 봉술사 | Ryukyu staff fighter by the sea, headband, sleeveless cotton clothes, long bo staff, crashing waves |
| ✅ 있음 | `forte` | 포르테 포수장 | mixed-heritage gunnery captain in Manila, plumed hat, bandolier, small bronze cannon beside |

</details>
<!-- /art:table -->

### 3.5 전설 요괴 16장 (사냥터 보스 겸 봉인 해제 용병) — 우선순위 2

<!-- art:table 요괴 -->
**모두 들어 있음 — 이 표는 그리지 않는다**

**✅ 이미 있음 — 다시 그리지 말 것 (16장):** `gangsi`, `baeksa`, `umibozu`, `kijimuna`, `bulgasari`, `jiutou`, `tsuchigumo`, `thuongluong`, `naga`, `orochi`, `banaspati`, `aswang`, `gumiho`, `dokkaebi`, `sangun`, `tengu`

<details><summary>이미 있는 그림의 프롬프트 보기 (참고용, 그리지 말 것)</summary>

| 상태 | 파일 이름 | 요괴 | 프롬프트 (앞부분) |
|---|---|---|---|
| ✅ 있음 | `gangsi` | 강시왕 | Chinese jiangshi king, Qing-style official robe and hat, paper talisman on forehead, pale green skin, arms outstretched, graveyard fog |
| ✅ 있음 | `baeksa` | 백사 | great white snake spirit by West Lake, coils around a pagoda, half shown as a woman in white robes, rising flood waves |
| ✅ 있음 | `umibozu` | 우미보즈 | colossal dark sea monk rising from black waves, round bald head, glowing eyes, tiny ship below in a storm |
| ✅ 있음 | `kijimuna` | 키지무나 | Ryukyuan kijimuna tree spirit, child-sized, wild red hair, living in a banyan tree, holding blue fire, mischievous |
| ✅ 있음 | `bulgasari` | 불가사리 | Korean iron-eating monster Bulgasari, bear-like beast with iron spines, eating swords, sparks |
| ✅ 있음 | `jiutou` | 구두조 | nine-headed bird demon from Chinese folklore, dark feathers, nine heads screeching, stormy sky over a tomb |
| ✅ 있음 | `tsuchigumo` | 쓰치구모 | giant earth spider yokai, tiger-striped legs, glowing eyes, webs across a mountain shrine |
| ✅ 있음 | `thuongluong` | 투엉루엉 | Vietnamese water dragon serpent, scaled coils in a muddy river, whirlpool, lightning |
| ✅ 있음 | `naga` | 나가 왕 | multi-headed naga serpent king, jeweled hoods, temple ruins in a jungle, glowing gem |
| ✅ 있음 | `orochi` | 야마타노오로치 | Yamata no Orochi, colossal eight-headed eight-tailed serpent, red eyes, stormy mountains |
| ✅ 있음 | `banaspati` | 바나스파티 | Javanese fire spirit Banaspati, flaming head walking on hands, volcano erupting behind |
| ✅ 있음 | `aswang` | 아스왕 | Philippine aswang shapeshifter in a jungle night, half human half beast, long tongue, red eyes, moonlight |
| ✅ 있음 | `gumiho` | 구미호 | nine-tailed fox spirit in the form of a beautiful woman, white hanbok, nine glowing white tails, fox ears, mysterious smile |
| ✅ 있음 | `dokkaebi` | 도깨비 대장 | Korean dokkaebi goblin chief, horns, wild hair, holding a magic club, mischievous grin |
| ✅ 있음 | `sangun` | 산군 | giant spirit tiger of Mount Baekdu, white and black fur, glowing eyes, mountain mist and pine trees |
| ✅ 있음 | `tengu` | 텐구 | Japanese tengu mountain spirit, long red nose, crow wings, yamabushi robes, holding a feather fan |

</details>
<!-- /art:table -->

### 3.6 정예 전직 33장 — 우선순위 2

일반 용병이 Lv15에 정예로 전직하면 이 그림으로 바뀐다. 없으면 원래 그림을 쓴다.
**같은 인물로 보이게 만드는 법:** 원래 그림(예: `joseon_archer`)을 함께 올리고 "이 그림과 같은 인물, 같은 화풍으로, 더 높은 계급의 노련한 모습"이라고 한 뒤 아래 프롬프트를 붙인다.

정예 문구(앞에 붙임): `same character as the reference image, veteran elite officer version, more ornate armor and gear, confident battle-hardened expression, subtle golden accents,`

<!-- art:table 정예 -->
**모두 들어 있음 — 이 표는 그리지 않는다**

**✅ 이미 있음 — 다시 그리지 말 것 (33장):** `joseon_archer_elite`, `joseon_monk_elite`, `ming_spearman_elite`, `ming_shield_elite`, `ming_taoist_elite`, `japan_gunner_elite`, `japan_samurai_elite`, `jurchen_axe_elite`, `ryukyu_staff_elite`, `namman_gunner_elite`, `joseon_infantry_elite`, `joseon_militia_elite`, `ming_marine_elite`, `joseon_cavalry_elite`, `joseon_cannon_elite`, `ming_cavalry_elite`, `ming_navy_elite`, `japan_spear_elite`, `japan_ninja_elite`, `japan_cavalry_elite`, `daiviet_crossbow_elite`, `siam_elephant_elite`, `portugal_halberd_elite`, `banten_pikeman_elite`, `luzon_kris_elite`, `jurchen_rider_elite`, `joseon_strategist_elite`, `ming_strategist_elite`, `japan_shield_elite`, `japan_yamabushi_elite`, `jurchen_ironclad_elite`, `ryukyu_noro_elite`, `luzon_babaylan_elite`

<details><summary>이미 있는 그림의 프롬프트 보기 (참고용, 그리지 말 것)</summary>

| 상태 | 파일 이름 | 정예 | 프롬프트 (앞부분) |
|---|---|---|---|
| ✅ 있음 | `joseon_archer_elite` | 정예 조선 궁수 | Joseon royal guard archer commander, black gat with red tassel and feather, dark blue armored robe with brass studs, ornate horn bow, full quiver |
| ✅ 있음 | `joseon_monk_elite` | 정예 조선 승병 | Joseon warrior monk leader, grey robe over iron scale vest, prayer beads, iron-capped long staff, stern calm eyes |
| ✅ 있음 | `ming_spearman_elite` | 정예 명 창병 | Ming dynasty spear captain, red lacquered lamellar armor, plumed helmet, long spear with red tassel |
| ✅ 있음 | `ming_shield_elite` | 정예 명 등패수 | Ming rattan shield veteran, painted tiger face on the round rattan shield, broadsword, padded armor with metal plates |
| ✅ 있음 | `ming_taoist_elite` | 정예 명 도사 | Ming high Taoist priest, purple and gold robes with yin yang and star patterns, glowing talismans floating, crown-like Taoist hat |
| ✅ 있음 | `japan_gunner_elite` | 정예 일본 철포병 | Japanese arquebus squad leader, lacquered jingasa with clan crest, armored vest, ornate matchlock with gold inlay, smoking fuse |
| ✅ 있음 | `japan_samurai_elite` | 정예 일본 무사 | Japanese samurai commander, full lacquered armor with crested kabuto, sashimono banner on the back, katana drawn |
| ✅ 있음 | `jurchen_axe_elite` | 정예 여진 도끼병 | Jurchen banner warrior chief, heavy iron lamellar armor with fur mantle, huge double-bladed axe, braided queue |
| ✅ 있음 | `ryukyu_staff_elite` | 정예 류큐 봉술가 | Ryukyu royal court martial arts master, red and gold kingdom robes, hachimaki, lacquered bo staff, ocean wind |
| ✅ 있음 | `namman_gunner_elite` | 정예 남만 총수 | veteran Manila mercenary musketeer sergeant, polished morion helmet with plume, breastplate, bandolier, long musket |
| ✅ 있음 | `joseon_infantry_elite` | 정예 조선 보병 | Joseon infantry officer, studded armor, long spear with banner |
| ✅ 있음 | `joseon_militia_elite` | 정예 조선 의병 | Joseon righteous army captain, red robe over light armor, on horseback |
| ✅ 있음 | `ming_marine_elite` | 정예 명 수군 창병 | Ming marine officer, lamellar armor, ornate boarding spear, ship deck |
| ✅ 있음 | `joseon_cavalry_elite` | 정예 조선 기병 | Joseon cavalry officer, ornate helmet with red plume, studded armor, lance with banner |
| ✅ 있음 | `joseon_cannon_elite` | 정예 조선 화포수 | Joseon artillery officer, armored robe, commanding a hwacha rocket cart |
| ✅ 있음 | `ming_cavalry_elite` | 정예 명 철기 | Ming heavy cavalry captain, gleaming iron armor, red cape, heavy saber |
| ✅ 있음 | `ming_navy_elite` | 정예 명 수군 포수 | Ming naval gunnery officer, armored coat, ornate bronze cannon, sea spray |
| ✅ 있음 | `japan_spear_elite` | 정예 일본 창병 | Japanese spear squad leader, lacquered armor, long ornate yari, clan banner |
| ✅ 있음 | `japan_ninja_elite` | 정예 일본 닌자 | veteran shinobi leader, dark armor under black cloth, kusarigama, piercing eyes |
| ✅ 있음 | `japan_cavalry_elite` | 정예 일본 기마무사 | Japanese mounted samurai captain, crested kabuto, red horo cloak, spear |
| ✅ 있음 | `daiviet_crossbow_elite` | 정예 대월 쇠뇌수 | Dai Viet crossbow captain, lacquered armor over indigo robe, ornate repeating crossbow |
| ✅ 있음 | `siam_elephant_elite` | 정예 시암 코끼리병 | Siamese elephant corps officer, gold-trimmed armor, ornate glaive, decorated war elephant |
| ✅ 있음 | `portugal_halberd_elite` | 정예 포르투갈 미늘창병 | Portuguese veteran sergeant, plumed morion, polished breastplate, ornate halberd |
| ✅ 있음 | `banten_pikeman_elite` | 정예 반텐 창병 | Banten royal spear officer, gold-trimmed batik, ornate spear and kris |
| ✅ 있음 | `luzon_kris_elite` | 정예 루손 칼잡이 | veteran Philippine warrior chief, gold armbands, kampilan sword, carved shield |
| ✅ 있음 | `jurchen_rider_elite` | 정예 여진 기마궁수 | Jurchen elite horse archer captain, fur-trimmed iron helmet with tall spike, lamellar armor, composite bow, eagle feather |
| ✅ 있음 | `joseon_strategist_elite` | 정예 조선 참모 | seasoned Joseon staff officer, red-tasseled gat, armor plates on the robe, commander baton and map case |
| ✅ 있음 | `ming_strategist_elite` | 정예 명 모사 | senior Ming strategist, embroidered official robe, crane fan, scrolls of stratagems |
| ✅ 있음 | `japan_shield_elite` | 정예 일본 죽속병 | veteran ashigaru captain, lacquered armor, sashimono banner, reinforced bamboo shield wall |
| ✅ 있음 | `japan_yamabushi_elite` | 정예 일본 야마부시 | veteran yamabushi, iron-tipped staff, rosary, medicine box on the back, mountain mist |
| ✅ 있음 | `jurchen_ironclad_elite` | 정예 여진 철갑기병 | elite Jurchen armored horseman, gilded lamellar, armored warhorse, banner pole |
| ✅ 있음 | `ryukyu_noro_elite` | 정예 류큐 노로 | senior noro priestess, white and gold robe, jade magatama necklace, offering bowl |
| ✅ 있음 | `luzon_babaylan_elite` | 정예 루손 바바이란 | senior babaylan, beaded headdress, gold ornaments, ancestral carved staff |

</details>
<!-- /art:table -->

### 3.7 영웅 전직 33장 — 우선순위 3

정예가 Lv35에 영웅으로 전직하면 이 그림. 없으면 정예 그림(그것도 없으면 원래 그림)을 쓴다. 정예 그림을 참조로 올린다.

영웅 문구(앞에 붙임): `same character as the reference image, legendary hero version, majestic and awe-inspiring, finest ornate armor, faint golden aura, dramatic lighting,`

<!-- art:table 영웅 -->
**모두 들어 있음 — 이 표는 그리지 않는다**

**✅ 이미 있음 — 다시 그리지 말 것 (33장):** `joseon_archer_hero`, `joseon_monk_hero`, `ming_spearman_hero`, `ming_shield_hero`, `ming_taoist_hero`, `japan_gunner_hero`, `japan_samurai_hero`, `jurchen_axe_hero`, `ryukyu_staff_hero`, `namman_gunner_hero`, `joseon_infantry_hero`, `joseon_militia_hero`, `ming_marine_hero`, `joseon_cavalry_hero`, `joseon_cannon_hero`, `ming_cavalry_hero`, `ming_navy_hero`, `japan_spear_hero`, `japan_ninja_hero`, `japan_cavalry_hero`, `daiviet_crossbow_hero`, `siam_elephant_hero`, `portugal_halberd_hero`, `banten_pikeman_hero`, `luzon_kris_hero`, `jurchen_rider_hero`, `joseon_strategist_hero`, `ming_strategist_hero`, `japan_shield_hero`, `japan_yamabushi_hero`, `jurchen_ironclad_hero`, `ryukyu_noro_hero`, `luzon_babaylan_hero`

<details><summary>이미 있는 그림의 프롬프트 보기 (참고용, 그리지 말 것)</summary>

| 상태 | 파일 이름 | 영웅 | 프롬프트 (앞부분) |
|---|---|---|---|
| ✅ 있음 | `joseon_archer_hero` | 신궁 | legendary Joseon divine archer, flowing dark robes with golden embroidery, drawing a glowing bow, wind swirling |
| ✅ 있음 | `joseon_monk_hero` | 호국 대사 | legendary Joseon guardian abbot, golden kasaya over armor, radiant halo, holding a ringed monk staff |
| ✅ 있음 | `ming_spearman_hero` | 철창 장군 | legendary Ming spear general, gleaming red and gold armor, dragon-engraved spear, flowing cape |
| ✅ 있음 | `ming_shield_hero` | 철벽 장군 | legendary Ming iron wall general, massive tiger-faced shield reinforced with gold, imposing stance |
| ✅ 있음 | `ming_taoist_hero` | 천사 | legendary Celestial Master Taoist, white and gold robes, floating talismans in a circle of light, long white beard |
| ✅ 있음 | `japan_gunner_hero` | 철포 대장 | legendary Japanese gunnery commander, black and gold armor, ornate golden matchlock, smoke and sparks |
| ✅ 있음 | `japan_samurai_hero` | 검성 | legendary Japanese sword saint, simple elegant armor, serene eyes, katana gleaming with light |
| ✅ 있음 | `jurchen_axe_hero` | 도끼 장군 | legendary Jurchen axe general, banner army armor with gold trim, giant gleaming battle axe, fur cloak |
| ✅ 있음 | `ryukyu_staff_hero` | 봉술 종사 | legendary Ryukyu staff grandmaster, royal red and gold garments, spinning staff leaving a trail of light, sea spray |
| ✅ 있음 | `namman_gunner_hero` | 남만 포병대장 | legendary Manila artillery captain, gilded breastplate and plumed helmet, ornate long musket, cannon smoke |
| ✅ 있음 | `joseon_infantry_hero` | 수성 장군 | legendary Joseon fortress-defense general, gleaming armor, spear, fortress wall behind |
| ✅ 있음 | `joseon_militia_hero` | 홍의 의병장 | legendary Joseon militia leader in flowing red robes, charging on horseback |
| ✅ 있음 | `ming_marine_hero` | 수군 노장 | legendary veteran Ming marine commander, grey beard, golden armor, burning ships behind |
| ✅ 있음 | `joseon_cavalry_hero` | 철기 장군 | legendary Joseon cavalry general, shining armor, charging lance, wind-blown banner |
| ✅ 있음 | `joseon_cannon_hero` | 화차 대장 | legendary Joseon artillery general, golden-trimmed armor, hwacha rockets firing behind |
| ✅ 있음 | `ming_cavalry_hero` | 철기 총병 | legendary Ming cavalry commander, gilded iron armor, huge saber, armored war horse |
| ✅ 있음 | `ming_navy_hero` | 수군 유격 | legendary Ming naval commander, golden armor, standing on a warship prow, cannons firing |
| ✅ 있음 | `japan_spear_hero` | 창의 달인 | legendary Japanese spear master, black and gold armor, gleaming long spear |
| ✅ 있음 | `japan_ninja_hero` | 그림자 두령 | legendary shinobi master, shadowy aura, twin blades, moonlit smoke |
| ✅ 있음 | `japan_cavalry_hero` | 붉은 기마대장 | legendary Japanese red-armored cavalry commander, crimson armor, war horse rearing |
| ✅ 있음 | `daiviet_crossbow_hero` | 대월 노수장 | legendary Dai Viet crossbow general, golden armor, giant crossbow, river and junks behind |
| ✅ 있음 | `siam_elephant_hero` | 전상 대장 | legendary Siamese elephant general, golden armor, towering war elephant in battle dress |
| ✅ 있음 | `portugal_halberd_hero` | 카피탕 호위장 | legendary Portuguese captain guard, gilded armor and red sash, halberd gleaming, carrack behind |
| ✅ 있음 | `banten_pikeman_hero` | 술탄 친위대장 | legendary Banten royal guard commander, golden armor, spear, palace of Banten behind |
| ✅ 있음 | `luzon_kris_hero` | 섬의 용사 | legendary Philippine island hero, gold ornaments, twin kampilan swords, ocean behind |
| ✅ 있음 | `jurchen_rider_hero` | 바투르 | legendary Jurchen hero horse archer, golden lamellar armor, eagle on the shoulder, powerful composite bow |
| ✅ 있음 | `joseon_strategist_hero` | 체찰 막료 | legendary Joseon war council officer, crimson robe with armor, commanding troops with a fan, beacon fires behind |
| ✅ 있음 | `ming_strategist_hero` | 신산 군사 | legendary Ming master strategist, flowing robe, star charts glowing, feather fan raised |
| ✅ 있음 | `japan_shield_hero` | 죽속 대장 | legendary ashigaru general, bamboo shield fortress, banners, unshakeable stance |
| ✅ 있음 | `japan_yamabushi_hero` | 대선달 | legendary yamabushi master, blowing a great conch shell, mountain peaks and clouds |
| ✅ 있음 | `jurchen_ironclad_hero` | 철갑 바야라 | legendary Jurchen elite guard, black iron armor, armored horse, wall of shields behind |
| ✅ 있음 | `ryukyu_noro_hero` | 큰 노로 | legendary Ryukyu high priestess, sacred grove light, wind and sea spray, ritual fan |
| ✅ 있음 | `luzon_babaylan_hero` | 큰 바바이란 | legendary Philippine shaman, ancestral spirits swirling, ritual staff glowing |

</details>
<!-- /art:table -->

### 3.8 전설 전직(역사 인물) 33장 — 우선순위 3

영웅이 Lv60에 전설 시험을 통과해 전직하면 역사 인물이 된다. 실제 초상과 똑같을 필요는 없고 시대 복식과 분위기만 맞춘다.
이순신·곽재우·척계광은 이미 있는 `yi_sunsin`·`gwak_jaeu`·`qi_jiguang` 그림을 대신 쓰고 있다(🔁 대체). `_legend` 그림을 넣으면 그것이 먼저.

전설 문구(앞에 붙임): `legendary historical figure, heroic and dignified, the finest period armor or robes, radiant golden aura, epic atmosphere,`

<!-- art:table 전설 -->
**모두 들어 있음 — 이 표는 그리지 않는다**

**✅ 이미 있음 — 다시 그리지 말 것 (33장):** `joseon_monk_legend`, `ming_spearman_legend`, `ming_taoist_legend`, `japan_gunner_legend`, `japan_samurai_legend`, `jurchen_axe_legend`, `ryukyu_staff_legend`, `namman_gunner_legend`, `joseon_infantry_legend`, `ming_marine_legend`, `joseon_cavalry_legend`, `joseon_cannon_legend`, `ming_cavalry_legend`, `ming_navy_legend`, `japan_spear_legend`, `japan_ninja_legend`, `japan_cavalry_legend`, `daiviet_crossbow_legend`, `siam_elephant_legend`, `portugal_halberd_legend`, `banten_pikeman_legend`, `luzon_kris_legend`, `jurchen_rider_legend`, `joseon_strategist_legend`, `ming_strategist_legend`, `japan_shield_legend`, `japan_yamabushi_legend`, `jurchen_ironclad_legend`, `ryukyu_noro_legend`, `luzon_babaylan_legend`, `joseon_archer_legend`, `ming_shield_legend`, `joseon_militia_legend`

<details><summary>이미 있는 그림의 프롬프트 보기 (참고용, 그리지 말 것)</summary>

| 상태 | 파일 이름 | 전설 | 프롬프트 (앞부분) |
|---|---|---|---|
| ✅ 있음 | `joseon_monk_legend` | 사명대사 | Joseon warrior monk master Samyeong, grey and brown kasaya, long beard, prayer beads and staff, calm and fearless |
| ✅ 있음 | `ming_spearman_legend` | 이여송 | Ming dynasty general Li Rusong, ornate Ming armor with red cape, long spear, war horse in the background |
| ✅ 있음 | `ming_taoist_legend` | 이시진 | Ming physician and herbalist Li Shizhen, scholar robes, medicine basket with herbs, holding a book, wise old man |
| ✅ 있음 | `japan_gunner_legend` | 사이카 마고이치 | Saika Magoichi, legendary Japanese arquebus mercenary captain, crow crest, black armor, matchlock with smoke |
| ✅ 있음 | `japan_samurai_legend` | 미야모토 무사시 | Miyamoto Musashi, wandering swordsman with two swords, simple dark kimono, wild hair, piercing gaze |
| ✅ 있음 | `jurchen_axe_legend` | 에이두 | Jurchen warlord Eidu, heavy banner armor with fur, enormous battle axe, fierce bearded face |
| ✅ 있음 | `ryukyu_staff_legend` | 자나 우에카타 | Ryukyu kingdom noble minister Jana Ueekata, red court robes and hachimaki, holding a staff, loyal and resolute, sea and castle behind |
| ✅ 있음 | `namman_gunner_legend` | 라자 술레이만 | Rajah Sulayman, 16th century ruler of Maynila, gold ornaments, red and gold garments, kris dagger and musket, bay of Manila behind |
| ✅ 있음 | `joseon_infantry_legend` | 권율 | Joseon dynasty commander-in-chief Gwon Yul, general's armor and helmet, commanding from a mountain fortress wall |
| ✅ 있음 | `ming_marine_legend` | 등자룡 | elderly Ming naval general Deng Zilong, white beard, battle-worn armor, boarding spear, burning warships behind |
| ✅ 있음 | `joseon_cavalry_legend` | 정기룡 | Joseon cavalry general Jeong Gi-ryong, heroic armor, charging on horseback with a spear |
| ✅ 있음 | `joseon_cannon_legend` | 김시민 | Joseon magistrate general Kim Si-min, armor over official robes, defending a fortress wall with cannons |
| ✅ 있음 | `ming_cavalry_legend` | 유정 | Ming general Liu Ting, massive great sword, heavy ornate armor, powerful build |
| ✅ 있음 | `ming_navy_legend` | 진린 | Ming admiral Chen Lin, admiral's armor, on a flagship deck at night battle, cannons flashing |
| ✅ 있음 | `japan_spear_legend` | 혼다 다다카쓰 | Honda Tadakatsu, black armor with antler helmet, legendary long spear |
| ✅ 있음 | `japan_ninja_legend` | 핫토리 한조 | Hattori Hanzo, samurai leader of Iga warriors, dark armor, spear and shadows |
| ✅ 있음 | `japan_cavalry_legend` | 사나다 유키무라 | Sanada Yukimura, crimson armor with antler helmet, six coins crest, cavalry charge |
| ✅ 있음 | `daiviet_crossbow_legend` | 응우옌 호앙 | Nguyen Hoang, 16th century Vietnamese lord of the south, mandarin robes with armor, Hoi An port behind |
| ✅ 있음 | `siam_elephant_legend` | 나레쑤언 | King Naresuan of Ayutthaya, golden royal armor, riding a war elephant, raised glaive in an elephant duel |
| ✅ 있음 | `portugal_halberd_legend` | 페르낭 멘데스 핀투 | Fernao Mendes Pinto, weathered Portuguese adventurer, travel-worn doublet and sword, journal in hand, Asian seas behind |
| ✅ 있음 | `banten_pikeman_legend` | 하사누딘 | Sultan Hasanuddin, founder of Banten, royal Javanese garments, kris, mosque and pepper port behind |
| ✅ 있음 | `luzon_kris_legend` | 라푸라푸 | Lapulapu, chieftain of Mactan, tattoos, gold ornaments, kampilan sword, shoreline battle |
| ✅ 있음 | `jurchen_rider_legend` | 누르하치 | Nurhaci, founder of the Eight Banners, Jurchen khan in golden armor with fur hat, bow, banners in the wind |
| ✅ 있음 | `joseon_strategist_legend` | 류성룡 | Ryu Seong-ryong, Joseon prime minister and war strategist, official robe, writing a war record, battle map |
| ✅ 있음 | `ming_strategist_legend` | 서광계 | Xu Guangqi, Ming scholar official, black cap, astronomy instruments and a western cannon behind |
| ✅ 있음 | `japan_shield_legend` | 도리이 모토타다 | Torii Mototada, old samurai commander defending Fushimi castle gate, armor, spear, burning castle behind |
| ✅ 있음 | `japan_yamabushi_legend` | 마나세 도산 | Manase Dosan, Japanese physician, dark robe, taking a pulse, medicine shelves |
| ✅ 있음 | `jurchen_ironclad_legend` | 피옹돈 | Fiongdon, Jurchen veteran general in heavy iron armor with fur hat, armored horse, banners |
| ✅ 있음 | `ryukyu_noro_legend` | 기코에오오기미 | Kikoe-ogimi, Ryukyu chief priestess in white and gold, sacred Sefa-utaki grove, sea wind |
| ✅ 있음 | `luzon_babaylan_legend` | 라칸둘라 | Lakandula, king of Tondo, gold ornaments, red headcloth, harbor of boats behind |
| 🔁 대체 | `joseon_archer_legend` | 이순신 | (없으면 `yi_sunsin.webp` 사용) Joseon admiral Yi Sun-sin, general's armor and helmet, on the deck of a panokseon |
| ✅ 있음 | `ming_shield_legend` | 척계광 | (없으면 `qi_jiguang.webp` 사용) Ming general Qi Jiguang, ornate armor, rattan-shield soldiers in formation behind |
| ✅ 있음 | `joseon_militia_legend` | 곽재우 | (없으면 `gwak_jaeu.webp` 사용) Joseon righteous army leader Gwak Jae-u, red robe over armor, on horseback |

</details>
<!-- /art:table -->

### 3.9 적 55장 — 우선순위 4 (선택)

없으면 무리별 색(도적 갈색, 해적 청록, 짐승 녹색, 요괴 자주)의 임시 그림이 나온다. 파일 이름이 곧 적 id.

**도적**

<!-- art:table 적 -->
**모두 들어 있음 — 이 표는 그리지 않는다**

**✅ 이미 있음 — 다시 그리지 말 것 (14장):** `bandit`, `bandit_bow`, `bandit_horse`, `hwajeok`, `greenwood`, `greenwood_bow`, `nobushi`, `nobushi_gun`, `mazeok_archer`, `ronin`, `bandit_chief`, `den_yalu`, `den_jiri`, `den_mazeok`

<details><summary>이미 있는 그림의 프롬프트 보기 (참고용, 그리지 말 것)</summary>

| 상태 | 파일 이름 | 적 | 프롬프트 (앞부분) |
|---|---|---|---|
| ✅ 있음 | `bandit` | 산적 | mountain bandit, ragged clothes, rusty sword |
| ✅ 있음 | `bandit_bow` | 산적 궁수 | mountain bandit archer, short bow, rocky slope |
| ✅ 있음 | `bandit_horse` | 마적 | horse bandit, fur cloak, saber, galloping |
| ✅ 있음 | `hwajeok` | 화적 | Joseon bandit with a torch, ragged clothes, burning village behind |
| ✅ 있음 | `greenwood` | 녹림 도적 | Ming forest outlaw with a spear, headband, bamboo forest |
| ✅ 있음 | `greenwood_bow` | 녹림 노수 | Ming outlaw crossbowman, poison bolts, hiding in tall grass |
| ✅ 있음 | `nobushi` | 노부시 | Japanese masterless bandit warrior, scavenged mismatched armor, nodachi |
| ✅ 있음 | `nobushi_gun` | 노부시 철포 | Japanese bandit with a matchlock, straw hat, ruined temple |
| ✅ 있음 | `mazeok_archer` | 마적 궁기병 | Manchurian horse bandit archer, fur hat, galloping horse |
| ✅ 있음 | `ronin` | 낭인 | Japanese ronin, worn kimono, katana, rain |
| ✅ 있음 | `bandit_chief` | 산적 두목 | burly bandit chief, scarred face, big saber, fur vest |
| ✅ 있음 | `den_yalu` | 압록 철기 두령 | armored horse bandit lord by a frozen river, lamellar armor, lance |
| ✅ 있음 | `den_jiri` | 흑호 두령 | bandit king wearing a black tiger pelt, mountain fortress, torches |
| ✅ 있음 | `den_mazeok` | 장백 마적왕 | horse bandit king, wolf-fur hat, recurve bow, snowy pine forest |

</details>
<!-- /art:table -->

**해적**

<!-- art:table 적 -->
**모두 들어 있음 — 이 표는 그리지 않는다**

**✅ 이미 있음 — 다시 그리지 말 것 (8장):** `wako`, `wako_gun`, `water_bandit`, `renegade`, `pirate_chief`, `den_nanhai`, `den_macau`, `den_taihu`

<details><summary>이미 있는 그림의 프롬프트 보기 (참고용, 그리지 말 것)</summary>

| 상태 | 파일 이름 | 적 | 프롬프트 (앞부분) |
|---|---|---|---|
| ✅ 있음 | `wako` | 왜구 | wokou pirate raider, mixed armor, curved sword, burning coastal village |
| ✅ 있음 | `wako_gun` | 왜구 철포수 | wokou pirate with a matchlock on a ship deck |
| ✅ 있음 | `water_bandit` | 수적 | river pirate with a boat hook, small sampan, misty river |
| ✅ 있음 | `renegade` | 탈영 용병 | deserter mercenary musketeer, torn European clothes, tropical port |
| ✅ 있음 | `pirate_chief` | 해적 선장 | pirate captain, long coat, cutlass, flag of skulls |
| ✅ 있음 | `den_nanhai` | 남해 해적왕 | South China Sea pirate king, red sash, cutlass, junk with battened sails |
| ✅ 있음 | `den_macau` | 흑선 밀수왕 | smuggler lord in a dark cloak, pistols, black-hulled ship, moonlit harbor |
| ✅ 있음 | `den_taihu` | 태호 수적왕 | lake pirate king among reeds, harpoon, flat-bottom boats |

</details>
<!-- /art:table -->

**짐승**

<!-- art:table 적 -->
**모두 들어 있음 — 이 표는 그리지 않는다**

**✅ 이미 있음 — 다시 그리지 말 것 (11장):** `wolf`, `tiger`, `bear`, `boar`, `python`, `habu`, `croc`, `wild_elephant`, `cobra`, `leopard`, `monkey`

<details><summary>이미 있는 그림의 프롬프트 보기 (참고용, 그리지 말 것)</summary>

| 상태 | 파일 이름 | 적 | 프롬프트 (앞부분) |
|---|---|---|---|
| ✅ 있음 | `wolf` | 늑대 | grey wolf baring teeth, snowy forest |
| ✅ 있음 | `tiger` | 호랑이 | Korean tiger crouching, pine forest |
| ✅ 있음 | `bear` | 곰 | huge black bear standing on hind legs, mountain cave |
| ✅ 있음 | `boar` | 멧돼지 | wild boar charging, tusks, autumn forest |
| ✅ 있음 | `python` | 구렁이 | giant python coiled around a tree |
| ✅ 있음 | `habu` | 하부 독사 | Okinawan habu viper striking, tropical leaves |
| ✅ 있음 | `croc` | 악어 | saltwater crocodile emerging from a swamp |
| ✅ 있음 | `wild_elephant` | 들코끼리 | wild Asian elephant trumpeting, jungle |
| ✅ 있음 | `cobra` | 코브라 | king cobra raised with hood spread |
| ✅ 있음 | `leopard` | 표범 | leopard leaping from a branch, jungle night |
| ✅ 있음 | `monkey` | 원숭이 떼 | troop of macaques screaming in trees |

</details>
<!-- /art:table -->

**요괴**

<!-- art:table 적 -->
**모두 들어 있음 — 이 표는 그리지 않는다**

**✅ 이미 있음 — 다시 그리지 말 것 (22장):** `ghost`, `imp`, `maiden`, `jiangshi`, `fox_spirit`, `kappa`, `oni`, `crow_tengu`, `funayurei`, `mazimun`, `tikbalang`, `manananggal`, `ma_da`, `phi_pop`, `kuntilanak`, `wisp`, `spiderling`, `mana_upper`, `heukryong`, `eungryong`, `daidara`, `garuda`

<details><summary>이미 있는 그림의 프롬프트 보기 (참고용, 그리지 말 것)</summary>

| 상태 | 파일 이름 | 적 | 프롬프트 (앞부분) |
|---|---|---|---|
| ✅ 있음 | `ghost` | 잡귀 | wispy Korean ghost spirit, pale glow |
| ✅ 있음 | `imp` | 꼬마 도깨비 | small Korean dokkaebi goblin with a club, mischievous |
| ✅ 있음 | `maiden` | 처녀귀신 | Korean maiden ghost in white hanbok, long black hair covering the face |
| ✅ 있음 | `jiangshi` | 강시 | Chinese hopping vampire jiangshi, Qing official hat, talisman on forehead |
| ✅ 있음 | `fox_spirit` | 여우 요괴 | fox spirit with three tails, foxfire |
| ✅ 있음 | `kappa` | 갓파 | Japanese kappa river imp, water dish on head |
| ✅ 있음 | `oni` | 오니 | red Japanese oni ogre with an iron club |
| ✅ 있음 | `crow_tengu` | 까마귀 텐구 | karasu tengu, crow-headed warrior with wings and sword |
| ✅ 있음 | `funayurei` | 후나유레이 | drowned ship ghosts rising from dark sea with ladles |
| ✅ 있음 | `mazimun` | 마지문 | Ryukyuan evil spirit, shadowy shape with glowing eyes |
| ✅ 있음 | `tikbalang` | 틱발랑 | Philippine tikbalang, tall horse-headed creature, bamboo grove |
| ✅ 있음 | `manananggal` | 마나낭갈 | Philippine manananggal, winged upper body flying at night |
| ✅ 있음 | `ma_da` | 마다(물귀신) | Vietnamese drowned water ghost reaching from a river |
| ✅ 있음 | `phi_pop` | 피 폽 | Thai phi pop ghost possessing a villager, eerie glow |
| ✅ 있음 | `kuntilanak` | 쿤틸라낙 | Javanese kuntilanak ghost woman in white, long hair, banana trees |
| ✅ 있음 | `wisp` | 도깨비 불덩이 | floating ball of ghost fire |
| ✅ 있음 | `spiderling` | 새끼 거미 | giant spiderling yokai, hairy legs |
| ✅ 있음 | `mana_upper` | 마나낭갈 상체 | severed winged upper half of a manananggal, bat wings, night sky |
| ✅ 있음 | `heukryong` | 천지 흑룡 (신화) | colossal black dragon rising from a volcanic crater lake on a snowy mountain, lightning storm |
| ✅ 있음 | `eungryong` | 응룡 (신화) | ancient winged Chinese dragon descending through storm clouds over mountains, rain and wind |
| ✅ 있음 | `daidara` | 다이다라봇치 (신화) | towering mountain-sized giant striding beside Mount Fuji, tiny villages at its feet |
| ✅ 있음 | `garuda` | 가루다 (신화) | enormous golden divine bird with spread wings over a volcanic island and stormy sea |

</details>
<!-- /art:table -->

### 3.10 장면 그림 23장 — 우선순위 5

장 이야기 대화·길 위 사건·갈림길 굴 창 맨 위에 크게 거는 **가로 16:9** 그림(1280×720). 없으면 수묵풍 임시 그림이 나온다.
프롬프트는 표의 문장 뒤에 아래 **장면 공통 문구**를 붙인다. 넣을 때 이름은 `scene_`을 붙인 표의 파일 이름 그대로 (`python3 tools/add_art.py ch1.png scene_ch1`).

**장면 공통 문구**

```
textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette, 16th century East Asia, cinematic wide scene, atmospheric depth, game event illustration, no text, no border, horizontal 16:9
```

<!-- art:table 장면 -->
**모두 들어 있음 — 이 표는 그리지 않는다**

**✅ 이미 있음 — 다시 그리지 말 것 (23장):** `scene_sea_storm`, `scene_sea_calm`, `scene_dg_yokai`, `scene_dg_thief`, `scene_dg_pirate`, `scene_dg_beast`, `scene_sea_pirate`, `scene_sea_ghost`, `scene_road_yokai`, `scene_road_wounded`, `scene_road_trouble`, `scene_road_trade`, `scene_road_shrine`, `scene_road_beast`, `scene_road_bandit`, `scene_ch8`, `scene_ch7`, `scene_ch6`, `scene_ch5`, `scene_ch4`, `scene_ch3`, `scene_ch2`, `scene_ch1`

<details><summary>이미 있는 그림의 프롬프트 보기 (참고용, 그리지 말 것)</summary>

| 상태 | 파일 이름 | 장면 | 프롬프트 (앞부분) |
|---|---|---|---|
| ✅ 있음 | `scene_sea_storm` | 바다 — 계절풍과 암초 | a monsoon storm at sea, huge waves and dark rocks, a ship struggling with torn sails |
| ✅ 있음 | `scene_sea_calm` | 바다 — 고래 떼와 떠다니는 상자 | calm open sea with a pod of whales surfacing near a trading ship, a floating crate in the waves |
| ✅ 있음 | `scene_dg_yokai` | 갈림길 굴 — 요괴 굴(도깨비불이 새어 나오는 굴) | a cave mouth leaking blue spirit fires, fox spirits and goblins in the shadows, eerie lanterns |
| ✅ 있음 | `scene_dg_thief` | 갈림길 굴 — 산적 소굴(버려진 광산 속 산채) | inside an abandoned mine turned bandit hideout, torches, stolen goods, branching tunnels |
| ✅ 있음 | `scene_dg_pirate` | 갈림길 굴 — 해적 동굴(바닷물 드나드는 동굴) | a sea cave with tide water, a hidden pirate dock and treasure chests, branching passages |
| ✅ 있음 | `scene_dg_beast` | 갈림길 굴 — 맹수 굴(뼈가 흩어진 짐승 굴) | a dark beast den in a mountain cave, scattered bones, glowing eyes of a great tiger deep inside |
| ✅ 있음 | `scene_sea_pirate` | 바다 — 해적선이 다가오는 장면 | pirate ships with ragged sails closing in on a merchant junk, grappling hooks, choppy sea |
| ✅ 있음 | `scene_sea_ghost` | 바다 — 안개 속 유령선 | a ghostly wrecked ship drifting in moonlit fog, pale spirits on its deck |
| ✅ 있음 | `scene_road_yokai` | 길 위 — 밤 숲의 도깨비불 | night forest with floating blue will-o-wisps and the faint shapes of goblins between trees |
| ✅ 있음 | `scene_road_wounded` | 길 위 — 길가에 쓰러진 나그네 | a wounded traveler lying by the roadside under a lone tree, a merchant kneeling to help |
| ✅ 있음 | `scene_road_trouble` | 길 위 — 불어난 강과 진흙에 빠진 수레 | a swollen river after rain, a cart wheel stuck in mud, travelers pushing in the drizzle |
| ✅ 있음 | `scene_road_trade` | 길 위 — 장날의 고을 장터, 행상과 손님 | lively village market day, peddlers with stalls, travelers bargaining, ox carts |
| ✅ 있음 | `scene_road_shrine` | 길 위 — 고갯마루 산신각과 탁발승 | small mountain shrine at a pass with incense smoke, a wandering monk resting beside it |
| ✅ 있음 | `scene_road_beast` | 길 위 — 수풀에서 뛰쳐나오는 범과 멧돼지 | a tiger and wild boars bursting out of tall grass beside a forest road |
| ✅ 있음 | `scene_road_bandit` | 길 위 — 길을 막아선 산적들 | bandits blocking a narrow mountain pass, one demanding a toll, a merchant cart stopped |
| ✅ 있음 | `scene_ch8` | 8장 천상 — 높은 누각에서 노을 진 천하를 내려다보는 상단주 | a merchant lord standing on a high pavilion overlooking a vast land of rivers and cities at golden sunset, grand and quiet |
| ✅ 있음 | `scene_ch7` | 7장 바다 너머 — 큰 무역선이 남쪽 바다로 나아가는 장면, 멀리 섬과 탑 | a large trading junk ship sailing into a southern sea, distant tropical islands and a stone pagoda, seabirds |
| ✅ 있음 | `scene_ch6` | 6장 칼바람 — 불타는 성벽 앞, 깃발 든 장수와 용병들 | burning fortress walls at night, a general with a war banner leading mercenaries, smoke and arrows in the sky |
| ✅ 있음 | `scene_ch5` | 5장 내 땅, 내 집 — 새로 지은 상단 본거지, 창고와 마당, 일꾼들 | newly built merchant compound with tiled roofs, courtyard full of crates, workers and guards, morning light |
| ✅ 있음 | `scene_ch4` | 4장 객주의 깃발 — 붐비는 포구 객주 앞, 상단 깃발이 오르는 장면 | busy riverside inn and warehouse of a merchant guild, banners being raised, porters carrying goods, officials watching |
| ✅ 있음 | `scene_ch3` | 3장 산의 주인 — 노을 진 바위산 꼭대기, 거대한 요괴 그림자와 사냥꾼 | sunset over a rocky mountain peak, a hunter with a bow looking up at the huge shadow of a mountain spirit beast |
| ✅ 있음 | `scene_ch2` | 2장 길 위의 칼 — 산길에서 칼을 뽑는 상단 호위, 수레와 짐말 | mountain road, merchant caravan with ox carts, guards drawing swords as bandits appear among pine trees |
| ✅ 있음 | `scene_ch1` | 1장 봇짐 하나 — 새벽 한양 성문 앞, 봇짐을 멘 젊은 상인과 늙은 행수 | dawn at the gate of a walled Joseon city, a young peddler with a large back bundle and an old merchant mentor with a pipe, mist, first light |

</details>
<!-- /art:table -->

### 3.11 견문 장수 10장 — 우선순위 2

지어낸 인물. 도시 사건(견문)을 끝까지 해결하면 합류한다. 그림이 오기 전에는 비슷한 병종 그림을 빌려 쓴다.

<!-- art:table 장수 -->
**모두 들어 있음 — 이 표는 그리지 않는다**

**✅ 이미 있음 — 다시 그리지 말 것 (10장):** `ex_banten`, `ex_siam`, `ex_daiviet`, `ex_portugal`, `ex_luzon`, `ex_ryukyu`, `ex_jurchen`, `ex_japan`, `ex_ming`, `ex_joseon`

<details><summary>이미 있는 그림의 프롬프트 보기 (참고용, 그리지 말 것)</summary>

| 상태 | 파일 이름 | 장수 | 프롬프트 (앞부분) |
|---|---|---|---|
| ✅ 있음 | `ex_banten` | 크리스 장인 | Bantenese kris smith warrior, batik headcloth and sarong, wavy-bladed kris in hand, glowing forge sparks, volcano behind |
| ✅ 있음 | `ex_siam` | 아유타야 권사 | Ayutthaya Muay Boran boxer, bare chest with sacred tattoos, rope-bound fists, mongkol headband, golden temple spires behind |
| ✅ 있음 | `ex_daiviet` | 등불 무녀 | Dai Viet lantern shrine maiden of Hoi An, flowing ao robe in saffron and teal, holding a glowing silk lantern, floating lanterns on a dark river |
| ✅ 있음 | `ex_portugal` | 예수회 천문가 | Jesuit astronomer in Macau, black cassock, round spectacles, holding a brass armillary sphere, star chart scroll, candlelit observatory |
| ✅ 있음 | `ex_luzon` | 갈레온 항해사 | Manila galleon navigator, weathered leather coat, wide hat, brass astrolabe and rolled sea chart, ship rigging behind |
| ✅ 있음 | `ex_ryukyu` | 삼선 악사 | Ryukyu sanshin musician, bright bingata patterned robe, red headwrap, three-stringed snakeskin sanshin, gentle smile, tropical shore at dusk |
| ✅ 있음 | `ex_jurchen` | 백두산 포수 | Jurchen mountain hunter of Paektu, thick fur coat and fur hat, matchlock musket on the shoulder, tiger-claw necklace, snowy pine forest |
| ✅ 있음 | `ex_japan` | 구라마 검술 사범 | Japanese mountain sword master of Kurama, white and indigo hakama, long hair tied, wooden practice sword on the back and katana in hand, cedar forest and crows |
| ✅ 있음 | `ex_ming` | 금의위 밀정 | Ming dynasty Embroidered Uniform Guard secret agent, embroidered flying-fish robe in crimson and gold, black gauze hat, slim curved saber, shadowed alley |
| ✅ 있음 | `ex_joseon` | 무예청 교련관 | stern Korean Joseon royal martial drill instructor, red military robe over lamellar armor, black wide-brim hat with feather, round shield and hwando sword, palace courtyard |

</details>
<!-- /art:table -->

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

## 주인공 전직 그림 (성별 × 직업 × 단계)

주인공은 전직할 때 모습이 바뀐다. 이름은 `hero_<m|f>_<sword|bow|taoist>` 뒤에 단계를 붙인다: 일반 `hero_f_sword`(있음), 정예 `_elite`, 영웅 `_hero`, 전설 `_legend`. 예) `hero_f_sword_elite`. 나라와는 무관하다(검객·궁사·도사 × 남·여 = 6세트, 일반 단계까지 다시 그리면 24장, 자세한 프롬프트는 HERO_ART.md). 없는 단계는 바로 아래 단계 그림을 그대로 쓴다.
