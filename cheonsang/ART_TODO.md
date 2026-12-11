# 천상 — 그려야 할 그림 (자동 생성)

`tools/art_status.py`가 assets/ 폴더를 보고 만든 목록이다. **여기 있는 것만 그린다.** 손으로 고치지 말 것.
남은 그림 10장 / 전체 268장. 이미 있는 그림은 ART.md의 "✅ 이미 있음" 목록에 있고, 다시 그리지 않는다.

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

## 견문 장수 — 10장 · 우선순위 2

| | 파일 이름 | 이름 | 프롬프트 (앞부분) |
|---|---|---|---|
| ⬜ | `ex_joseon` | 무예청 교련관 | stern Korean Joseon royal martial drill instructor, red military robe over lamellar armor, black wide-brim hat with feather, round shield and hwando sword, palace courtyard |
| ⬜ | `ex_ming` | 금의위 밀정 | Ming dynasty Embroidered Uniform Guard secret agent, embroidered flying-fish robe in crimson and gold, black gauze hat, slim curved saber, shadowed alley |
| ⬜ | `ex_japan` | 구라마 검술 사범 | Japanese mountain sword master of Kurama, white and indigo hakama, long hair tied, wooden practice sword on the back and katana in hand, cedar forest and crows |
| ⬜ | `ex_jurchen` | 백두산 포수 | Jurchen mountain hunter of Paektu, thick fur coat and fur hat, matchlock musket on the shoulder, tiger-claw necklace, snowy pine forest |
| ⬜ | `ex_ryukyu` | 삼선 악사 | Ryukyu sanshin musician, bright bingata patterned robe, red headwrap, three-stringed snakeskin sanshin, gentle smile, tropical shore at dusk |
| ⬜ | `ex_luzon` | 갈레온 항해사 | Manila galleon navigator, weathered leather coat, wide hat, brass astrolabe and rolled sea chart, ship rigging behind |
| ⬜ | `ex_portugal` | 예수회 천문가 | Jesuit astronomer in Macau, black cassock, round spectacles, holding a brass armillary sphere, star chart scroll, candlelit observatory |
| ⬜ | `ex_daiviet` | 등불 무녀 | Dai Viet lantern shrine maiden of Hoi An, flowing ao robe in saffron and teal, holding a glowing silk lantern, floating lanterns on a dark river |
| ⬜ | `ex_siam` | 아유타야 권사 | Ayutthaya Muay Boran boxer, bare chest with sacred tattoos, rope-bound fists, mongkol headband, golden temple spires behind |
| ⬜ | `ex_banten` | 크리스 장인 | Bantenese kris smith warrior, batik headcloth and sarong, wavy-bladed kris in hand, glowing forge sparks, volcano behind |
