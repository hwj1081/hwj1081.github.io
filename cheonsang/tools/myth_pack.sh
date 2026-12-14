#!/bin/sh
# 신화 그림 GPT 묶음 만들기: sh tools/myth_pack.sh <출력 폴더>
# 무리별 myth_<무리>.zip = 참조 그림 ref_<새 파일 이름>.png + 요청.txt
set -e
OUT=${1:?출력 폴더}
ROOT=$(cd "$(dirname "$0")/.." && pwd)
rm -rf "$OUT/work"; mkdir -p "$OUT/work"
node "$ROOT/tools/myth_art.mjs" --pack "$OUT/work"
for d in "$OUT"/work/*/; do
  g=$(basename "$d")
  while read -r ref key; do
    python3 -c "import sys;from PIL import Image;Image.open(sys.argv[1]).convert('RGB').save(sys.argv[2])" "$ROOT/assets/portraits/$ref.webp" "$d/ref_$key.png"
  done < "$d/refs.txt"
  rm "$d/refs.txt"
  (cd "$d" && rm -f "$OUT/myth_$g.zip" && zip -q "$OUT/myth_$g.zip" *)
done
rm -rf "$OUT/work"
ls "$OUT"
