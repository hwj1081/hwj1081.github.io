# 천상 — 사냥터 우두머리 그림 요청서 (55장)

이 파일을 GPT(이미지 생성)에 그대로 올리고 아래 순서대로 한 장씩 만들어 달라고 하면 된다.

## GPT에게 주는 지시

1. 아래 표의 그림을 **한 번에 한 장씩** 만든다. 각 그림의 프롬프트 = "그림 설명" + 맨 아래 **공통 스타일 문구**.
2. 비율은 **세로 2:3**. 글자·워터마크·테두리·서명 넣지 않는다.
3. 모든 그림이 **같은 화풍**이 되게 한다. 첫 장이 마음에 들면 그 그림을 기준으로 나머지를 맞춘다. 가능하면 게임에 이미 있는 그림(예: tengu, gumiho, dokkaebi, 각 줄의 "바탕 그림")을 참조로 함께 올린다.
4. 우두머리는 **졸개(바탕 적)보다 크고 위엄 있게**: 흉터, 큰 몸집, 장신구, 낡은 갑옷 등으로 우두머리답게.
5. 실존 게임·작품의 캐릭터를 따라 그리지 않는다.
6. 만든 그림은 **파일 이름 칸 그대로** 저장한다 (예: `fb_gwanak.png`). PNG/JPG 아무거나 괜찮다.

## 받은 그림 넣는 법 (천상 쪽)

그림 파일들을 Claude에게 올리면 `python3 tools/add_art.py <파일> <이름>`으로 512×768 WebP로 바꿔 넣는다. 넣기 전까지는 "바탕 그림"을 빌려 쓰므로, 일부만 만들어도 된다. **고급 → 상급 → 중급 → 초급** 순서로 우선순위가 높다.

## 공통 스타일 문구 (모든 프롬프트 끝에 붙임)

```
textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette, dark warm brown background, 16th century East Asia, half body portrait, low angle, dramatic pose, facing slightly to the side, plain dark background, game character card art, no text, no border, vertical 2:3
```

## 고급 사냥터 우두머리 (11장)

| # | 파일 이름 | 우두머리 | 표식 | 사냥터 (도시) | 바탕 그림 |
|---|---|---|---|---|---|
| 1 | `fb_mayon` | 화산 틱발랑 | 馬 | 마욘 화산 (마닐라) | 틱발랑 `tikbalang` |
| 2 | `fb_tianmu` | 천목산 백호 | 白 | 천목산 운해 (항주) | 호랑이 `tiger` |
| 3 | `fb_bongsu` | 봉수대 원귀 | 烽 | 국경 폐봉수대 (의주) | 잡귀 `ghost` |
| 4 | `fb_heuksu` | 얼음벌판 큰곰 | 冰 | 흑수 얼음벌판 (건주) | 곰 `bear` |
| 5 | `fb_guwol` | 구월산 산 그림자 | 月 | 구월산 깊은 골 (평양) | 꼬마 도깨비 `imp` |
| 6 | `fb_mingling` | 능묘 강시왕 | 陵 | 명 십삼릉 (북경) | 강시 `jiangshi` |
| 7 | `fb_gadeok` | 가덕 해적 대장 | 加 | 가덕도 해적 요새 (부산포) | 산적 궁수 `bandit_bow` |
| 8 | `fb_hiei` | 히에이 승병 대장 | 僧 | 히에이산 승병 요새 (교토) | 낭인 `ronin` |
| 9 | `fb_kerama` | 게라마 해적 두목 | 帆 | 게라마 해적섬 (나하) | 왜구 철포수 `wako_gun` |
| 10 | `fb_shimabara` | 폐성 철포 대장 | 砲 | 시마바라 폐성 (나가사키) | 노부시 철포 `nobushi_gun` |
| 11 | `fb_samgak` | 삼각산 산귀 | 鬼 | 삼각산 귀곡 (한양) | 잡귀 `ghost` |

### fb_mayon — 화산 틱발랑

