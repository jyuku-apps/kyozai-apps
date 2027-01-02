import json,re
from themes import *; from ov import *
# このフォルダで python3 mk.py を実行。できた themes.json の中身を index.html の const THEMES= に入れる
_h=open('../../apps/eigo-map/index.html',encoding='utf-8').read()
db=json.loads([l for l in _h.split('\n') if l.startswith('const DB=')][0][9:].rstrip().rstrip(';')); D={}
for i,r in enumerate(db): D.setdefault(r[0],i)
ov={}
for l in OV.strip().split('\n'):
    k,v=l.split('=',1); assert k not in ov or ov[k]==v,k; ov[k]=v
used=set()
def clean(m): 
    s=m.split('／')[0]; return re.sub(r'\[[^\]]*\]','',s).strip()
E_={e[0]:(int(e[1]),int(e[2])) for e in exam}
assert list(x[2] for x in exam)
out=[]
for x in T:
    rows=[]
    if x['id']=='kaiwa':
        for l in KAIWA.split('\n'):
            p=l.split('|'); w=p[0]; i=D.get(w)
            r=db[i] if i is not None else None
            # [英語,品詞,意味,学年,ページ,読み]
            rows.append([w,'',p[2],r[3] if r else int(p[3]),r[4] if r else 0,r[10] if r else p[1]])
            assert rows[-1][5],w
    elif x['id']=='fukisoku':
        for l in IRR.split('\n'):
            a,b,c,m=l.split(' ',3); i=D.get(a) ; 
            rows.append([a,'動',m,db[i][3] if i is not None else 1,db[i][4] if i is not None else 0,db[i][10] if i is not None else '',b.replace('/',' / '),c.replace('/',' / ')])
    else:
        for w in x['w']:
            k=x['id']+':'+w
            v=ov.get(k,ov.get(w)); used|={k if k in ov else w}
            if w in EX:
                p,m,y=EX[w].split('|'); rows.append([w,p,m,0,0,y]); continue
            r=db[D[w]]; p,m=r[1],clean(r[2])
            if v:
                if '|' in v: p,m=v.split('|',1)
                else: m=v
            ww='May' if k=='kazu:may' else w
            row=[ww,p,m,r[3],r[4],r[10]]
            if x['id']=='nyushi': row+=list(E_[w])
            rows.append(row)
    n=len(rows); assert n in(50,100),(x['id'],n)
    assert len({r[0] for r in rows})==n
    seen={}
    for r in rows:
        f=r[2].split('／')[0]
        if f in seen: print('同じ意味',x['id'],f,seen[f],r[0])
        seen[f]=r[0]
    o={'id':x['id'],'name':x['name'],'desc':x['desc'],'rows':rows}
    for k in('irr','pair'):
        if x.get(k):o[k]=1
    out.append(o)
print('未使用',[k for k in ov if k not in used])
json.dump(out,open('themes_full.json','w'),ensure_ascii=False)
# アプリ用：教科書リストにある語は [語,品詞,意味] だけ（学年・ページ・読みはDBから引く）。なければ [語,品詞,意味,学年,読み]
app=[]
for o in out:
    q=dict(o); q['rows']=[]
    for r in o['rows']:
        base='may' if r[0]=='May' else r[0]
        n=r[:3] if base in D else r[:3]+[r[3],r[5]]
        if o['id']=='nyushi': n=r[:3]+[r[6],r[7]]
        if o.get('irr'): assert base in D,r; n=r[:3]+[r[6],r[7]]
        q['rows'].append(n)
    app.append(q)
json.dump(app,open('themes.json','w'),ensure_ascii=False,separators=(',',':'))
print(len(out),sum(len(o['rows']) for o in out),len(json.dumps(out,ensure_ascii=False).encode()))
for o in out: print('\n#',o['id'],' | '.join(r[0]+'='+('' if o['id']!='fukisoku' else r[6]+'-'+r[7]+' ')+r[1]+':'+r[2] for r in o['rows']))
