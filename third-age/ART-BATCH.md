# 그림 주문서 — ChatGPT에 통째로 붙여 넣기

`tools/art_batch.py`가 `ART.md`에서 만든 파일입니다. 남은 그림 **176장**을 10장씩 묶었습니다.

## 쓰는 법

1. ChatGPT 프로젝트 지침은 `ART.md` 0장의 것을 씁니다(화풍이 들어 있음).
2. 프로젝트 안에서 새 대화를 열고, 아래 상자 하나를 **통째로** 복사해 붙여 넣습니다.
3. ChatGPT가 한 장씩 이어서 그립니다. 멈추면 **"계속"**만 보내면 됩니다.
   (ChatGPT는 한 답변에 그릴 수 있는 장수와 시간당 장수에 제한이 있어, 몇 장마다 멈추는 것은 정상입니다.)
4. 상자 하나가 끝나면 그림을 모두 내려받아 저장소 `third-age/art-src`에 올립니다. 파일명은 ChatGPT가 그림 위에 적어 준 이름으로 바꿔 주세요.
   이름을 바꾸기 번거로우면 순서대로 올리고 "묶음 ○ 순서대로"라고 알려 주세요.
5. 대화가 길어지면 그림이 흐려지거나 지시를 잊으니, 상자마다 **새 대화**를 여는 것이 좋습니다.

## 묶음 A — 표지·지도·문장 (14장)

### A-1 (title ~ emblem-mordor)

```
아래 목록의 그림을 1번부터 끝까지 차례로 그려줘.
- 한 장 그릴 때마다 바로 위에 파일명만 한 줄 적어.
- 중간에 확인하거나 묻지 말고, 한 장이 끝나면 곧바로 다음 번호를 그려.
- 각 줄의 Format(크기·구도)을 지켜. 그림 안에 글자는 넣지 마.
- 멈추게 되면 내가 "계속"이라고만 보낼 테니 멈춘 다음 번호부터 이어서 그려.

[1번부터] Format: 1024x1536 portrait. Keep the upper third mostly sky for a title.

1. title.png — A lone tall rider on a hill at dusk overlooking a vast plain; far away a white stone city on a mountain spur glows in sunset, while to the east a dark mountain range lies under a red-black stormcloud.

[2번부터] Format: 1536x1024 landscape. A painted bird's-eye map, no labels, no compass, no border.

2. map.png — North-western Middle-earth as an oil painting on aged canvas, seen from high above: the Misty Mountains running north-south left of centre, the Grey Havens and green Shire in the far west, a great dark forest (Mirkwood) in the north-east with a lonely mountain and iron hills beyond it, golden plains of Rohan in the centre, the White Mountains running east-west below them, the great river Anduin flowing south through the middle into a delta, volcanic Mordor ringed by mountains in the east with one glowing volcano, an inland sea in the far east, deserts of Harad and a southern harbour in the south, the sea along the west coast. Muted, readable regions, soft edges.

[3번부터] Format: 1024x1024 square. A single heraldic emblem painted on a weathered cloth banner filling the frame, centred, plain dark background around it.

3. emblem-gondor.png — White tree with seven stars and a crown on a black field.
4. emblem-rohan.png — White running horse on a green field.
5. emblem-rivendell.png — Silver eight-pointed star above a flowing waterfall motif on deep blue.
6. emblem-lorien.png — Golden mallorn leaf on a silver-grey field.
7. emblem-mirkwood.png — Crown of autumn leaves and berries on a deep forest-green field.
8. emblem-erebor.png — Gold hammer and anvil beneath a mountain peak with a crown, on dark red.
9. emblem-dale.png — Black arrow crossing a bell, on a sky-blue field.
10. emblem-mordor.png — Red lidless eye on a black field.
```

### A-2 (emblem-isengard ~ emblem-lord)

```
아래 목록의 그림을 1번부터 끝까지 차례로 그려줘.
- 한 장 그릴 때마다 바로 위에 파일명만 한 줄 적어.
- 중간에 확인하거나 묻지 말고, 한 장이 끝나면 곧바로 다음 번호를 그려.
- 각 줄의 Format(크기·구도)을 지켜. 그림 안에 글자는 넣지 마.
- 멈추게 되면 내가 "계속"이라고만 보낼 테니 멈춘 다음 번호부터 이어서 그려.

[1번부터] Format: 1024x1024 square. A single heraldic emblem painted on a weathered cloth banner filling the frame, centred, plain dark background around it.

1. emblem-isengard.png — White open hand on a black field.
2. emblem-harad.png — Black serpent coiled on a scarlet field.
3. emblem-rhun.png — Golden spiked sun-wheel on a dark purple field.
4. emblem-lord.png — Blank heraldic shield of plain unpainted oak with an iron rim, on neutral grey cloth.
```

