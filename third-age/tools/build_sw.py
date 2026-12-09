#!/usr/bin/env python3
"""sw.js의 CORE 목록을 실제 파일에 맞춰 다시 쓴다. 코드를 바꾼 뒤 배포 전에 돌린다.
   python3 tools/build_sw.py [새 버전 이름]"""
import pathlib, re, sys
root = pathlib.Path(__file__).resolve().parent.parent
files = ['./', 'index.html', 'manifest.json', 'icon.svg', 'icon-192.png', 'icon-512.png', 'icon-maskable.png', 'apple-touch-icon.png', 'css/style.css', 'art/manifest.json']
files += sorted(str(p.relative_to(root)) for p in (root / 'js').rglob('*.js'))
files = [f for f in files if f == './' or (root / f).exists()]
sw = root / 'sw.js'
s = sw.read_text()
body = ',\n'.join(f"  '{f}'" for f in files)
s = re.sub(r"const CORE = \[.*?\];", "const CORE = [\n" + body + ",\n];", s, flags=re.S)
if len(sys.argv) > 1:
    s = re.sub(r"const VERSION = PREFIX \+ '[^']*';", f"const VERSION = PREFIX + '{sys.argv[1]}';", s)
sw.write_text(s)
print(len(files), 'files')
