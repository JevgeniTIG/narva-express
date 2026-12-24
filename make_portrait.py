"""python3 make_portrait.py portrait.png hero_id  ->  heroes/hero_id_face.webp
Input: one standing figure on flat magenta. Output: head and shoulders, 480x480, transparent."""
import sys
import numpy as np
from PIL import Image
from make_hero import cut_out

im = cut_out(sys.argv[1])
im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 60 else 0).getbbox())
side = round(im.height * .5)
bust = np.asarray(im.getchannel('A'))[:side].sum(0)
x = round((bust * np.arange(im.width)).sum() / bust.sum()) - side // 2
pad = round(side * .04)
out = Image.new('RGBA', (side, side))
out.paste(im.crop((x, 0, x + side, side - pad)), (0, pad))
out.resize((480, 480), Image.LANCZOS).save(f'heroes/{sys.argv[2]}_face.webp', quality=88)
print('ok', sys.argv[2], 'from', side)