## 묶음 B — 도시 (33장)

### B-1 (city-minas-tirith ~ city-rivendell)

```
아래 목록의 그림을 1번부터 끝까지 차례로 그려줘.
- 한 장 그릴 때마다 바로 위에 파일명만 한 줄 적어.
- 중간에 확인하거나 묻지 말고, 한 장이 끝나면 곧바로 다음 번호를 그려.
- 각 줄의 Format(크기·구도)을 지켜. 그림 안에 글자는 넣지 마.
- 멈추게 되면 내가 "계속"이라고만 보낼 테니 멈춘 다음 번호부터 이어서 그려.

[1번부터] Format: 1536x1024 landscape. A sweeping establishing view of a place like a grand landscape painting, the settlement in the middle distance. Keep the bottom third calm (ground, water or fields) so interface panels can sit over it.

1. city-minas-tirith.png — A seven-tiered white stone city built into a mountainside, a tall white tower at the top, green fields below at morning.
2. city-osgiliath.png — Ruined grey city spanning a wide river, broken bridge and domes, smoke drifting, overcast.
3. city-dol-amroth.png — A seaside castle on a cliff promontory with blue-and-silver pennants, swans on the bay, bright coastal light.
4. city-pelargir.png — A river port city with stone quays and many ships' masts on a wide delta at golden hour.
5. city-henneth-annun.png — A hidden cave behind a sunset-lit waterfall in a green wooded land of herbs and ruins.
6. city-edoras.png — A golden-roofed wooden hall on a green hill inside a palisade, snowy mountains behind, wind over grass.
7. city-helms-deep.png — A stone fortress and long curtain wall closing a deep mountain gorge, grey rain clouds.
8. city-aldburg.png — A small fortified town of timber halls among rolling hills and horse pastures.
9. city-dunharrow.png — A high mountain refuge on a meadow reached by a winding switchback road, standing stones, cliffs above.
10. city-rivendell.png — Elegant elven houses with slender arches in a hidden forested valley full of waterfalls, autumn light.
```

### B-2 (city-fornost ~ city-barad-dur)

```
아래 목록의 그림을 1번부터 끝까지 차례로 그려줘.
- 한 장 그릴 때마다 바로 위에 파일명만 한 줄 적어.
- 중간에 확인하거나 묻지 말고, 한 장이 끝나면 곧바로 다음 번호를 그려.
- 각 줄의 Format(크기·구도)을 지켜. 그림 안에 글자는 넣지 마.
- 멈추게 되면 내가 "계속"이라고만 보낼 테니 멈춘 다음 번호부터 이어서 그려.

[1번부터] Format: 1536x1024 landscape. A sweeping establishing view of a place like a grand landscape painting, the settlement in the middle distance. Keep the bottom third calm (ground, water or fields) so interface panels can sit over it.

1. city-fornost.png — Grass-grown ruins of an ancient northern royal city on hills, a few rangers' camp-fires among the stones, dusk.
2. city-lothlorien.png — Giant silver-barked trees with golden leaves, platforms and soft lantern light high in the branches.
3. city-woodland-realm.png — Great carved stone gates in a hillside at the edge of a dark ancient forest, a river and bridge before them.
4. city-rhosgobel.png — A small mossy wooden cottage among enormous old trees at the forest's edge, birds and deer, misty morning.
5. city-erebor.png — A lone great mountain with an enormous carved gate and statues, a river flowing out, dwarven banners.
6. city-iron-hills.png — Rugged dark iron-coloured hills with dwarven mine entrances, forges glowing, smoke from chimneys cut in rock.
7. city-dale.png — A bustling town of stone and colourful roofs on a river at the foot of a lonely mountain.
8. city-esgaroth.png — A wooden town built on stilts out on a long lake, bridges and boats, mountain on the horizon.
9. city-carrock.png — A wooden longhouse and beehives in meadows beside a great rock in a river, forest edge.
10. city-barad-dur.png — A colossal black iron tower with jagged spires under a burning sky, ash plain around it.
```

### B-3 (city-minas-morgul ~ city-khand)

