# 画面に出る字だけに絞った書体を作る。画面の文言を足したら作り直す。
# 使い方: PYTHONPATH=<fontToolsのある場所> python3 tools/make_fonts.py <元の書体の場所(Fonts)>
import sys,glob,re
from fontTools.ttLib import TTFont
from fontTools import subset
F=sys.argv[1];txt=''.join(open(p,encoding='utf8').read() for p in glob.glob('src/*.js')+glob.glob('src/stages/**/*.js',recursive=True)+['index.html'])
kana=''.join(map(chr,[*range(0x3041,0x3097),*range(0x30A0,0x3100)]));use=set(txt+kana+'、。・「」（）　％—–−×→←↑↓０１２３４５６７８９')|set(map(chr,range(32,127)))
def make(src,out,chars):
    f=TTFont(src);o=subset.Options();o.layout_features=['*'];o.name_IDs=['*'];o.notdef_outline=True;s=subset.Subsetter(o);s.populate(text=''.join(sorted(chars)));s.subset(f);f.flavor='woff';f.save(out);print(out,len(f.getBestCmap()))
make(f'{F}/notosansjp/NotoSansJP[wght].ttf','assets/fonts/NotoSansJP.woff',use)
make(f'{F}/shipporiminchob1/ShipporiMinchoB1-ExtraBold.ttf','assets/fonts/ShipporiMinchoB1.woff',set('海蛇と大鯨'+''.join(re.findall(r"title:'([^']+)'",txt))))
