# 천상 — 그려야 할 그림 (자동 생성)

`tools/art_status.py`가 assets/ 폴더를 보고 만든 목록이다. **여기 있는 것만 그린다.** 손으로 고치지 말 것.
남은 그림 0장 / 전체 268장. 이미 있는 그림은 ART.md의 "✅ 이미 있음" 목록에 있고, 다시 그리지 않는다.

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