```
a tikbalang horse-headed giant near a smoking volcano, long limbs, wild mane, boss creature, imposing and larger than ordinary foes, textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette, dark warm brown background, 16th century East Asia, half body portrait, low angle, dramatic pose, facing slightly to the side, plain dark background, game character card art, no text, no border, vertical 2:3
```

### fb_tianmu — 천목산 백호

```
a majestic white tiger with dark stripes and pale glowing eyes, misty mountain bamboo behind, boss creature, imposing and larger than ordinary foes, textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette, dark warm brown background, 16th century East Asia, half body portrait, low angle, dramatic pose, facing slightly to the side, plain dark background, game character card art, no text, no border, vertical 2:3
```

### fb_bongsu — 봉수대 원귀

```
a vengeful soldier ghost at a beacon tower, broken helmet, tattered war banner, cold blue flames, boss creature, imposing and larger than ordinary foes, textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette, dark warm brown background, 16th century East Asia, half body portrait, low angle, dramatic pose, facing slightly to the side, plain dark background, game character card art, no text, no border, vertical 2:3
```

### fb_heuksu — 얼음벌판 큰곰

```
an enormous brown bear on a frozen plain, frost in its fur, breath steaming, boss creature, imposing and larger than ordinary foes, textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette, dark warm brown background, 16th century East Asia, half body portrait, low angle, dramatic pose, facing slightly to the side, plain dark background, game character card art, no text, no border, vertical 2:3
```

### fb_guwol — 구월산 산 그림자

```
a shadowy mountain goblin with glowing eyes, made of dark mist, holding a crooked club, boss creature, imposing and larger than ordinary foes, textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette, dark warm brown background, 16th century East Asia, half body portrait, low angle, dramatic pose, facing slightly to the side, plain dark background, game character card art, no text, no border, vertical 2:3
```

### fb_mingling — 능묘 강시왕

```
a jiangshi king in elaborate Ming official robes, talisman on forehead, arms outstretched, tomb gate, boss creature, imposing and larger than ordinary foes, textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette, dark warm brown background, 16th century East Asia, half body portrait, low angle, dramatic pose, facing slightly to the side, plain dark background, game character card art, no text, no border, vertical 2:3
```

### fb_gadeok — 가덕 해적 대장

```
a Korean pirate archer captain with a great bow, salt-stained jacket, ship rigging behind, boss creature, imposing and larger than ordinary foes, textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette, dark warm brown background, 16th century East Asia, half body portrait, low angle, dramatic pose, facing slightly to the side, plain dark background, game character card art, no text, no border, vertical 2:3
```

### fb_hiei — 히에이 승병 대장

```
a Japanese warrior monk leader, white head cowl, naginata, temple on mountain, boss creature, imposing and larger than ordinary foes, textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette, dark warm brown background, 16th century East Asia, half body portrait, low angle, dramatic pose, facing slightly to the side, plain dark background, game character card art, no text, no border, vertical 2:3
```

### fb_kerama — 게라마 해적 두목

```
a Ryukyu-area pirate boss with matchlock pistol and sash, turquoise sea behind, boss creature, imposing and larger than ordinary foes, textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette, dark warm brown background, 16th century East Asia, half body portrait, low angle, dramatic pose, facing slightly to the side, plain dark background, game character card art, no text, no border, vertical 2:3
```

### fb_shimabara — 폐성 철포 대장

```
a grim matchlock gunner captain in ruined castle, smoking arquebus, scarred face, boss creature, imposing and larger than ordinary foes, textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette, dark warm brown background, 16th century East Asia, half body portrait, low angle, dramatic pose, facing slightly to the side, plain dark background, game character card art, no text, no border, vertical 2:3
```

### fb_samgak — 삼각산 산귀

```
a towering mountain ghost of Korea, pale ragged robes, long black hair, hollow eyes, ghostly blue fire, boss creature, imposing and larger than ordinary foes, textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette, dark warm brown background, 16th century East Asia, half body portrait, low angle, dramatic pose, facing slightly to the side, plain dark background, game character card art, no text, no border, vertical 2:3
```

