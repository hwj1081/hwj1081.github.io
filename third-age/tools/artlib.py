"""ART.md 를 읽어 그림 목록을 돌려준다. art_batch.py 와 gen_art.py 가 함께 쓴다."""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

STYLE = (
    "Style: classical oil painting in the tradition of 19th-century romantic landscape and fantasy book-cover painters "
    "— visible brushstrokes, rich glazes, warm golden light against deep shadow, muted earthy palette with jewel-tone accents, "
    "painterly not photographic. Tolkien's Middle-earth, Third Age. Original designs — do not imitate any film or game, "
    "no likeness of any real actor. Absolutely no text, letters, captions, signatures, borders or frames in the image."
)

# 묶음 F 는 묶음 C 장수 카드와 같은 형식
PORTRAIT_FORMAT = None


def size_of(fmt):
    m = re.search(r'(\d{3,4})x(\d{3,4})', fmt or '')
    return f'{m.group(1)}x{m.group(2)}' if m else '1024x1536'


def items():
    """[{group, name, file, format, size, ref, label, prompt}] 을 ART.md 순서대로."""
    out, group, fmt, c_fmt = [], None, None, None
    for line in (ROOT / 'ART.md').read_text(encoding='utf-8').splitlines():
        g = re.match(r'## 묶음 ([A-Z])', line)
        if g:
            group, fmt = g.group(1), None
            continue
        f = re.match(r'\*\*형식[^*]*\*\*[^`]*`([^`]+)`', line)
        if f:
            fmt = f.group(1)
            if group == 'C':
                c_fmt = fmt
            continue
        r = re.match(r'\|\s*`([\w.-]+)\.png`\s*\|(.*)\|\s*$', line)
        if not r or not group:
            continue
        cells = [c.strip() for c in r.group(2).split('|')]
        name = r.group(1)
        ref = cells[0] if group == 'F' else None
        use = fmt if group != 'F' else c_fmt
        out.append({
            'group': group, 'name': name, 'file': name + '.png', 'format': use, 'size': size_of(use),
            'ref': ref, 'label': cells[0] if len(cells) > 1 and group != 'F' else (cells[0] if group == 'F' else ''),
            'prompt': cells[-1],
        })
    return out


def have():
    """이미 들어온 그림 이름 (art/manifest.json + art-src/ 에 올려 둔 원본)."""
    names = set()
    try:
        names |= set(json.loads((ROOT / 'art' / 'manifest.json').read_text())['names'])
    except Exception:
        pass
    src = ROOT / 'art-src'
    if src.exists():
        names |= {p.stem for p in src.iterdir() if p.suffix.lower() in {'.png', '.jpg', '.jpeg', '.webp'}}
    return names
