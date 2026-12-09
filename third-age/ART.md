# 제3시대 연대기 — 그림 목록과 ChatGPT 프롬프트

그림은 모두 124장이며, 묶음 A~E로 나뉩니다. 묶음 순서가 개발 순서입니다(`DESIGN.md` 5장).

## 만드는 법

1. ChatGPT에서 **한 메시지에 그림 한 장**을 요청합니다.
2. 아래의 **공통 화풍** 문단을 먼저 붙이고, 그다음에 묶음의 **형식** 문단과 그림마다 적힌 **내용**을 붙입니다.
   - 대화 하나에서 같은 묶음을 이어서 만들면 화풍이 더 잘 맞습니다.
   - 대화 처음에 공통 화풍과 형식을 한 번 보내고 "앞으로 이 화풍으로"라고 한 뒤, 내용만 보내도 됩니다.
3. 크기를 꼭 지정합니다. 세로는 1024×1536, 가로는 1536×1024, 정사각형은 1024×1024입니다.
4. 마음에 들지 않으면 같은 대화에서 다시 생성합니다. **글자가 들어간 그림은 다시 만듭니다.** 글자는 코드가 얹습니다.
5. 내려받은 PNG의 파일 이름을 표의 **파일명**으로 바꿉니다.
6. 저장소에 올립니다:
   - GitHub 저장소 화면에서 `third-age/art-src/` 폴더로 이동합니다.
   - Add file → Upload files를 고릅니다.
   - 끌어다 놓고 Commit을 누릅니다.
   - 바로가기: https://github.com/hwj1081/hwj1081.github.io/upload/main/third-age/art-src
7. 저에게 "묶음 A 올렸어"라고 말씀해 주시면 됩니다. 그러면 제가 다음을 합니다:
   - WebP로 줄여 `third-age/art/`에 넣고 원본은 지웁니다.
   - 화면에 붙입니다.

일부만 올려도 됩니다. 없는 그림 자리에는 임시 그림이 나옵니다.

## 공통 화풍 (모든 그림에 맨 앞에 붙이기)

```
Style: classical oil painting in the tradition of 19th-century romantic landscape and fantasy book-cover painters — visible brushstrokes, rich glazes, warm golden light against deep shadow, muted earthy palette with jewel-tone accents, painterly not photographic. Tolkien's Middle-earth, Third Age. Original designs — do not imitate any film or game, no likeness of any real actor. Absolutely no text, letters, captions, signatures, borders or frames in the image.
```

---

## 묶음 A — 표지·지도·문장 (11장, M1)

| 파일명 | 크기 | 내용 |
|---|---|---|
| `title.png` | 1024×1536 | A lone tall rider on a hill at dusk overlooking a vast plain; far away a white stone city on a mountain spur glows in sunset, while to the east a dark mountain range lies under a red-black stormcloud. Empty sky in the upper third for a title. |
| `map.png` | 1536×1024 | A painted bird's-eye fantasy map of north-western Middle-earth as an oil painting on aged canvas, seen from high above, no labels: Misty Mountains running north-south in the centre-left, Grey Havens and the Shire in the far west, a great forest (Mirkwood) in the north-east, the lonely mountain Erebor in the north-east corner, golden plains of Rohan in the centre, the White Mountains running east-west below them, the great river Anduin flowing south through the middle, dark volcanic Mordor ringed by mountains in the east with one glowing volcano, deserts of Harad in the south, the sea Belegaer along the west coast. Muted, readable regions, soft edges, no compass, no text. |

**문장(紋章) 형식.** 각 문장의 내용 앞에 붙입니다.
```
Format: 1024x1024 square. A single heraldic emblem painted on a weathered cloth banner filling the frame, centred, plain dark background around it, no text.
```