```
아래 목록의 그림을 1번부터 끝까지 차례로 그려줘.
- 한 장 그릴 때마다 바로 위에 파일명만 한 줄 적어.
- 중간에 확인하거나 묻지 말고, 한 장이 끝나면 곧바로 다음 번호를 그려.
- 각 줄의 Format(크기·구도)을 지켜. 그림 안에 글자는 넣지 마.
- 멈추게 되면 내가 "계속"이라고만 보낼 테니 멈춘 다음 번호부터 이어서 그려.

[1번부터] Format: 1536x1024 landscape. A sweeping establishing view of a place like a grand landscape painting, the settlement in the middle distance. Keep the bottom third calm (ground, water or fields) so interface panels can sit over it.

1. city-minas-morgul.png — A pale ghostly tower city glowing sickly green in a dark valley, a bridge over a foul stream.
2. city-morannon.png — Two black towers and an enormous iron gate closing a pass between ash mountains, smoke.
3. city-dol-guldur.png — A ruined dark fortress on a hill in a twisted gloomy forest, mist and dead trees.
4. city-cirith-ungol.png — A jagged black watchtower clinging to a mountain pass above a dark valley, faint red light in its windows.
5. city-orthanc.png — A single black stone tower inside a stone ring, the plain around it torn with pits and furnace smoke.
6. city-dunland.png — Wild highland hill-forts of earth and timber among heather moors, grey sky.
7. city-umbar.png — A sun-baked southern harbour fortress with black-sailed ships, dark red rocks.
8. city-near-harad.png — A desert oasis town of ochre walls and tents, palms, great war-beasts resting, heat haze.
9. city-rhun.png — A vast steppe camp of painted wagons and tents beside an inland sea, horse herds, dawn.
10. city-khand.png — A harsh fortress-town of red stone among badlands, banners with red plumes, dust storm on the horizon.
```

### B-4 (city-bree ~ city-grey-havens)

```
아래 목록의 그림을 1번부터 끝까지 차례로 그려줘.
- 한 장 그릴 때마다 바로 위에 파일명만 한 줄 적어.
- 중간에 확인하거나 묻지 말고, 한 장이 끝나면 곧바로 다음 번호를 그려.
- 각 줄의 Format(크기·구도)을 지켜. 그림 안에 글자는 넣지 마.
- 멈추게 되면 내가 "계속"이라고만 보낼 테니 멈춘 다음 번호부터 이어서 그려.

[1번부터] Format: 1536x1024 landscape. A sweeping establishing view of a place like a grand landscape painting, the settlement in the middle distance. Keep the bottom third calm (ground, water or fields) so interface panels can sit over it.

1. city-bree.png — A village of stone and timber houses on a hill with a large inn and a hedge boundary, rainy evening, warm windows.
2. city-hobbiton.png — Round green doors in grassy hillsides, gardens, a mill and pond, soft summer afternoon.
3. city-grey-havens.png — A quiet elven harbour in a gulf at sunset, white ships with swan prows, pale towers.
```

## 묶음 C — 장수 (73장)

### C-1 (o-denethor ~ o-eowyn)

```
아래 목록의 그림을 1번부터 끝까지 차례로 그려줘.
- 한 장 그릴 때마다 바로 위에 파일명만 한 줄 적어.
- 중간에 확인하거나 묻지 말고, 한 장이 끝나면 곧바로 다음 번호를 그려.
- 각 줄의 Format(크기·구도)을 지켜. 그림 안에 글자는 넣지 마.
- 멈추게 되면 내가 "계속"이라고만 보낼 테니 멈춘 다음 번호부터 이어서 그려.

[1번부터] Format: 1024x1536 portrait. A heroic half-length portrait of one character for a collectible card, three-quarter view, face clearly lit, background suggesting their homeland. Keep the top 10% and bottom 25% of the image as background only (no head or hands there) for card overlays.

1. o-denethor.png — Stern grey-haired steward of Gondor in black and silver robes, holding a white rod, cold proud eyes, candlelit stone hall.
2. o-boromir.png — Strong dark-haired warrior of Gondor in leather and mail, round shield, a great horn at his belt.
3. o-faramir.png — Thoughtful dark-haired ranger-captain in green and brown, longbow, sunlit woodland.
4. o-imrahil.png — Noble prince with elven grace, blue-silver armour with a swan-ship emblem, sea behind him.
5. o-beregond.png — Loyal tower guard in black livery with a silver tree, tall helm with gull wings.
6. o-hirluin.png — Fair-haired lord of green hills leading men in green, bright spear.
7. o-angbor.png — Fearless greybeard lord with a heavy axe, southern coastal town behind him.
8. o-theoden.png — Aged king of horse-lords with a long white braid and golden circlet, green cloak, golden hall.
9. o-eomer.png — Fierce young horse-lord in mail with a white horsetail crest helm, long spear.
10. o-eowyn.png — Golden-haired noblewoman of the horse-lords in a white gown with a sword held low, wind-blown, hall doorway.
```

### C-2 (o-theodred ~ o-halbarad)

