#!/usr/bin/env python3
"""OpenAI 이미지 API로 그림을 한꺼번에 만든다 (ChatGPT 대화창 없이).

    export OPENAI_API_KEY=sk-...                 # 내 OpenAI API 키 (platform.openai.com, 쓴 만큼 요금이 나간다)
    python3 tools/gen_art.py --dry               무엇을 만들지 목록만 보여 준다 (요금 없음)
    python3 tools/gen_art.py E                   묶음 E 중 아직 없는 그림을 만든다
    python3 tools/gen_art.py B C --quality high  여러 묶음, 고화질
    python3 tools/gen_art.py --only ev-council   한 장만 (다시 만들기)

결과는 art-src/<파일명>.png 로 저장된다. 이미 있는 그림은 건너뛴다(--only 는 덮어쓴다).
그다음 python3 tools/add_art.py 로 WebP 로 바꾸면 화면에 붙는다.
묶음 F(각성·타락)는 art-src 또는 art 에 원래 장수 그림이 있어야 같은 얼굴로 만든다.
외부 라이브러리는 필요 없다.
"""
import argparse
import base64
import json
import os
import sys
import time
import urllib.request
import uuid
from pathlib import Path

from artlib import ROOT, STYLE, items, have

API = 'https://api.openai.com/v1/images'
MODEL = os.environ.get('ART_MODEL', 'gpt-image-1')


def post_json(url, body, key):
    req = urllib.request.Request(url, data=json.dumps(body).encode(), method='POST',
                                 headers={'Authorization': f'Bearer {key}', 'Content-Type': 'application/json'})
    with urllib.request.urlopen(req, timeout=300) as r:
        return json.load(r)


def post_edit(url, fields, image_path, key):
    """참조 그림과 함께 보내기 (multipart)."""
    b = uuid.uuid4().hex
    parts = []
    for k, v in fields.items():
        parts.append(f'--{b}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode())
    data = Path(image_path).read_bytes()
    mime = 'image/webp' if str(image_path).endswith('.webp') else 'image/png'
    parts.append(f'--{b}\r\nContent-Disposition: form-data; name="image[]"; filename="{Path(image_path).name}"\r\nContent-Type: {mime}\r\n\r\n'.encode() + data + b'\r\n')
    parts.append(f'--{b}--\r\n'.encode())
    req = urllib.request.Request(url, data=b''.join(parts), method='POST',
                                 headers={'Authorization': f'Bearer {key}', 'Content-Type': f'multipart/form-data; boundary={b}'})
    with urllib.request.urlopen(req, timeout=300) as r:
        return json.load(r)


def ref_path(ref):
    for p in [ROOT / 'art-src' / f'{ref}.png', ROOT / 'art-src' / f'{ref}.jpg', ROOT / 'art' / f'{ref}.webp']:
        if p.exists():
            return p
    return None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('groups', nargs='*', help='묶음 (A~H). 비우면 전부')
    ap.add_argument('--only', nargs='*', help='이 파일명만 (확장자 없이)')
    ap.add_argument('--quality', default='medium', choices=['low', 'medium', 'high'])
    ap.add_argument('--dry', action='store_true')
    a = ap.parse_args()

    allx = items()
    if a.only:
        todo = [x for x in allx if x['name'] in set(a.only)]
    else:
        got = have()
        gs = {g.upper() for g in a.groups} or {x['group'] for x in allx}
        todo = [x for x in allx if x['group'] in gs and x['name'] not in got]
    if not todo:
        print('만들 그림이 없습니다.')
        return
    print(f'{len(todo)}장을 만듭니다 (모델 {MODEL}, 품질 {a.quality}).')
    if a.dry:
        for x in todo:
            print(f'  {x["group"]} {x["file"]:32} {x["size"]}' + (f'  참조 {x["ref"]}' if x['ref'] else ''))
        return
    key = os.environ.get('OPENAI_API_KEY')
    if not key:
        sys.exit('OPENAI_API_KEY 가 없습니다. 먼저 export OPENAI_API_KEY=... 를 실행하세요.')
    out_dir = ROOT / 'art-src'
    out_dir.mkdir(exist_ok=True)
    fails = []
    for i, x in enumerate(todo, 1):
        prompt = f'{STYLE}\n{x["format"]}\n{x["prompt"]}'
        print(f'[{i}/{len(todo)}] {x["file"]} ...', end=' ', flush=True)
        for attempt in range(3):
            try:
                if x['ref']:
                    rp = ref_path(x['ref'])
                    if not rp:
                        raise RuntimeError(f'원래 그림 {x["ref"]} 이 없습니다')
                    res = post_edit(f'{API}/edits', {'model': MODEL, 'prompt': 'Same person, same face as the reference portrait. ' + prompt,
                                                     'size': x['size'], 'quality': a.quality}, rp, key)
                else:
                    res = post_json(f'{API}/generations', {'model': MODEL, 'prompt': prompt, 'size': x['size'], 'quality': a.quality, 'n': 1}, key)
                (out_dir / x['file']).write_bytes(base64.b64decode(res['data'][0]['b64_json']))
                print('완료')
                break
            except urllib.error.HTTPError as e:
                msg = e.read().decode(errors='replace')[:300]
                if e.code in (429, 500, 502, 503) and attempt < 2:
                    time.sleep(20 * (attempt + 1))
                    continue
                print('실패', e.code, msg)
                fails.append(x['file'])
                break
            except Exception as e:
                if attempt < 2:
                    time.sleep(10)
                    continue
                print('실패', e)
                fails.append(x['file'])
                break
    print(f'끝. 성공 {len(todo) - len(fails)}장, 실패 {len(fails)}장.')
    if fails:
        print('실패한 그림:', ' '.join(f.replace('.png', '') for f in fails))
        print('다시: python3 tools/gen_art.py --only ' + ' '.join(f.replace('.png', '') for f in fails))
    print('다음: python3 tools/add_art.py')


if __name__ == '__main__':
    main()