## 상급 사냥터 우두머리 (14장)

| # | 파일 이름 | 우두머리 | 표식 | 사냥터 (도시) | 바탕 그림 |
|---|---|---|---|---|---|
| 1 | `fb_ujungkulon` | 우중쿨론 표범 | 豹 | 우중쿨론 밀림 (반텐) | 표범 `leopard` |
| 2 | `fb_oe` | 오에산 오니 장수 | 鬼 | 오에산 귀신굴 (교토) | 오니 `oni` |
| 3 | `fb_khaoyai` | 밀림 코끼리 왕 | 象 | 카오야이 밀림 (아유타야) | 들코끼리 `wild_elephant` |
| 4 | `fb_luofu` | 나부산 요사한 여우 | 道 | 나부산 도관 (광주) | 여우 요괴 `fox_spirit` |
| 5 | `fb_hakone` | 하코네 관문 도적 | 關 | 하코네 고개 (에도) | 노부시 철포 `nobushi_gun` |
| 6 | `fb_haivan` | 하이반 표범 | 豹 | 하이반 고개 (호이안) | 표범 `leopard` |
| 7 | `fb_badaling` | 장성 마적 두목 | 長 | 팔달령 장성 (북경) | 마적 `bandit_horse` |
| 8 | `fb_smuggler` | 밀수선 선장 | 船 | 주강 어귀 밀수선 (마카오) | 탈영 용병 `renegade` |
| 9 | `fb_unzen` | 운젠 지옥 오니 | 湯 | 운젠 지옥 온천 (나가사키) | 오니 `oni` |
| 10 | `fb_yeongdo` | 영도 물귀신 | 水 | 영도 해식굴 (부산포) | 처녀귀신 `maiden` |
| 11 | `fb_zakimi` | 성터 마지문 | 魔 | 자키미 옛 성터 (나하) | 마지문 `mazimun` |
| 12 | `fb_kii` | 기이 노부시 대장 | 紀 | 기이 산길 (오사카) | 노부시 `nobushi` |
| 13 | `fb_acha` | 아차산 화적왕 | 火 | 아차산 옛 산성 (한양) | 화적 `hwajeok` |
| 14 | `fb_qixia` | 서하산 큰 구렁이 | 蛇 | 서하산 절벽 (남경) | 구렁이 `python` |

### fb_ujungkulon — 우중쿨론 표범

```
a black leopard in dense Javanese rainforest, eyes glowing, boss creature, imposing and larger than ordinary foes, textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette, dark warm brown background, 16th century East Asia, half body portrait, low angle, dramatic pose, facing slightly to the side, plain dark background, game character card art, no text, no border, vertical 2:3
```

### fb_oe — 오에산 오니 장수

```
a blue oni general in battered samurai armor, horned helmet, giant kanabo, boss creature, imposing and larger than ordinary foes, textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette, dark warm brown background, 16th century East Asia, half body portrait, low angle, dramatic pose, facing slightly to the side, plain dark background, game character card art, no text, no border, vertical 2:3
```

### fb_khaoyai — 밀림 코끼리 왕

```
a massive wild bull elephant king with long tusks, jungle canopy, boss creature, imposing and larger than ordinary foes, textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette, dark warm brown background, 16th century East Asia, half body portrait, low angle, dramatic pose, facing slightly to the side, plain dark background, game character card art, no text, no border, vertical 2:3
```

### fb_luofu — 나부산 요사한 여우

```
a sinister fox demon with red eyes, fox tails like flames, Daoist mountain mist, boss creature, imposing and larger than ordinary foes, textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette, dark warm brown background, 16th century East Asia, half body portrait, low angle, dramatic pose, facing slightly to the side, plain dark background, game character card art, no text, no border, vertical 2:3
```

