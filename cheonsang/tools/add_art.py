#!/usr/bin/env python3
"""천상 그림 넣기.

    python3 tools/add_art.py <그림 파일> <이름>     그림 하나를 규격에 맞춰 변환해 넣는다
    python3 tools/add_art.py --list                  넣을 수 있는 이름과 들어 있는 그림을 보여 준다
    python3 tools/add_art.py --scan                  assets/ 폴더를 보고 js/art-list.js, js/bgm-list.js, ART.md 표시, ART_TODO.md를 다시 쓴다

이름이 도시면 1280x720 도시 배경, scene_으로 시작하면 1280x720 장면 그림(assets/scenes/), item_으로 시작하면 256x256 장비 아이콘(ITEM_ART.md), map이면 1020x1734 지도(assets/map.webp), 그 밖은 512x768 초상화로 가운데를 잘라 WebP로 저장한다.
초상화는 얼굴이 잘리지 않도록 위쪽을 기준으로 자른다. Pillow가 필요하다 (pip install pillow).
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PT_DIR, CITY_DIR = ROOT / 'assets' / 'portraits', ROOT / 'assets' / 'cities'
PT_SIZE, CITY_SIZE = (512, 768), (1280, 720)
MAP_SIZE = (1020, 1734)   # 지도: 이름 map
ITEM_DIR, ITEM_SIZE = ROOT / 'assets' / 'items', (256, 256)
SCENE_DIR = ROOT / 'assets' / 'scenes'   # 장면 그림 (v0.25): 이름 scene_<키>, 저장은 <키>.webp, 1280x720


def block_keys(src, name):
    m = re.search(r'export const ' + name + r' = \{(.*?)\n\};', src, re.S)
    return re.findall(r'^  ([a-z_]+):', m.group(1), re.M) if m else []


def known():
    src = (ROOT / 'js' / 'data.js').read_text(encoding='utf-8')
    cities = block_keys(src, 'CITIES')
    jobs = block_keys(src, 'JOBS')
    units = [u for u in block_keys(src, 'UNITS') if not u.startswith('hero_')]
    ex = (ROOT / 'js' / 'explore-data.js').read_text(encoding='utf-8')   # 견문 장수 (v0.29)
    units += block_keys(ex, 'EX_UNITS')
    enemies = block_keys(src, 'ENEMIES')
    for nm in ('FIELD_HUNTS', 'POLAR_HUNTS'):   # 사냥터 우두머리: fb_<사냥터 id> (v0.34), 극지 사냥터도
        m = re.search(r'const ' + nm + r' = \[(.*?)\n\];', src, re.S)
        enemies += ['fb_' + i for i in re.findall(r"^  \['([a-z0-9_]+)'", m.group(1), re.M)] if m else []
    try:   # 들판 우두머리는 data.js가 실행될 때 만들어지므로 node로 직접 묻는다 (깊은 골로 옮긴 전설 요괴 사냥터 등)
        import subprocess
        out = subprocess.run(['node', '--input-type=module', '-e', "const D = await import(process.argv[1]); console.log(Object.keys(D.ENEMIES).filter(k => k.startsWith('fb_')).join(' '))", (ROOT / 'js' / 'data.js').as_uri()],
                             capture_output=True, text=True, timeout=30).stdout.split()
        enemies += [k for k in out if k not in enemies]
    except Exception:
        pass
    heroes = [f'hero_{g}_{j}{t}' for g in 'mf' for j in jobs for t in ('', '_elite', '_hero', '_legend')]   # 주인공: 성별×직업×전직 단계
    elites = [f'{u}_elite' for u in units if re.search(r'^  ' + u + r':.*rarity: 1,', src, re.M)]
    tiers = elites + [e[:-6] + '_hero' for e in elites] + [e[:-6] + '_legend' for e in elites]
    return cities, units + heroes + enemies + tiers


def scene_keys():
    src = (ROOT / 'js' / 'scenes.js').read_text(encoding='utf-8')
    m = re.search(r'export const SCENES = \{(.*?)\n\};', src, re.S)
    return re.findall(r'^  ([a-z0-9_]+):', m.group(1), re.M) if m else []


def scan():
    pts = sorted(p.stem for p in PT_DIR.glob('*.webp'))
    cts = sorted(p.stem for p in CITY_DIR.glob('*.webp'))
    its = sorted(p.stem for p in ITEM_DIR.glob('*.webp'))
    scs = sorted(p.stem for p in SCENE_DIR.glob('*.webp'))
    fmt = lambda xs: '[' + ', '.join(f"'{x}'" for x in xs) + ']'
    for js in [ROOT / 'js'] + ([ROOT / 'next' / 'js'] if (ROOT / 'next' / 'js').exists() else []):   # 시험판(next/)도 같은 그림을 쓴다
      (js / 'art-list.js').write_text(
          '// 들어 있는 그림 목록. tools/add_art.py가 assets/ 폴더를 보고 자동으로 다시 쓴다. 손으로 고쳐도 된다.\n'
          f'export const PORTRAITS = {fmt(pts)};\nexport const CITY_ARTS = {fmt(cts)};\nexport const ITEM_ARTS = {fmt(its)};\nexport const SCENE_ARTS = {fmt(scs)};\n', encoding='utf-8')
    bgm = sorted(p.stem for p in (ROOT / 'assets' / 'bgm').glob('*.mp3'))
    (ROOT / 'js' / 'bgm-list.js').write_text(
        '// 들어 있는 배경음 목록 (assets/bgm/*.mp3). tools/add_art.py --scan 이 자동으로 다시 쓴다. 손으로 고쳐도 된다.\n'
        f'export const BGM_FILES = {fmt(bgm)};\n', encoding='utf-8')
    try:   # ART.md의 '있음 / 그려야 함' 표시와 ART_TODO.md도 함께 다시 정리
        sys.path.insert(0, str(Path(__file__).resolve().parent))   # python3 -I 로 돌려도 찾도록
        import art_status
        art_status.main()
    except Exception as e:   # 정리에 실패해도 그림 넣기는 끝낸다
        print('ART.md 정리 실패:', e)
    try:   # 신화 그림 요청서(MYTH_ART.md)도 다시 센다
        import subprocess
        subprocess.run(['node', str(ROOT / 'tools' / 'myth_art.mjs')], check=False)
    except Exception as e:
        print('MYTH_ART.md 정리 실패:', e)
    return pts, cts


def fit(img, size, top_bias):
    from PIL import Image
    w, h = img.size
    tw, th = size
    scale = max(tw / w, th / h)
    img = img.resize((max(tw, round(w * scale)), max(th, round(h * scale))), Image.LANCZOS)
    w, h = img.size
    x = (w - tw) // 2
    y = round((h - th) * (0.2 if top_bias else 0.5))
    return img.crop((x, y, x + tw, y + th))


def add(path, name):
    from PIL import Image
    cities, portraits = known()
    if name.startswith('item_'):   # 장비 아이콘: 가운데를 정사각형으로
        if not re.fullmatch(r'item_[a-z0-9_]+', name):
            sys.exit(f'장비 아이콘 이름이 이상합니다: {name}  (ITEM_ART.md의 이름표 참고)')
        img = Image.open(path).convert('RGBA')
        out = fit(img, ITEM_SIZE, top_bias=False)
        dest = ITEM_DIR / f'{name}.webp'
        dest.parent.mkdir(parents=True, exist_ok=True)
        for q in (86, 78, 70):
            out.save(dest, 'WEBP', quality=q, method=6)
            if dest.stat().st_size <= 40_000:
                break
        scan()
        print(f'장비 아이콘 {name} → {dest.relative_to(ROOT)} ({dest.stat().st_size // 1024}KB)')
        return
    if name == 'map':   # 지도 (v0.27): 자르지 않고 1020x1734로 맞춘다 (도시 자리가 tools/map_guide.png와 같아야 하므로)
        img = Image.open(path).convert('RGB').resize(MAP_SIZE, Image.LANCZOS)
        dest = ROOT / 'assets' / 'map.webp'
        for q in (84, 76, 68, 60):
            img.save(dest, 'WEBP', quality=q, method=6)
            if dest.stat().st_size <= 450_000:
                break
        temp = ROOT / 'tools' / 'map_temp.txt'   # make_map.cjs가 만든 임시 지도인지 표시
        if Path(path).resolve() == (ROOT / 'assets' / 'map.png').resolve():
            temp.write_text('assets/map.webp는 tools/make_map.cjs로 그린 임시 지도다. 새 지도를 add_art.py로 넣으면 이 파일이 지워진다.\n', encoding='utf-8')
        elif temp.exists():
            temp.unlink()
        print(f'지도 → {dest.relative_to(ROOT)} ({dest.stat().st_size // 1024}KB)')
        scan()
        return
    if name.startswith('scene_'):   # 장면 그림: 가로 16:9
        key = name[6:]
        if key not in scene_keys():
            sys.exit(f'모르는 장면 이름: {name}  (ART.md 「장면 그림」 표 참고)')
        img = Image.open(path).convert('RGB')
        out = fit(img, CITY_SIZE, top_bias=False)
        dest = SCENE_DIR / f'{key}.webp'
        dest.parent.mkdir(parents=True, exist_ok=True)
        for q in (82, 74, 66, 58):
            out.save(dest, 'WEBP', quality=q, method=6)
            if dest.stat().st_size <= 200_000:
                break
        scan()
        print(f'장면 {name} → {dest.relative_to(ROOT)} ({dest.stat().st_size // 1024}KB)')
        return
    if re.fullmatch(r'[a-z0-9_]+_(myth|awake)', name):   # 새 시대 신화·각성 그림 (MYTH_ART.md·ART_REQ.md): 초상화로 넣는다
        portraits = set(portraits) | {name}
    if name not in cities and name not in portraits:
        sys.exit(f'모르는 이름: {name}\n--list로 넣을 수 있는 이름을 확인하세요.')
    is_city = name in cities
    img = Image.open(path).convert('RGB')
    out = fit(img, CITY_SIZE if is_city else PT_SIZE, top_bias=not is_city)
    dest = (CITY_DIR if is_city else PT_DIR) / f'{name}.webp'
    dest.parent.mkdir(parents=True, exist_ok=True)
    for q in (82, 74, 66, 58):
        out.save(dest, 'WEBP', quality=q, method=6)
        if dest.stat().st_size <= (200_000 if is_city else 100_000):
            break
    scan()
    print(f'{"도시 배경" if is_city else "초상화"} {name} → {dest.relative_to(ROOT)} ({dest.stat().st_size // 1024}KB)')


def main():
    a = sys.argv[1:]
    if a == ['--scan']:
        pts, cts = scan()
        print(f'초상화 {len(pts)}장, 도시 배경 {len(cts)}장을 art-list.js에 적었습니다. 배경음은 bgm-list.js에.')
    elif a == ['--list']:
        cities, portraits = known()
        pts, cts = scan()
        mark = lambda x, have: ('✓ ' if x in have else '  ') + x
        print('도시 배경:\n' + '\n'.join(mark(c, cts) for c in cities))
        print('초상화:\n' + '\n'.join(mark(p, pts) for p in portraits))
    elif len(a) == 2:
        add(a[0], a[1])
    else:
        print(__doc__)


if __name__ == '__main__':
    main()
