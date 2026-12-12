# 천상 — 새 용병 그림 요청서 (8병종 × 4단계 = 32장)

이 파일을 GPT(이미지 생성)에 그대로 올리고 아래 순서대로 한 장씩 만들어 달라고 하면 된다.

## GPT에게 주는 지시

1. 아래 표의 그림을 **한 번에 한 장씩** 만든다. 각 그림의 프롬프트 = "그림 설명" + 맨 아래 **공통 스타일 문구**.
2. 비율은 **세로 2:3**. 글자·워터마크·테두리·서명 넣지 않는다.
3. 모든 그림이 **같은 화풍**이 되게 한다. 게임에 이미 있는 같은 나라 그림(`daiviet_crossbow`, `siam_elephant`, `portugal_halberd`, `banten_pikeman`)을 참조로 함께 올리면 좋다.
4. 단계마다 같은 인물이 성장하는 모습: **기본 → 정예(`_elite`, 장비가 좋아짐) → 각성(`_hero`, 이름난 고수의 위엄) → 전설(`_legend`, 역사 인물)**.
5. 얼굴은 **카드 위쪽 1/3 안**에 오게(카드 아래쪽이 잘릴 수 있다). 실존 게임·작품의 캐릭터를 따라 그리지 않는다.
6. 만든 그림은 **파일 이름 칸 그대로** 저장한다 (예: `siam_krabi_elite.png`).

## 받은 그림 넣는 법 (천상 쪽)

그림 파일을 Claude에게 올리면 `python3 tools/add_art.py <파일> <이름>`으로 넣는다. 그림이 없는 동안은 나라 색 먹 그림(임시)이 나온다. **기본 그림 8장**이 가장 급하다.

## 공통 스타일 문구 (모든 프롬프트 끝에 붙임)

```
textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette, dark warm brown background, 16th century Southeast Asia, half body portrait, face in the upper third, facing slightly to the side, plain dark background, game character card art, no text, no border, vertical 2:3
```

## 목록

| # | 나라 | 병종 | 표식 | 기본 | 정예 | 각성 | 전설 |
|---|---|---|---|---|---|---|---|
| 1 | 대월 | 대월 수군 | 舟 | `daiviet_marine` | `daiviet_marine_elite` | `daiviet_marine_hero` (수군 도독) | `daiviet_marine_legend` (막당중) |
| 2 | 대월 | 대월 약사 | 藥 | `daiviet_herbal` | `daiviet_herbal_elite` | `daiviet_herbal_hero` (어의) | `daiviet_herbal_legend` (뚜에띤) |
| 3 | 시암 | 시암 쌍검사 | 劍 | `siam_krabi` | `siam_krabi_elite` | `siam_krabi_hero` (쌍검 사범) | `siam_krabi_legend` (쑤리요타이) |
| 4 | 시암 | 시암 점성가 | 星 | `siam_hora` | `siam_hora_elite` | `siam_hora_hero` (궁정 점성관) | `siam_hora_legend` (프라 호라티보디) |
| 5 | 포르투갈 | 포르투갈 머스킷총병 | 銃 | `portugal_musket` | `portugal_musket_elite` | `portugal_musket_hero` (총병 대장) | `portugal_musket_legend` (아폰수 드 알부케르크) |
| 6 | 포르투갈 | 포르투갈 수도사 | 祈 | `portugal_friar` | `portugal_friar_elite` | `portugal_friar_hero` (수도원장) | `portugal_friar_legend` (프란시스코 하비에르) |
| 7 | 반텐 | 반텐 취관수 | 吹 | `banten_sumpit` | `banten_sumpit_elite` | `banten_sumpit_hero` (밀림의 사냥꾼) | `banten_sumpit_legend` (마울라나 유숩) |
| 8 | 반텐 | 반텐 두쿤 | 呪 | `banten_dukun` | `banten_dukun_elite` | `banten_dukun_hero` (큰 두쿤) | `banten_dukun_legend` (술탄 아궁 티르타야사) |

### daiviet_marine — 대월 수군 (舟)

- `daiviet_marine`: Đại Việt (Vietnam) river-navy marine, conical non la hat, lacquered rattan shield and long iron chain hook, indigo tunic, standing on a boat deck
- `daiviet_marine_elite`: same person as `daiviet_marine`, veteran, better armour and weapon, a few scars, confident
- `daiviet_marine_hero`: same person, '수군 도독', renowned master, ornate gear, commanding presence, faint glow
- `daiviet_marine_legend`: 막당중 (Mạc Đăng Dung), former fisherman-wrestler turned dynasty founder, broad shoulders, plain armour with royal sash, legendary aura, heroic and dignified

