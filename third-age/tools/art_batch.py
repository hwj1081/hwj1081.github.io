#!/usr/bin/env python3
"""ChatGPT 에 한 번에 붙여 넣을 그림 주문서(ART-BATCH.md)를 만든다.

    python3 tools/art_batch.py          아직 없는 그림만
    python3 tools/art_batch.py --all    전부

ART.md 를 고치면 다시 돌린다. 한 주문서에 10장씩 묶는다.
"""
import sys
from artlib import ROOT, items, have

CHUNK = 10
GROUP_NAME = {'A': '표지·지도·문장', 'B': '도시', 'C': '장수', 'D': '전장', 'E': '사건', 'F': '각성·타락', 'G': '보물', 'H': '새 장수'}

HEAD = """아래 목록의 그림을 1번부터 끝까지 차례로 그려줘.
- 이 목록에 적힌 파일만 그려. 목록에 없는 그림(예전에 그린 장수·도시 등)은 절대 다시 그리지 마.
- 같은 파일명을 두 번 그리지 마. 이 대화에서 이미 그린 번호는 건너뛰어.
- 한 장 그릴 때마다 바로 위에 "번호. 파일명"을 한 줄 적어.
- 중간에 확인하거나 묻지 말고, 한 장이 끝나면 곧바로 다음 번호를 그려.
- 각 줄의 Format(크기·구도)을 지켜. 그림 안에 글자는 넣지 마.
- 멈추게 되면 내가 "계속"이라고만 보낼 테니, 마지막으로 그린 번호의 다음 번호부터 이어서 그려.
- 마지막 번호까지 그리면 "끝"이라고만 적고 멈춰.
"""
HEAD_F = """첨부한 장수 그림들과 같은 얼굴·같은 인물로, 아래 목록을 1번부터 차례로 그려줘.
- 각 번호의 [원래 그림] 파일과 같은 인물이어야 해.
- 한 장 그릴 때마다 바로 위에 파일명만 한 줄 적어.
- 중간에 묻지 말고 곧바로 다음 번호를 그려. 멈추면 내가 "계속"이라고 할게.
- Format: 1024x1536 portrait, 장수 카드와 같은 구도. 그림 안에 글자는 넣지 마.
"""


def main():
    everything = '--all' in sys.argv
    got = set() if everything else have()
    todo = [x for x in items() if x['name'] not in got]
    lines = [
        '# 그림 주문서 — ChatGPT에 통째로 붙여 넣기',
        '',
        f'`tools/art_batch.py`가 `ART.md`에서 만든 파일입니다. 남은 그림 **{len(todo)}장**을 10장씩 묶었습니다.',
        '',
        '## 쓰는 법',
        '',
        '1. ChatGPT 프로젝트 지침은 `ART.md` 0장의 것을 씁니다(화풍이 들어 있음).',
        '2. 프로젝트 안에서 새 대화를 열고, 아래 상자 하나를 **통째로** 복사해 붙여 넣습니다.',
        '3. ChatGPT가 한 장씩 이어서 그립니다. 멈추면 **"계속"**만 보내면 됩니다.',
        '   (ChatGPT는 한 답변에 그릴 수 있는 장수와 시간당 장수에 제한이 있어, 몇 장마다 멈추는 것은 정상입니다.)',
        '4. 상자 하나가 끝나면 그림을 모두 내려받아 저장소 `third-age/art-src`에 올립니다. 파일명은 ChatGPT가 그림 위에 적어 준 이름으로 바꿔 주세요.',
        '   이름을 바꾸기 번거로우면 순서대로 올리고 "묶음 ○ 순서대로"라고 알려 주세요.',
        '5. 대화가 길어지면 그림이 흐려지거나 지시를 잊으니, 상자마다 **새 대화**를 여는 것이 좋습니다.',
        '6. **이미 만든 그림은 이 파일에 없습니다.** 저장소에 들어온 그림(`art/manifest.json`, `art-src/`)을 빼고 만들었으니, 아래 상자만 쓰고 예전 대화의 목록은 다시 붙여 넣지 마세요.',
        '   예전 대화에 이어서 붙이면 ChatGPT가 앞의 목록까지 다시 그릴 수 있으니, 꼭 **새 대화**에서 시작하세요.',
        '',
    ]
    done = {}
    for x in items():
        if x['name'] in got:
            done[x['group']] = done.get(x['group'], 0) + 1
    if done and not everything:
        lines += ['## 이미 있는 그림 (다시 만들지 않음)', '']
        lines += [f'- 묶음 {g} {GROUP_NAME[g]}: {n}장 완료' for g, n in sorted(done.items())]
        lines.append('')
    groups = []
    for x in todo:
        if not groups or groups[-1][0] != x['group']:
            groups.append((x['group'], []))
        groups[-1][1].append(x)
    for g, xs in groups:
        lines += [f'## 묶음 {g} — {GROUP_NAME[g]} ({len(xs)}장)', '']
        if g == 'F':
            lines += ['원래 장수 그림(`o-...`)을 함께 첨부해야 합니다. 각 상자 위에 첨부할 파일을 적었습니다.', '']
        for k in range(0, len(xs), CHUNK):
            part = xs[k:k + CHUNK]
            lines.append(f'### {g}-{k // CHUNK + 1} ({part[0]["name"]} ~ {part[-1]["name"]})')
            lines.append('')
            if g == 'F':
                lines.append('첨부: ' + ', '.join(f'`{x["ref"]}`' for x in part))
                lines.append('')
            lines.append('```')
            lines.append(HEAD_F if g == 'F' else HEAD)
            cur = None
            for i, x in enumerate(part, 1):
                if g == 'F':
                    lines.append(f'{i}. {x["file"]} [원래 그림 {x["ref"]}] — {x["prompt"]}')
                    continue
                if x['format'] != cur:  # 형식이 바뀔 때만 한 번 적는다
                    cur = x['format']
                    lines += (['' ] if i > 1 else []) + [f'[{i}번부터] {cur}', '']
                lines.append(f'{i}. {x["file"]} — {x["prompt"]}')
            lines.append('```')
            lines.append('')
    (ROOT / 'ART-BATCH.md').write_text('\n'.join(lines), encoding='utf-8')
    print(f'ART-BATCH.md: {len(todo)}장, 상자 {sum((len(xs) + CHUNK - 1) // CHUNK for _, xs in groups)}개')


if __name__ == '__main__':
    main()
