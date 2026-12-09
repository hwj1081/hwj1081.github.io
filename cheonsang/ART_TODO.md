# 천상 — 그려야 할 그림 (자동 생성)

`tools/art_status.py`가 assets/ 폴더를 보고 만든 목록이다. **여기 있는 것만 그린다.** 손으로 고치지 말 것.
남은 그림 176장 / 전체 235장. 이미 있는 그림은 ART.md의 "✅ 이미 있음" 목록에 있고, 다시 그리지 않는다.

## GPT에게 줄 때 붙일 말

```
아래 목록에 있는 그림만 그려 줘. 목록에 없는 그림은 이미 있으니 그리지 마.
한 장씩, 파일 이름을 표의 "파일 이름" 그대로 붙여 줘 (예: joseon_strategist.png).
각 프롬프트 뒤에 아래 공통 스타일 문구를 붙여서 같은 화풍으로 그려 줘.
그림 안에 글자, 워터마크, 테두리를 넣지 마.
```

공통 스타일 문구 (초상화, 세로 2:3):

```
textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette, dark warm brown background, 16th century East Asia, half body portrait, low angle, dramatic pose, facing slightly to the side, plain dark background, game character card art, no text, no border, vertical 2:3
```

공통 스타일 문구 (도시 배경, 가로 16:9):

```
textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette, 16th century East Asia, wide landscape, atmospheric, game background art, no people in foreground, no text, horizontal 16:9
```

정예·영웅·전설 전직은 원래 병종 그림(assets/portraits/<병종>.webp)을 참조로 함께 올리고 "같은 인물, 같은 화풍으로, 더 높은 계급의 모습"이라고 덧붙인다.
원래 병종 그림이 아직 없으면(⬜ 일반 병종 목록에 있으면) 그 병종의 기본 그림을 먼저 그리고, 그것을 참조로 정예·영웅·전설을 그린다.

## 일반 병종 — 7장 · 우선순위 1

| | 파일 이름 | 이름 | 프롬프트 (앞부분) |
|---|---|---|---|
| ⬜ | `joseon_strategist` | 조선 참모 | Joseon military staff officer, black gat hat, dark blue scholar robe over light armor, holding a folding fan and a rolled campaign map |
| ⬜ | `ming_strategist` | 명 모사 | Ming dynasty strategist, black scholar cap, long grey robe, holding a feather fan, abacus and war map on a table |
| ⬜ | `japan_shield` | 일본 죽속병 | Japanese ashigaru behind a bundle of bamboo shields (takeba), jingasa hat, simple armor, short spear |
| ⬜ | `japan_yamabushi` | 일본 야마부시 | Japanese yamabushi mountain ascetic, small black tokin cap, checkered robe with pompoms, conch shell horn, herb pouch |
| ⬜ | `jurchen_ironclad` | 여진 철갑기병 | Jurchen heavy armored cavalry, iron lamellar covering rider and horse, fur-trimmed helmet, big round shield and mace |
| ⬜ | `ryukyu_noro` | 류큐 노로 | Ryukyu noro priestess, white robe, sacred bead necklace, headband of leaves, holding a fan at a sacred grove |
| ⬜ | `luzon_babaylan` | 루손 바바이란 | Philippine babaylan shaman, woven cloth, gold earrings, holding a ritual staff, smoke of offerings |

## 떠돌이 장수 — 6장 · 우선순위 2

