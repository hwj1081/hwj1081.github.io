#!/usr/bin/env python3
# 시작할 때 쓰는 모듈을 index.html에 <link rel="modulepreload">로 적는다 (2026-12-15 속도·안정성).
# main.js가 불러오는 모듈을 브라우저가 차례차례(불러온 뒤에야 다음을 알아) 받던 것을 처음부터 한꺼번에 받게 한다.
# 쓰는 법: tools/preload.py <index.html> [js 폴더]   (js 폴더를 안 주면 index.html 옆의 js/)
# 동적 import()로 나중에 받는 모듈(firebase, social 등)은 넣지 않는다.
import os, re, sys

html = sys.argv[1]
jsd = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(os.path.abspath(html)), 'js')
STATIC = re.compile(r"^\s*(?:import|export)\b[^;]*?\bfrom\s+'\./([\w-]+\.js)'", re.M)

def deps(f):
    src = open(os.path.join(jsd, f), encoding='utf-8').read()
    return STATIC.findall(src)

seen, order, todo = set(), [], ['env.js', 'main.js']
while todo:
    f = todo.pop(0)
    if f in seen or not os.path.exists(os.path.join(jsd, f)):
        continue
    seen.add(f); order.append(f)
    todo.extend(deps(f))

block = '<!-- modulepreload:start (tools/preload.py가 채움) -->\n' + ''.join(f'<link rel="modulepreload" href="js/{f}">\n' for f in order) + '<!-- modulepreload:end -->'
s = open(html, encoding='utf-8').read()
if '<!-- modulepreload:start' in s:
    s = re.sub(r'<!-- modulepreload:start.*?<!-- modulepreload:end -->', lambda m: block, s, flags=re.S)
else:
    s = s.replace('<link rel="stylesheet" href="css/style.css">', '<link rel="stylesheet" href="css/style.css">\n' + block, 1)
    assert block in s, 'css/style.css 줄을 못 찾음'
open(html, 'w', encoding='utf-8').write(s)
print(f'{html}: 모듈 {len(order)}개')
