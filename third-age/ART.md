# 제3시대 연대기 — 그림 목록과 ChatGPT 지시 방법

전체 **190장**을 묶음 A~H로 나눴습니다. 새 그림을 만들 때는 `ART-BATCH.md`(아직 없는 그림만 들어 있음)를 쓰세요. 묶음 순서가 곧 개발 순서입니다(`DESIGN.md` 7장).
그림이 필요해질 때 제가 "묶음 ○ 필요"라고 알려 드립니다. 미리 만들어 두셔도 됩니다.

## 0. 처음 한 번만: ChatGPT 프로젝트 만들기

1. ChatGPT 왼쪽 메뉴에서 **프로젝트 → 새 프로젝트**를 누르고, 이름을 `제3시대 연대기 그림`으로 정합니다.
2. 프로젝트 **지침(Instructions)**에 아래 내용을 그대로 붙여 넣습니다. 이미 예전 지침을 넣었다면 **이것으로 바꿔 주세요.** (예전 지침의 "한 메시지에 한 장만"이 매번 확인을 묻게 만든 원인이었습니다.)

```
이 프로젝트에서는 내가 보내는 목록대로 그림을 만든다. 설명이 영어여도 그대로 그린다.
Style: classical oil painting in the tradition of 19th-century romantic landscape and fantasy book-cover painters — visible brushstrokes, rich glazes, warm golden light against deep shadow, muted earthy palette with jewel-tone accents, painterly not photographic. Tolkien's Middle-earth, Third Age. Original designs — do not imitate any film or game, no likeness of any real actor. Absolutely no text, letters, captions, signatures, borders or frames in the image.
목록을 받으면 1번부터 끝까지 차례로 그린다. 그림마다 바로 위에 파일명을 한 줄 적는다.
확인하거나 "다음 것도 그릴까요?"라고 묻지 않는다. 한 장이 끝나면 곧바로 다음 번호를 그린다.
멈춘 뒤 내가 "계속"이라고 하면 멈춘 다음 번호부터 이어서 그린다.
Format(크기·구도)이 주어지면 반드시 지킨다.
```

## 1. 묶음을 만들 때 — 두 가지 방법

### 방법 1: ChatGPT에 주문서 통째로 붙여 넣기 (요금 없음)

1. **`ART-BATCH.md`**를 엽니다. 10장씩 묶은 주문서 상자가 들어 있습니다(아직 없는 그림만).
2. 프로젝트 안에서 **새 대화**를 열고 상자 하나를 통째로 붙여 넣습니다.
3. ChatGPT가 차례로 그립니다. 멈추면 **"계속"**만 보냅니다.
   - ChatGPT는 한 답변에 그릴 수 있는 장수와 시간당 장수에 제한이 있습니다. 몇 장마다 멈추거나 "잠시 후 다시"라고 하는 것은 정상이고, 프롬프트 문제가 아닙니다.
4. 고칠 때는 짧게 말합니다. 예: "3번 다시", "5번 더 어둡게", "글자 지워줘".
5. 묶음 F(같은 인물의 다른 모습)는 상자 위에 적힌 원래 장수 그림을 함께 첨부합니다.
6. 거절되면 그 번호를 빼고 넘어가게 하거나, 끝에 "original fantasy character"를 붙여 다시 보냅니다.

### 방법 2: API로 한꺼번에 자동 생성 (사람 손 없음, 요금 있음)