| | 파일 이름 | 이름 | 프롬프트 (앞부분) |
|---|---|---|---|
| ⬜ | `baekun` | 백운 검객 | wandering Korean swordsman in white robes, long hair tied back, cloud-patterned sword, mountain clouds |
| ⬜ | `lan_xu` | 남허 도인 | Chinese wandering Taoist sage, blue robes with star patterns, horsetail whisk, floating seven-star talismans |
| ⬜ | `mumyo` | 무명 검호 | nameless Japanese ronin sword master, straw hat, plain dark kimono, hand on katana, falling leaves |
| ⬜ | `haedong` | 해동청 기수 | Jurchen falconer horseman, fur hat, gyrfalcon on the arm, bow, snowy steppe |
| ⬜ | `nodo` | 노도 봉술사 | Ryukyu staff fighter by the sea, headband, sleeveless cotton clothes, long bo staff, crashing waves |
| ⬜ | `forte` | 포르테 포수장 | mixed-heritage gunnery captain in Manila, plumed hat, bandolier, small bronze cannon beside |

## 전설 요괴 — 12장 · 우선순위 2

| | 파일 이름 | 이름 | 프롬프트 (앞부분) |
|---|---|---|---|
| ⬜ | `gangsi` | 강시왕 | Chinese jiangshi king, Qing-style official robe and hat, paper talisman on forehead, pale green skin, arms outstretched, graveyard fog |
| ⬜ | `baeksa` | 백사 | great white snake spirit by West Lake, coils around a pagoda, half shown as a woman in white robes, rising flood waves |
| ⬜ | `umibozu` | 우미보즈 | colossal dark sea monk rising from black waves, round bald head, glowing eyes, tiny ship below in a storm |
| ⬜ | `kijimuna` | 키지무나 | Ryukyuan kijimuna tree spirit, child-sized, wild red hair, living in a banyan tree, holding blue fire, mischievous |
| ⬜ | `bulgasari` | 불가사리 | Korean iron-eating monster Bulgasari, bear-like beast with iron spines, eating swords, sparks |
| ⬜ | `jiutou` | 구두조 | nine-headed bird demon from Chinese folklore, dark feathers, nine heads screeching, stormy sky over a tomb |
| ⬜ | `tsuchigumo` | 쓰치구모 | giant earth spider yokai, tiger-striped legs, glowing eyes, webs across a mountain shrine |
| ⬜ | `thuongluong` | 투엉루엉 | Vietnamese water dragon serpent, scaled coils in a muddy river, whirlpool, lightning |
| ⬜ | `naga` | 나가 왕 | multi-headed naga serpent king, jeweled hoods, temple ruins in a jungle, glowing gem |
| ⬜ | `orochi` | 야마타노오로치 | Yamata no Orochi, colossal eight-headed eight-tailed serpent, red eyes, stormy mountains |
| ⬜ | `banaspati` | 바나스파티 | Javanese fire spirit Banaspati, flaming head walking on hands, volcano erupting behind |
| ⬜ | `aswang` | 아스왕 | Philippine aswang shapeshifter in a jungle night, half human half beast, long tongue, red eyes, moonlight |

## 정예 전직 — 33장 · 우선순위 2

각 프롬프트 **앞에** 이 문구를 붙인다: `same character as the reference image, veteran elite officer version, more ornate armor and gear, confident battle-hardened expression, subtle golden accents,`

