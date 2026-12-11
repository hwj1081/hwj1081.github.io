# 천상 — 그려야 할 그림 (자동 생성)

`tools/art_status.py`가 assets/ 폴더를 보고 만든 목록이다. **여기 있는 것만 그린다.** 손으로 고치지 말 것.
남은 그림 24장 / 전체 258장. 이미 있는 그림은 ART.md의 "✅ 이미 있음" 목록에 있고, 다시 그리지 않는다.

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

## 지도 — 1장 · 우선순위 1

| | 파일 이름 | 이름 | 프롬프트 (앞부분) |
|---|---|---|---|
| ⬜ | `map` | 지도 | 3.0 절의 지도 프롬프트를 그대로 쓴다 (tools/map_guide.png를 참고 그림으로 함께) |

## 장면 그림 — 23장 · 우선순위 5

각 프롬프트 **뒤에** 이 문구를 붙인다 (가로 16:9): `textured woodblock print and watercolor on rough paper, fine ink hatching, muted indigo, crimson, cream and brass palette, 16th century East Asia, cinematic wide scene, atmospheric depth, game event illustration, no text, no border, horizontal 16:9`

| | 파일 이름 | 이름 | 프롬프트 (앞부분) |
|---|---|---|---|
| ⬜ | `scene_ch1` | 1장 봇짐 하나 — 새벽 한양 성문 앞, 봇짐을 멘 젊은 상인과 늙은 행수 | dawn at the gate of a walled Joseon city, a young peddler with a large back bundle and an old merchant mentor with a pipe, mist, first light |
| ⬜ | `scene_ch2` | 2장 길 위의 칼 — 산길에서 칼을 뽑는 상단 호위, 수레와 짐말 | mountain road, merchant caravan with ox carts, guards drawing swords as bandits appear among pine trees |
| ⬜ | `scene_ch3` | 3장 산의 주인 — 노을 진 바위산 꼭대기, 거대한 요괴 그림자와 사냥꾼 | sunset over a rocky mountain peak, a hunter with a bow looking up at the huge shadow of a mountain spirit beast |
| ⬜ | `scene_ch4` | 4장 객주의 깃발 — 붐비는 포구 객주 앞, 상단 깃발이 오르는 장면 | busy riverside inn and warehouse of a merchant guild, banners being raised, porters carrying goods, officials watching |
| ⬜ | `scene_ch5` | 5장 내 땅, 내 집 — 새로 지은 상단 본거지, 창고와 마당, 일꾼들 | newly built merchant compound with tiled roofs, courtyard full of crates, workers and guards, morning light |
| ⬜ | `scene_ch6` | 6장 칼바람 — 불타는 성벽 앞, 깃발 든 장수와 용병들 | burning fortress walls at night, a general with a war banner leading mercenaries, smoke and arrows in the sky |
| ⬜ | `scene_ch7` | 7장 바다 너머 — 큰 무역선이 남쪽 바다로 나아가는 장면, 멀리 섬과 탑 | a large trading junk ship sailing into a southern sea, distant tropical islands and a stone pagoda, seabirds |
| ⬜ | `scene_ch8` | 8장 천상 — 높은 누각에서 노을 진 천하를 내려다보는 상단주 | a merchant lord standing on a high pavilion overlooking a vast land of rivers and cities at golden sunset, grand and quiet |
| ⬜ | `scene_road_bandit` | 길 위 — 길을 막아선 산적들 | bandits blocking a narrow mountain pass, one demanding a toll, a merchant cart stopped |
| ⬜ | `scene_road_beast` | 길 위 — 수풀에서 뛰쳐나오는 범과 멧돼지 | a tiger and wild boars bursting out of tall grass beside a forest road |
| ⬜ | `scene_road_yokai` | 길 위 — 밤 숲의 도깨비불 | night forest with floating blue will-o-wisps and the faint shapes of goblins between trees |
| ⬜ | `scene_road_shrine` | 길 위 — 고갯마루 산신각과 탁발승 | small mountain shrine at a pass with incense smoke, a wandering monk resting beside it |
| ⬜ | `scene_road_trade` | 길 위 — 장날의 고을 장터, 행상과 손님 | lively village market day, peddlers with stalls, travelers bargaining, ox carts |
| ⬜ | `scene_road_trouble` | 길 위 — 불어난 강과 진흙에 빠진 수레 | a swollen river after rain, a cart wheel stuck in mud, travelers pushing in the drizzle |
| ⬜ | `scene_road_wounded` | 길 위 — 길가에 쓰러진 나그네 | a wounded traveler lying by the roadside under a lone tree, a merchant kneeling to help |
| ⬜ | `scene_sea_pirate` | 바다 — 해적선이 다가오는 장면 | pirate ships with ragged sails closing in on a merchant junk, grappling hooks, choppy sea |
| ⬜ | `scene_sea_ghost` | 바다 — 안개 속 유령선 | a ghostly wrecked ship drifting in moonlit fog, pale spirits on its deck |
| ⬜ | `scene_sea_calm` | 바다 — 고래 떼와 떠다니는 상자 | calm open sea with a pod of whales surfacing near a trading ship, a floating crate in the waves |
| ⬜ | `scene_sea_storm` | 바다 — 계절풍과 암초 | a monsoon storm at sea, huge waves and dark rocks, a ship struggling with torn sails |
| ⬜ | `scene_dg_thief` | 갈림길 굴 — 산적 소굴(버려진 광산 속 산채) | inside an abandoned mine turned bandit hideout, torches, stolen goods, branching tunnels |
| ⬜ | `scene_dg_pirate` | 갈림길 굴 — 해적 동굴(바닷물 드나드는 동굴) | a sea cave with tide water, a hidden pirate dock and treasure chests, branching passages |
| ⬜ | `scene_dg_beast` | 갈림길 굴 — 맹수 굴(뼈가 흩어진 짐승 굴) | a dark beast den in a mountain cave, scattered bones, glowing eyes of a great tiger deep inside |
| ⬜ | `scene_dg_yokai` | 갈림길 굴 — 요괴 굴(도깨비불이 새어 나오는 굴) | a cave mouth leaking blue spirit fires, fox spirits and goblins in the shadows, eerie lanterns |
