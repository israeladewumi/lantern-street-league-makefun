#!/usr/bin/env python3
"""Build judge-style contact sheets: cover large on top, others small beneath."""
import sys
from pathlib import Path
from PIL import Image, ImageDraw

def sheet(files, out):
    cover = Image.open(files[0]).convert('RGB')
    W = 1280
    cover = cover.resize((W, int(W * cover.height / cover.width)))
    smalls = []
    for f in files[1:]:
        im = Image.open(f).convert('RGB')
        w = (W - 16) // 3
        smalls.append(im.resize((w, int(w * im.height / im.width))))
    sh = max(s.height for s in smalls)
    H = cover.height + 8 + sh
    canvas = Image.new('RGB', (W, H), (20, 20, 20))
    canvas.paste(cover, (0, 0))
    x = 0
    for s in smalls:
        canvas.paste(s, (x, cover.height + 8))
        x += s.width + 8
    canvas.save(out, quality=90)
    print(out, canvas.size)

if __name__ == '__main__':
    v3 = sorted(Path(sys.argv[1]).glob('*.png'))
    v4 = sorted(Path(sys.argv[2]).glob('*.jpg'))
    sheet(v3, sys.argv[3])
    sheet(v4, sys.argv[4])
