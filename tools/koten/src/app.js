(function(){
const D=__DATA__;
const IMG=__IMG__;
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const KANA='アイウエ';
const G=[['Z','今と意味がちがう言葉'],['G','気持ち・ほめる言葉'],['B','気持ち・こまる言葉'],['F','程度・時・つなぎの言葉'],['S','セットで使う言葉（〜ずなど）'],['K','動作・敬語'],['N','人・もの・時の言葉']];
const GN={};G.forEach(g=>GN[g[0]]=g[1]);
const aichi=x=>x.p.some(a=>a.indexOf('愛知')===0);
const SETS=[['t50','最重要50語',x=>x.no<=50],['t100','頻出100語',x=>x.no<=100],['all','全部（150語）',()=>true],['real','愛知の入試に出た語',aichi]];
/* [ ] の中がその語。ul=線を引く */
const mark=(s,c)=>esc(s).replace(/\[(.+?)\]/g,(_,a)=>`<u>${c?'<b>'+a+'</b>':a}</u>`);
const plain=s=>s.replace(/[\[\]]/g,'');
const kjs=x=>x.kj&&x.kj!==x.w?`<span class="kj">【${esc(x.kj)}】</span>`:'';

$('sets').innerHTML=SETS.map((s,i)=>`<label class="chip"><input type="radio" name="set" value="${s[0]}"${i===0?' checked':''}> ${s[1]}<span class="note">（${D.filter(s[2]).length}）</span></label>`).join('');
$('gen').innerHTML=G.map(g=>`<label class="g"><input type="checkbox" id="c_${g[0]}" checked> <span>${g[1]}</span> <span class="note" id="n_${g[0]}"></span></label>`).join('');
$('hm').src=IMG[1];
const curSet=()=>{const v=document.querySelector('input[name=set]:checked').value;return SETS.find(s=>s[0]===v)};
function range(){const a=+$('f').value||1,b=+$('t').value||D.length;return [Math.min(a,b),Math.max(a,b)]}
function base(){const s=curSet(),r=range();return D.filter(x=>s[2](x)&&x.no>=r[0]&&x.no<=r[1])}
function sel(){return base().filter(x=>$('c_'+x.g).checked)}
function rangeText(){
 const s=curSet(),r=range(),g=G.filter(g=>$('c_'+g[0]).checked);
 return s[1]+($('f').value||$('t').value?`　No.${r[0]}〜${r[1]}`:'')+(g.length===G.length?'':'　'+g.map(x=>x[1]).join('・'));
}
function upd(){
 const B=base(),S=sel();
 G.forEach(g=>$('n_'+g[0]).textContent=`（${B.filter(x=>x.g===g[0]).length}）`);
 $('cnt').textContent=S.length;
 $('pvb').innerHTML=S.map(x=>`<tr><td>${x.no}</td><td><b>${esc(x.w)}</b>${kjs(x)}</td><td>${esc(x.m)}</td><td>${mark(x.ex)}<br><span class="note">${mark(x.tr)}</span></td></tr>`).join('')||'<tr><td colspan="4">あてはまる言葉がありません。えらび方をかえてください</td></tr>';
}
$('pick').addEventListener('input',upd);$('pick').addEventListener('change',upd);
$('all').onclick=()=>{G.forEach(g=>$('c_'+g[0]).checked=true);upd()};
$('none').onclick=()=>{G.forEach(g=>$('c_'+g[0]).checked=false);upd()};

/* ---------- 乱数 ---------- */
function mulberry(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function shuffle(arr,r){const a=arr.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1)),v=a[i];a[i]=a[j];a[j]=v}return a}
function newSeed(){$('seed').value=1000+Math.floor(Math.random()*9000)}
$('newseed').onclick=newSeed;newSeed();