### fb_hakone — 하코네 관문 도적

```
a mountain pass bandit with a matchlock, straw hat, checkpoint gate in fog, boss creature, imposing and larger than ordinary foes, textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette, dark warm brown background, 16th century East Asia, half body portrait, low angle, dramatic pose, facing slightly to the side, plain dark background, game character card art, no text, no border, vertical 2:3
```

### fb_haivan — 하이반 표범

```
a sleek clouded leopard on a misty mountain pass, intense eyes, boss creature, imposing and larger than ordinary foes, textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette, dark warm brown background, 16th century East Asia, half body portrait, low angle, dramatic pose, facing slightly to the side, plain dark background, game character card art, no text, no border, vertical 2:3
```

### fb_badaling — 장성 마적 두목

```
a Ming-era horse bandit chieftain on a dark horse, fur hat, curved saber, Great Wall behind, boss creature, imposing and larger than ordinary foes, textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette, dark warm brown background, 16th century East Asia, half body portrait, low angle, dramatic pose, facing slightly to the side, plain dark background, game character card art, no text, no border, vertical 2:3
```

### fb_smuggler — 밀수선 선장

```
a renegade smuggler ship captain, mixed Portuguese-Asian clothing, pistol and cutlass, harbor night, boss creature, imposing and larger than ordinary foes, textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette, dark warm brown background, 16th century East Asia, half body portrait, low angle, dramatic pose, facing slightly to the side, plain dark background, game character card art, no text, no border, vertical 2:3
```

### fb_unzen — 운젠 지옥 오니

```
a red oni from hell springs, iron club, steam and sulfur vents, boss creature, imposing and larger than ordinary foes, textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette, dark warm brown background, 16th century East Asia, half body portrait, low angle, dramatic pose, facing slightly to the side, plain dark background, game character card art, no text, no border, vertical 2:3
```

### fb_yeongdo — 영도 물귀신

```
a drowned water ghost woman in wet white hanbok, dripping long hair, rising from dark sea waves, boss creature, imposing and larger than ordinary foes, textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette, dark warm brown background, 16th century East Asia, half body portrait, low angle, dramatic pose, facing slightly to the side, plain dark background, game character card art, no text, no border, vertical 2:3
```

### fb_zakimi — 성터 마지문

```
a Ryukyuan mazimun spirit in castle ruins, shapeshifting shadow, glowing eyes, boss creature, imposing and larger than ordinary foes, textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette, dark warm brown background, 16th century East Asia, half body portrait, low angle, dramatic pose, facing slightly to the side, plain dark background, game character card art, no text, no border, vertical 2:3
```

### fb_kii — 기이 노부시 대장

```
a nobushi samurai deserter leader, mismatched armor, nodachi sword, Kii mountain forest, boss creature, imposing and larger than ordinary foes, textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette, dark warm brown background, 16th century East Asia, half body portrait, low angle, dramatic pose, facing slightly to the side, plain dark background, game character card art, no text, no border, vertical 2:3
```

### fb_acha — 아차산 화적왕

```
a fierce Korean fire-bandit king in scorched leather armor, holding a flaming torch and a heavy saber, ruined fortress wall, boss creature, imposing and larger than ordinary foes, textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette, dark warm brown background, 16th century East Asia, half body portrait, low angle, dramatic pose, facing slightly to the side, plain dark background, game character card art, no text, no border, vertical 2:3
```

### fb_qixia — 서하산 큰 구렁이

```
a giant serpent coiled around a temple pillar, golden eyes, scales like bronze, boss creature, imposing and larger than ordinary foes, textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette, dark warm brown background, 16th century East Asia, half body portrait, low angle, dramatic pose, facing slightly to the side, plain dark background, game character card art, no text, no border, vertical 2:3
```

## 중급 사냥터 우두머리 (13장)