```
아래 목록의 그림을 1번부터 끝까지 차례로 그려줘.
- 한 장 그릴 때마다 바로 위에 파일명만 한 줄 적어.
- 중간에 확인하거나 묻지 말고, 한 장이 끝나면 곧바로 다음 번호를 그려.
- 각 줄의 Format(크기·구도)을 지켜. 그림 안에 글자는 넣지 마.
- 멈추게 되면 내가 "계속"이라고만 보낼 테니 멈춘 다음 번호부터 이어서 그려.

[1번부터] Format: 1024x1536 portrait. A heroic half-length portrait of one character for a collectible card, three-quarter view, face clearly lit, background suggesting their homeland. Keep the top 10% and bottom 25% of the image as background only (no head or hands there) for card overlays.

1. o-theodred.png — Proud prince of the horse-lords at a river ford, green cloak, spear and shield.
2. o-erkenbrand.png — Grizzled lord before a stone fortress, red shield with a white horse.
3. o-gamling.png — Old weathered warrior holding a great war-horn on a fortress wall.
4. o-grimbold.png — Broad battle-scarred horseman captain with a heavy axe.
5. o-elfhelm.png — Quiet veteran rider marshal in leather, column of riders in grassland behind.
6. o-elrond.png — Ageless elven lord with dark hair and silver circlet, deep wise eyes, rich robes, waterfalls behind.
7. o-glorfindel.png — Shining golden-haired elf-lord beside a white horse, light gleaming from him.
8. o-elladan.png — Twin dark-haired elf warriors in grey mail, side by side, northern moors.
9. o-erestor.png — Scholarly dark-haired elf counsellor in deep blue robes holding a book, library with tall windows.
10. o-halbarad.png — Grim ranger of the north bearing a furled dark banner, grey company behind.
```

### C-3 (o-galadriel ~ o-gloin)

```
아래 목록의 그림을 1번부터 끝까지 차례로 그려줘.
- 한 장 그릴 때마다 바로 위에 파일명만 한 줄 적어.
- 중간에 확인하거나 묻지 말고, 한 장이 끝나면 곧바로 다음 번호를 그려.
- 각 줄의 Format(크기·구도)을 지켜. 그림 안에 글자는 넣지 마.
- 멈추게 되면 내가 "계속"이라고만 보낼 테니 멈춘 다음 번호부터 이어서 그려.

[1번부터] Format: 1024x1536 portrait. A heroic half-length portrait of one character for a collectible card, three-quarter view, face clearly lit, background suggesting their homeland. Keep the top 10% and bottom 25% of the image as background only (no head or hands there) for card overlays.

1. o-galadriel.png — Radiant elven lady with long golden-silver hair, white gown, soft light around her, golden trees.
2. o-celeborn.png — Silver-haired elven lord in grey and silver, calm and ancient, golden forest.
3. o-haldir.png — Elven border guard in a grey cloak on a tree platform, bow ready.
4. o-rumil.png — Young elven sentinel with a long knife and grey hood among golden leaves.
5. o-thranduil.png — Haughty elven-king with silver hair and a crown of autumn leaves and berries, carved wooden throne.
6. o-legolas.png — Agile blond elf archer in green and brown, longbow drawn, forest.
7. o-feren.png — Stern dark-haired wood-elf captain with twin knives and a leaf-shaped shield, dark forest.
8. o-dain.png — Very old but mighty dwarf-king with a forked iron-grey beard and a red mattock, mountain hall.
9. o-gimli.png — Stout red-bearded dwarf warrior in mail with a double-bladed axe, fierce grin.
10. o-gloin.png — Elderly dwarf with a white forked beard in rich furs, gold chain, holding a pouch of gems.
```

### C-4 (o-dwalin ~ o-mouth)

```
아래 목록의 그림을 1번부터 끝까지 차례로 그려줘.
- 한 장 그릴 때마다 바로 위에 파일명만 한 줄 적어.
- 중간에 확인하거나 묻지 말고, 한 장이 끝나면 곧바로 다음 번호를 그려.
- 각 줄의 Format(크기·구도)을 지켜. 그림 안에 글자는 넣지 마.
- 멈추게 되면 내가 "계속"이라고만 보낼 테니 멈춘 다음 번호부터 이어서 그려.

[1번부터] Format: 1024x1536 portrait. A heroic half-length portrait of one character for a collectible card, three-quarter view, face clearly lit, background suggesting their homeland. Keep the top 10% and bottom 25% of the image as background only (no head or hands there) for card overlays.

1. o-dwalin.png — Grim bald dwarf veteran with tattoos and twin axes.
2. o-thorin3.png — Young dwarf heir in a heavy stone-grey helm, determined, forge glow.
3. o-brand.png — King of a river town in fur-trimmed blue, a black arrow emblem on his shield.
4. o-bard2.png — Young archer prince with a yew bow on a town wall over a lake.
5. o-grimbeorn.png — Huge bearded woodsman chieftain in furs, shoulders like a bear, meadows.
6. o-lake-master.png — Shrewd merchant-mayor in a fur collar with a ledger and gold rings, wooden lake town.
7. o-sauron.png — Not a man — a towering dark armoured silhouette with a spiked crown and a single burning eye of fire above, embers and darkness.
8. o-witch-king.png — A crowned faceless wraith in black robes and spiked armour, invisible face, pale green glow, flaming sword.
9. o-khamul.png — A hooded wraith in black with an eastern-styled curved blade, darkness where the face should be, ruined fortress.
10. o-mouth.png — A tall gaunt herald on a black horse, helmet covering the eyes, huge grinning mouth, black banners.
```

