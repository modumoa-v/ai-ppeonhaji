# 화면에 쓰는 글자만 남긴 굵은 글꼴을 만든다. python tools/font.py
import glob, json
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools import subset
text = ''.join(open(f, encoding='utf8').read() for f in glob.glob('src/*.mjs') + glob.glob('site/*.html') + glob.glob('data/*.json') + glob.glob('tools/pages.mjs'))
text += ''.join(chr(c) for c in range(32, 127)) + '“”‘’…·—→×'
f = instancer.instantiateVariableFont(TTFont('C:/Windows/Fonts/NotoSansKR-VF.ttf'), {'wght': 900})
o = subset.Options(); o.flavor = 'woff2'; o.layout_features = ['kern', 'palt', 'liga']; o.drop_tables += ['vhea', 'vmtx']
s = subset.Subsetter(o); s.populate(text=text); s.subset(f); f.flavor = 'woff2'; f.save('site/font.woff2')
print(len(set(text)), 'chars')
