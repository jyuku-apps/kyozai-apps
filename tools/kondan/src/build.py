# 公開するファイルを作る。DEP.txt には1行に1教室、「教室名 Apps Script のウェブアプリのID（…/macros/s/ここ/exec）」を入れる。IDがない教室は「準備中」と出る
import os,json
os.chdir(os.path.dirname(os.path.abspath(__file__)))
R=lambda f:open(f,encoding='utf8').read()
OUT=os.environ.get('OUT') or '../../../'  # 試験のときは OUT を別の場所にする
core,ui,css=R('core.js'),R('ui.js'),R('app.css')
ROOM=[('植田','kondan','kondan-admin','#ffd338'),('南','kondan-minami','kondan-admin-minami','#bcdcff')] # 名前・フォルダ・端末に覚える名前・上の帯の色
ids=dict((l.split()+[''])[:2] for l in (os.environ.get('DEP') or R('DEP.txt')).splitlines() if l.strip())
rooms=[dict(name=n,dir=d,store=k,dep=ids.get(n,'')) for n,d,k,c in ROOM]
got=[r['dep'] for r in rooms if r['dep']]; assert len(set(got))==len(got),'2つの教室のつなぎ先が同じ'
def W(f,s):
    f=OUT+f; os.makedirs(os.path.dirname(f),exist_ok=True); open(f,'w',encoding='utf8').write(s)
def page(title,js,extra=''):
    assert '</script' not in js
    return f'<!DOCTYPE html>\n<html lang="ja"><head>{extra}\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n<title>{title}</title>\n<style>\n{css}</style></head>\n<body><div id="app"></div>\n<script>\n{js}\n</script></body></html>\n'
priv='<meta name="robots" content="noindex"><meta name="referrer" content="no-referrer">'
site=lambda t,c='#ffd338':'<link rel="apple-touch-icon" href="../../icons/icon-180.png"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="'+t+'"><meta name="theme-color" content="'+c+'">'
sw='\nif("serviceWorker"in navigator)navigator.serviceWorker.register("../../sw.js").catch(function(){});'
W('kondan/index.html',page('懇談会の日程',core+ui+R('parent.js')+R('boot-parent.js'),priv))
for i,(n,d,k,c) in enumerate(ROOM):
    W('apps/'+d+'/index.html',page('懇談会 '+n+'教室','var ROOMS = '+json.dumps(rooms,ensure_ascii=False)+', ROOM = '+str(i)+';\n'+core+ui+R('parent.js')+R('admin.js')+R('boot-admin.js')+sw,site('懇談会 '+n,c)+priv+'<style>.kd .bar{background:'+c+'}</style>'))
# 練習用は別のアプリ。つなぎ先（DEP）を入れない
W('apps/kondan-renshu/index.html',page('懇談会（練習）',core+ui+R('parent.js')+R('admin.js')+R('practice.js')+R('boot-practice.js')+sw,site('懇談会の練習')+priv+'<style>.kd .bar{background:#bfe3c8}</style>'))
W('tools/kondan/Code.gs.txt','/**\n * @OnlyCurrentDoc\n */\n'+core.replace("if (typeof module !== 'undefined') module.exports = KD;\n",'')+R('sheet.js'))