### C-5 (o-gothmog ~ o-sharku)

```
아래 목록의 그림을 1번부터 끝까지 차례로 그려줘.
- 한 장 그릴 때마다 바로 위에 파일명만 한 줄 적어.
- 중간에 확인하거나 묻지 말고, 한 장이 끝나면 곧바로 다음 번호를 그려.
- 각 줄의 Format(크기·구도)을 지켜. 그림 안에 글자는 넣지 마.
- 멈추게 되면 내가 "계속"이라고만 보낼 테니 멈춘 다음 번호부터 이어서 그려.

[1번부터] Format: 1024x1536 portrait. A heroic half-length portrait of one character for a collectible card, three-quarter view, face clearly lit, background suggesting their homeland. Keep the top 10% and bottom 25% of the image as background only (no head or hands there) for card overlays.

1. o-gothmog.png — Brutal armoured lieutenant in black iron with a heavy mace, burning city behind.
2. o-gorbag.png — Sly orc captain of a tower garrison, crude armour, snarling, torchlit stair.
3. o-shagrat.png — Hulking orc chieftain with a scarred face and a jagged blade, tower gate.
4. o-grishnakh.png — Long-armed crooked orc tracker with sharp yellow eyes, sniffing, grey wastes.
5. o-saruman.png — Tall wizard with a long white beard and shimmering many-coloured robes, black staff, tower chamber, glowing dark orb.
6. o-grima.png — Pale hunched counsellor in black with lank dark hair and heavy-lidded eyes, whispering, candle.
7. o-ugluk.png — Large swarthy armoured war-orc with a white hand on his helm, broad blade, open plain.
8. o-mauhur.png — Grim orc raider chief at a dark forest edge, fur and iron.
9. o-broga.png — Wild dark-haired hill-chieftain with braids and woad paint, round wooden shield, moorland.
10. o-sharku.png — Old cunning orc wolf-rider captain on a great warg, night.
```

### C-6 (o-surad ~ o-osto)

```
아래 목록의 그림을 1번부터 끝까지 차례로 그려줘.
- 한 장 그릴 때마다 바로 위에 파일명만 한 줄 적어.
- 중간에 확인하거나 묻지 말고, 한 장이 끝나면 곧바로 다음 번호를 그려.
- 각 줄의 Format(크기·구도)을 지켜. 그림 안에 글자는 넣지 마.
- 멈추게 되면 내가 "계속"이라고만 보낼 테니 멈춘 다음 번호부터 이어서 그려.

[1번부터] Format: 1024x1536 portrait. A heroic half-length portrait of one character for a collectible card, three-quarter view, face clearly lit, background suggesting their homeland. Keep the top 10% and bottom 25% of the image as background only (no head or hands there) for card overlays.

1. o-surad.png — Proud southern king in scarlet and gold, gold-ringed, a war-beast's howdah behind him, desert.
2. o-ankar.png — Corsair captain in dark leather and a red sash, curved sword, black-sailed ship behind.
3. o-tark.png — Southern war-beast driver with a painted face and spear atop a giant beast.
4. o-kuzam.png — Mysterious southern priest in dark robes with a serpent staff, desert temple.
5. o-zamira.png — Southern woman archer captain in a scarlet veil and lamellar armour, dunes.
6. o-borgast.png — Easterling warlord in gilded scale armour and a masked helm, steppe camp.
7. o-ulfang.png — Easterling axe-champion in dark plate with a crescent axe.
8. o-karden.png — Easterling chariot commander on a war-wagon, sun-wheel banners.
9. o-iret.png — Eastern shaman woman with bone ornaments and smoke, inland sea at dusk.
10. o-osto.png — Fierce horseman of Khand with a long lance and a red-plumed helm.
```

### C-7 (o-gandalf ~ o-gollum)