| | 파일 이름 | 이름 | 프롬프트 (앞부분) |
|---|---|---|---|
| ⬜ | `joseon_archer_elite` | 정예 조선 궁수 | Joseon royal guard archer commander, black gat with red tassel and feather, dark blue armored robe with brass studs, ornate horn bow, full quiver |
| ⬜ | `joseon_monk_elite` | 정예 조선 승병 | Joseon warrior monk leader, grey robe over iron scale vest, prayer beads, iron-capped long staff, stern calm eyes |
| ⬜ | `ming_spearman_elite` | 정예 명 창병 | Ming dynasty spear captain, red lacquered lamellar armor, plumed helmet, long spear with red tassel |
| ⬜ | `ming_shield_elite` | 정예 명 등패수 | Ming rattan shield veteran, painted tiger face on the round rattan shield, broadsword, padded armor with metal plates |
| ⬜ | `ming_taoist_elite` | 정예 명 도사 | Ming high Taoist priest, purple and gold robes with yin yang and star patterns, glowing talismans floating, crown-like Taoist hat |
| ⬜ | `japan_gunner_elite` | 정예 일본 철포병 | Japanese arquebus squad leader, lacquered jingasa with clan crest, armored vest, ornate matchlock with gold inlay, smoking fuse |
| ⬜ | `japan_samurai_elite` | 정예 일본 무사 | Japanese samurai commander, full lacquered armor with crested kabuto, sashimono banner on the back, katana drawn |
| ⬜ | `jurchen_axe_elite` | 정예 여진 도끼병 | Jurchen banner warrior chief, heavy iron lamellar armor with fur mantle, huge double-bladed axe, braided queue |
| ⬜ | `ryukyu_staff_elite` | 정예 류큐 봉술가 | Ryukyu royal court martial arts master, red and gold kingdom robes, hachimaki, lacquered bo staff, ocean wind |
| ⬜ | `namman_gunner_elite` | 정예 남만 총수 | veteran Manila mercenary musketeer sergeant, polished morion helmet with plume, breastplate, bandolier, long musket |
| ⬜ | `joseon_infantry_elite` | 정예 조선 보병 | Joseon infantry officer, studded armor, long spear with banner |
| ⬜ | `joseon_militia_elite` | 정예 조선 의병 | Joseon righteous army captain, red robe over light armor, on horseback |
| ⬜ | `ming_marine_elite` | 정예 명 수군 창병 | Ming marine officer, lamellar armor, ornate boarding spear, ship deck |
| ⬜ | `joseon_cavalry_elite` | 정예 조선 기병 | Joseon cavalry officer, ornate helmet with red plume, studded armor, lance with banner |
| ⬜ | `joseon_cannon_elite` | 정예 조선 화포수 | Joseon artillery officer, armored robe, commanding a hwacha rocket cart |
| ⬜ | `ming_cavalry_elite` | 정예 명 철기 | Ming heavy cavalry captain, gleaming iron armor, red cape, heavy saber |
| ⬜ | `ming_navy_elite` | 정예 명 수군 포수 | Ming naval gunnery officer, armored coat, ornate bronze cannon, sea spray |
| ⬜ | `japan_spear_elite` | 정예 일본 창병 | Japanese spear squad leader, lacquered armor, long ornate yari, clan banner |
| ⬜ | `japan_ninja_elite` | 정예 일본 닌자 | veteran shinobi leader, dark armor under black cloth, kusarigama, piercing eyes |
| ⬜ | `japan_cavalry_elite` | 정예 일본 기마무사 | Japanese mounted samurai captain, crested kabuto, red horo cloak, spear |
| ⬜ | `daiviet_crossbow_elite` | 정예 대월 쇠뇌수 | Dai Viet crossbow captain, lacquered armor over indigo robe, ornate repeating crossbow |
| ⬜ | `siam_elephant_elite` | 정예 시암 코끼리병 | Siamese elephant corps officer, gold-trimmed armor, ornate glaive, decorated war elephant |
| ⬜ | `portugal_halberd_elite` | 정예 포르투갈 미늘창병 | Portuguese veteran sergeant, plumed morion, polished breastplate, ornate halberd |
| ⬜ | `banten_pikeman_elite` | 정예 반텐 창병 | Banten royal spear officer, gold-trimmed batik, ornate spear and kris |
| ⬜ | `luzon_kris_elite` | 정예 루손 칼잡이 | veteran Philippine warrior chief, gold armbands, kampilan sword, carved shield |
| ⬜ | `jurchen_rider_elite` | 정예 여진 기마궁수 | Jurchen elite horse archer captain, fur-trimmed iron helmet with tall spike, lamellar armor, composite bow, eagle feather |
| ⬜ | `joseon_strategist_elite` | 정예 조선 참모 | seasoned Joseon staff officer, red-tasseled gat, armor plates on the robe, commander baton and map case |
| ⬜ | `ming_strategist_elite` | 정예 명 모사 | senior Ming strategist, embroidered official robe, crane fan, scrolls of stratagems |
| ⬜ | `japan_shield_elite` | 정예 일본 죽속병 | veteran ashigaru captain, lacquered armor, sashimono banner, reinforced bamboo shield wall |
| ⬜ | `japan_yamabushi_elite` | 정예 일본 야마부시 | veteran yamabushi, iron-tipped staff, rosary, medicine box on the back, mountain mist |
| ⬜ | `jurchen_ironclad_elite` | 정예 여진 철갑기병 | elite Jurchen armored horseman, gilded lamellar, armored warhorse, banner pole |
| ⬜ | `ryukyu_noro_elite` | 정예 류큐 노로 | senior noro priestess, white and gold robe, jade magatama necklace, offering bowl |
| ⬜ | `luzon_babaylan_elite` | 정예 루손 바바이란 | senior babaylan, beaded headdress, gold ornaments, ancestral carved staff |