/* ---------- 紙を並べる ---------- */
let SHEETNAME='',PAGES=[],FOOT='';
function openSheet(){const s=$('sheet');s.innerHTML='';s.style.display='block';$('bar').style.display='flex';PAGES=[];return s}
function nothing(t){openSheet();$('btnpdf').hidden=$('btnprint').hidden=true;msg(t)}
function newPage(head,cols,k){
 const p=document.createElement('div');p.className='pg';if(k)p.style.setProperty('--k',k);
 p.innerHTML=`<div class="hd">${head}</div><div class="bdy">${'<div class="col"></div>'.repeat(cols)}</div><div class="ft">高校入試 国語　${esc(FOOT)}　<span class="pn"></span></div>`;
 $('sheet').appendChild(p);PAGES.push(p);return p;
}
/* 全部を1枚に入れて高さをまとめて測り、どこでページを分けるか決める（1つずつ測るより、ずっと速い）
   units=html の配列、mk(col)=入れ物を作って返す。返り値は、段ごとの番号 [[はじめ,おわり],…] */
function plan(units,h1,hN,cols,mk,k){
 const p=newPage(h1,cols,k),q=newPage(hN,cols,k);
 const c1=p.querySelector('.col'),t=mk(c1),n0=[];
 t.innerHTML=units.map((h,i)=>{const d=document.createElement('template');d.innerHTML=h;n0.push(d.content.childElementCount);return h}).join('');
 const top=c1.getBoundingClientRect().top,ch=t.children,cap1=c1.clientHeight,capN=q.querySelector('.col').clientHeight;
 const A=[],B=[];let j=0;
 n0.forEach(n=>{A.push(ch[j].getBoundingClientRect().top-top);j+=n;B.push(ch[j-1].getBoundingClientRect().bottom-top)});
 const T=A[0],out=[];let st=0;
 for(let i=0;i<units.length;i++){
  const cap=out.length<cols?cap1:capN;
  if(i>st&&B[i]-A[st]+T>cap-2){out.push([st,i]);st=i}
 }
 out.push([st,units.length]);
 [q,p].forEach(x=>{PAGES.pop();x.parentNode.removeChild(x)});
 return out;
}
/* ページ数がふえない中で一番大きい文字にする（最後のページの空白を減らす） */
function fit(units,h1,hN,cols,mk,lo,hi){
 const np=a=>Math.ceil(a.length/cols),go=k=>plan(units,h1,hN,cols,mk,k);
 let best=go(lo),k=lo;const P=np(best),x=go(hi);
 if(np(x)<=P){best=x;k=hi}
 else{let b=hi;for(let i=0;i<5;i++){const m=(k+b)/2,y=go(m);if(np(y)<=P){best=y;k=m}else b=m}}
 let p=null;
 best.forEach((r,i)=>{if(i%cols===0)p=newPage(i?hN:h1,cols,k);mk(p.querySelectorAll('.col')[i%cols]).innerHTML=units.slice(r[0],r[1]).join('')});
}
function finish(pre){
 PAGES.forEach((p,i)=>p.querySelector('.pn').textContent=`${i+1} / ${PAGES.length}`);
 $('btnpdf').hidden=false;$('btnprint').hidden=!TOP;
 msg((pre||'')+`${PAGES.length}ページできました。「PDFを保存」を押してください。`);
 $('bar').scrollIntoView({behavior:'smooth',block:'start'});
}
function msg(t){$('msg').textContent=t}
function today(){const d=new Date();return `${d.getMonth()+1}月${d.getDate()}日`}
const band=(t,q,sub)=>`<div class="band${q?' q':''}">${t}${sub?`<small>${sub}</small>`:''}</div>`;
const say=(img,t)=>`<div class="say"><img src="${IMG[img]}" alt=""><div class="bub"><span class="nm">ミミ先生</span>${t}</div></div>`;
const meta=()=>`<div class="meta"><div class="nm">名前：</div><div>${today()}</div></div>`;
const one=()=>{const g=G.filter(g=>$('c_'+g[0]).checked);return g.length===1?g[0]:null};