| 파일명 | 내용 |
|---|---|
| `emblem-gondor.png` | White tree with seven stars and a crown on a black field. |
| `emblem-rohan.png` | White running horse on a green field. |
| `emblem-elves.png` | Silver eight-pointed star over a stylised mallorn leaf on deep blue. |
| `emblem-dwarves.png` | Gold hammer and anvil beneath a mountain peak with a crown, on dark red. |
| `emblem-mordor.png` | Red lidless eye on a black field. |
| `emblem-isengard.png` | White open hand on a black field. |
| `emblem-harad.png` | Black serpent coiled on a scarlet field. |
| `emblem-rhun.png` | Golden sun-wheel with spikes on a dark purple field. |
| `emblem-lord.png` | Blank heraldic shield of plain unpainted oak with iron rim, on a neutral grey cloth (for the player's new house). |

---

## 묶음 B — 도시 25장 (M2)

**형식.** 각 도시의 내용 앞에 붙입니다.
```
Format: 1536x1024 landscape. A sweeping establishing view of a place, painted like a grand landscape painting, the settlement occupying the middle distance, sky and land around it. Keep the bottom third calmer (ground, water or fields) so interface panels can sit over it.
```

| 파일명 | 지역 | 내용 |
|---|---|---|
| `city-minas-tirith.png` | 미나스 티리스 | A seven-tiered white stone city built into the side of a mountain, a tall white tower at the top, the Pelennor fields below at morning. |
| `city-osgiliath.png` | 오스길리아스 | Ruined grey city spanning a wide river, broken bridge and domes, smoke drifting, overcast. |
| `city-dol-amroth.png` | 돌 암로스 | A seaside castle on a cliff promontory with blue-and-silver pennants, swans on the bay, bright coastal light. |
| `city-pelargir.png` | 펠라르기르 | A river port city with stone quays, many ships and masts, wide delta at golden hour. |
| `city-edoras.png` | 에도라스 | A golden-roofed wooden hall on a green hill inside a palisade, snowy mountains behind, wind over grass. |
| `city-helms-deep.png` | 헬름협곡 | A stone fortress and long curtain wall closing a deep mountain gorge, grey rain clouds. |
| `city-aldburg.png` | 알드부르그 | A small fortified horse-lords' town of timber halls among rolling hills and horse pastures. |
| `city-rivendell.png` | 깊은골 | Elegant elven houses with slender arches in a hidden forested valley full of waterfalls, autumn light. |
| `city-lothlorien.png` | 로슬로리엔 | Giant silver-barked trees with golden leaves, platforms and soft lantern light high in the branches. |
| `city-woodland-realm.png` | 어둠숲 엘프 왕궁 | Great carved stone gates in a hillside at the edge of a dark ancient forest, a river and bridge before them. |
| `city-grey-havens.png` | 회색항구 | A quiet elven harbour in a gulf at sunset, white ships with swan prows, pale towers. |
| `city-erebor.png` | 에레보르 | A lone great mountain with an enormous carved gate and statues, a river flowing out, dwarven banners. |
| `city-dale.png` | 데일 | A bustling town of stone and colourful roofs on a river at the foot of the lonely mountain. |
| `city-carrock.png` | 카르록 | A wooden longhouse and bee-hives in meadows beside a great rock in a river, forest edge. |
| `city-bree.png` | 브리 | A village of stone and timber houses on a hill with a large inn and a hedge-and-dike boundary, rainy evening, warm windows. |
| `city-hobbiton.png` | 호빗골 | Round green doors in grassy hillsides, gardens, a mill and pond, soft summer afternoon. |
| `city-barad-dur.png` | 바랏두르 | A colossal black iron tower with jagged spires under a burning sky, ash plain around it. |
| `city-minas-morgul.png` | 미나스 모르굴 | A pale ghostly tower city glowing sickly green in a dark valley, a bridge over a foul stream. |
| `city-morannon.png` | 검은 문 | Two black towers and an enormous iron gate closing a pass between ash mountains, smoke. |
| `city-dol-guldur.png` | 돌 굴두르 | A ruined dark fortress on a hill in a twisted gloomy forest, mist and dead trees. |
| `city-orthanc.png` | 오르상크 | A single black stone tower inside a stone ring, the plain around it torn with pits and furnace smoke. |
| `city-dunland.png` | 듄랜드 고원 | Wild highland hill-forts of earth and timber among heather moors, grey sky. |
| `city-umbar.png` | 움바르 | A sun-baked southern harbour fortress with black-sailed corsair ships, dark red rocks. |
| `city-near-harad.png` | 근하라드 | A desert oasis town of ochre walls and tents, palms, great war-beasts resting, heat haze. |
| `city-rhun.png` | 룬 진영 | A vast steppe camp of painted wagons and tents beside an inland sea, horse herds, dawn. |

---

## 묶음 C — 장수 64장 (M3)

**형식.** 각 장수의 내용 앞에 붙입니다.
```
Format: 1024x1536 portrait. A heroic half-length portrait of one character for a collectible card, three-quarter view, face clearly lit, dramatic background suggesting their homeland, empty space at the top 10% and bottom 25% of the image (background only) for card overlays. Original character design.
```

| 파일명 | 장수 | 내용 |
|---|---|---|
| **곤도르** |||
| `o-denethor.png` | 데네소르 | Stern grey-haired steward of Gondor in black and silver robes, holding a white rod, cold proud eyes, candlelit stone hall. |
| `o-boromir.png` | 보로미르 | Strong dark-haired warrior of Gondor in leather and mail, round shield, a great horn at his belt. |
| `o-faramir.png` | 파라미르 | Thoughtful dark-haired ranger-captain of Gondor in green and brown, longbow, forest of Ithilien. |
| `o-imrahil.png` | 임라힐 | Noble prince with elven grace, blue-silver armour with a swan-ship emblem, sea behind him. |
| `o-beregond.png` | 베레곤드 | Loyal tower guard of Gondor in black livery with silver tree, tall helm with gull wings. |
| `o-hirluin.png` | 힐루인 | Fair-haired lord of green hills leading men in green, bright spear. |
| `o-angbor.png` | 앙보르 | Fearless greybeard lord with a heavy axe, southern coastal town behind him. |
| **로한** |||
| `o-theoden.png` | 세오덴 | Aged king of horse-lords with a long white braid and golden circlet, green cloak, sword raised, golden hall. |
| `o-eomer.png` | 에오메르 | Fierce young horse-lord in mail with a white horsetail crest helm, long spear. |
| `o-eowyn.png` | 에오윈 | Golden-haired shieldmaiden of the horse-lords in white and mail, sword and round shield, wind-blown. |
| `o-theodred.png` | 세오드레드 | Proud prince of the horse-lords at a river ford, green cloak, spear and shield. |
| `o-erkenbrand.png` | 에르켄브란드 | Grizzled lord of the westfold before a stone fortress, red shield with a horse. |
| `o-gamling.png` | 감링 | Old weathered warrior holding a great war-horn on a fortress wall. |
| `o-grimbold.png` | 그림볼드 | Broad battle-scarred horseman captain with a heavy axe. |
| `o-elfhelm.png` | 엘프헬름 | Quiet veteran rider marshal in leather, leading a column of riders through grassland. |
| **엘프** |||
| `o-elrond.png` | 엘론드 | Ageless elven lord with dark hair and silver circlet, deep wise eyes, rich robes, waterfalls behind. |
| `o-galadriel.png` | 갈라드리엘 | Radiant elven lady with long golden-silver hair, white gown, soft light around her, golden trees. |
| `o-celeborn.png` | 켈레보른 | Silver-haired elven lord in grey and silver, calm and ancient, golden forest. |
| `o-glorfindel.png` | 글로르핀델 | Shining golden-haired elf-lord on a white horse, light gleaming from him. |
| `o-legolas.png` | 레골라스 | Agile blond elf archer of the woodland realm in green and brown, longbow drawn, forest. |
| `o-haldir.png` | 할디르 | Elven border guard in grey cloak on a tree platform, bow ready. |
| `o-elladan.png` | 엘라단과 엘로히르 | Twin dark-haired elf warriors in grey mail, side by side, northern moors. |
| `o-thranduil.png` | 스란두일 | Haughty elven-king with silver hair and a crown of autumn leaves and berries, carved throne. |
| **북부(난쟁이·데일)** |||
| `o-dain.png` | 다인 2세 | Very old but mighty dwarf-king with a forked iron-grey beard and a red mattock, mountain hall. |
| `o-gimli.png` | 김리 | Stout red-bearded dwarf warrior in mail with a double-bladed axe, fierce grin. |
| `o-gloin.png` | 글로인 | Elderly dwarf with a white forked beard in rich furs, gold chain, holding a pouch of gems. |
| `o-dwalin.png` | 드왈린 | Grim bald dwarf veteran with tattoos and twin axes. |
| `o-thorin3.png` | 소린 3세 돌투구 | Young dwarf heir in a heavy stone-grey helm, determined, forge glow. |
| `o-brand.png` | 브란드 | Mannish king of a river town in fur-trimmed blue, a black arrow emblem on his shield. |
| `o-bard2.png` | 바르드 2세 | Young archer prince with a yew bow on a town wall over a lake. |
| `o-grimbeorn.png` | 그림베오른 | Huge bearded woodsman chieftain in furs, shoulders like a bear, honey-colored meadows. |
| **모르도르** |||
| `o-sauron.png` | 사우론 | Not a man — a towering dark armoured silhouette with a spiked crown and a single burning eye of fire above, embers and darkness. |
| `o-witch-king.png` | 마술사왕 | A crowned faceless wraith in black robes and dark spiked armour, invisible face, pale green glow, flaming sword. |
| `o-khamul.png` | 카물 | A hooded wraith in black with an eastern-styled curved blade, darkness where the face should be, mirkwood ruins. |
| `o-mouth.png` | 사우론의 입 | A tall gaunt herald on a black horse, helmet covering eyes, huge grinning mouth, black banners. |
| `o-gothmog.png` | 고스모그 | Brutal armoured lieutenant of Morgul in black iron with a heavy mace, burning city behind. |
| `o-gorbag.png` | 고르바그 | Sly orc captain of a tower garrison, crude armour, snarling, torchlit stair. |
| `o-shagrat.png` | 샤그랏 | Large hulking orc chieftain with a scarred face and a jagged blade, tower gate. |
| `o-grishnakh.png` | 그리슈나크 | Long-armed crooked orc tracker with sharp yellow eyes, sniffing, grey wastes. |
| **아이센가드** |||
| `o-saruman.png` | 사루만 | Tall wizard with a long white beard and many-coloured shimmering robes, black staff, tower chamber, a glowing dark orb. |
| `o-grima.png` | 그리마 | Pale hunched counsellor in black with lank dark hair and heavy-lidded eyes, whispering, candle. |
| `o-ugluk.png` | 우글루크 | Large swarthy armoured war-orc with a white hand on his helm, broad blade, open plain. |
| `o-mauhur.png` | 마우후르 | Grim orc raider chief in dark forest edge, fur and iron. |
| `o-dunland-chief.png` | 듄랜드 족장 브로가(창작) | Wild dark-haired hill-chieftain with braids and woad paint, round wooden shield, moorland. |
| `o-sharku.png` | 샤르쿠(창작) | Old cunning orc wolf-rider captain on a great warg, night. |
| **하라드** |||
| `o-harad-king.png` | 하라드 왕 수라드(창작) | Proud southern king in scarlet and gold, gold-ringed, war-beast howdah behind him, desert. |
| `o-umbar-captain.png` | 움바르 선장 안카르(창작) | Corsair captain in dark leather and red sash, curved sword, black-sailed ship behind. |
| `o-mumak-rider.png` | 무마크 조련사 타르크(창작) | Southern war-beast driver with painted face and spear atop a giant beast. |
| `o-serpent-priest.png` | 뱀 사제 쿠잠(창작) | Mysterious southern priest in dark robes with a serpent staff, desert temple. |
| `o-harad-archer.png` | 하라드 궁수장 자미라(창작) | Southern woman archer captain in scarlet veil and lamellar armour, dunes. |
| **동부(룬)** |||
| `o-rhun-khan.png` | 룬의 대족장 보르가스트(창작) | Easterling warlord in gilded scale armour and a masked helm, steppe camp. |
| `o-easterling-axe.png` | 도끼전사 울판(창작) | Easterling axe-champion in dark plate with a crescent axe. |
| `o-wainrider.png` | 전차군 장수 카르덴(창작) | Easterling chariot commander on a war-wagon, banners of a sun-wheel. |
| `o-balchoth.png` | 발코스 무당 이레트(창작) | Eastern shaman woman with bone ornaments and smoke, inland sea at dusk. |
| `o-variag.png` | 바리아그 기병 오스토(창작) | Fierce Variag horseman of Khand with a long lance and red-plumed helm. |
| **방랑자(재야)** |||
| `o-gandalf.png` | 간달프 | Old wizard with a long grey beard, pointed grey hat and grey robes, staff, kind but fierce eyes. |
| `o-aragorn.png` | 아라고른 | Weathered dark-haired ranger of the north in a travel-stained cloak, broken-hilted sword, wilderness. |
| `o-frodo.png` | 프로도 | Young hobbit with dark curly hair in a grey elven cloak, a gold ring on a chain at his neck, worried eyes. |
| `o-sam.png` | 샘 | Sturdy sandy-haired hobbit gardener with pots and pack, loyal and brave. |
| `o-merry.png` | 메리 | Cheerful hobbit in a horse-lords' small mail shirt with a short sword. |
| `o-pippin.png` | 피핀 | Young hobbit in black and silver tower-guard livery, curious and bright. |
| `o-halbarad.png` | 할바라드 | Grim ranger of the north bearing a furled dark banner, grey company behind. |
| `o-radagast.png` | 라다가스트 | Earthy brown-robed wizard with birds on his shoulders and hat, forest. |
| `o-treebeard.png` | 나무수염 | A giant ancient tree-shepherd with bark skin, moss beard and deep brown eyes, primeval forest. |

> 원작 인물이 이미지 생성 정책에 걸려 거절되면 이렇게 하면 됩니다:
> - 이름은 빼고 내용 문단만 보냅니다(내용에는 원래 이름이 없습니다).
> - 그래도 거절되면 "original fantasy character"를 덧붙입니다.

---

## 묶음 D — 전장 8장 (M4)

**형식.** 각 전장의 내용 앞에 붙입니다.
```
Format: 1024x1536 portrait. An empty battlefield backdrop with no people, dramatic sky, the middle band of the image open and uncluttered for battle cards to overlay.
```

| 파일명 | 지형 | 내용 |
|---|---|---|
| `bf-plains.png` | 평원 | Rolling grassland under sweeping clouds, distant hills. |
| `bf-forest.png` | 숲 | A clearing among ancient dark trees, shafts of light. |
| `bf-mountain.png` | 산악 | A rocky mountain pass with snow and scree. |
| `bf-siege.png` | 공성 | Before a towering stone wall and gate, smoke and siege ladders. |
| `bf-river.png` | 강·여울 | A wide shallow ford of a river with stones and reeds. |
| `bf-ruins.png` | 늪·폐허 | Misty marshland with broken stone ruins. |
| `bf-ashland.png` | 화산 황무지 | Black ash plain with lava cracks under a red sky. |
| `bf-desert.png` | 사막 | Burning dunes and red rock under harsh sun. |

---

## 묶음 E — 사건 16장 (M6)

**형식.** 각 사건의 내용 앞에 붙입니다.
```
Format: 1536x1024 landscape. A dramatic narrative illustration of a single story moment, like a painted book plate, clear focal point, the bottom quarter darker for text overlay.
```

| 파일명 | 사건 | 내용 |
|---|---|---|
| `ev-council.png` | 깊은골 회의 | Elves, men, dwarves, a wizard and hobbits seated in a circle on an open terrace in an elven valley, a small gold ring on a stone pedestal in the centre. |
| `ev-balrog.png` | 모리아의 그림자 | A wizard with a staff standing on a narrow stone bridge facing a colossal shadow-and-flame demon in a vast dark hall. |
| `ev-orthanc.png` | 오르상크의 배신 | A grey wizard trapped on the windswept top of a black tower at night, a great eagle approaching. |
| `ev-helms-deep.png` | 헬름협곡 전투 | A night siege of a fortress wall in pouring rain, torches, a blast of fire breaching the wall. |
| `ev-ents.png` | 엔트의 행진 | Giant tree-shepherds striding through a forest toward a smoking tower at dusk. |
| `ev-theoden.png` | 왕의 해방 | An old king rising from his throne in a golden hall as light floods in, a pale counsellor cowering. |
| `ev-beacons.png` | 봉화 | A chain of signal fires blazing on snowy mountain peaks at twilight. |
| `ev-osgiliath.png` | 오스길리아스 함락 | Dark armies crossing a ruined river city under black clouds, defenders retreating. |
| `ev-pelennor.png` | 펠렌노르 평원 | Thousands of horsemen charging at dawn down a slope toward a besieged white city. |
| `ev-dead.png` | 사자의 길 | A hooded ranger leading pale ghostly warriors out of a mountain tunnel. |
| `ev-corsairs.png` | 해적선 | Black-sailed ships burning on a great river, green-white ghostly host swarming aboard. |
| `ev-black-gate.png` | 검은 문 앞에서 | A small army of the west standing before an enormous black gate, banners of a white tree against a dark sky. |
| `ev-shire-riders.png` | 샤이어의 검은 기사 | A black-cloaked rider on a black horse on a quiet country lane at night, hobbits hiding beneath tree roots. |
| `ev-cirith-ungol.png` | 키리스 웅골 | A narrow dark mountain stair and tunnel, a faint star-glass light held up against the dark. |
| `ev-mount-doom.png` | 운명의 산 | Two small hobbits climbing the slope of an erupting volcano, rivers of fire, a great eye in the sky. |
| `ev-havens.png` | 회색항구의 출항 | A white elven ship departing into a golden sunset over the western sea. |

---

### 진행 체크

- [ ] 묶음 A (11)
- [ ] 묶음 B (25)
- [ ] 묶음 C (64)
- [ ] 묶음 D (8)
- [ ] 묶음 E (16)