| # | 파일 이름 | 우두머리 | 표식 | 사냥터 (도시) | 바탕 그림 |
|---|---|---|---|---|---|
| 1 | `fb_takao` | 다카오 까마귀 덴구 | 烏 | 다카오산 (에도) | 까마귀 텐구 `crow_tengu` |
| 2 | `fb_sunda` | 해협 해적 대장 | 峽 | 순다 해협 암초 (반텐) | 왜구 `wako` |
| 3 | `fb_tonggun` | 통군정 흑곰 | 熊 | 통군정 뒷산 (의주) | 곰 `bear` |
| 4 | `fb_chamtower` | 옛 탑의 마다 | 塔 | 참족 옛 탑 (호이안) | 마다(물귀신) `ma_da` |
| 5 | `fb_daeseong` | 대성산 화적 두목 | 城 | 대성산 옛 성 (평양) | 화적 `hwajeok` |
| 6 | `fb_mangrove` | 맹그로브 늙은 악어 | 鰐 | 마닐라만 맹그로브 (마닐라) | 악어 `croc` |
| 7 | `fb_baiyun` | 백운산 구렁이 | 蛇 | 백운산 (광주) | 구렁이 `python` |
| 8 | `fb_lopburi` | 롭부리 피 폽 | 廟 | 롭부리 옛 사원 (아유타야) | 피 폽 `phi_pop` |
| 9 | `fb_nakdong` | 갈대밭 수적 대장 | 葦 | 낙동강 갈대밭 (부산포) | 산적 `bandit` |
| 10 | `fb_ikoma` | 이코마 원숭이왕 | 猿 | 이코마산 (오사카) | 원숭이 떼 `monkey` |
| 11 | `fb_taipa` | 타이파 구렁이 | 蛇 | 타이파 섬 (마카오) | 구렁이 `python` |
| 12 | `fb_yuhua` | 우화대 여우 아씨 | 狐 | 우화대 (남경) | 여우 요괴 `fox_spirit` |
| 13 | `fb_gwanak` | 외눈 범 | 虎 | 관악산 범골 (한양) | 호랑이 `tiger` |

### fb_takao — 다카오 까마귀 덴구

```
a crow tengu with black feathered wings, beak, yamabushi garb, staff, boss creature, imposing and larger than ordinary foes, textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette, dark warm brown background, 16th century East Asia, half body portrait, low angle, dramatic pose, facing slightly to the side, plain dark background, game character card art, no text, no border, vertical 2:3
```

### fb_sunda — 해협 해적 대장

```
a Southeast Asian strait pirate captain, kris and pistol, sails behind, boss creature, imposing and larger than ordinary foes, textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette, dark warm brown background, 16th century East Asia, half body portrait, low angle, dramatic pose, facing slightly to the side, plain dark background, game character card art, no text, no border, vertical 2:3
```

### fb_tonggun — 통군정 흑곰

```
a huge black bear standing on hind legs, white crescent on chest, pavilion on cliff behind, boss creature, imposing and larger than ordinary foes, textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette, dark warm brown background, 16th century East Asia, half body portrait, low angle, dramatic pose, facing slightly to the side, plain dark background, game character card art, no text, no border, vertical 2:3
```

### fb_chamtower — 옛 탑의 마다

```
a ma da water ghost by an old Cham brick tower, wet hair, pale grasping hands, boss creature, imposing and larger than ordinary foes, textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette, dark warm brown background, 16th century East Asia, half body portrait, low angle, dramatic pose, facing slightly to the side, plain dark background, game character card art, no text, no border, vertical 2:3
```

### fb_daeseong — 대성산 화적 두목

```
a burly Korean fire-bandit chief with a red headband, axe on shoulder, smoke and embers around, boss creature, imposing and larger than ordinary foes, textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette, dark warm brown background, 16th century East Asia, half body portrait, low angle, dramatic pose, facing slightly to the side, plain dark background, game character card art, no text, no border, vertical 2:3
```

### fb_mangrove — 맹그로브 늙은 악어