ChatGPT 대화창 대신 OpenAI API로 목록 전체를 알아서 만들고, 파일 이름까지 맞춰 저장합니다. ChatGPT 구독과 별개로 [platform.openai.com](https://platform.openai.com)에서 API 키를 만들고 결제 수단을 등록해야 하며, 그림마다 요금이 나갑니다(정확한 값은 OpenAI 요금표 참고). 먼저 `--dry`로 장수를 확인하세요.

```
cd third-age
export OPENAI_API_KEY=sk-...          # 윈도우 PowerShell: $env:OPENAI_API_KEY="sk-..."
python3 tools/gen_art.py --dry        # 무엇을 몇 장 만들지 (요금 없음)
python3 tools/gen_art.py E            # 묶음 E 를 모두 만든다 → art-src/
python3 tools/gen_art.py --only ev-council   # 마음에 안 드는 한 장만 다시
python3 tools/add_art.py              # WebP 로 바꿔 게임에 붙인다
```

또는 만든 `art-src/`를 저장소에 올리고 저에게 "올렸어"라고 하시면 변환은 제가 합니다.

`ART.md`의 표를 고치면 `python3 tools/art_batch.py`로 주문서를 다시 만듭니다. 그림이 들어온 뒤에 다시 돌리면 남은 것만 나옵니다.

## 2. 저에게 주는 방법

- **저장소 업로드**를 권장합니다. 아래 주소에서 여러 장을 끌어다 놓고 Commit을 누르면 됩니다.
  https://github.com/hwj1081/hwj1081.github.io/upload/main/third-age/art-src
- 파일 이름은 표의 **파일명**으로 바꿔 주시면 가장 정확합니다. 이름을 바꾸지 못했으면 만든 순서대로 올리고 "묶음 B 순서대로"라고 알려 주세요.
- 올린 뒤에는 "묶음 ○ 올렸어"라고 말씀해 주세요. 제가 WebP로 줄여 화면에 붙이고, 원본은 지웁니다.
- 일부만 올려도 됩니다. 아직 없는 그림 자리에는 임시 그림이 나옵니다.

## 3. 크기

| 용도 | 크기 |
|---|---|
| 세로 (장수, 전장, 표지) | 1024×1536 |
| 가로 (지도, 도시, 사건) | 1536×1024 |
| 정사각 (문장, 보물) | 1024×1024 |

---

## 묶음 A — 표지, 지도, 문장 (14장, M1)

**형식(표지).** `Format: 1024x1536 portrait. Keep the upper third mostly sky for a title.`

| 파일명 | 내용 |
|---|---|
| `title.png` | A lone tall rider on a hill at dusk overlooking a vast plain; far away a white stone city on a mountain spur glows in sunset, while to the east a dark mountain range lies under a red-black stormcloud. |

**형식(지도).** `Format: 1536x1024 landscape. A painted bird's-eye map, no labels, no compass, no border.`

| 파일명 | 내용 |
|---|---|
| `map.png` | North-western Middle-earth as an oil painting on aged canvas, seen from high above: the Misty Mountains running north-south left of centre, the Grey Havens and green Shire in the far west, a great dark forest (Mirkwood) in the north-east with a lonely mountain and iron hills beyond it, golden plains of Rohan in the centre, the White Mountains running east-west below them, the great river Anduin flowing south through the middle into a delta, volcanic Mordor ringed by mountains in the east with one glowing volcano, an inland sea in the far east, deserts of Harad and a southern harbour in the south, the sea along the west coast. Muted, readable regions, soft edges. |

**형식(문장).** `Format: 1024x1024 square. A single heraldic emblem painted on a weathered cloth banner filling the frame, centred, plain dark background around it.`

| 파일명 | 세력 | 내용 |
|---|---|---|
| `emblem-gondor.png` | 곤도르 | White tree with seven stars and a crown on a black field. |
| `emblem-rohan.png` | 로한 | White running horse on a green field. |
| `emblem-rivendell.png` | 깊은골 | Silver eight-pointed star above a flowing waterfall motif on deep blue. |
| `emblem-lorien.png` | 로슬로리엔 | Golden mallorn leaf on a silver-grey field. |
| `emblem-mirkwood.png` | 어둠숲 왕국 | Crown of autumn leaves and berries on a deep forest-green field. |
| `emblem-erebor.png` | 에레보르 | Gold hammer and anvil beneath a mountain peak with a crown, on dark red. |
| `emblem-dale.png` | 데일 | Black arrow crossing a bell, on a sky-blue field. |
| `emblem-mordor.png` | 모르도르 | Red lidless eye on a black field. |
| `emblem-isengard.png` | 아이센가드 | White open hand on a black field. |
| `emblem-harad.png` | 하라드·움바르 | Black serpent coiled on a scarlet field. |
| `emblem-rhun.png` | 룬 | Golden spiked sun-wheel on a dark purple field. |
| `emblem-lord.png` | 신생 영주 | Blank heraldic shield of plain unpainted oak with an iron rim, on neutral grey cloth. |

---

## 묶음 B — 도시 (33장, M2)

**형식.** `Format: 1536x1024 landscape. A sweeping establishing view of a place like a grand landscape painting, the settlement in the middle distance. Keep the bottom third calm (ground, water or fields) so interface panels can sit over it.`

| 파일명 | 도시 | 내용 |
|---|---|---|
| `city-minas-tirith.png` | 미나스 티리스 | A seven-tiered white stone city built into a mountainside, a tall white tower at the top, green fields below at morning. |
| `city-osgiliath.png` | 오스길리아스 | Ruined grey city spanning a wide river, broken bridge and domes, smoke drifting, overcast. |
| `city-dol-amroth.png` | 돌 암로스 | A seaside castle on a cliff promontory with blue-and-silver pennants, swans on the bay, bright coastal light. |
| `city-pelargir.png` | 펠라르기르 | A river port city with stone quays and many ships' masts on a wide delta at golden hour. |
| `city-henneth-annun.png` | 헨네스 안눈 | A hidden cave behind a sunset-lit waterfall in a green wooded land of herbs and ruins. |
| `city-edoras.png` | 에도라스 | A golden-roofed wooden hall on a green hill inside a palisade, snowy mountains behind, wind over grass. |
| `city-helms-deep.png` | 헬름협곡 | A stone fortress and long curtain wall closing a deep mountain gorge, grey rain clouds. |
| `city-aldburg.png` | 알드부르그 | A small fortified town of timber halls among rolling hills and horse pastures. |
| `city-dunharrow.png` | 검산오름 | A high mountain refuge on a meadow reached by a winding switchback road, standing stones, cliffs above. |
| `city-rivendell.png` | 깊은골 | Elegant elven houses with slender arches in a hidden forested valley full of waterfalls, autumn light. |
| `city-fornost.png` | 포르노스트 폐허 | Grass-grown ruins of an ancient northern royal city on hills, a few rangers' camp-fires among the stones, dusk. |
| `city-lothlorien.png` | 로슬로리엔 | Giant silver-barked trees with golden leaves, platforms and soft lantern light high in the branches. |
| `city-woodland-realm.png` | 어둠숲 왕궁 | Great carved stone gates in a hillside at the edge of a dark ancient forest, a river and bridge before them. |
| `city-rhosgobel.png` | 로스고벨 | A small mossy wooden cottage among enormous old trees at the forest's edge, birds and deer, misty morning. |
| `city-erebor.png` | 에레보르 | A lone great mountain with an enormous carved gate and statues, a river flowing out, dwarven banners. |
| `city-iron-hills.png` | 철산 | Rugged dark iron-coloured hills with dwarven mine entrances, forges glowing, smoke from chimneys cut in rock. |
| `city-dale.png` | 데일 | A bustling town of stone and colourful roofs on a river at the foot of a lonely mountain. |
| `city-esgaroth.png` | 에스가로스 | A wooden town built on stilts out on a long lake, bridges and boats, mountain on the horizon. |
| `city-carrock.png` | 카르록 | A wooden longhouse and beehives in meadows beside a great rock in a river, forest edge. |
| `city-barad-dur.png` | 바랏두르 | A colossal black iron tower with jagged spires under a burning sky, ash plain around it. |
| `city-minas-morgul.png` | 미나스 모르굴 | A pale ghostly tower city glowing sickly green in a dark valley, a bridge over a foul stream. |
| `city-morannon.png` | 검은 문 | Two black towers and an enormous iron gate closing a pass between ash mountains, smoke. |
| `city-dol-guldur.png` | 돌 굴두르 | A ruined dark fortress on a hill in a twisted gloomy forest, mist and dead trees. |
| `city-cirith-ungol.png` | 키리스 웅골 | A jagged black watchtower clinging to a mountain pass above a dark valley, faint red light in its windows. |
| `city-orthanc.png` | 오르상크 | A single black stone tower inside a stone ring, the plain around it torn with pits and furnace smoke. |
| `city-dunland.png` | 듄랜드 고원 | Wild highland hill-forts of earth and timber among heather moors, grey sky. |
| `city-umbar.png` | 움바르 | A sun-baked southern harbour fortress with black-sailed ships, dark red rocks. |
| `city-near-harad.png` | 근하라드 | A desert oasis town of ochre walls and tents, palms, great war-beasts resting, heat haze. |
| `city-rhun.png` | 룬 진영 | A vast steppe camp of painted wagons and tents beside an inland sea, horse herds, dawn. |
| `city-khand.png` | 칸드 | A harsh fortress-town of red stone among badlands, banners with red plumes, dust storm on the horizon. |
| `city-bree.png` | 브리 | A village of stone and timber houses on a hill with a large inn and a hedge boundary, rainy evening, warm windows. |
| `city-hobbiton.png` | 호빗골 | Round green doors in grassy hillsides, gardens, a mill and pond, soft summer afternoon. |
| `city-grey-havens.png` | 회색항구 | A quiet elven harbour in a gulf at sunset, white ships with swan prows, pale towers. |

---

## 묶음 C — 장수 (73장, M3)

**형식.** `Format: 1024x1536 portrait. A heroic half-length portrait of one character for a collectible card, three-quarter view, face clearly lit, background suggesting their homeland. Keep the top 10% and bottom 25% of the image as background only (no head or hands there) for card overlays.`

| 파일명 | 장수 | 내용 |
|---|---|---|
| **곤도르** |||
| `o-denethor.png` | 데네소르 | Stern grey-haired steward of Gondor in black and silver robes, holding a white rod, cold proud eyes, candlelit stone hall. |
| `o-boromir.png` | 보로미르 | Strong dark-haired warrior of Gondor in leather and mail, round shield, a great horn at his belt. |
| `o-faramir.png` | 파라미르 | Thoughtful dark-haired ranger-captain in green and brown, longbow, sunlit woodland. |
| `o-imrahil.png` | 임라힐 | Noble prince with elven grace, blue-silver armour with a swan-ship emblem, sea behind him. |
| `o-beregond.png` | 베레곤드 | Loyal tower guard in black livery with a silver tree, tall helm with gull wings. |
| `o-hirluin.png` | 힐루인 | Fair-haired lord of green hills leading men in green, bright spear. |
| `o-angbor.png` | 앙보르 | Fearless greybeard lord with a heavy axe, southern coastal town behind him. |
| **로한** |||
| `o-theoden.png` | 세오덴 | Aged king of horse-lords with a long white braid and golden circlet, green cloak, golden hall. |
| `o-eomer.png` | 에오메르 | Fierce young horse-lord in mail with a white horsetail crest helm, long spear. |
| `o-eowyn.png` | 에오윈 | Golden-haired noblewoman of the horse-lords in a white gown with a sword held low, wind-blown, hall doorway. |
| `o-theodred.png` | 세오드레드 | Proud prince of the horse-lords at a river ford, green cloak, spear and shield. |
| `o-erkenbrand.png` | 에르켄브란드 | Grizzled lord before a stone fortress, red shield with a white horse. |
| `o-gamling.png` | 감링 | Old weathered warrior holding a great war-horn on a fortress wall. |
| `o-grimbold.png` | 그림볼드 | Broad battle-scarred horseman captain with a heavy axe. |
| `o-elfhelm.png` | 엘프헬름 | Quiet veteran rider marshal in leather, column of riders in grassland behind. |
| **깊은골** |||
| `o-elrond.png` | 엘론드 | Ageless elven lord with dark hair and silver circlet, deep wise eyes, rich robes, waterfalls behind. |
| `o-glorfindel.png` | 글로르핀델 | Shining golden-haired elf-lord beside a white horse, light gleaming from him. |
| `o-elladan.png` | 엘라단과 엘로히르 | Twin dark-haired elf warriors in grey mail, side by side, northern moors. |
| `o-erestor.png` | 에레스토르 | Scholarly dark-haired elf counsellor in deep blue robes holding a book, library with tall windows. |
| `o-halbarad.png` | 할바라드 | Grim ranger of the north bearing a furled dark banner, grey company behind. |
| **로슬로리엔** |||
| `o-galadriel.png` | 갈라드리엘 | Radiant elven lady with long golden-silver hair, white gown, soft light around her, golden trees. |
| `o-celeborn.png` | 켈레보른 | Silver-haired elven lord in grey and silver, calm and ancient, golden forest. |
| `o-haldir.png` | 할디르 | Elven border guard in a grey cloak on a tree platform, bow ready. |
| `o-rumil.png` | 루밀 | Young elven sentinel with a long knife and grey hood among golden leaves. |
| **어둠숲 왕국** |||
| `o-thranduil.png` | 스란두일 | Haughty elven-king with silver hair and a crown of autumn leaves and berries, carved wooden throne. |
| `o-legolas.png` | 레골라스 | Agile blond elf archer in green and brown, longbow drawn, forest. |
| `o-feren.png` | 페렌(창작) | Stern dark-haired wood-elf captain with twin knives and a leaf-shaped shield, dark forest. |
| **에레보르** |||
| `o-dain.png` | 다인 2세 | Very old but mighty dwarf-king with a forked iron-grey beard and a red mattock, mountain hall. |
| `o-gimli.png` | 김리 | Stout red-bearded dwarf warrior in mail with a double-bladed axe, fierce grin. |
| `o-gloin.png` | 글로인 | Elderly dwarf with a white forked beard in rich furs, gold chain, holding a pouch of gems. |
| `o-dwalin.png` | 드왈린 | Grim bald dwarf veteran with tattoos and twin axes. |
| `o-thorin3.png` | 소린 3세 | Young dwarf heir in a heavy stone-grey helm, determined, forge glow. |
| **데일** |||
| `o-brand.png` | 브란드 | King of a river town in fur-trimmed blue, a black arrow emblem on his shield. |
| `o-bard2.png` | 바르드 2세 | Young archer prince with a yew bow on a town wall over a lake. |
| `o-grimbeorn.png` | 그림베오른 | Huge bearded woodsman chieftain in furs, shoulders like a bear, meadows. |
| `o-lake-master.png` | 호수마을 시장 알레드(창작) | Shrewd merchant-mayor in a fur collar with a ledger and gold rings, wooden lake town. |
| **모르도르** |||
| `o-sauron.png` | 사우론 | Not a man — a towering dark armoured silhouette with a spiked crown and a single burning eye of fire above, embers and darkness. |
| `o-witch-king.png` | 마술사왕 | A crowned faceless wraith in black robes and spiked armour, invisible face, pale green glow, flaming sword. |
| `o-khamul.png` | 카물 | A hooded wraith in black with an eastern-styled curved blade, darkness where the face should be, ruined fortress. |
| `o-mouth.png` | 사우론의 입 | A tall gaunt herald on a black horse, helmet covering the eyes, huge grinning mouth, black banners. |
| `o-gothmog.png` | 고스모그 | Brutal armoured lieutenant in black iron with a heavy mace, burning city behind. |
| `o-gorbag.png` | 고르바그 | Sly orc captain of a tower garrison, crude armour, snarling, torchlit stair. |
| `o-shagrat.png` | 샤그랏 | Hulking orc chieftain with a scarred face and a jagged blade, tower gate. |
| `o-grishnakh.png` | 그리슈나크 | Long-armed crooked orc tracker with sharp yellow eyes, sniffing, grey wastes. |
| **아이센가드** |||
| `o-saruman.png` | 사루만 | Tall wizard with a long white beard and shimmering many-coloured robes, black staff, tower chamber, glowing dark orb. |
| `o-grima.png` | 그리마 | Pale hunched counsellor in black with lank dark hair and heavy-lidded eyes, whispering, candle. |
| `o-ugluk.png` | 우글루크 | Large swarthy armoured war-orc with a white hand on his helm, broad blade, open plain. |
| `o-mauhur.png` | 마우후르 | Grim orc raider chief at a dark forest edge, fur and iron. |
| `o-broga.png` | 듄랜드 족장 브로가(창작) | Wild dark-haired hill-chieftain with braids and woad paint, round wooden shield, moorland. |
| `o-sharku.png` | 샤르쿠(창작) | Old cunning orc wolf-rider captain on a great warg, night. |
| **하라드·움바르** |||
| `o-surad.png` | 하라드 왕 수라드(창작) | Proud southern king in scarlet and gold, gold-ringed, a war-beast's howdah behind him, desert. |
| `o-ankar.png` | 움바르 선장 안카르(창작) | Corsair captain in dark leather and a red sash, curved sword, black-sailed ship behind. |
| `o-tark.png` | 무마크 조련사 타르크(창작) | Southern war-beast driver with a painted face and spear atop a giant beast. |
| `o-kuzam.png` | 뱀 사제 쿠잠(창작) | Mysterious southern priest in dark robes with a serpent staff, desert temple. |
| `o-zamira.png` | 궁수장 자미라(창작) | Southern woman archer captain in a scarlet veil and lamellar armour, dunes. |
| **룬** |||
| `o-borgast.png` | 대족장 보르가스트(창작) | Easterling warlord in gilded scale armour and a masked helm, steppe camp. |
| `o-ulfang.png` | 도끼전사 울판(창작) | Easterling axe-champion in dark plate with a crescent axe. |
| `o-karden.png` | 전차장 카르덴(창작) | Easterling chariot commander on a war-wagon, sun-wheel banners. |
| `o-iret.png` | 무당 이레트(창작) | Eastern shaman woman with bone ornaments and smoke, inland sea at dusk. |
| `o-osto.png` | 칸드 기병 오스토(창작) | Fierce horseman of Khand with a long lance and a red-plumed helm. |
| **방랑자(재야)** |||
| `o-gandalf.png` | 간달프 | Old wizard with a long grey beard, pointed grey hat and grey robes, staff, kind but fierce eyes. |
| `o-aragorn.png` | 아라고른 | Weathered dark-haired ranger of the north in a travel-stained cloak, broken-hilted sword, wilderness. |
| `o-frodo.png` | 프로도 | Young hobbit with dark curly hair in a grey elven cloak, a gold ring on a chain at his neck, worried eyes. |
| `o-sam.png` | 샘 | Sturdy sandy-haired hobbit gardener with pots and pack, loyal and brave. |
| `o-merry.png` | 메리 | Cheerful hobbit with a short sword and travelling cloak, green hills. |
| `o-pippin.png` | 피핀 | Curious young hobbit with a pack and walking stick, bright eyes, country road. |
| `o-radagast.png` | 라다가스트 | Earthy brown-robed wizard with birds on his shoulders and hat, forest. |
| `o-treebeard.png` | 나무수염 | A giant ancient tree-shepherd with bark skin, moss beard and deep brown eyes, primeval forest. |
| `o-beorn.png` | 베오른 | Enormous black-bearded man in rough wool with a great bear's shadow behind him, oak woods. |
| `o-gollum.png` | 골룸 | Emaciated pale creature with huge luminous eyes and few hairs, crouching on wet rocks in a dark cave. |
| **신생 영주 공용 초상(배경 단순, 문장 없는 방패)** |||
| `o-lord-man.png` | 인간 영주 | A young human lord in plain mail and a grey cloak, hand on sword hilt, blank shield, misty hills. |
| `o-lord-hobbit.png` | 호빗 영주 | A determined hobbit in a fine waistcoat and short cloak, small sword, blank shield, green hills. |
| `o-lord-dwarf.png` | 난쟁이 영주 | A dwarf lord with a braided brown beard, plain steel helm, axe, blank shield, mountain road. |

---

## 묶음 D — 전장 (8장, M4)

**형식.** `Format: 1024x1536 portrait. An empty battlefield backdrop with no people, dramatic sky, the middle band of the image open and uncluttered for battle cards to overlay.`

| 파일명 | 지형 | 내용 |
|---|---|---|
| `bf-plains.png` | 평원 | Rolling grassland under sweeping clouds, distant hills. |
| `bf-forest.png` | 숲 | A clearing among ancient dark trees, shafts of light. |
| `bf-mountain.png` | 산악 | A rocky mountain pass with snow and scree. |
| `bf-siege.png` | 공성 | Before a towering stone wall and gate, smoke and siege ladders. |
| `bf-river.png` | 강 | A wide shallow ford of a river with stones and reeds. |
| `bf-marsh.png` | 늪·폐허 | Misty marshland with broken stone ruins. |
| `bf-ashland.png` | 화산 황무지 | Black ash plain with lava cracks under a red sky. |
| `bf-desert.png` | 사막 | Burning dunes and red rock under harsh sun. |

---

## 묶음 E — 사건 (20장, M6)

**형식.** `Format: 1536x1024 landscape. A dramatic narrative illustration of a single story moment, like a painted book plate, clear focal point, the bottom quarter darker for text overlay.`

| 파일명 | 사건 | 내용 |
|---|---|---|
| `ev-shire-riders.png` | 샤이어의 검은 기사 | A black-cloaked rider on a black horse on a quiet country lane at night, small figures hiding beneath tree roots. |
| `ev-council.png` | 깊은골 회의 | Elves, men, dwarves, a wizard and hobbits seated in a circle on an open terrace in an elven valley, a small gold ring on a stone pedestal in the centre. |
| `ev-balrog.png` | 모리아의 그림자 | A wizard with a staff on a narrow stone bridge facing a colossal shadow-and-flame demon in a vast dark hall. |
| `ev-orthanc.png` | 오르상크의 배신 | A grey wizard trapped on the windswept top of a black tower at night, a great eagle approaching. |
| `ev-theoden.png` | 왕의 해방 | An old king rising from his throne in a golden hall as light floods in, a pale counsellor cowering. |
| `ev-helms-deep.png` | 헬름협곡 전투 | A night siege of a fortress wall in pouring rain, torches, a blast of fire breaching the wall. |
| `ev-ents.png` | 엔트의 행진 | Giant tree-shepherds striding through a forest toward a smoking tower at dusk. |
| `ev-beacons.png` | 봉화 | A chain of signal fires blazing on snowy mountain peaks at twilight. |
| `ev-osgiliath.png` | 오스길리아스 함락 | Dark armies crossing a ruined river city under black clouds, defenders retreating. |
| `ev-dead.png` | 사자의 길 | A hooded ranger leading pale ghostly warriors out of a mountain tunnel. |
| `ev-pelennor.png` | 펠렌노르 평원 | Thousands of horsemen charging at dawn down a slope toward a besieged white city. |
| `ev-corsairs.png` | 해적선 | Black-sailed ships burning on a great river, a green-white ghostly host swarming aboard. |
| `ev-cirith-ungol.png` | 키리스 웅골 | A narrow dark mountain stair and tunnel, a faint star-glass light held up against the dark. |
| `ev-black-gate.png` | 검은 문 앞에서 | A small army standing before an enormous black gate, banners of a white tree against a dark sky. |
| `ev-mount-doom.png` | 운명의 산 | Two small figures climbing the slope of an erupting volcano, rivers of fire, a great eye in the sky. |
| `ev-havens.png` | 회색항구의 출항 | A white elven ship departing into a golden sunset over the western sea. |
| `ev-rebellion.png` | 위기: 민란 | Angry townsfolk with torches and pitchforks storming a lord's hall gate at night. |
| `ev-fell-winter.png` | 위기: 혹한 | A snowbound village under a blizzard, wolves at the edge of the forest, frozen river. |
| `ev-coalition.png` | 위기: 연합군 | Many banners of different realms gathering on a plain into one vast army at dawn. |
| `ev-ring-temptation.png` | 위기: 반지의 유혹 | A crowned figure alone in a dark throne room staring at a glowing gold ring in their palm, shadows whispering around them. |

---

## 묶음 F — 각성과 타락 (12장, M7)

**같은 인물로 그리는 법.** 묶음 C의 원래 그림(`o-...png`)을 첨부하고 이렇게 보냅니다:
"이 그림과 같은 얼굴·같은 인물로, 아래 모습으로 그려줘. 형식은 장수 카드와 같아."

| 파일명 | 원래 그림 | 내용 |
|---|---|---|
| **각성** |||
| `aw-gandalf-white.png` | o-gandalf | Same wizard reborn in shining white robes with a white staff, hair and beard now white, radiant light. |
| `aw-aragorn-king.png` | o-aragorn | Same man now crowned king in black and silver with a winged crown, reforged gleaming sword, white city behind. |
| `aw-eomer-king.png` | o-eomer | Same man now king of the horse-lords with a golden circlet and green royal cloak over mail. |
| `aw-faramir-prince.png` | o-faramir | Same man as prince and steward in silver and white, calm and noble, blossoming garden. |
| `aw-eowyn-shieldmaiden.png` | o-eowyn | Same woman disguised as a rider in helm and mail, shield raised, standing defiant over a fallen dark winged beast. |
| `aw-gimli-glittering.png` | o-gimli | Same dwarf as lord of shining crystal caves, polished armour, jewelled cavern glowing. |
| `aw-legolas-ithilien.png` | o-legolas | Same elf as lord of a restored woodland, green and silver, spring forest blooming. |
| `aw-sam-bearer.png` | o-sam | Same hobbit holding a small sword and a glowing star-glass, fierce and brave in a dark tunnel. |
| `aw-merry-knight.png` | o-merry | Same hobbit as a knight of the horse-lords in small polished mail and green cloak with a horn. |
| **타락** |||
| `fall-galadriel.png` | o-galadriel | Same lady transformed into a terrible queen, dark and beautiful, cold green-white light, wind-torn hair, frightening. |
| `fall-saruman.png` | o-saruman | Same wizard as a ring-lord, robes darkened, eyes burning, a gold ring on his finger, fire behind. |
| `fall-boromir.png` | o-boromir | Same man consumed by desire, wild-eyed and shadowed, reaching out, a faint golden glow on his face. |

---

## 묶음 G — 보물 (16장, M7)

**형식.** `Format: 1024x1024 square. A single legendary object displayed alone, centred, resting on dark velvet or stone, soft dramatic lighting, plain dark background.`

| 파일명 | 보물 | 내용 |
|---|---|---|
| `it-anduril.png` | 안두릴 | A reforged longsword with a flame-like gleam along the blade, engraved runes as ornament (not letters), sun and moon motifs. |
| `it-glamdring.png` | 글람드링 | An ancient elven longsword with a pale blue glint along the blade. |
| `it-sting.png` | 스팅 | A small elven blade glowing faint blue. |
| `it-mithril.png` | 미스릴 갑옷 | A small shirt of shimmering silver ring-mail, light as cloth. |
| `it-phial.png` | 갈라드리엘의 별유리 | A small crystal phial radiating starlight. |
| `it-elven-cloak.png` | 엘프 망토 | A grey-green cloak with a leaf-shaped green brooch, colours shifting. |
| `it-horn-gondor.png` | 곤도르의 뿔나팔 | A great wild-ox horn bound in silver. |
| `it-herugrim.png` | 헤루그림 | A broad horse-lord sword with a golden hilt in a green scabbard. |
| `it-palantir.png` | 팔란티르 | A dark crystal sphere with swirling fire and shadow inside, on a stone stand. |
| `it-galadhrim-bow.png` | 갈라드림의 활 | A tall elegant elven bow with a leaf-shaped quiver. |
| `it-morgul-blade.png` | 모르굴 단검 | A cruel pale knife with a jagged blade wreathed in cold mist. |
| `it-black-mace.png` | 검은 철퇴 | A massive black iron mace with spikes, faint red embers. |
| `it-evenstar.png` | 저녁별 목걸이 | A delicate silver pendant with a white star-like gem on a chain. |
| `it-dwarf-axe.png` | 난쟁이 전투도끼 | A double-bladed dwarven battle-axe with geometric engravings. |
| `it-rohan-shield.png` | 로한의 방패 | A round green shield with a painted white horse and gold rim. |
| `it-ring.png` | 절대반지 | A plain gold ring glowing faintly with fiery light, on black stone. |

## 묶음 H — 새 장수 (14장, M13)

**형식.** 묶음 C와 같다. `Format: 1024x1536 portrait. A heroic half-length portrait of one character for a collectible card, three-quarter view, face clearly lit, background suggesting their homeland. Keep the top 10% and bottom 25% of the image as background only (no head or hands there) for card overlays.` 화풍도 묶음 C와 같은 유화풍.

| 파일명 | 장수 | 내용 |
|---|---|---|
| `o-arwen.png` | 아르웬 | Dark-haired elven noblewoman with grey eyes and a pale starlike jewel at her throat, midnight-blue riding cloak, waterfall valley at dusk. |
| `o-mablung.png` | 마블룽 | Hooded ranger of the southern woods in green and brown, face half-masked, longbow drawn, ferns and dappled light. |
| `o-forlong.png` | 포를롱 | Big, broad old lord with a white beard and a huge axe, simple mail, farmland hills behind a white city. |
| `o-hama.png` | 하마 | Grim door-warden of a golden hall in mail and a green cloak, long spear held across the doorway, carved wooden pillars. |
| `o-orophin.png` | 오로핀 | Silver-haired elf scout on a platform high in golden trees, grey cloak, slender bow, evening light. |
| `o-bofur.png` | 보푸르 | Cheerful dwarf miner with a floppy hat with ear flaps, braided moustache, mattock on his shoulder, lantern-lit mine. |
| `o-shelob.png` | 쉴롭 | Monstrous ancient spider with clusters of glowing eyes in a black stone tunnel thick with webs, terrifying but painterly. |
| `o-lugdush.png` | 루그두시 | Heavily armoured big orc warrior with a white hand painted on his helm, cleaver-sword, smoke and furnaces. |
| `o-hasharin.png` | 하샤린 | Southern desert cavalry captain in red and gold lacquered armour with a black serpent banner, curved sword, sunlit dunes. |
| `o-cirdan.png` | 키르단 | Very old, tall elf lord with a long silver beard and kind starry eyes, grey robes, white ships in a twilight harbour. |
| `o-bilbo.png` | 빌보 | Very old white-haired hobbit with a twinkle in his eye, red waistcoat, writing a book by a fire in an elven house. |
| `o-gwaihir.png` | 과이히르 | Gigantic golden-brown eagle with fierce eyes, wings half open on a mountain crag above the clouds. |
| `o-ghan.png` | 간부리간 | Short stocky wild man of the woods, wrinkled face, grass skirt and necklace of carved charms, ancient forest with stone statues. |
| `o-king-dead.png` | 망자의 왕 | Ghostly translucent king with a broken crown and a green-grey glow, spectral host behind him in a dark mountain passage. |

---

### 진행 체크

- [x] A 표지·지도·문장 (14)
- [x] B 도시 (33)
- [x] C 장수 (73)
- [x] D 전장 (8)
- [x] E 사건 (20)
- [x] F 각성·타락 (12)
- [x] G 보물 (16)
- [ ] H 새 장수 (14)
