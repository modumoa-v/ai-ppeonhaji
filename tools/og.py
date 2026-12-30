# 카톡에 보낼 때 뜨는 그림(1200x630). 질문마다 하나, 첫 화면 하나. python tools/og.py
import json, os
from PIL import Image, ImageDraw, ImageFont
os.makedirs('site/og', exist_ok=True)
F = lambda s: (lambda f: (f.set_variation_by_axes([900]), f)[1])(ImageFont.truetype('C:/Windows/Fonts/NotoSansKR-VF.ttf', s))
INK, YEL = (4, 25, 28), (255, 238, 0)
KEYS = ['room', 'interview', 'family', 'live', 'alien']
stare = {k: Image.open(f'site/pic/{k}-stare.webp').convert('RGB').resize((630, 630), Image.LANCZOS) for k in KEYS}
logo = Image.open('site/pic/title.webp').convert('RGBA')
def wrap(d, text, font, w):
    out = ['']
    for word in text.replace(' 줘', '\u00a0줘').replace(' 뭐', '\u00a0뭐').split(' '):
        t = (out[-1] + ' ' + word).strip()
        if d.textlength(t, font=font) <= w or not out[-1]: out[-1] = t
        else: out.append(word)
    return out
def bubble(d, x, y, w, text, size, fill, ink, line):
    f = F(size); L = wrap(d, text, f, w - 56); lh = round(size * 1.28); h = lh * len(L) + 40; bw = max(d.textlength(t, font=f) for t in L) + 56
    d.rounded_rectangle((x, y, x + bw, y + h), 38, fill=fill, outline=line, width=5)
    for i, t in enumerate(L): d.text((x + 28, y + 14 + i * lh), t, font=f, fill=ink)
    return y + h
rounds = json.load(open('data/rounds.json', encoding='utf8'))['rounds']
for i, r in enumerate(rounds):
    im = Image.new('RGB', (1200, 630), INK); im.paste(stare[KEYS[i % 5]], (0, 0)); d = ImageDraw.Draw(im); d.rectangle((630, 0, 637, 630), fill=(10, 10, 10))
    t = logo.resize((250, round(250 * logo.height / logo.width)), Image.LANCZOS); im.paste(t, (672, 34), t)
    y = bubble(d, 672, 226, 496, r['q'], 38, INK, (255, 255, 255), (255, 255, 255))
    bubble(d, 672, y + 22, 496, '너, 인간이지?', 58, (255, 255, 255), (10, 10, 10), (10, 10, 10))
    im.save(f"site/og/{r['slug']}.jpg", quality=78, optimize=True, progressive=True)
bg = Image.open('site/pic/room.webp').convert('RGB'); bg = bg.resize((1200, 1800), Image.LANCZOS).crop((0, 560, 1200, 1190)); im = bg.copy()
t = logo.resize((560, round(560 * logo.height / logo.width)), Image.LANCZOS); im.paste(t, (320, 8), t); im.save('site/og/home.jpg', quality=82, optimize=True, progressive=True)
print(len(rounds) + 1, '장')