```
아래 목록의 그림을 1번부터 끝까지 차례로 그려줘.
- 한 장 그릴 때마다 바로 위에 파일명만 한 줄 적어.
- 중간에 확인하거나 묻지 말고, 한 장이 끝나면 곧바로 다음 번호를 그려.
- 각 줄의 Format(크기·구도)을 지켜. 그림 안에 글자는 넣지 마.
- 멈추게 되면 내가 "계속"이라고만 보낼 테니 멈춘 다음 번호부터 이어서 그려.

[1번부터] Format: 1024x1536 portrait. A heroic half-length portrait of one character for a collectible card, three-quarter view, face clearly lit, background suggesting their homeland. Keep the top 10% and bottom 25% of the image as background only (no head or hands there) for card overlays.

1. o-gandalf.png — Old wizard with a long grey beard, pointed grey hat and grey robes, staff, kind but fierce eyes.
2. o-aragorn.png — Weathered dark-haired ranger of the north in a travel-stained cloak, broken-hilted sword, wilderness.
3. o-frodo.png — Young hobbit with dark curly hair in a grey elven cloak, a gold ring on a chain at his neck, worried eyes.
4. o-sam.png — Sturdy sandy-haired hobbit gardener with pots and pack, loyal and brave.
5. o-merry.png — Cheerful hobbit with a short sword and travelling cloak, green hills.
6. o-pippin.png — Curious young hobbit with a pack and walking stick, bright eyes, country road.
7. o-radagast.png — Earthy brown-robed wizard with birds on his shoulders and hat, forest.
8. o-treebeard.png — A giant ancient tree-shepherd with bark skin, moss beard and deep brown eyes, primeval forest.
9. o-beorn.png — Enormous black-bearded man in rough wool with a great bear's shadow behind him, oak woods.
10. o-gollum.png — Emaciated pale creature with huge luminous eyes and few hairs, crouching on wet rocks in a dark cave.
```

### C-8 (o-lord-man ~ o-lord-dwarf)

```
아래 목록의 그림을 1번부터 끝까지 차례로 그려줘.
- 한 장 그릴 때마다 바로 위에 파일명만 한 줄 적어.
- 중간에 확인하거나 묻지 말고, 한 장이 끝나면 곧바로 다음 번호를 그려.
- 각 줄의 Format(크기·구도)을 지켜. 그림 안에 글자는 넣지 마.
- 멈추게 되면 내가 "계속"이라고만 보낼 테니 멈춘 다음 번호부터 이어서 그려.

[1번부터] Format: 1024x1536 portrait. A heroic half-length portrait of one character for a collectible card, three-quarter view, face clearly lit, background suggesting their homeland. Keep the top 10% and bottom 25% of the image as background only (no head or hands there) for card overlays.

1. o-lord-man.png — A young human lord in plain mail and a grey cloak, hand on sword hilt, blank shield, misty hills.
2. o-lord-hobbit.png — A determined hobbit in a fine waistcoat and short cloak, small sword, blank shield, green hills.
3. o-lord-dwarf.png — A dwarf lord with a braided brown beard, plain steel helm, axe, blank shield, mountain road.
```

## 묶음 D — 전장 (8장)

### D-1 (bf-plains ~ bf-desert)

```
아래 목록의 그림을 1번부터 끝까지 차례로 그려줘.
- 한 장 그릴 때마다 바로 위에 파일명만 한 줄 적어.
- 중간에 확인하거나 묻지 말고, 한 장이 끝나면 곧바로 다음 번호를 그려.
- 각 줄의 Format(크기·구도)을 지켜. 그림 안에 글자는 넣지 마.
- 멈추게 되면 내가 "계속"이라고만 보낼 테니 멈춘 다음 번호부터 이어서 그려.

[1번부터] Format: 1024x1536 portrait. An empty battlefield backdrop with no people, dramatic sky, the middle band of the image open and uncluttered for battle cards to overlay.

1. bf-plains.png — Rolling grassland under sweeping clouds, distant hills.
2. bf-forest.png — A clearing among ancient dark trees, shafts of light.
3. bf-mountain.png — A rocky mountain pass with snow and scree.
4. bf-siege.png — Before a towering stone wall and gate, smoke and siege ladders.
5. bf-river.png — A wide shallow ford of a river with stones and reeds.
6. bf-marsh.png — Misty marshland with broken stone ruins.
7. bf-ashland.png — Black ash plain with lava cracks under a red sky.
8. bf-desert.png — Burning dunes and red rock under harsh sun.
```

## 묶음 E — 사건 (20장)

### E-1 (ev-shire-riders ~ ev-dead)

