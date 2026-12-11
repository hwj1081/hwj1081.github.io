#!/usr/bin/env python3
"""ART.md 정리: assets/ 폴더를 보고 그림마다 '있음 / 그려야 함'을 다시 적는다.

    python3 tools/art_status.py        ART.md를 고쳐 쓰고 ART_TODO.md(그려야 할 그림만)를 만든다

- 표마다 '그려야 할 그림'과 '이미 있음 — 다시 그리지 말 것'으로 나눈다
- 이순신·곽재우·척계광처럼 다른 이름의 그림을 대신 쓰는 전설 전직은 '대체 사용 중'으로 '있음' 쪽에 둔다
- 맨 위 '한눈에 보기' 표와 각 장의 장 수를 다시 센다
- tools/add_art.py 로 그림을 넣거나 --scan 하면 자동으로 함께 돈다
"""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ART, TODO = ROOT / 'ART.md', ROOT / 'ART_TODO.md'
ROW = re.compile(r'^\|\s*(✓\(대체\)|✓|✅ 있음|🔁 대체|⬜ 그리기|)\s*\|\s*`([^`]+)`\s*\|\s*(.*?)\s*\|\s*(.*?)\s*\|\s*$')
HEAD = re.compile(r'^### (3\.\d+) (.+?) (\d+)장(.*?)— 우선순위 (.+)$')


def have():
    pts = {p.stem for p in (ROOT / 'assets' / 'portraits').glob('*.webp')}
    cts = {p.stem for p in (ROOT / 'assets' / 'cities').glob('*.webp')}
    scs = {'scene_' + p.stem for p in (ROOT / 'assets' / 'scenes').glob('*.webp')}   # 장면 그림 (v0.25)
    src = (ROOT / 'js' / 'data.js').read_text(encoding='utf-8')
    m = re.search(r'export const LEGEND_FORM = \{(.*?)\n\};', src, re.S)
    alt = {f'{t}_legend': a for t, a in re.findall(r"^  ([a-z_]+):\s*\{[^\n]*?art: '([a-z_]+)'", m.group(1), re.M)} if m else {}
    return pts | cts | scs | ({'map'} if (ROOT / 'assets' / 'map.webp').exists() else set()), alt


def status(key, files, alt):
    if key in files:
        return 'have'
    if key in alt and alt[key] in files:
        return 'alt'
    return 'need'


def block(rows, col, files, alt):
    """표 하나를 '그려야 할 그림' + '이미 있음'으로 다시 쓴다"""
    need = [r for r in rows if status(r[0], files, alt) == 'need']
    done = [r for r in rows if status(r[0], files, alt) != 'need']
    head = f'| 할 일 | 파일 이름 | {col} | 프롬프트 (앞부분) |\n|---|---|---|---|\n'
    out = [f'<!-- art:table {col} -->']
    if need:
        out.append(f'**⬜ 그려야 할 그림 {len(need)}장**\n')
        out.append(head + ''.join(f'| ⬜ 그리기 | `{k}` | {n} | {p} |\n' for k, n, p in need).rstrip('\n'))
    else:
        out.append('**모두 들어 있음 — 이 표는 그리지 않는다**')
    if done:
        names = ', '.join(f'`{k}`' for k, _, _ in done)
        out.append(f'\n**✅ 이미 있음 — 다시 그리지 말 것 ({len(done)}장):** {names}\n')
        out.append('<details><summary>이미 있는 그림의 프롬프트 보기 (참고용, 그리지 말 것)</summary>\n')
        out.append(head.replace('할 일', '상태') + ''.join(
            f"| {'🔁 대체' if status(k, files, alt) == 'alt' else '✅ 있음'} | `{k}` | {n} | {p} |\n" for k, n, p in done).rstrip('\n'))
        out.append('\n</details>')
    out.append('<!-- /art:table -->')
    return '\n'.join(out), need, done