/* ---------- 一覧 ---------- */
function listRow(x,mode,o,i){
 const c=o.ck?'<td class="ck">□</td>':'',no=`<td class="no">${x.no}</td>`,bk='<td class="bk"></td>';
 const tag=aichi(x)?'<span class="ai">愛知</span>':'';
 const yo=x.yo!==x.w?`<span class="rd">読み：${esc(x.yo)}</span>`:'';
 const w=`<td class="w">${esc(x.w)}${kjs(x)}${tag}${yo}</td>`;
 const trap=x.trap&&mode==='both'?`<span class="tp">今の意味とちがう！（×${esc(x.trap)}）</span>`:'';
 const m=`<td class="m">${esc(x.m)}${trap}</td>`;
 const ex=o.ex?`<td class="sm">${mark(x.ex,1)}${x.src?`<span class="src">（${esc(x.src)}）</span>`:''}${mode==='word'?'':`<span class="tr2">${mark(x.tr)}</span>`}</td>`:'';
 const tip=o.tip&&mode==='both'?`<td class="mn">${esc(x.tip)}</td>`:'';
 if(mode==='word')return `<tr>${c}${no}${w}${ex}${bk}</tr>`;
 if(mode==='mean'){
  const e2=o.ex?`<td class="sm">${esc(x.ex).replace(/\[(.+?)\]/g,'（　　　　）')}<span class="tr2">${mark(x.tr)}</span></td>`:'';
  return `<tr>${c}${no}<td class="m">${esc(x.m)}</td>${e2}<td class="bk hn"><small>${esc(hint(x))}</small></td></tr>`;
 }
 return `<tr>${c}${no}${w}${m}${ex}${tip}</tr>`;
}
function makeList(){
 let S=sel();if(!S.length)return nothing('言葉がえらばれていません。「①」でえらんでください。');
 const mode=$('lmode').value,o={ck:$('lck').checked,ex:$('lex').checked,tip:$('ltip').checked},so=$('lsort').value;
 if(so==='rand')S=shuffle(S,mulberry(+$('seed').value||1));
 if(so==='gen')S=G.reduce((a,g)=>a.concat(S.filter(x=>x.g===g[0])),[]);
 const g1=one(),name=g1?g1[1].replace(/（.*/,''):curSet()[1].replace(/（.*/,'');
 const ttl=`古典単語　${name}`+{both:'',word:'（意味を書く練習）',mean:'（古語を書く練習）'}[mode];
 SHEETNAME=ttl;FOOT=ttl;openSheet();
 const h1=band(ttl,false,`${S.length}語`)+say(1,mode==='both'?'「今の意味とちがう！」の言葉が、入試でねらわれるピョン。意味をかくして言えるかためすピョン！':mode==='word'?'例文の線の所を見て、意味を思い出して書くピョン！':'今の言葉の意味を見て、古語を書くピョン。1文字目はヒントだピョン！')+(mode==='both'?'':meta())+`<div class="rg">範囲：${esc(rangeText())}　／　No.は頻出順　／　<span class="ai">愛知</span>は、愛知県の公立入試の古文に出た言葉</div>`;
 const hN=band(ttl+'（つづき）');
 const C=[];if(o.ck)C.push(['','5mm']);C.push(['No.','8mm']);
 if(mode==='both'){C.push(['古語',o.ex||o.tip?'33mm':'60mm']);C.push(['意味',o.ex&&o.tip?'44mm':o.ex||o.tip?'58mm':'']);if(o.ex)C.push(['例文と訳','']);if(o.tip)C.push(['覚え方',o.ex?'36mm':''])}
 else if(mode==='word'){C.push(['古語','34mm']);if(o.ex)C.push(['例文','74mm']);C.push(['意味を書こう',''])}
 else{C.push(['意味','50mm']);if(o.ex)C.push(['例文と訳','']);C.push(['古語を書こう',o.ex?'46mm':''])}
 const mk=col=>{const t=document.createElement('table');t.className='l';
  t.innerHTML=`<colgroup>${C.map(c=>`<col${c[1]?` style="width:${c[1]}"`:''}>`).join('')}</colgroup><thead><tr>${C.map(c=>`<th>${c[0]}</th>`).join('')}</tr></thead><tbody></tbody>`;
  col.appendChild(t);return t.tBodies[0]};
 fit(S.map((x,i)=>listRow(x,mode,o,i)),h1,hN,1,mk,1,1.6);
 finish();
}
const later=(id,f)=>{const b=$(id),t=b.textContent;b.onclick=()=>{b.disabled=true;b.textContent='作っています…';setTimeout(()=>{try{f()}finally{b.disabled=false;b.textContent=t}},50)}};
later('mklist',makeList);

