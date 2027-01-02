# data.json＋src/ → ../../apps/koten/index.html
# 見た目（A4の紙・ミミ先生の絵・PDF保存・◀一覧）は apps/kanji-goku/index.html と同じ物を使う
import re,os,json,subprocess,sys
H=os.path.dirname(os.path.abspath(__file__));os.chdir(H)
subprocess.check_call([sys.executable,'mk.py'])
K=open('../../apps/kanji-goku/index.html',encoding='utf8').read()
def cut(a,b,s=K):
    i=s.index(a);return s[i:s.index(b,i)]
head=cut('<!DOCTYPE','<title>')
mid=cut('<link rel="preconnect"','<style>')
css=cut('<style>','</style>')
img=re.search(r'^const IMG=(\{.*?\});?$',K,re.M).group(1)
pdf=cut('/* ---------- PDF保存','upd();')
tail=K[K.index('<script>\n(function(){\nvar ua=navigator.userAgent'):]
assert 'KZ_SAVE' in tail and 'kz-home' in tail and 'light-dark' not in css.split('*/',1)[1]
js=open('src/app.js',encoding='utf8').read().replace('__DATA__',open('data.json',encoding='utf8').read()).replace('__IMG__',img).replace('__PDF__',pdf)
body=open('src/body.html',encoding='utf8').read()
out=head+'<title>古典単語ツール</title>\n'+mid+css+open('src/extra.css',encoding='utf8').read()+'</style></head><body>\n'+body+'\n<script>\n'+js+'</script>\n'+tail
os.makedirs('../../apps/koten',exist_ok=True)
open('../../apps/koten/index.html','w',encoding='utf8').write(out);print(len(out))
