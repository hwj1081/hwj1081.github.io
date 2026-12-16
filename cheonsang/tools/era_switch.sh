#!/usr/bin/env bash
# 새 시대 전환: 시험판 cheonsang/next/ 를 본 주소 cheonsang/ 로 옮긴다.
# 쓰는 법: tools/era_switch.sh [대상 폴더]
#   대상 폴더를 주지 않으면 cheonsang/ 에 바로 덮어쓴다 (초기화 날).
#   예행: tools/era_switch.sh /tmp/x  → /tmp/x 에 cheonsang 전체를 복사한 뒤 바꿔 본다.
# 바꾸는 것: js/ (next/js로 통째로), css/style.css, index.html (제목·검색 허용·manifest 되돌림), sw.js (캐시 번호·목록)
# 건드리지 않는 것: assets/, manifest.json, 아이콘, next/ (시험판은 그대로 남긴다), 맨 위 index.html
set -euo pipefail
SRC="$(cd "$(dirname "$0")/.." && pwd)"          # cheonsang/
DST="${1:-$SRC}"
VER="${CACHE_VER:-v178}"
if [ "$DST" != "$SRC" ]; then

  rm -rf "$DST" && mkdir -p "$DST" && cp -a "$SRC/." "$DST/"
fi
N="$SRC/next"
[ -f "$N/js/env.js" ] || { echo "next/js/env.js 없음"; exit 1; }

# 1) js: next/js 로 통째로 바꾼다 (gamble.js·union.js 같은 옛 파일은 사라진다)
rm -rf "$DST/js"
cp -r "$N/js" "$DST/js"
rm -rf "$DST/js/__pycache__"

# 2) css
cp "$N/css/style.css" "$DST/css/style.css"

# 3) index.html: 시험판 표시를 걷고 본 게임 머리말로
python3 - "$N/index.html" "$DST/index.html" <<'PY'
import sys
src, dst = sys.argv[1], sys.argv[2]
s = open(src, encoding='utf-8').read()
s = s.replace('<title>천상 새 시대 (시험판)</title>', '<title>천상 — 16세기 상단 RPG</title>')
s = s.replace('<meta name="robots" content="noindex">\n', '')
s = s.replace('href="../icon-180.png"', 'href="icon-180.png"').replace('href="../icon-192.png"', 'href="icon-192.png"')
if 'rel="manifest"' not in s:
    s = s.replace('<link rel="icon"', '<link rel="manifest" href="manifest.json">\n<link rel="icon"', 1)
assert '시험판' not in s and 'noindex' not in s and 'manifest.json' in s and '../' not in s, '머리말 바꾸기 실패'
open(dst, 'w', encoding='utf-8').write(s)
PY

# 3-1) index.html: 시작할 때 쓰는 모듈 미리 받기 목록을 지금 js/ 에 맞춘다
python3 "$SRC/tools/preload.py" "$DST/index.html" "$DST/js"

# 4) sw.js: 캐시 번호, 파일 목록을 지금 js/ 에 맞춘다
python3 - "$DST" "$VER" <<'PY'
import sys, os, re
d, ver = sys.argv[1], sys.argv[2]
p = os.path.join(d, 'sw.js'); s = open(p, encoding='utf-8').read()
s = re.sub(r"PREFIX \+ 'v\d+'", f"PREFIX + '{ver}'", s)
js = sorted(f for f in os.listdir(os.path.join(d, 'js')) if f.endswith('.js'))
lead = ['main.js', 'env.js']
js = lead + [f for f in js if f not in lead]
ui = [f"'assets/ui/{f}'" for f in sorted(os.listdir(os.path.join(d, 'assets/ui'))) if f.startswith('ink')]
shell = "const SHELL = [\n  './', 'index.html', 'manifest.json', 'icon-192.png', 'css/style.css',\n  " + ', '.join(f"'js/{f}'" for f in js) + ', ' + ', '.join(ui) + ',\n];'
s, n = re.subn(r"const SHELL = \[.*?\];", shell, s, flags=re.S)
assert n == 1
open(p, 'w', encoding='utf-8').write(s)
PY
# 손 확인: 상대 경로만, 시험판 경로가 남지 않았는지
! grep -n "'/cheonsang\|\"/cheonsang" "$DST/index.html" "$DST/sw.js"
# 배포 번호(env.js BUILD)를 캐시 번호와 맞춘다 (관리자 「모두 새로고침」 비교용)
sed -i "s/export const BUILD = [0-9]*;/export const BUILD = ${VER#v};/" "$DST/js/env.js"
echo "전환 완료 → $DST (캐시 $VER)"