## 영웅 전직 — 33장 · 우선순위 3

각 프롬프트 **앞에** 이 문구를 붙인다: `same character as the reference image, legendary hero version, majestic and awe-inspiring, finest ornate armor, faint golden aura, dramatic lighting,`

| | 파일 이름 | 이름 | 프롬프트 (앞부분) |
|---|---|---|---|
| ⬜ | `joseon_archer_hero` | 신궁 | legendary Joseon divine archer, flowing dark robes with golden embroidery, drawing a glowing bow, wind swirling |
| ⬜ | `joseon_monk_hero` | 호국 대사 | legendary Joseon guardian abbot, golden kasaya over armor, radiant halo, holding a ringed monk staff |
| ⬜ | `ming_spearman_hero` | 철창 장군 | legendary Ming spear general, gleaming red and gold armor, dragon-engraved spear, flowing cape |
| ⬜ | `ming_shield_hero` | 철벽 장군 | legendary Ming iron wall general, massive tiger-faced shield reinforced with gold, imposing stance |
| ⬜ | `ming_taoist_hero` | 천사 | legendary Celestial Master Taoist, white and gold robes, floating talismans in a circle of light, long white beard |
| ⬜ | `japan_gunner_hero` | 철포 대장 | legendary Japanese gunnery commander, black and gold armor, ornate golden matchlock, smoke and sparks |
| ⬜ | `japan_samurai_hero` | 검성 | legendary Japanese sword saint, simple elegant armor, serene eyes, katana gleaming with light |
| ⬜ | `jurchen_axe_hero` | 도끼 장군 | legendary Jurchen axe general, banner army armor with gold trim, giant gleaming battle axe, fur cloak |
| ⬜ | `ryukyu_staff_hero` | 봉술 종사 | legendary Ryukyu staff grandmaster, royal red and gold garments, spinning staff leaving a trail of light, sea spray |
| ⬜ | `namman_gunner_hero` | 남만 포병대장 | legendary Manila artillery captain, gilded breastplate and plumed helmet, ornate long musket, cannon smoke |
| ⬜ | `joseon_infantry_hero` | 수성 장군 | legendary Joseon fortress-defense general, gleaming armor, spear, fortress wall behind |
| ⬜ | `joseon_militia_hero` | 홍의 의병장 | legendary Joseon militia leader in flowing red robes, charging on horseback |
| ⬜ | `ming_marine_hero` | 수군 노장 | legendary veteran Ming marine commander, grey beard, golden armor, burning ships behind |
| ⬜ | `joseon_cavalry_hero` | 철기 장군 | legendary Joseon cavalry general, shining armor, charging lance, wind-blown banner |
| ⬜ | `joseon_cannon_hero` | 화차 대장 | legendary Joseon artillery general, golden-trimmed armor, hwacha rockets firing behind |
| ⬜ | `ming_cavalry_hero` | 철기 총병 | legendary Ming cavalry commander, gilded iron armor, huge saber, armored war horse |
| ⬜ | `ming_navy_hero` | 수군 유격 | legendary Ming naval commander, golden armor, standing on a warship prow, cannons firing |
| ⬜ | `japan_spear_hero` | 창의 달인 | legendary Japanese spear master, black and gold armor, gleaming long spear |
| ⬜ | `japan_ninja_hero` | 그림자 두령 | legendary shinobi master, shadowy aura, twin blades, moonlit smoke |
| ⬜ | `japan_cavalry_hero` | 붉은 기마대장 | legendary Japanese red-armored cavalry commander, crimson armor, war horse rearing |
| ⬜ | `daiviet_crossbow_hero` | 대월 노수장 | legendary Dai Viet crossbow general, golden armor, giant crossbow, river and junks behind |
| ⬜ | `siam_elephant_hero` | 전상 대장 | legendary Siamese elephant general, golden armor, towering war elephant in battle dress |
| ⬜ | `portugal_halberd_hero` | 카피탕 호위장 | legendary Portuguese captain guard, gilded armor and red sash, halberd gleaming, carrack behind |
| ⬜ | `banten_pikeman_hero` | 술탄 친위대장 | legendary Banten royal guard commander, golden armor, spear, palace of Banten behind |
| ⬜ | `luzon_kris_hero` | 섬의 용사 | legendary Philippine island hero, gold ornaments, twin kampilan swords, ocean behind |
| ⬜ | `jurchen_rider_hero` | 바투르 | legendary Jurchen hero horse archer, golden lamellar armor, eagle on the shoulder, powerful composite bow |
| ⬜ | `joseon_strategist_hero` | 체찰 막료 | legendary Joseon war council officer, crimson robe with armor, commanding troops with a fan, beacon fires behind |
| ⬜ | `ming_strategist_hero` | 신산 군사 | legendary Ming master strategist, flowing robe, star charts glowing, feather fan raised |
| ⬜ | `japan_shield_hero` | 죽속 대장 | legendary ashigaru general, bamboo shield fortress, banners, unshakeable stance |
| ⬜ | `japan_yamabushi_hero` | 대선달 | legendary yamabushi master, blowing a great conch shell, mountain peaks and clouds |
| ⬜ | `jurchen_ironclad_hero` | 철갑 바야라 | legendary Jurchen elite guard, black iron armor, armored horse, wall of shields behind |
| ⬜ | `ryukyu_noro_hero` | 큰 노로 | legendary Ryukyu high priestess, sacred grove light, wind and sea spray, ritual fan |
| ⬜ | `luzon_babaylan_hero` | 큰 바바이란 | legendary Philippine shaman, ancestral spirits swirling, ritual staff glowing |