/* ---------- テスト ---------- */
const toks=x=>x.m.replace(/（[^）]*）/g,'').split('・').concat(x.tg);
const clash=(a,b)=>{const B=toks(b);return a.w===b.w||toks(a).some(t=>B.indexOf(t)>=0)};
function wrongs(x,its,r,k){
 const out=[],inS={};its.forEach(y=>inS[y.w]=1);
 const C=shuffle(D,r);
 const order=C.filter(y=>y.pos===x.pos&&inS[y.w]).concat(C.filter(y=>y.pos===x.pos&&!inS[y.w]),C.filter(y=>y.pos!==x.pos));
 for(let i=0;i<order.length&&out.length<k;i++){const y=order[i];if(clash(x,y)||out.some(o=>clash(o,y)))continue;out.push(y)}
 return out;
}
const ht=t=>`<span class="ht">${t}</span>`;
/* ヒント（1文字目＋文字数）が同じになる、意味の同じ古語（書く問題の別の正解） */
const len=w=>w.replace(/〜/g,'').length;
const alts=x=>D.filter(y=>y.w!==x.w&&y.pos===x.pos&&y.w[0]===x.w[0]&&len(y.w)===len(x.w)&&y.m.split('・').some(t=>x.m.split('・').indexOf(t)>=0));
const hint=x=>`${x.w[0]}…${len(x.w)}文字`;
const mkQ={
 // 例文の中の意味を選ぶ（今の意味のひっかけつき）
 ce:(x,its,r)=>{const t=x.trap?[x.trap]:[];return {c:1,stem:mark(x.ex,1),ans:x.m,wrong:t.concat(wrongs(x,its,r,3-t.length).map(y=>y.m)),expl:x.w+(x.kj?`【${x.kj}】`:'')}},
 // 意味に合う古語を選ぶ
 cw:(x,its,r)=>({c:1,stem:`「${esc(x.m)}」という意味の古語`,ans:x.w,wrong:wrongs(x,its,r,3).map(y=>y.w),expl:''}),
 wm:x=>({stem:`<b>${esc(x.w)}</b>${kjs(x)}の意味${ht(`　例：${mark(x.ex)}`)}`,ans:x.m,expl:x.w}),
 ww:x=>({stem:`「${esc(x.m)}」という意味の古語${ht(`（ヒント：${esc(hint(x))}）`)}`,ans:x.w,expl:(x.yo!==x.w?'読み：'+x.yo:'')+(alts(x).length?'　※'+alts(x).map(y=>y.w).join('・')+'も○':'')}),
 wk:x=>x.yo===x.w?null:({stem:`<b>${esc(x.w)}</b>を現代かなづかい（ひらがな）に直そう`,ans:x.yo,expl:x.m})
};
const MODES={cm:[['ce','cw'],[]],ce:[['ce'],[]],cw:[['cw'],[]],wm:[[],['wm']],ww:[[],['ww']],wk:[[],['wk']],mix:[['ce','cw'],['wm','wk']]};
function makeTest(){
 const S=sel();if(!S.length)return nothing('言葉がえらばれていません。「①」でえらんでください。');
 const N=Math.max(1,Math.min(100,Math.round(+$('tn').value)||20)),seed=+$('seed').value||1,r=mulberry(seed),M=MODES[$('tmode').value];
 const used={},draw=(ks,n)=>{const out=[];let i=0;
  shuffle(S,r).forEach(x=>{if(out.length>=n||used[x.w])return;
   for(let j=0;j<ks.length;j++){const q=mkQ[ks[(i+j)%ks.length]](x,S,r);if(!q||(q.c&&q.wrong.length<3))continue;q.x=x;q.kind=ks[(i+j)%ks.length];out.push(q);used[x.w]=1;i++;break}});
  return out};
 const nc=M[1].length?(M[0].length?Math.ceil(N/2):0):N;
 const W=M[1].length?draw(M[1],N-nc):[],C=nc?draw(M[0],nc):[];
 const n=C.length+W.length;
 if(!n)return nothing('この範囲では、この形式の問題が作れません。えらび方をかえてください。');
 const pos=shuffle(C.map((q,i)=>i%4),r);C.forEach((q,i)=>{const p=pos[i],w=shuffle(q.wrong,r);q.opts=w.slice(0,p).concat([q.ans],w.slice(p));q.ai=p});
 const ord=(a,b)=>'ce cw wm ww wk'.indexOf(a.kind)-'ce cw wm ww wk'.indexOf(b.kind);
 C.sort(ord);W.sort(ord);
 const INS={ce:'線の言葉の意味を選び、記号で答えよう',cw:'意味に合う古語を選び、記号で答えよう',wm:'古語の意味を書こう',ww:'意味に合う古語を書こう',wk:'現代かなづかいに直そう'};
 const ttl='古典単語テスト';SHEETNAME=`${ttl}_No${seed}`;FOOT=ttl+`　No.${seed}`;openSheet();
 const h1=band(ttl,true,`テストNo.${seed}`)+say(2,C.length?'今の意味とにている選択肢は、ひっかけかもしれないピョン。例文の様子を思いうかべるピョン！':'思い出せる言葉から書いていくピョン！')+meta()+`<div class="rg">範囲：${esc(rangeText())}　／　${n}問</div>`;
 const blocks=[];C.concat(W).forEach(q=>{let b=blocks[blocks.length-1];if(!b||b.kind!==q.kind){b={kind:q.kind,qs:[]};blocks.push(b)}b.qs.push(q)});
 const L=i=>blocks.length>1?String.fromCharCode(65+i)+'　':'';
 let no=0;const U=[];
 blocks.forEach((b,bi)=>b.qs.forEach((q,qi)=>{q.no=++no;
  const hd=qi?'':`<div class="head"><div class="t">${L(bi)}${INS[b.kind]}</div><span class="score">　　／${b.qs.length}</span></div>`;
  U.push(hd+`<div class="qq"><div class="nc"><span class="num">${no}</span></div><div class="bd">${q.stem}${q.c?`<div class="ops ${q.opts.every(o=>o.length<=6)?'o4':'o2'}">${q.opts.map((o,i)=>`<span class="op"><i>${KANA[i]}</i>${esc(o)}</span>`).join('')}</div></div><span class="box"></span>`:`</div><span class="ln"></span>`}</div>`)}));
 const self=col=>col;
 fit(U,h1,band(ttl+'（つづき）',true,`テストNo.${seed}`),1,self,.9,1.6);
 // 答え
 const A=[];
 blocks.forEach((b,bi)=>b.qs.forEach((q,qi)=>{
  A.push((qi?'':`<tr><td class="ah" colspan="3">${L(bi)}${INS[b.kind].replace(/(を選び|、|を書|に直).*/,'')}</td></tr>`)+`<tr><td class="n">${q.no}</td>${q.c?`<td class="a">${KANA[q.ai]}</td>`:''}<td${q.c?'':' colspan="2"'}><b>${esc(q.ans)}</b>${q.expl?`<small>　${esc(q.expl)}</small>`:''}${q.kind==='ce'||q.kind==='wm'?`<span class="tr2">訳：${mark(q.x.tr)}</span>`:''}</td></tr>`)}));
 const mk=col=>{const t=document.createElement('table');t.className='ans';t.innerHTML='<colgroup><col style="width:9mm"><col style="width:8mm"><col></colgroup><tbody></tbody>';col.appendChild(t);return t.tBodies[0]};
 fit(A,band(ttl+'　答え',true,`テストNo.${seed}`)+say(3,'まちがえた言葉は、一覧の「覚え方」を見て、もう一度チェックするピョン！')+(W.some(q=>q.kind==='wm')?'<div class="rg">意味を書く問題は、だいたい合っていれば○。意味が2つ以上あるときは、1つ書ければ○です。</div>':''),band(ttl+'　答え（つづき）',true,`テストNo.${seed}`),A.length>26?2:1,mk,.9,A.length>26?1.4:1.9);
 finish(n<N?`えらんだ範囲では${n}問しか作れないので、${n}問にしました。`:'');
}
later('mktest',makeTest);