def main():
    files, alt = have()
    lines = ART.read_text(encoding='utf-8').split('\n')
    out, i = [], 0
    sections = []          # [번호, 이름, 꼬리, 우선순위, 전체, 있음, 그려야 할 [(k, 이름, 프롬프트)], 표 이름]
    sub = ''
    while i < len(lines):
        L = lines[i]
        h = HEAD.match(L)
        if h:
            sections.append([h.group(1), h.group(2), h.group(4), h.group(5), 0, 0, [], []])
            out.append(L); i += 1; sub = ''; continue
        if L.startswith('## ') and sections:
            sections.append(None)          # 3장 그림 목록이 끝남
        if re.fullmatch(r'\*\*[^*]+\*\*', L.strip()) and not L.startswith(('**⬜', '**✅', '**모두', '**장면 공통')):
            sub = L.strip('* ')
        # 이미 정리된 표
        if L.startswith('<!-- art:table'):
            col = L[len('<!-- art:table'):].strip(' ->')
            j, rows = i + 1, []
            while not lines[j].startswith('<!-- /art:table'):
                m = ROW.match(lines[j])
                if m and m.group(3) != col:
                    rows.append((m.group(2), m.group(3), m.group(4)))
                j += 1
            seen, uniq = set(), []
            for r in rows:
                if r[0] not in seen:
                    seen.add(r[0]); uniq.append(r)
            i = j + 1
        # 처음 보는 날 표
        elif L.startswith('| | 파일 이름 |'):
            col = [c.strip() for c in L.strip('|').split('|')][2]
            j, uniq = i + 2, []
            while j < len(lines) and lines[j].startswith('|'):
                m = ROW.match(lines[j])
                if m:
                    uniq.append((m.group(2), m.group(3), m.group(4)))
                j += 1
            i = j
        else:
            out.append(L); i += 1; continue
        text, need, done = block(uniq, col, files, alt)
        out.append(text)
        S = sections[-1]
        S[4] += len(uniq); S[5] += len(done); S[6] += [(k, n, p, sub) for k, n, p in need]
    sections = [s for s in sections if s]
    # 지도(표가 없음)
    for S in sections:
        if S[1] == '지도':
            S[4] = 1; S[5] = 1 if 'map' in files else 0
            if not S[5]:
                S[6] = [('map', '지도', '3.0 절의 지도 프롬프트를 그대로 쓴다', '')]
    text = '\n'.join(out)
    # 각 장 제목의 장 수, 지도 상태 줄
    for S in sections:
        text = re.sub(r'^### ' + re.escape(S[0]) + r' (.+?) \d+장', lambda m: f'### {S[0]} {m.group(1)} {S[4]}장', text, flags=re.M)
    text = re.sub(r'\n> 지도 상태: [^\n]*', '', text)
    text = re.sub(r'(### 3\.0 [^\n]*\n)', lambda m: m.group(1) + '\n> 지도 상태: ' + (
        '**✅ 이미 있음 (assets/map.webp) — 다시 그리지 말 것**' if 'map' in files else '**⬜ 그려야 함**') + '\n', text, count=1)
    # 한눈에 보기
    tot = [sum(s[4] for s in sections), sum(s[5] for s in sections)]
    summary = ['| 종류 | 전체 | ✅ 있음 | ⬜ 그려야 함 | 우선순위 |', '|---|---|---|---|---|']
    for S in sections:
        summary.append(f'| {S[1]} | {S[4]} | {S[5]} | {S[4] - S[5]} | {S[3]} |')
    summary.append(f'| **합계** | **{tot[0]}** | **{tot[1]}** | **{tot[0] - tot[1]}** | |')
    text = re.sub(r'## 0\. 한눈에 보기\n\n(?:\|[^\n]*\n)+', '## 0. 한눈에 보기\n\n' + '\n'.join(summary) + '\n', text, count=1)
    ART.write_text(text, encoding='utf-8')

    # ART_TODO.md: 그려야 할 그림만, 우선순위 순
    style = re.search(r'\*\*공통 스타일 문구 \(초상화\)\*\*\n\n```\n(.*?)\n```', text, re.S).group(1)
    cstyle = re.search(r'\*\*공통 스타일 문구 \(도시 배경\)\*\*\n\n```\n(.*?)\n```', text, re.S).group(1)
    t = ['# 천상 — 그려야 할 그림 (자동 생성)', '',
         '`tools/art_status.py`가 assets/ 폴더를 보고 만든 목록이다. **여기 있는 것만 그린다.** 손으로 고치지 말 것.',
         f'남은 그림 {tot[0] - tot[1]}장 / 전체 {tot[0]}장. 이미 있는 그림은 ART.md의 "✅ 이미 있음" 목록에 있고, 다시 그리지 않는다.', '',
         '## GPT에게 줄 때 붙일 말', '', '```',
         '아래 목록에 있는 그림만 그려 줘. 목록에 없는 그림은 이미 있으니 그리지 마.',
         '한 장씩, 파일 이름을 표의 "파일 이름" 그대로 붙여 줘 (예: joseon_strategist.png).',
         '각 프롬프트 뒤에 아래 공통 스타일 문구를 붙여서 같은 화풍으로 그려 줘.',
         '그림 안에 글자, 워터마크, 테두리를 넣지 마.', '```', '',
         '공통 스타일 문구 (초상화, 세로 2:3):', '', '```', style, '```', '',
         '공통 스타일 문구 (도시 배경, 가로 16:9):', '', '```', cstyle, '```', '',
         '정예·영웅·전설 전직은 원래 병종 그림(assets/portraits/<병종>.webp)을 참조로 함께 올리고 "같은 인물, 같은 화풍으로, 더 높은 계급의 모습"이라고 덧붙인다.',
         '원래 병종 그림이 아직 없으면(⬜ 일반 병종 목록에 있으면) 그 병종의 기본 그림을 먼저 그리고, 그것을 참조로 정예·영웅·전설을 그린다.', '']
    for S in sorted(sections, key=lambda s: s[3]):
        if not S[6]:
            continue
        t.append(f'## {S[1]} — {len(S[6])}장 · 우선순위 {S[3]}\n')
        body = re.search(r'^### ' + re.escape(S[0]) + r' .*?(?=^### |^## |\Z)', text, re.S | re.M).group(0)
        pre = re.search(r'문구\(앞에 붙임\): `(.*?)`', body)
        tail = re.search(r'\*\*장면 공통 문구\*\*\n\n```\n(.*?)\n```', body, re.S)
        if tail:
            t.append(f'각 프롬프트 **뒤에** 이 문구를 붙인다 (가로 16:9): `{tail.group(1)}`\n')
        if pre:
            t.append(f'각 프롬프트 **앞에** 이 문구를 붙인다: `{pre.group(1)}`\n')
        t.append('| | 파일 이름 | 이름 | 프롬프트 (앞부분) |\n|---|---|---|---|')
        t += [f'| ⬜ | `{k}` | {n}{f" ({sb})" if sb else ""} | {p} |' for k, n, p, sb in S[6]]
        t.append('')
    TODO.write_text('\n'.join(t), encoding='utf-8')
    return tot


if __name__ == '__main__':
    a, b = main()
    print(f'ART.md 정리: 전체 {a}장, 있음 {b}장, 그려야 함 {a - b}장 → ART_TODO.md')
