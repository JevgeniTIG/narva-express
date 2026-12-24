"""python3 make_hero.py sheet.png hero_id  ->  heroes/hero_id.png
Input: 3x2 grid of poses on flat magenta (idle, run, run | run, jump, hurt). Output: 6 cells of 200x200, feet on the bottom."""
import sys
import numpy as np
from PIL import Image



def cut_out(path):  # flat magenta becomes transparent, its tint on the edges is removed
    a = np.asarray(Image.open(path).convert('RGB')).astype(float)
    key = np.clip((np.minimum(a[..., 0], a[..., 2]) - a[..., 1]) / 215, 0, 1)
    alpha = np.where(key > .9, 0, np.where(key < .12, 1, 1 - key))
    rgb = np.clip((a - (1 - alpha[..., None]) * [255, 0, 255]) / np.maximum(alpha[..., None], .05), 0, 255)
    return Image.fromarray(np.dstack([rgb, alpha * 255]).astype('uint8'))


def main():
    sheet = cut_out(sys.argv[1])
    w, h = sheet.width // 3, sheet.height // 2
    poses = []
    for i in range(6):
        cell = sheet.crop((i % 3 * w, i // 3 * h, (i % 3 + 1) * w, (i // 3 + 1) * h))
        box = cell.getchannel('A').point(lambda v: 255 if v > 60 else 0).getbbox()
        assert box, f'pose {i + 1} is empty'
        if box[0] == 0 or box[1] == 0 or box[2] == w or box[3] == h:
            print(f'warning: pose {i + 1} touches the cell border {box}')
        poses.append(cell.crop(box))
    k = min(194 / max(p.height for p in poses), 198 / max(p.width for p in poses))
    out = Image.new('RGBA', (1200, 200))
    for i, p in enumerate(poses):
        p = p.resize((round(p.width * k), round(p.height * k)), Image.LANCZOS)
        out.paste(p, (i * 200 + (200 - p.width) // 2, 199 - p.height))
    out.save(f'heroes/{sys.argv[2]}.png', optimize=True)
    print('ok', [p.size for p in poses], 'scale', round(k, 3))


if __name__ == '__main__':
    main()