```
an ancient massive crocodile in mangrove roots, scarred armored hide, boss creature, imposing and larger than ordinary foes, textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette, dark warm brown background, 16th century East Asia, half body portrait, low angle, dramatic pose, facing slightly to the side, plain dark background, game character card art, no text, no border, vertical 2:3
```

### fb_baiyun — 백운산 구렁이

```
a huge white-clouded python coiled on mountain rocks, open jaws, boss creature, imposing and larger than ordinary foes, textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette, dark warm brown background, 16th century East Asia, half body portrait, low angle, dramatic pose, facing slightly to the side, plain dark background, game character card art, no text, no border, vertical 2:3
```

### fb_lopburi — 롭부리 피 폽

```
a phi pop ghost in Thai village, gaunt, hungry eyes, old temple ruins, boss creature, imposing and larger than ordinary foes, textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette, dark warm brown background, 16th century East Asia, half body portrait, low angle, dramatic pose, facing slightly to the side, plain dark background, game character card art, no text, no border, vertical 2:3
```

### fb_nakdong — 갈대밭 수적 대장

```
a Korean river pirate captain in reed-straw cloak, hooked spear, reeds and river boat behind, boss creature, imposing and larger than ordinary foes, textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette, dark warm brown background, 16th century East Asia, half body portrait, low angle, dramatic pose, facing slightly to the side, plain dark background, game character card art, no text, no border, vertical 2:3
```

### fb_ikoma — 이코마 원숭이왕

```
a big monkey king with a silver mane, fierce face, on a mountain branch, boss creature, imposing and larger than ordinary foes, textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette, dark warm brown background, 16th century East Asia, half body portrait, low angle, dramatic pose, facing slightly to the side, plain dark background, game character card art, no text, no border, vertical 2:3
```

### fb_taipa — 타이파 구렁이

```
a large python coiled in tropical foliage on an island, glistening scales, boss creature, imposing and larger than ordinary foes, textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette, dark warm brown background, 16th century East Asia, half body portrait, low angle, dramatic pose, facing slightly to the side, plain dark background, game character card art, no text, no border, vertical 2:3
```

### fb_yuhua — 우화대 여우 아씨

```
a beautiful fox spirit lady in silk robes, nine faint fox tails, sly smile, pebble terrace, boss creature, imposing and larger than ordinary foes, textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette, dark warm brown background, 16th century East Asia, half body portrait, low angle, dramatic pose, facing slightly to the side, plain dark background, game character card art, no text, no border, vertical 2:3
```

### fb_gwanak — 외눈 범

```
a huge one-eyed Korean tiger with a scarred empty eye socket, snarling among pine rocks, battle-worn fur, boss creature, imposing and larger than ordinary foes, textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette, dark warm brown background, 16th century East Asia, half body portrait, low angle, dramatic pose, facing slightly to the side, plain dark background, game character card art, no text, no border, vertical 2:3
```

## 초급 사냥터 우두머리 (17장)

