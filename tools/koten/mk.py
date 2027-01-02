# words.py＋sources.py → data.json（頻出順に番号をつける）。python3 mk.py
import json,re,os
from words import W,KEY
from sources import table,LISTS,PAST
# 似た意味の札の追加（テストで、正解が2つにならないように）
MORE='''worry:わびし はかなし おぼつかなし
shame:はづかし はしたなし かたはらいたし
pity:あはれなり いとほし
sad:あはれなり はかなし
cute:あはれなり をかし やさし かなし らうたし
attract:ゆかし こころにくし なつかし
boring:つれづれなり さうざうし すさまじ あいなし あぢきなし よしなし いたづらなり はかなし わびし
odd:あやし あさまし おどろおどろし ありがたし めづらし
bad:おどろおどろし
hard:わりなし かたし
child:はかなし いとけなし をのこ わらは ちご
kind:なつかし ねんごろなり
very:いとど げに なかなか いと いたく
so:さらば されば すなはち
gradual:いつしか やうやう おのづから
more:なほ いとど なかなか
letter:ふみ たより
where:いづく いづれ
look:けしき ここち
think:おぼゆ しのぶ
notatall:おほかた
go:まどふ ありく さぶらふ まゐる
care:かしづく さぶらふ'''
for l in MORE.split('\n'):
    t,ws=l.split(':')
    for w in ws.split():
        x=[x for x in W if x['w']==w];assert x,w;x[0]['tg']+=' '+t
n,p=table()
for i,x in enumerate(W):
    k=KEY.get(x['w'],x['w']);x['n']=n[k];x['p']=[a for a,_ in p[k]];x['i']=i
W.sort(key=lambda x:(-(x['n']+len(x['p'])),-x['n'],x['i']))
assert len({x['w'] for x in W})==len(W)
out=[]
for no,x in enumerate(W,1):
    for f in('ex','tr'):assert re.search(r'\[.+?\]',x[f]),x['w']
    assert not(x['trap'] and x['trap'] in x['m'])
    out.append({'no':no,**{k:x[k] for k in('w','kj','yo','pos','g','m','trap','ex','tr','src','tip','n','p')},'tg':x['tg'].split()})
have={KEY.get(x['w'],x['w']) for x in W}
if __name__=='__main__':
    print(len(W),'未収録(2点以上):',[w for w in set(n)|set(p) if n[w]+len(p[w])>=2 and w not in have])
    from collections import Counter
    print(Counter(x['g'] for x in W),[(x['no'],x['w'],x['n'],len(x['p'])) for x in out if x['no'] in(50,51,100,101,137,138,150)])
    print('愛知',sum(any(a.startswith('愛知') for a in x['p']) for x in out),'実物',sum(bool(x['src']) for x in out))
    json.dump(out,open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'data.json'),'w'),ensure_ascii=False,separators=(',',':'))