```
아래 목록의 그림을 1번부터 끝까지 차례로 그려줘.
- 한 장 그릴 때마다 바로 위에 파일명만 한 줄 적어.
- 중간에 확인하거나 묻지 말고, 한 장이 끝나면 곧바로 다음 번호를 그려.
- 각 줄의 Format(크기·구도)을 지켜. 그림 안에 글자는 넣지 마.
- 멈추게 되면 내가 "계속"이라고만 보낼 테니 멈춘 다음 번호부터 이어서 그려.

[1번부터] Format: 1536x1024 landscape. A dramatic narrative illustration of a single story moment, like a painted book plate, clear focal point, the bottom quarter darker for text overlay.

1. ev-shire-riders.png — A black-cloaked rider on a black horse on a quiet country lane at night, small figures hiding beneath tree roots.
2. ev-council.png — Elves, men, dwarves, a wizard and hobbits seated in a circle on an open terrace in an elven valley, a small gold ring on a stone pedestal in the centre.
3. ev-balrog.png — A wizard with a staff on a narrow stone bridge facing a colossal shadow-and-flame demon in a vast dark hall.
4. ev-orthanc.png — A grey wizard trapped on the windswept top of a black tower at night, a great eagle approaching.
5. ev-theoden.png — An old king rising from his throne in a golden hall as light floods in, a pale counsellor cowering.
6. ev-helms-deep.png — A night siege of a fortress wall in pouring rain, torches, a blast of fire breaching the wall.
7. ev-ents.png — Giant tree-shepherds striding through a forest toward a smoking tower at dusk.
8. ev-beacons.png — A chain of signal fires blazing on snowy mountain peaks at twilight.
9. ev-osgiliath.png — Dark armies crossing a ruined river city under black clouds, defenders retreating.
10. ev-dead.png — A hooded ranger leading pale ghostly warriors out of a mountain tunnel.
```

### E-2 (ev-pelennor ~ ev-ring-temptation)

```
아래 목록의 그림을 1번부터 끝까지 차례로 그려줘.
- 한 장 그릴 때마다 바로 위에 파일명만 한 줄 적어.
- 중간에 확인하거나 묻지 말고, 한 장이 끝나면 곧바로 다음 번호를 그려.
- 각 줄의 Format(크기·구도)을 지켜. 그림 안에 글자는 넣지 마.
- 멈추게 되면 내가 "계속"이라고만 보낼 테니 멈춘 다음 번호부터 이어서 그려.

[1번부터] Format: 1536x1024 landscape. A dramatic narrative illustration of a single story moment, like a painted book plate, clear focal point, the bottom quarter darker for text overlay.

1. ev-pelennor.png — Thousands of horsemen charging at dawn down a slope toward a besieged white city.
2. ev-corsairs.png — Black-sailed ships burning on a great river, a green-white ghostly host swarming aboard.
3. ev-cirith-ungol.png — A narrow dark mountain stair and tunnel, a faint star-glass light held up against the dark.
4. ev-black-gate.png — A small army standing before an enormous black gate, banners of a white tree against a dark sky.
5. ev-mount-doom.png — Two small figures climbing the slope of an erupting volcano, rivers of fire, a great eye in the sky.
6. ev-havens.png — A white elven ship departing into a golden sunset over the western sea.
7. ev-rebellion.png — Angry townsfolk with torches and pitchforks storming a lord's hall gate at night.
8. ev-fell-winter.png — A snowbound village under a blizzard, wolves at the edge of the forest, frozen river.
9. ev-coalition.png — Many banners of different realms gathering on a plain into one vast army at dawn.
10. ev-ring-temptation.png — A crowned figure alone in a dark throne room staring at a glowing gold ring in their palm, shadows whispering around them.
```

## 묶음 F — 각성·타락 (12장)

원래 장수 그림(`o-...`)을 함께 첨부해야 합니다. 각 상자 위에 첨부할 파일을 적었습니다.

### F-1 (aw-gandalf-white ~ fall-galadriel)

첨부: `o-gandalf`, `o-aragorn`, `o-eomer`, `o-faramir`, `o-eowyn`, `o-gimli`, `o-legolas`, `o-sam`, `o-merry`, `o-galadriel`

```
첨부한 장수 그림들과 같은 얼굴·같은 인물로, 아래 목록을 1번부터 차례로 그려줘.
- 각 번호의 [원래 그림] 파일과 같은 인물이어야 해.
- 한 장 그릴 때마다 바로 위에 파일명만 한 줄 적어.
- 중간에 묻지 말고 곧바로 다음 번호를 그려. 멈추면 내가 "계속"이라고 할게.
- Format: 1024x1536 portrait, 장수 카드와 같은 구도. 그림 안에 글자는 넣지 마.

1. aw-gandalf-white.png [원래 그림 o-gandalf] — Same wizard reborn in shining white robes with a white staff, hair and beard now white, radiant light.
2. aw-aragorn-king.png [원래 그림 o-aragorn] — Same man now crowned king in black and silver with a winged crown, reforged gleaming sword, white city behind.
3. aw-eomer-king.png [원래 그림 o-eomer] — Same man now king of the horse-lords with a golden circlet and green royal cloak over mail.
4. aw-faramir-prince.png [원래 그림 o-faramir] — Same man as prince and steward in silver and white, calm and noble, blossoming garden.
5. aw-eowyn-shieldmaiden.png [원래 그림 o-eowyn] — Same woman disguised as a rider in helm and mail, shield raised, standing defiant over a fallen dark winged beast.
6. aw-gimli-glittering.png [원래 그림 o-gimli] — Same dwarf as lord of shining crystal caves, polished armour, jewelled cavern glowing.
7. aw-legolas-ithilien.png [원래 그림 o-legolas] — Same elf as lord of a restored woodland, green and silver, spring forest blooming.
8. aw-sam-bearer.png [원래 그림 o-sam] — Same hobbit holding a small sword and a glowing star-glass, fierce and brave in a dark tunnel.
9. aw-merry-knight.png [원래 그림 o-merry] — Same hobbit as a knight of the horse-lords in small polished mail and green cloak with a horn.
10. fall-galadriel.png [원래 그림 o-galadriel] — Same lady transformed into a terrible queen, dark and beautiful, cold green-white light, wind-torn hair, frightening.
```