/* ---------- 図でおぼえるまとめ ---------- */
function zuPage(b){
 const v=(t,w)=>b?`<span class="ana" style="width:${w||16}mm"></span>`:`<b>${t}</b>`;
 const day=[['あかつき','暁','まだ暗い<br>夜明け前','#3b4a78','#fff'],['あけぼの','曙','ほのぼのと<br>明けるころ','#f3b7a4','#111'],['あした','朝','朝（＝つとめて）','#ffe58a','#111'],['ひる','昼','昼','#fff6c9','#111'],['ゆふべ','夕べ','夕方','#f6a65a','#111'],['よひ','宵','夜になってすぐ','#7a6aa8','#fff'],['よは','夜半','夜中','#1c2340','#fff']];
 const t1=`<div class="day">${day.map(d=>`<div style="background:${d[3]};color:${d[4]}"><b>${b&&d[0]!=='ひる'?'<span class="ana w"></span>':d[0]}</b><small>【${d[1]}】</small><span>${d[2]}</span></div>`).join('')}</div>`;
 const et='子丑寅卯辰巳午未申酉戌亥',yo=['ね','うし','とら','う','たつ','み','うま','ひつじ','さる','とり','いぬ','い'],hr=['0時','2時','4時','6時','8時','10時','12時','14時','16時','18時','20時','22時'],R=(a,r)=>[150+r*Math.sin(a*Math.PI/6),150-r*Math.cos(a*Math.PI/6)];
 const hide=[1,2,4,5,7,8,10,11];
 let s='';for(let i=0;i<12;i++){const a=R(i-.5,112),c=R(i+.5,112),t=R(i,92),h=R(i,131),y=R(i,61);
  s+=`<path d="M150 150L${a[0]} ${a[1]}A112 112 0 0 1 ${c[0]} ${c[1]}Z" fill="${i%3===0?'#ffe1ec':i%2?'#eef4fc':'#ffffff'}" stroke="#1e5aa8" stroke-width="1.2"/>`;
  s+=b&&hide.indexOf(i)>=0?`<rect x="${t[0]-12}" y="${t[1]-12}" width="24" height="24" fill="#fff" stroke="#888"/>`:`<text x="${t[0]}" y="${t[1]+7}" font-size="21" font-weight="700" text-anchor="middle" fill="#111">${et[i]}</text>`;
  s+=`<text x="${y[0]}" y="${y[1]+4}" font-size="10.5" text-anchor="middle" fill="#444">${yo[i]}</text><text x="${h[0]}" y="${h[1]+5}" font-size="14" font-weight="700" text-anchor="middle" fill="#1e5aa8">${hr[i]}</text>`}
 s+='<circle cx="150" cy="150" r="44" fill="#fff" stroke="#1e5aa8" stroke-width="1.2"/>';
 [['北',0],['東',3],['南',6],['西',9]].forEach(k=>{const q=R(k[1],27);s+=`<text x="${q[0]}" y="${q[1]+6}" font-size="17" font-weight="700" text-anchor="middle" fill="#c2185b">${k[0]}</text>`});
 const clock=`<svg viewBox="0 0 300 300" width="300" height="300" xmlns="http://www.w3.org/2000/svg" font-family="sans-serif">${s}</svg>`;
 const mon=['睦月 むつき','如月 きさらぎ','弥生 やよい','卯月 うづき','皐月 さつき','水無月 みなづき','文月 ふみづき（ふづき）','葉月 はづき','長月 ながつき','神無月 かんなづき','霜月 しもつき','師走 しわす'],sc=['#ffe1ec','#dff3df','#ffe9cc','#dcebfb'],sn='春夏秋冬';
 const months=`<table class="z"><tbody>${[0,1,2,3].map(q=>[0,1,2].map(i=>{const k=q*3+i,m=mon[k].split(' ');return `<tr>${i?'':`<td rowspan="3" class="sn" style="background:${sc[q]}">${sn[q]}</td>`}<td class="n" style="background:${sc[q]}">${k+1}月</td><td style="background:${sc[q]}">${b?'<span class="ana" style="width:20mm"></span>':`<b>${m[0]}</b>`}</td><td style="background:${sc[q]}">${m[1]}</td></tr>`}).join('')).join('')}</tbody></table>`;
 const scale=`<div class="sca">${[['よし','よい','#bfe3bf'],['よろし','悪くない','#e3f3d6'],['わろし','よくない','#fbe3cf'],['あし','悪い','#f3b9b0']].map((q,i)=>`<div style="background:${q[2]}">${b?'<span class="ana w"></span>':`<b>${q[0]}</b>`}<span>${q[1]}</span></div>`).join('<i>＞</i>')}</div>`;
 const sets=`<table class="z"><tbody>${[['え〜ず','〜できない','え渡らず'],['つゆ〜ず','少しも〜ない','つゆ聞かず'],['さらに〜ず','まったく〜ない','さらに見えず'],['な〜そ','〜するな','な折りそ'],['いかで〜ん','どうにかして〜よう','いかで越えん']].map(q=>`<tr><td><b>${q[0]}</b></td><td>${v(q[1],30)}</td><td class="nw">${q[2]}</td></tr>`).join('')}</tbody></table>`;
 const kana=`<table class="z"><tbody>${[['語頭以外の は行','わいうえお','いはく→いわく'],['ゐ・ゑ・を','い・え・お','をかし→おかし'],['ぢ・づ','じ・ず','よろづ→よろず'],['アウ（au）','オー（ō）','やうやう→ようよう'],['エウ（eu）','ヨー（yō）','けふ→きょう'],['イウ（iu）','ユー（yū）','うつくしう→うつくしゅう'],['くわ・ぐわ','か・が','くわし→かし']].map(q=>`<tr><td>${q[0]}</td><td>${v(q[1],22)}</td><td class="nw">${q[2]}</td></tr>`).join('')}</tbody></table>`;
 const H=t=>`<div class="head"><div class="t">${t}</div></div>`;
 return `<div class="zu"><div>${H('一日の言葉（左から順に時間がすすむ）')}${t1}</div>
 <div class="z2"><div style="flex:0 0 84mm">${H('十二支の時刻と方角')}<div class="clk">${clock}</div><div class="cap">「子の刻」は0時を中心に前後1時間、約2時間。</div></div><div style="flex:1">${H('昔の月の名前（季節は3か月ずつ）')}${months}</div></div>
 <div>${H('「よい・悪い」の4段階')}${scale}</div>
 <div class="z2"><div style="flex:0 0 90mm">${H('セットで使う言葉')}${sets}</div><div style="flex:1">${H('現代かなづかいの直し方')}${kana}</div></div></div>`;
}
$('mkzu').onclick=()=>{
 const m=$('zmode').value;SHEETNAME='古典単語_図でおぼえるまとめ';FOOT='図でおぼえるまとめ';openSheet();
 (m==='both'?[0,1]:[+m]).forEach(b=>{const p=newPage(band(b?'図でおぼえる古典　穴うめ':'図でおぼえる古典',!!b)+say(b?2:1,b?'空いている所をうめるピョン。答えは「図でおぼえる古典」のページだピョン！':'月は1〜3月が春！今と季節がずれているから、入試でよくねらわれるピョン。')+(b?meta():''),1);p.querySelector('.col').innerHTML=zuPage(b)});
 finish();
};
__PDF__
upd();
window.__T={D,mkQ,mulberry,mklist:makeList,mktest:makeTest};
})();
