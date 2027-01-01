# 화면에 쓰는 글자만 남긴 굵은 글꼴을 만든다. python tools/font.py
import glob, json
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools import subset
text = ''.join(open(f, encoding='utf8').read() for f in glob.glob('src/*.mjs') + glob.glob('site/*.html') + glob.glob('data/*') + glob.glob('tools/pages.mjs'))
text += ''.join(chr(c) for c in range(32, 127)) + '“”‘’…·—→×'
f = instancer.instantiateVariableFont(TTFont('C:/Windows/Fonts/NotoSansKR-VF.ttf'), {'wght': 900})
o = subset.Options(); o.flavor = 'woff2'; o.layout_features = ['kern', 'palt', 'liga']; o.drop_tables += ['vhea', 'vmtx']
s = subset.Subsetter(o); s.populate(text=text); s.subset(f); f.flavor = 'woff2'; f.save('site/font.woff2')
# 부제처럼 작은 글씨에 쓰는 덜 굵은 글꼴
small = open('site/index.html', encoding='utf8').read() + open('src/app.mjs', encoding='utf8').read() + open('src/more.mjs', encoding='utf8').read() + open('tools/pages.mjs', encoding='utf8').read() + ''.join(open(f, encoding='utf8').read() for f in glob.glob('data/*')) + ''.join(open('src/places.mjs', encoding='utf8').read()) + '친구가 에서 들킨 자리입니다월요일 회의최종 면접상견례생방송지구 대표 회의소리 켬끔' + ''.join(chr(c) for c in range(32, 127))
g = instancer.instantiateVariableFont(TTFont('C:/Windows/Fonts/NotoSansKR-VF.ttf'), {'wght': 600})
s = subset.Subsetter(o); s.populate(text=small); s.subset(g); g.flavor = 'woff2'; g.save('site/thin.woff2')
print(len(set(text)), 'chars')