### F-2 (fall-saruman ~ fall-boromir)

첨부: `o-saruman`, `o-boromir`

```
첨부한 장수 그림들과 같은 얼굴·같은 인물로, 아래 목록을 1번부터 차례로 그려줘.
- 각 번호의 [원래 그림] 파일과 같은 인물이어야 해.
- 한 장 그릴 때마다 바로 위에 파일명만 한 줄 적어.
- 중간에 묻지 말고 곧바로 다음 번호를 그려. 멈추면 내가 "계속"이라고 할게.
- Format: 1024x1536 portrait, 장수 카드와 같은 구도. 그림 안에 글자는 넣지 마.

1. fall-saruman.png [원래 그림 o-saruman] — Same wizard as a ring-lord, robes darkened, eyes burning, a gold ring on his finger, fire behind.
2. fall-boromir.png [원래 그림 o-boromir] — Same man consumed by desire, wild-eyed and shadowed, reaching out, a faint golden glow on his face.
```

## 묶음 G — 보물 (16장)

### G-1 (it-anduril ~ it-galadhrim-bow)

```
아래 목록의 그림을 1번부터 끝까지 차례로 그려줘.
- 한 장 그릴 때마다 바로 위에 파일명만 한 줄 적어.
- 중간에 확인하거나 묻지 말고, 한 장이 끝나면 곧바로 다음 번호를 그려.
- 각 줄의 Format(크기·구도)을 지켜. 그림 안에 글자는 넣지 마.
- 멈추게 되면 내가 "계속"이라고만 보낼 테니 멈춘 다음 번호부터 이어서 그려.

[1번부터] Format: 1024x1024 square. A single legendary object displayed alone, centred, resting on dark velvet or stone, soft dramatic lighting, plain dark background.

1. it-anduril.png — A reforged longsword with a flame-like gleam along the blade, engraved runes as ornament (not letters), sun and moon motifs.
2. it-glamdring.png — An ancient elven longsword with a pale blue glint along the blade.
3. it-sting.png — A small elven blade glowing faint blue.
4. it-mithril.png — A small shirt of shimmering silver ring-mail, light as cloth.
5. it-phial.png — A small crystal phial radiating starlight.
6. it-elven-cloak.png — A grey-green cloak with a leaf-shaped green brooch, colours shifting.
7. it-horn-gondor.png — A great wild-ox horn bound in silver.
8. it-herugrim.png — A broad horse-lord sword with a golden hilt in a green scabbard.
9. it-palantir.png — A dark crystal sphere with swirling fire and shadow inside, on a stone stand.
10. it-galadhrim-bow.png — A tall elegant elven bow with a leaf-shaped quiver.
```

### G-2 (it-morgul-blade ~ it-ring)

```
아래 목록의 그림을 1번부터 끝까지 차례로 그려줘.
- 한 장 그릴 때마다 바로 위에 파일명만 한 줄 적어.
- 중간에 확인하거나 묻지 말고, 한 장이 끝나면 곧바로 다음 번호를 그려.
- 각 줄의 Format(크기·구도)을 지켜. 그림 안에 글자는 넣지 마.
- 멈추게 되면 내가 "계속"이라고만 보낼 테니 멈춘 다음 번호부터 이어서 그려.

[1번부터] Format: 1024x1024 square. A single legendary object displayed alone, centred, resting on dark velvet or stone, soft dramatic lighting, plain dark background.

1. it-morgul-blade.png — A cruel pale knife with a jagged blade wreathed in cold mist.
2. it-black-mace.png — A massive black iron mace with spikes, faint red embers.
3. it-evenstar.png — A delicate silver pendant with a white star-like gem on a chain.
4. it-dwarf-axe.png — A double-bladed dwarven battle-axe with geometric engravings.
5. it-rohan-shield.png — A round green shield with a painted white horse and gold rim.
6. it-ring.png — A plain gold ring glowing faintly with fiery light, on black stone.
```
