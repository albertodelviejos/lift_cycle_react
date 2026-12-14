"""Puts each gallery capture next to the Flutter render of the same name.

Usage: python3 compare.py <flutter renders> <gallery captures> <output dir>
"""
import pathlib
import sys

from PIL import Image, ImageDraw

flutter, gallery, out = (pathlib.Path(arg) for arg in sys.argv[1:4])
out.mkdir(parents=True, exist_ok=True)
WIDTH, GAP, HEADER = 402, 12, 24
count = 0
for capture in sorted(gallery.glob('*.png')):
    reference = flutter / capture.name
    if not reference.exists():
        continue
    tiles = []
    for label, path in (('Flutter', reference), ('React Native', capture)):
        image = Image.open(path).convert('RGB')
        tiles.append((label, image.resize((WIDTH, round(WIDTH * image.height / image.width)))))
    height = max(image.height for _, image in tiles)
    sheet = Image.new('RGB', (2 * WIDTH + GAP, height + HEADER), 'white')
    draw = ImageDraw.Draw(sheet)
    for i, (label, image) in enumerate(tiles):
        sheet.paste(image, (i * (WIDTH + GAP), HEADER))
        draw.text((i * (WIDTH + GAP) + 6, 6), f'{label}: {capture.stem}', fill='black')
    sheet.save(out / capture.name)
    count += 1
print(f'Wrote {count} comparisons to {out}')