### daiviet_herbal — 대월 약사 (藥)

- `daiviet_herbal`: Đại Việt herbal physician, brown robe, medicine basket of roots and leaves, small mortar and pestle, calm face
- `daiviet_herbal_elite`: same person as `daiviet_herbal`, veteran, better armour and weapon, a few scars, confident
- `daiviet_herbal_hero`: same person, '어의', renowned master, ornate gear, commanding presence, faint glow
- `daiviet_herbal_legend`: 뚜에띤 (Tuệ Tĩnh), Buddhist monk physician, shaved head, saffron-brown robe, bundle of southern herbs, serene and wise, legendary aura, heroic and dignified

### siam_krabi — 시암 쌍검사 (劍)

- `siam_krabi`: Ayutthaya (Siam) twin-sword fighter, two short curved swords (dab song mue), bare arms with sacred cord bands, red sash, crouching guard stance
- `siam_krabi_elite`: same person as `siam_krabi`, veteran, better armour and weapon, a few scars, confident
- `siam_krabi_hero`: same person, '쌍검 사범', renowned master, ornate gear, commanding presence, faint glow
- `siam_krabi_legend`: 쑤리요타이 (Suriyothai), Ayutthaya queen in male warrior dress, golden helmet, twin swords, war elephant behind her, legendary aura, heroic and dignified

### siam_hora — 시암 점성가 (星)

- `siam_hora`: Siamese court astrologer, white robe, palm-leaf manuscript and star chart, gold ring, candle light
- `siam_hora_elite`: same person as `siam_hora`, veteran, better armour and weapon, a few scars, confident
- `siam_hora_hero`: same person, '궁정 점성관', renowned master, ornate gear, commanding presence, faint glow
- `siam_hora_legend`: 프라 호라티보디 (Phra Horathibodi), elderly court astrologer-scholar, tall white hat, palm-leaf book, starry sky motif, legendary aura, heroic and dignified

### portugal_musket — 포르투갈 머스킷총병 (銃)

- `portugal_musket`: 16th century Portuguese musketeer in Asia, morion helmet, breastplate over doublet, matchlock musket with smoking match cord, bandolier
- `portugal_musket_elite`: same person as `portugal_musket`, veteran, better armour and weapon, a few scars, confident
- `portugal_musket_hero`: same person, '총병 대장', renowned master, ornate gear, commanding presence, faint glow
- `portugal_musket_legend`: 아폰수 드 알부케르크 (Afonso de Albuquerque), long white forked beard, black clothes and breastplate, admiral staff, ships behind, legendary aura, heroic and dignified

### portugal_friar — 포르투갈 수도사 (祈)

- `portugal_friar`: Portuguese friar in Asia, dark brown habit with rope belt, wooden rosary, satchel of bandages, kind tired face
- `portugal_friar_elite`: same person as `portugal_friar`, veteran, better armour and weapon, a few scars, confident
- `portugal_friar_hero`: same person, '수도원장', renowned master, ornate gear, commanding presence, faint glow
- `portugal_friar_legend`: 프란시스코 하비에르 (Francis Xavier), Jesuit in black cassock, thin beard, walking staff, hand raised in blessing, sea and junk ships behind, legendary aura, heroic and dignified

### banten_sumpit — 반텐 취관수 (吹)

- `banten_sumpit`: Banten (Java) blowpipe hunter, long sumpit blowpipe, quiver of darts, batik head cloth, kris at waist, jungle leaves
- `banten_sumpit_elite`: same person as `banten_sumpit`, veteran, better armour and weapon, a few scars, confident
- `banten_sumpit_hero`: same person, '밀림의 사냥꾼', renowned master, ornate gear, commanding presence, faint glow
- `banten_sumpit_legend`: 마울라나 유숩 (Maulana Yusuf), Sultan of Banten, rich batik and turban, kris, warriors with blowpipes behind, legendary aura, heroic and dignified

### banten_dukun — 반텐 두쿤 (呪)

- `banten_dukun`: Javanese dukun shaman, black clothes, incense smoke, kris and wayang puppet charm, intense eyes
- `banten_dukun_elite`: same person as `banten_dukun`, veteran, better armour and weapon, a few scars, confident
- `banten_dukun_hero`: same person, '큰 두쿤', renowned master, ornate gear, commanding presence, faint glow
- `banten_dukun_legend`: 술탄 아궁 티르타야사 (Sultan Ageng Tirtayasa), stern Banten sultan, white turban, ornate kris, canal and rice fields behind, legendary aura, heroic and dignified