## 전설 전직(역사 인물) — 30장 · 우선순위 3

각 프롬프트 **앞에** 이 문구를 붙인다: `legendary historical figure, heroic and dignified, the finest period armor or robes, radiant golden aura, epic atmosphere,`

| | 파일 이름 | 이름 | 프롬프트 (앞부분) |
|---|---|---|---|
| ⬜ | `joseon_monk_legend` | 사명대사 | Joseon warrior monk master Samyeong, grey and brown kasaya, long beard, prayer beads and staff, calm and fearless |
| ⬜ | `ming_spearman_legend` | 이여송 | Ming dynasty general Li Rusong, ornate Ming armor with red cape, long spear, war horse in the background |
| ⬜ | `ming_taoist_legend` | 이시진 | Ming physician and herbalist Li Shizhen, scholar robes, medicine basket with herbs, holding a book, wise old man |
| ⬜ | `japan_gunner_legend` | 사이카 마고이치 | Saika Magoichi, legendary Japanese arquebus mercenary captain, crow crest, black armor, matchlock with smoke |
| ⬜ | `japan_samurai_legend` | 미야모토 무사시 | Miyamoto Musashi, wandering swordsman with two swords, simple dark kimono, wild hair, piercing gaze |
| ⬜ | `jurchen_axe_legend` | 에이두 | Jurchen warlord Eidu, heavy banner armor with fur, enormous battle axe, fierce bearded face |
| ⬜ | `ryukyu_staff_legend` | 자나 우에카타 | Ryukyu kingdom noble minister Jana Ueekata, red court robes and hachimaki, holding a staff, loyal and resolute, sea and castle behind |
| ⬜ | `namman_gunner_legend` | 라자 술레이만 | Rajah Sulayman, 16th century ruler of Maynila, gold ornaments, red and gold garments, kris dagger and musket, bay of Manila behind |
| ⬜ | `joseon_infantry_legend` | 권율 | Joseon dynasty commander-in-chief Gwon Yul, general's armor and helmet, commanding from a mountain fortress wall |
| ⬜ | `ming_marine_legend` | 등자룡 | elderly Ming naval general Deng Zilong, white beard, battle-worn armor, boarding spear, burning warships behind |
| ⬜ | `joseon_cavalry_legend` | 정기룡 | Joseon cavalry general Jeong Gi-ryong, heroic armor, charging on horseback with a spear |
| ⬜ | `joseon_cannon_legend` | 김시민 | Joseon magistrate general Kim Si-min, armor over official robes, defending a fortress wall with cannons |
| ⬜ | `ming_cavalry_legend` | 유정 | Ming general Liu Ting, massive great sword, heavy ornate armor, powerful build |
| ⬜ | `ming_navy_legend` | 진린 | Ming admiral Chen Lin, admiral's armor, on a flagship deck at night battle, cannons flashing |
| ⬜ | `japan_spear_legend` | 혼다 다다카쓰 | Honda Tadakatsu, black armor with antler helmet, legendary long spear |
| ⬜ | `japan_ninja_legend` | 핫토리 한조 | Hattori Hanzo, samurai leader of Iga warriors, dark armor, spear and shadows |
| ⬜ | `japan_cavalry_legend` | 사나다 유키무라 | Sanada Yukimura, crimson armor with antler helmet, six coins crest, cavalry charge |
| ⬜ | `daiviet_crossbow_legend` | 응우옌 호앙 | Nguyen Hoang, 16th century Vietnamese lord of the south, mandarin robes with armor, Hoi An port behind |
| ⬜ | `siam_elephant_legend` | 나레쑤언 | King Naresuan of Ayutthaya, golden royal armor, riding a war elephant, raised glaive in an elephant duel |
| ⬜ | `portugal_halberd_legend` | 페르낭 멘데스 핀투 | Fernao Mendes Pinto, weathered Portuguese adventurer, travel-worn doublet and sword, journal in hand, Asian seas behind |
| ⬜ | `banten_pikeman_legend` | 하사누딘 | Sultan Hasanuddin, founder of Banten, royal Javanese garments, kris, mosque and pepper port behind |
| ⬜ | `luzon_kris_legend` | 라푸라푸 | Lapulapu, chieftain of Mactan, tattoos, gold ornaments, kampilan sword, shoreline battle |
| ⬜ | `jurchen_rider_legend` | 누르하치 | Nurhaci, founder of the Eight Banners, Jurchen khan in golden armor with fur hat, bow, banners in the wind |
| ⬜ | `joseon_strategist_legend` | 류성룡 | Ryu Seong-ryong, Joseon prime minister and war strategist, official robe, writing a war record, battle map |
| ⬜ | `ming_strategist_legend` | 서광계 | Xu Guangqi, Ming scholar official, black cap, astronomy instruments and a western cannon behind |
| ⬜ | `japan_shield_legend` | 도리이 모토타다 | Torii Mototada, old samurai commander defending Fushimi castle gate, armor, spear, burning castle behind |
| ⬜ | `japan_yamabushi_legend` | 마나세 도산 | Manase Dosan, Japanese physician, dark robe, taking a pulse, medicine shelves |
| ⬜ | `jurchen_ironclad_legend` | 피옹돈 | Fiongdon, Jurchen veteran general in heavy iron armor with fur hat, armored horse, banners |
| ⬜ | `ryukyu_noro_legend` | 기코에오오기미 | Kikoe-ogimi, Ryukyu chief priestess in white and gold, sacred Sefa-utaki grove, sea wind |
| ⬜ | `luzon_babaylan_legend` | 라칸둘라 | Lakandula, king of Tondo, gold ornaments, red headcloth, harbor of boats behind |

