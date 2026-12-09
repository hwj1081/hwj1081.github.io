#!/usr/bin/env python3
"""제3시대 연대기 그림 넣기.

    python3 tools/add_art.py                 art-src/ 의 그림을 모두 변환해 art/ 에 넣고 원본을 지운다
    python3 tools/add_art.py --assign B      이름이 제각각인 그림을 파일 이름순으로 묶음 B 목록 순서에 맞춰 이름 붙인 뒤 변환
    python3 tools/add_art.py --list          들어온 그림과 빠진 그림을 묶음별로 보여 준다
    python3 tools/add_art.py --keep          원본을 지우지 않는다

이름(확장자 뺀 파일 이름)은 ART.md 표의 파일명과 같아야 한다. 모르는 이름은 건너뛴다.
세로(장수·각성·전장·표지)는 2:3, 가로(도시·사건·지도)는 3:2, 정사각(문장·보물)은 1:1로 가운데를 잘라 WebP로 저장한다.
장수처럼 얼굴이 있는 그림은 위쪽을 기준으로 자른다. art/t/ 에 카드·목록용 작은 그림도 만든다. Pillow가 필요하다.
"""
import json
import re
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC, OUT, THUMB = ROOT / 'art-src', ROOT / 'art', ROOT / 'art' / 't'
EXTS = {'.png', '.jpg', '.jpeg', '.webp'}

# 접두사별 규격: (가로, 세로, 작은 그림 가로, 세로, 위쪽 기준 자르기, 품질)
SPECS = [
    (('o-', 'aw-', 'fall-'), (768, 1152, 240, 360, True, 80)),
    (('bf-', 'title'), (768, 1152, 0, 0, False, 78)),
    (('map',), (1536, 1024, 0, 0, False, 82)),
    (('city-', 'ev-'), (1200, 800, 360, 240, False, 78)),
    (('emblem-', 'it-'), (512, 512, 128, 128, False, 82)),
]


def spec(name):
    for prefixes, s in SPECS:
        if name.startswith(prefixes):
            return s
    return None


def groups():
    """ART.md에서 묶음별 파일명 목록을 순서대로 읽는다."""
    text = (ROOT / 'ART.md').read_text(encoding='utf-8')
    out, cur = {}, None
    for line in text.splitlines():
        m = re.match(r'## 묶음 ([A-Z])', line)
        if m:
            cur = m.group(1); out[cur] = []
            continue
        if cur:
            for f in re.findall(r'^\| `([a-z0-9-]+)\.png`', line):
                out[cur].append(f)
    return out


def fit(img, w, h, top):
    img = img.convert('RGB')
    sw, sh = img.size
    scale = max(w / sw, h / sh)
    nw, nh = round(sw * scale), round(sh * scale)
    img = img.resize((nw, nh), Image.LANCZOS)
    left = (nw - w) // 2
    upper = 0 if top and nh > h else (nh - h) // 2
    if top and nh > h:
        upper = min(nh - h, round((nh - h) * 0.15))
    return img.crop((left, upper, left + w, upper + h))


def convert(path, name, keep):
    s = spec(name)
    if not s:
        print(f'  건너뜀(규격 없음): {path.name}')
        return False
    w, h, tw, th, top, q = s
    with Image.open(path) as im:
        full = fit(im, w, h, top)
    OUT.mkdir(exist_ok=True); THUMB.mkdir(exist_ok=True)
    full.save(OUT / f'{name}.webp', 'WEBP', quality=q, method=6)
    if tw:
        full.resize((tw, th), Image.LANCZOS).save(THUMB / f'{name}.webp', 'WEBP', quality=76, method=6)
    kb = (OUT / f'{name}.webp').stat().st_size // 1024
    print(f'  {path.name} → art/{name}.webp ({w}×{h}, {kb}KB)')
    if not keep:
        path.unlink()
    return True


def write_manifest():
    names = sorted(p.stem for p in OUT.glob('*.webp'))
    (OUT / 'manifest.json').write_text(json.dumps({'names': names}, ensure_ascii=False, indent=0) + '\n', encoding='utf-8')
    return names


def main(argv):
    keep = '--keep' in argv
    G = groups()
    known = {n for lst in G.values() for n in lst}
    if '--list' in argv:
        have = {p.stem for p in OUT.glob('*.webp')}
        for g, lst in G.items():
            got = [n for n in lst if n in have]
            print(f'묶음 {g}: {len(got)}/{len(lst)}')
            miss = [n for n in lst if n not in have]
            if miss:
                print('   빠짐:', ', '.join(miss))
        return
    files = sorted(p for p in SRC.glob('*') if p.suffix.lower() in EXTS)
    if '--assign' in argv:
        g = argv[argv.index('--assign') + 1].upper()
        lst = [n for n in G.get(g, []) if not (OUT / f'{n}.webp').exists()]
        files = [p for p in files if p.stem.lower() not in known]
        print(f'묶음 {g}: 이름 없는 그림 {len(files)}장을 빠진 이름 {len(lst)}개에 순서대로 붙입니다.')
        pairs = list(zip(files, lst))
    else:
        pairs = []
        for p in files:
            n = p.stem.lower().strip()
            if n in known:
                pairs.append((p, n))
            else:
                print(f'  모르는 이름이라 건너뜀: {p.name}')
    done = sum(convert(p, n, keep) for p, n in pairs)
    names = write_manifest()
    print(f'변환 {done}장. art/ 에 그림 {len(names)}장.')


if __name__ == '__main__':
    main(sys.argv[1:])