| # | 파일 이름 | 우두머리 | 표식 | 사냥터 (도시) | 바탕 그림 |
|---|---|---|---|---|---|
| 1 | `fb_pasture` | 목초지 늑대왕 | 狼 | 건주 목초지 (건주) | 늑대 `wolf` |
| 2 | `fb_galsup` | 갈숲 멧돼지왕 | 猪 | 압록 강변 갈숲 (의주) | 멧돼지 `boar` |
| 3 | `fb_zhujiang` | 부두 깡패 두목 | 埠 | 주강 부두 (광주) | 녹림 도적 `greenwood` |
| 4 | `fb_sumida` | 갈밭 멧돼지 | 猪 | 스미다강 갈밭 (에도) | 멧돼지 `boar` |
| 5 | `fb_pasig` | 강변 원숭이 대장 | 猿 | 파시그 강변 (마닐라) | 원숭이 떼 `monkey` |
| 6 | `fb_thubon` | 나루 수적 대장 | 渡 | 투본강 나루 (호이안) | 수적 `water_bandit` |
| 7 | `fb_swamp` | 습지 악어 | 鰐 | 반텐 해안 습지 (반텐) | 악어 `croc` |
| 8 | `fb_moran` | 모란봉 늙은 늑대 | 狼 | 모란봉 솔숲 (평양) | 늑대 `wolf` |
| 9 | `fb_xuanwu` | 현무호 좀도둑 대장 | 湖 | 현무호 둑 (남경) | 녹림 도적 `greenwood` |
| 10 | `fb_dejima` | 뒷골목 낭인 | 浪 | 데지마 뒷골목 (나가사키) | 낭인 `ronin` |
| 11 | `fb_yodo` | 요도강 갓파 대장 | 河 | 요도강 둑 (오사카) | 갓파 `kappa` |
| 12 | `fb_coral` | 해변 큰 하부 | 蛇 | 나하 산호 해변 (나하) | 하부 독사 `habu` |
| 13 | `fb_hillgrave` | 언덕 묘지 귀신 | 墓 | 마카오 언덕 묘지 (마카오) | 잡귀 `ghost` |
| 14 | `fb_paddy` | 논둑 큰 코브라 | 蛇 | 짜오프라야 논둑 (아유타야) | 코브라 `cobra` |
| 15 | `fb_lugou` | 들개 무리 우두머리 | 犬 | 노구교 들판 (북경) | 늑대 `wolf` |
| 16 | `fb_xihu` | 서호 물안개 귀신 | 霧 | 서호 물안개 둑 (항주) | 잡귀 `ghost` |
| 17 | `fb_kamo` | 가모강 들개 대장 | 犬 | 가모강 둔치 (교토) | 늑대 `wolf` |

### fb_pasture — 목초지 늑대왕

```
a massive grassland wolf king with a thick mane, Manchurian steppe behind, boss creature, imposing and larger than ordinary foes, textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette, dark warm brown background, 16th century East Asia, half body portrait, low angle, dramatic pose, facing slightly to the side, plain dark background, game character card art, no text, no border, vertical 2:3
```

### fb_galsup — 갈숲 멧돼지왕

```
a giant wild boar king with huge curved tusks, bristly back, crashing through reeds, boss creature, imposing and larger than ordinary foes, textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette, dark warm brown background, 16th century East Asia, half body portrait, low angle, dramatic pose, facing slightly to the side, plain dark background, game character card art, no text, no border, vertical 2:3
```

### fb_zhujiang — 부두 깡패 두목

```
a tough Chinese dockside gang boss, bare-armed with tattoos, iron hook, cargo crates, boss creature, imposing and larger than ordinary foes, textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette, dark warm brown background, 16th century East Asia, half body portrait, low angle, dramatic pose, facing slightly to the side, plain dark background, game character card art, no text, no border, vertical 2:3
```

### fb_sumida — 갈밭 멧돼지

```
a large wild boar with mud-caked hide, charging through marsh reeds, boss creature, imposing and larger than ordinary foes, textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette, dark warm brown background, 16th century East Asia, half body portrait, low angle, dramatic pose, facing slightly to the side, plain dark background, game character card art, no text, no border, vertical 2:3
```

### fb_pasig — 강변 원숭이 대장

```
a large Philippine macaque troop leader, bared fangs, riverside palms, boss creature, imposing and larger than ordinary foes, textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette, dark warm brown background, 16th century East Asia, half body portrait, low angle, dramatic pose, facing slightly to the side, plain dark background, game character card art, no text, no border, vertical 2:3
```

### fb_thubon — 나루 수적 대장

```
a Vietnamese river bandit chief on a riverboat, conical hat, spear, boss creature, imposing and larger than ordinary foes, textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette, dark warm brown background, 16th century East Asia, half body portrait, low angle, dramatic pose, facing slightly to the side, plain dark background, game character card art, no text, no border, vertical 2:3
```

### fb_swamp — 습지 악어