## 적 — 55장 · 우선순위 4 (선택)

| | 파일 이름 | 이름 | 프롬프트 (앞부분) |
|---|---|---|---|
| ⬜ | `bandit` | 산적 (도적) | mountain bandit, ragged clothes, rusty sword |
| ⬜ | `bandit_bow` | 산적 궁수 (도적) | mountain bandit archer, short bow, rocky slope |
| ⬜ | `bandit_horse` | 마적 (도적) | horse bandit, fur cloak, saber, galloping |
| ⬜ | `hwajeok` | 화적 (도적) | Joseon bandit with a torch, ragged clothes, burning village behind |
| ⬜ | `greenwood` | 녹림 도적 (도적) | Ming forest outlaw with a spear, headband, bamboo forest |
| ⬜ | `greenwood_bow` | 녹림 노수 (도적) | Ming outlaw crossbowman, poison bolts, hiding in tall grass |
| ⬜ | `nobushi` | 노부시 (도적) | Japanese masterless bandit warrior, scavenged mismatched armor, nodachi |
| ⬜ | `nobushi_gun` | 노부시 철포 (도적) | Japanese bandit with a matchlock, straw hat, ruined temple |
| ⬜ | `mazeok_archer` | 마적 궁기병 (도적) | Manchurian horse bandit archer, fur hat, galloping horse |
| ⬜ | `ronin` | 낭인 (도적) | Japanese ronin, worn kimono, katana, rain |
| ⬜ | `bandit_chief` | 산적 두목 (도적) | burly bandit chief, scarred face, big saber, fur vest |
| ⬜ | `den_yalu` | 압록 철기 두령 (도적) | armored horse bandit lord by a frozen river, lamellar armor, lance |
| ⬜ | `den_jiri` | 흑호 두령 (도적) | bandit king wearing a black tiger pelt, mountain fortress, torches |
| ⬜ | `den_mazeok` | 장백 마적왕 (도적) | horse bandit king, wolf-fur hat, recurve bow, snowy pine forest |
| ⬜ | `wako` | 왜구 (해적) | wokou pirate raider, mixed armor, curved sword, burning coastal village |
| ⬜ | `wako_gun` | 왜구 철포수 (해적) | wokou pirate with a matchlock on a ship deck |
| ⬜ | `water_bandit` | 수적 (해적) | river pirate with a boat hook, small sampan, misty river |
| ⬜ | `renegade` | 탈영 용병 (해적) | deserter mercenary musketeer, torn European clothes, tropical port |
| ⬜ | `pirate_chief` | 해적 선장 (해적) | pirate captain, long coat, cutlass, flag of skulls |
| ⬜ | `den_nanhai` | 남해 해적왕 (해적) | South China Sea pirate king, red sash, cutlass, junk with battened sails |
| ⬜ | `den_macau` | 흑선 밀수왕 (해적) | smuggler lord in a dark cloak, pistols, black-hulled ship, moonlit harbor |
| ⬜ | `den_taihu` | 태호 수적왕 (해적) | lake pirate king among reeds, harpoon, flat-bottom boats |
| ⬜ | `wolf` | 늑대 (짐승) | grey wolf baring teeth, snowy forest |
| ⬜ | `tiger` | 호랑이 (짐승) | Korean tiger crouching, pine forest |
| ⬜ | `bear` | 곰 (짐승) | huge black bear standing on hind legs, mountain cave |
| ⬜ | `boar` | 멧돼지 (짐승) | wild boar charging, tusks, autumn forest |
| ⬜ | `python` | 구렁이 (짐승) | giant python coiled around a tree |
| ⬜ | `habu` | 하부 독사 (짐승) | Okinawan habu viper striking, tropical leaves |
| ⬜ | `croc` | 악어 (짐승) | saltwater crocodile emerging from a swamp |
| ⬜ | `wild_elephant` | 들코끼리 (짐승) | wild Asian elephant trumpeting, jungle |
| ⬜ | `cobra` | 코브라 (짐승) | king cobra raised with hood spread |
| ⬜ | `leopard` | 표범 (짐승) | leopard leaping from a branch, jungle night |
| ⬜ | `monkey` | 원숭이 떼 (짐승) | troop of macaques screaming in trees |
| ⬜ | `ghost` | 잡귀 (요괴) | wispy Korean ghost spirit, pale glow |
| ⬜ | `imp` | 꼬마 도깨비 (요괴) | small Korean dokkaebi goblin with a club, mischievous |
| ⬜ | `maiden` | 처녀귀신 (요괴) | Korean maiden ghost in white hanbok, long black hair covering the face |
| ⬜ | `jiangshi` | 강시 (요괴) | Chinese hopping vampire jiangshi, Qing official hat, talisman on forehead |
| ⬜ | `fox_spirit` | 여우 요괴 (요괴) | fox spirit with three tails, foxfire |
| ⬜ | `kappa` | 갓파 (요괴) | Japanese kappa river imp, water dish on head |
| ⬜ | `oni` | 오니 (요괴) | red Japanese oni ogre with an iron club |
| ⬜ | `crow_tengu` | 까마귀 텐구 (요괴) | karasu tengu, crow-headed warrior with wings and sword |
| ⬜ | `funayurei` | 후나유레이 (요괴) | drowned ship ghosts rising from dark sea with ladles |
| ⬜ | `mazimun` | 마지문 (요괴) | Ryukyuan evil spirit, shadowy shape with glowing eyes |
| ⬜ | `tikbalang` | 틱발랑 (요괴) | Philippine tikbalang, tall horse-headed creature, bamboo grove |
| ⬜ | `manananggal` | 마나낭갈 (요괴) | Philippine manananggal, winged upper body flying at night |
| ⬜ | `ma_da` | 마다(물귀신) (요괴) | Vietnamese drowned water ghost reaching from a river |
| ⬜ | `phi_pop` | 피 폽 (요괴) | Thai phi pop ghost possessing a villager, eerie glow |
| ⬜ | `kuntilanak` | 쿤틸라낙 (요괴) | Javanese kuntilanak ghost woman in white, long hair, banana trees |
| ⬜ | `wisp` | 도깨비 불덩이 (요괴) | floating ball of ghost fire |
| ⬜ | `spiderling` | 새끼 거미 (요괴) | giant spiderling yokai, hairy legs |
| ⬜ | `mana_upper` | 마나낭갈 상체 (요괴) | severed winged upper half of a manananggal, bat wings, night sky |
| ⬜ | `heukryong` | 천지 흑룡 (신화) (요괴) | colossal black dragon rising from a volcanic crater lake on a snowy mountain, lightning storm |
| ⬜ | `eungryong` | 응룡 (신화) (요괴) | ancient winged Chinese dragon descending through storm clouds over mountains, rain and wind |
| ⬜ | `daidara` | 다이다라봇치 (신화) (요괴) | towering mountain-sized giant striding beside Mount Fuji, tiny villages at its feet |
| ⬜ | `garuda` | 가루다 (신화) (요괴) | enormous golden divine bird with spread wings over a volcanic island and stormy sea |