```
a crocodile lurking half submerged in a jungle swamp, boss creature, imposing and larger than ordinary foes, textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette, dark warm brown background, 16th century East Asia, half body portrait, low angle, dramatic pose, facing slightly to the side, plain dark background, game character card art, no text, no border, vertical 2:3
```

### fb_moran — 모란봉 늙은 늑대

```
an old grey wolf with a white muzzle and torn ear, howling on a hilltop, boss creature, imposing and larger than ordinary foes, textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette, dark warm brown background, 16th century East Asia, half body portrait, low angle, dramatic pose, facing slightly to the side, plain dark background, game character card art, no text, no border, vertical 2:3
```

### fb_xuanwu — 현무호 좀도둑 대장

```
a sly Chinese thief chief with a knife and a stolen money pouch, lakeside willows, boss creature, imposing and larger than ordinary foes, textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette, dark warm brown background, 16th century East Asia, half body portrait, low angle, dramatic pose, facing slightly to the side, plain dark background, game character card art, no text, no border, vertical 2:3
```

### fb_dejima — 뒷골목 낭인

```
a scruffy Japanese ronin in a back alley, worn kimono, hand on katana hilt, boss creature, imposing and larger than ordinary foes, textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette, dark warm brown background, 16th century East Asia, half body portrait, low angle, dramatic pose, facing slightly to the side, plain dark background, game character card art, no text, no border, vertical 2:3
```

### fb_yodo — 요도강 갓파 대장

```
a kappa chief with a water dish head, webbed hands, beak, river reeds, boss creature, imposing and larger than ordinary foes, textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette, dark warm brown background, 16th century East Asia, half body portrait, low angle, dramatic pose, facing slightly to the side, plain dark background, game character card art, no text, no border, vertical 2:3
```

### fb_coral — 해변 큰 하부

```
a big venomous habu snake rearing on coral beach rocks, boss creature, imposing and larger than ordinary foes, textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette, dark warm brown background, 16th century East Asia, half body portrait, low angle, dramatic pose, facing slightly to the side, plain dark background, game character card art, no text, no border, vertical 2:3
```

### fb_hillgrave — 언덕 묘지 귀신

```
a wailing graveyard ghost among old hillside tombstones, shroud wrapped, eerie lantern light, boss creature, imposing and larger than ordinary foes, textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette, dark warm brown background, 16th century East Asia, half body portrait, low angle, dramatic pose, facing slightly to the side, plain dark background, game character card art, no text, no border, vertical 2:3
```

### fb_paddy — 논둑 큰 코브라

```
a giant king cobra with spread hood rising from a rice paddy embankment, boss creature, imposing and larger than ordinary foes, textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette, dark warm brown background, 16th century East Asia, half body portrait, low angle, dramatic pose, facing slightly to the side, plain dark background, game character card art, no text, no border, vertical 2:3
```

### fb_lugou — 들개 무리 우두머리

```
a lean wild dog pack leader, bristling mane, bared teeth, stone bridge in background, boss creature, imposing and larger than ordinary foes, textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette, dark warm brown background, 16th century East Asia, half body portrait, low angle, dramatic pose, facing slightly to the side, plain dark background, game character card art, no text, no border, vertical 2:3
```

### fb_xihu — 서호 물안개 귀신

```
a faint Chinese lake ghost rising from mist over water, long sleeves trailing, lotus leaves, boss creature, imposing and larger than ordinary foes, textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette, dark warm brown background, 16th century East Asia, half body portrait, low angle, dramatic pose, facing slightly to the side, plain dark background, game character card art, no text, no border, vertical 2:3
```

### fb_kamo — 가모강 들개 대장

```
a wild dog leader with a notched ear, crouching by a Japanese riverbank, boss creature, imposing and larger than ordinary foes, textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette, dark warm brown background, 16th century East Asia, half body portrait, low angle, dramatic pose, facing slightly to the side, plain dark background, game character card art, no text, no border, vertical 2:3
```

