// 塾の画面。スマホやパソコンが苦手な人が使う。1つの画面で、することは1つ。
// opt = { base: 保護者ページのリンクの前半, demo, sample(): 練習用の回答を入れる, home: 一覧へのリンク, onAuth, handover: 使う人に渡すリンク }
function mountAdmin(root, api, opt) {
  var S = null, today = '', dead = false, seq = 0, dirty = false, copied = '', q = '', sel = null, F = {};
  var stack = [{ p: 'home' }], gen = null;
  // 途中で決定した分を知らせる文。まだ回答していない方が読んでも困らない書き方にする
  var PART = '保護者の皆様\n\nお世話になっております。{差出人}です。\n「{題名}」は、ご回答をいただいた方から順に、日時を決めております。\n\n【ご回答がお済みの方】\n下のページで、決まった日時をご確認のうえ、「確認しました」を押してください。まだ決まっていない方は、もうしばらくお待ちください。\n\n【ご回答がまだの方】\n{締切}までに、同じページからご希望の時間をお知らせください。先に決まった時間は、お選びいただけません。\n\n{URL}\n\n場所：{場所}';
  function newGen() { gen = { dates: [], len: 30, own: false, gap: 0, am: true, from: '10:00', to: '14:00', bfrom: '12:00', bto: '13:00', pm: true, pfrom: '21:10', pn: 1, month: today.slice(0, 7) }; }
  function mi(t) { return +t.slice(0, 2) * 60 + +t.slice(3); } function hm(n) { return ('0' + Math.floor(n / 60)).slice(-2) + ':' + ('0' + n % 60).slice(-2); }
  // 授業の前と後の、それぞれの時間帯（サーバーの addSlots に渡す形）
  function bands() {
    var L = +gen.len, G = +gen.gap, o = []; if (gen.am) o.push({ from: gen.from, to: gen.to, bfrom: gen.bfrom, bto: gen.bto, len: L, gap: G });
    if (gen.pm) o.push({ from: gen.pfrom, to: hm(mi(gen.pfrom) + gen.pn * L + (gen.pn - 1) * G), bfrom: '', bto: '', len: L, gap: G }); return o;
  }
  // 作る前に見せる時間。だめなときは err に理由が入る
  function plan() {
    var L = +gen.len, G = +gen.gap, out = [], err = '';
    if (!(L >= 5 && L <= 180) || L % 1) return { err: '1家庭の時間は、5〜180の数字で入れてください' };
    if (!gen.am && !gen.pm) return { err: '「授業の前」か「授業の後」を選んでください' };
    if (gen.am && !!gen.bfrom !== !!gen.bto) return { err: '休憩は、始まりと終わりの両方を選んでください' };
    if (gen.am && gen.bfrom && gen.bfrom >= gen.bto) return { err: '休憩の終わりは、始まりより後にしてください' };
    if (gen.am && gen.from >= gen.to) return { err: '終わりは、始まりより後にしてください' };
    if (gen.pm && mi(gen.pfrom) + gen.pn * L + (gen.pn - 1) * G > 1439) return { err: '授業の後の時間が、夜12時を過ぎてしまいます' };
    bands().forEach(function (d) { var n = out.length; for (var t = mi(d.from); t + L <= mi(d.to);) { if (d.bfrom && t < mi(d.bto) && t + L > mi(d.bfrom)) { t = mi(d.bto); continue; } if (out.some(function (o) { return o[0] < t + L && o[1] > t; })) err = '授業の前と後の時間が重なっています'; out.push([t, t + L]); t += L + G; } if (out.length === n) err = 'この時間の中に、1家庭も入りません'; });
    return { err: err, list: out };
  }
  function preview() { var p = plan(); return p.err ? '<p class="err">' + p.err + '</p>' : '<div class="warn"><p><b>1日に' + p.list.length + '家庭</b></p>' + p.list.map(function (t) { return '<div>' + hm(t[0]) + ' 〜 ' + hm(t[1]) + '</div>'; }).join('') + '</div>'; }
  var fam = function (id) { return S.families.find(function (f) { return f.id === id; }); }, slot = function (id) { return S.slots.find(function (s) { return s.id === id; }); };
  var asg = function (f) { return S.assigns.find(function (a) { return a.family === f; }); }, rep = function (f) { return S.replies.find(function (r) { return r.family === f; }); }, at = function (s) { return S.assigns.find(function (a) { return a.slot === s; }); };
  function b(act, t, c, id, x) { return '<button type="button" data-act="' + act + '"' + (id != null ? ' data-id="' + esc(id) + '"' : '') + (x ? ' data-x="' + esc(x) + '"' : '') + (c ? ' class="' + c + '"' : '') + '>' + t + '</button>'; }
  function row(act, id, big, small, tag, c, x) { return b(act, '<span><b>' + big + '</b>' + (small || '') + '</span>' + (tag || ''), 'row ' + (c || ''), id, x); }
  function top() { return stack[stack.length - 1]; }
  // 画面の移動。スマホの「戻る」でも1つ前の画面に戻る
  var guard = false; // 「戻る」を1回受け止めるための履歴を、1つだけ積んでおく
  function hold() { if (!guard) try { history.pushState({ kondan: 1 }, ''); guard = true; } catch (e) { } }
  function leave() { var t = top(), g = root.querySelector('.gridw'); t.y = scrollY; if (g) t.g = [g.scrollLeft, g.scrollTop]; }
  function go(p, id, x) { leave(); stack.push({ p: p, id: id, x: x }); hold(); enter(); }
  function home() { stack = [{ p: 'home' }]; enter(); }
  function back() { if (stack.length > 1) { stack.pop(); enter(); } }
  function pop() { if (dead) return; guard = false; var d = document.querySelector('dialog[open]'); if (d) { d.close(); hold(); return; } if (stack.length > 1) { stack.pop(); if (stack.length > 1) hold(); enter(); } }
  addEventListener('popstate', pop); try { history.scrollRestoration = 'manual'; } catch (e) { }
  function enter() { sel = null; F = {}; copied = ''; draw(); var t = top(), g = root.querySelector('.gridw'); if (g && t.g) { g.scrollLeft = t.g[0]; g.scrollTop = t.g[1]; } window.scrollTo(0, t.y || 0); }
  async function act(d, x, done) {
    seq++; root.classList.add('busy'); var r = await api(Object.assign({ side: 'admin', 'do': d }, x)); root.classList.remove('busy');
    if (dead) return null;
    if (!r.ok) { if (r.auth && opt.onAuth) return opt.onAuth(r.error); toast(r.error); if (!S) root.innerHTML = '<div class="kd"><div class="bar"><b>懇談会</b></div><main><h1>開けませんでした</h1><p>' + esc(r.error) + '</p>' + b('refresh', 'もう一度読み込む', 'main') + '</main></div>'; return null; }
    S = r.data.state; today = r.data.today; if (!gen) newGen(); if (done) toast(done); draw(); return r.data;
  }
  // 裏での読み直し。入力中や箱を開いている間は描き直さず、あとから出した操作の結果も上書きしない
  async function refresh() {
    var my = ++seq, r = await api({ side: 'admin', 'do': 'state' }); if (dead || my !== seq || !r.ok) return;
    S = r.data.state; today = r.data.today;
    if (!dirty && !sel && !document.querySelector('dialog[open]') && !/INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName)) draw();
  }
  // その家庭が来られる枠のうち、まだ決まっていない枠
  function left(f) { if (memo.S !== S) memo = { S: S }; if (memo[f]) return memo[f]; var ok = KD.oks(rep(f)); return memo[f] = !ok.length ? [] : S.slots.filter(function (s) { return !s.closed && s.date >= today && !at(s.id) && ok.indexOf(s.id) >= 0; }); }
  var memo = {}; // 同じ内容を何度も数え直さない。データが新しくなったら捨てる
  // 決める順：来られる枠が少ない家庭、次に早く答えた家庭
  function rank(a, c) { return left(a.id).length - left(c.id).length || +rep(a.id).at - +rep(c.id).at; }
  function wants(sid) { return S.families.filter(function (f) { return !asg(f.id) && KD.oks(rep(f.id)).indexOf(sid) >= 0; }).sort(rank); }
  // あと何家庭が入れるかを試しに計算する。家庭 fid を枠 sid に決めたとき、入れなくなる家庭を返す
  function lost(fid, sid) {
    var fit = function (as) { var T = { slots: S.slots.map(function (s) { return { id: s.id, closed: s.closed || s.date < today }; }), replies: S.replies, assigns: as.slice() }; KD.assign(T, 0); return T.assigns.map(function (a) { return a.family; }); };
    var now = fit(S.assigns), then = fit(S.assigns.filter(function (a) { return a.family !== fid; }).concat({ family: fid, slot: sid, status: 'confirmed' }));
    return now.filter(function (f) { return f !== fid && then.indexOf(f) < 0; }).map(fam);
  }
  function facts() {
    var n = S.families.length, g = S.settings, no = S.families.filter(function (f) { return !rep(f.id) && !asg(f.id); }), conf = S.assigns, back = S.families.filter(function (f) { return rep(f.id) && !asg(f.id); }), todo = back.filter(function (f) { return left(f.id).length; }).sort(rank);
    var stuck = back.filter(function (f) { return !left(f.id).length; }), unseen = conf.map(function (a) { return fam(a.family); }).filter(function (f) { return !f.seen; });
    var over = !!g.deadline && today > g.deadline, list = S.families.some(function (f) { return f.src !== 'web'; });
    // まだ知らせていない家庭：決定したあとに、全員への連絡も、その家庭への連絡もしていない
    var untold = conf.filter(function (a) { var f = fam(a.family); return !f.seen && !f.told && !(+g.toldAll >= +a.at); }).map(function (a) { return fam(a.family); }), set = conf.length > 0 && !todo.length && !stuck.length;
    var done = [S.slots.length > 0, !!g.announced, !!g.announced && !S.inbox.length && ((list && !no.length) || over), set, conf.length > 0 && !untold.length, set && !unseen.length];
    var now = done.indexOf(false) + 1 || 7; if (now === 3 && untold.length) now = 5; // 途中で決定したら、先に知らせる
    return { n: n, no: no, conf: conf, todo: todo, stuck: stuck, unseen: unseen, untold: untold, list: list, part: !done[2], over: over, done: done, now: now };
  }
  var STEP = ['日にちと時間を決める', '保護者に案内を送る', '回答を待つ', '日時を決定する', '決まった日時を知らせる', '見てもらえたか確かめる'];
  function when(id) { return esc(KD.when(slot(id))); }
  function clean(t) { return opt.demo ? t.replace(/demo:\S+/g, '（ここに保護者用のリンクが入ります）') : t; }
  function text(k) { return clean(KD.fill(k === 'part' ? PART : S.settings[k], S, null, null, opt.base + 'all-' + S.settings.share)); }
  function tag(f) { var a = asg(f.id); return a ? '<em>決定</em>' : rep(f.id) ? (left(f.id).length ? '<em>希望あり</em>' : '<em class="ng">合う枠なし</em>') : '<em>回答なし</em>'; }
  function ans(f) { var r = rep(f); if (!r || !r.at) return ''; var d = new Date(+r.at + 9 * 3600e3).toISOString(); return '<br>' + +d.slice(5, 7) + '月' + +d.slice(8, 10) + '日 ' + d.slice(11, 16) + 'に回答'; }
  function only(f) { var n = left(f.id).length; return n === 1 ? '<em class="ng">この枠だけ</em>' : '<em>ほか' + (n - 1) + '枠</em>'; }
  function cls(a) { return a ? 'ok' : ''; }
  function why(f) { var r = rep(f.id); return (r.none ? 'どの時間も来られない' : '来られる時間が、ほかの家庭で決まっています') + (r.comment ? '<br>日程について：' + esc(r.comment) : ''); }

  // LINEで全員に送る画面（コピー → LINEに貼る → 送りました）
  function sendAll(tpl, kind) {
    return '<div class="do"><b>1</b><div><p>この文をコピーします。</p>' + b('copyAll', copied === tpl ? '✓ コピーしました' : '文をコピーする', copied === tpl ? '' : 'main', tpl) + '</div></div><div class="do"><b>2</b><div><p>LINE公式アカウントを開き、メッセージ配信に<b>貼り付けて</b>、全員に送ります。</p></div></div>' + (kind ? '<div class="do"><b>3</b><div><p>送ったら、ここに戻って押します。</p>' + b('announce', 'LINEで送りました', copied === tpl ? 'main' : '', kind) + '</div></div>' : '') + '<details><summary>どんな文か見る</summary><div class="say">' + esc(text(tpl)) + '</div></details>';
  }
  var STEPS = [null, function () {
    return '<h1>懇談会の日にちと時間を決めましょう</h1>' + b('make', '始める', 'main');
  }, function () {
    var g = S.settings; if (!g.sender || !g.place || !g.deadline) return '<h1>案内の文に入れることを決めます</h1>' + basics() + b('basics', '次へ', 'main');
    return '<h1>保護者に案内を送りましょう</h1>' + sendAll('tplAll', 'ask');
  }, function (x) {
    return '<h1>保護者の回答を待っています</h1>' + (x.n ? '<p class="num">' + (x.n - x.no.length) + '<small>' + (x.list ? ' ／ ' + x.n + '家庭' : '家庭から回答') + '</small></p>' : '<p>回答が届くと、ここに出ます。することはありません。</p>') + inbox() +
      (x.todo.length ? '<div class="warn"><p><b>' + x.todo.length + '家庭の希望が届いています。</b></p><p>全員の回答を待たずに、日時を決められます。</p>' + b('go', '表を見て、日時を決める', 'main', 'board') + '</div>' : '') +
      (x.untold.length ? b('go', '決まった日時を知らせる（' + x.untold.length + '家庭）', '', 'step', '5') : '') + (x.todo.length ? '' : b('go', '途中の日程表を見る', '', 'board')) +
      (opt.sample && x.no.length ? b('sample', '（練習）見本の回答を入れる', x.todo.length ? '' : 'main') : '') + (S.settings.deadline ? '<p>回答の締切：<b>' + esc(KD.day(S.settings.deadline)) + '</b></p>' : '') +
      (x.no.length ? '<details><summary>まだの家庭を見る（' + x.no.length + '）</summary><ul>' + x.no.map(function (f) { return '<li><b>' + esc(f.name) + '</b> ' + esc(f.grade) + '</li>'; }).join('') + '</ul></details>' + b('go', 'もう一度LINEでお願いする', '', 'again') + b('go', '電話などで聞いた返事を入れる', '', 'fams') : '');
  }, function (x) {
    return '<h1>' + (x.done[3] && x.done[2] ? '全員の日時が決まりました' : '表の枠を押して、日時を決めましょう') + '</h1>' + table(x);
  }, function (x) {
    if (!x.conf.length) return '<h1>まだ決定した日時がありません</h1><p>先に「日時を決定する」をしてください。</p>';
    return '<h1>決まった日時を知らせましょう</h1>' + (x.untold.length ? '<p>まだ知らせていない家庭が<b>' + x.untold.length + 'つ</b>あります。</p>' : '<p>決定した家庭には、もう知らせてあります。</p>') + '<h2>全員に1回で送る</h2><p>保護者がリンクを開くと、その家庭の日時だけが出ます。' + (x.part ? 'まだ回答していない方にも合う文です。' : '') + '</p>' + sendAll(x.part ? 'part' : 'tplConfirmAll', 'confirm') +
      (x.untold.length ? '<h2>または、1家庭ずつ送る</h2><p>名前を押すと、その家庭に送る文が出ます。LINEのチャットは、一度もメッセージをもらっていない家庭には送れないことがあります。</p>' + x.untold.map(function (f) { return row('go', 'msg', esc(f.name), when(asg(f.id).slot), '', '', f.id + '/confirm'); }).join('') : '') +
      (x.part ? '<div class="menu">' + b('go', 'あとで知らせる。回答を待つ', '', 'step', '3') + '</div>' : '');
  }, function (x) {
    if (!x.conf.length) return '<h1>まだ決定した日時がありません</h1>';
    return x.unseen.length ? '<h1>まだ見ていない家庭が' + x.unseen.length + 'つあります</h1><p>前の日になっても残っていたら、LINEか電話で伝えてください。名前を押すと、送る文が出ます。</p>' + x.unseen.map(function (f) { return row('go', 'fam', esc(f.name), when(asg(f.id).slot), '', '', f.id); }).join('') : '<h1>全員に見てもらえました</h1>';
  }];
  // 日程表。枠を押すと、その枠を希望した人が出る
  function table(x) {
    if (!S.slots.length) return '<p>まだ日程がありません。</p>';
    var cell = function (s) {
      var a = at(s.id), w = a ? [] : wants(s.id), o = !s.closed && w.some(function (f) { return left(f.id).length === 1; });
      return a ? { act: 'slot', c: 'set', t: esc(fam(a.family).name), label: fam(a.family).name + 'さんに決定' } : s.closed ? { act: 'slot', c: 'off', t: '使わない', label: '使わない' } : w.length ? { act: 'slot', c: 'want', t: w.length + '人' + (o ? '<em>この枠だけ</em>' : ''), label: '希望' + w.length + '人' + (o ? '。この枠しか来られない人がいます' : '') } : { act: 'slot', c: 'free', t: '空き', label: '空き' };
    };
    return '<p>決定 <b>' + x.conf.length + '</b>　未決定 <b>' + (x.todo.length + x.stuck.length) + '</b>' + (x.no.length ? '　回答待ち <b>' + x.no.length + '</b>' : '') + '</p>' + (x.todo.length ? '<p>「3人」などは、その時間を希望した人数です。押すと、名前が出ます。</p>' : '') + '<div class="board">' + gridHtml(S.slots, cell, '') + '</div>' +
      (x.untold.length ? b('go', '決まった日時を知らせる（' + x.untold.length + '家庭）', x.todo.length ? '' : 'main', 'step', '5') : '') +
      (x.stuck.length ? '<div class="warn"><p><b>合う枠がない家庭が' + x.stuck.length + 'つあります。</b></p>' + x.stuck.map(function (f) { return row('go', 'fam', esc(f.name), why(f), '', '', f.id); }).join('') + '</div>' : '') +
      (x.todo.length ? '<h2>これから決める家庭</h2><p>選べる枠が少ない順です。</p>' + x.todo.map(function (f) { var n = left(f.id).length; return row('go', 'fam', esc(f.name), '来られる枠：あと' + n + 'つ' + ans(f.id), n === 1 ? '<em class="ng">1枠だけ</em>' : '', '', f.id); }).join('') : '');
  }
  function inbox() { return S.inbox.length ? '<div class="warn"><p><b>だれの回答か、確かめてください（' + S.inbox.length + '）</b></p>' + S.inbox.map(function (i) { return row('go', 'inbox', esc(i.name), esc(i.grade), '', '', i.id); }).join('') + '</div>' : ''; }
  function basics() { var g = S.settings; return '<label><span>教室の名前</span><input id="s-sender" value="' + esc(g.sender) + '" placeholder="例：遊comm. 〇〇教室"></label><label><span>懇談会の場所</span><input id="s-place" value="' + esc(g.place) + '" placeholder="例：教室"></label><label><span>回答の締切</span><input id="s-deadline" type="date" min="' + today + '" value="' + esc(g.deadline) + '"></label>'; }
  function times(k, v, empty) { var o = empty ? '<option value="">なし</option>' : ''; for (var m = 8 * 60; m <= 23 * 60; m += 5) { var t = ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + m % 60).slice(-2); if (m % 10 === 0 || m % 15 === 0 || t === v) o += '<option' + (t === v ? ' selected' : '') + '>' + t + '</option>'; } return '<select id="g-' + k + '">' + o + '</select>'; }
  function seg(k, list, u, three) { return '<div class="seg' + (three ? ' three' : '') + '">' + list.map(function (v) { return '<button type="button" data-act="seg" data-id="' + k + '" data-x="' + v + '" aria-pressed="' + (gen[k] === v) + '">' + v + u + '</button>'; }).join('') + '</div>'; }
  function cal() {
    var y = +gen.month.slice(0, 4), m = +gen.month.slice(5), first = new Date(Date.UTC(y, m - 1, 1)).getUTCDay(), n = new Date(Date.UTC(y, m, 0)).getUTCDate(), h = '';
    '日月火水木金土'.split('').forEach(function (w) { h += '<span>' + w + '</span>'; }); for (var i = 0; i < first; i++) h += '<span></span>';
    for (var d = 1; d <= n; d++) { var k = gen.month + '-' + ('0' + d).slice(-2); h += '<button type="button" data-act="day" data-id="' + k + '" aria-label="' + esc(KD.day(k)) + '" aria-pressed="' + (gen.dates.indexOf(k) >= 0) + '"' + (k < today ? ' disabled' : '') + '>' + d + '</button>'; }
    return '<div class="calh">' + (gen.month > today.slice(0, 7) ? b('month', '◀ 前', '', '-1') : '<span></span>') + '<span>' + y + '年' + m + '月</span>' + b('month', '次 ▶', '', '1') + '</div><div class="cal">' + h + '</div>';
  }
  function slotFree(s) {
    var w = s.closed ? [] : wants(s.id), other = S.families.filter(function (f) { return !asg(f.id) && w.indexOf(f) < 0; });
    return (s.closed ? '<p>使わないことにしています。保護者には出ません。</p>' : s.date < today ? '<p>過ぎた日です。</p>' : w.length ? '<p><b>この時間を希望した人（' + w.length + '人）</b><br>決める人を押してください。来られる枠が少ない順に並んでいます。</p>' + w.map(function (f) { var r = rep(f.id); return row('decide', s.id, esc(f.name), (r.first === s.id ? 'いちばんよい時間' : '') + (r.first === s.id ? ans(f.id) : ans(f.id).replace('<br>', '')) + (r.comment ? '<br>日程について：' + esc(r.comment) : ''), only(f), '', f.id); }).join('') : '<p>まだ、希望した人はいません。</p>') +
      (!s.closed && s.date >= today && other.length ? '<details><summary>希望していない人を入れる</summary><p>電話などで、来られると確かめてから押してください。</p>' + other.map(function (f) { return row('decide', s.id, esc(f.name), esc(f.grade), '', '', f.id); }).join('') + '</details>' : '') +
      '<div class="menu">' + b('closeSlot', s.closed ? 'また使う' : 'この時間は使わない', '', s.id) + b('delSlot', 'この時間を消す', 'danger', s.id) + '</div>';
  }
  var P = {
    home: function () {
      var x = facts(), h = '';
      if (x.now === 7) h = '<h1>すべて終わりました</h1><p>お疲れさまでした。</p>' + b('go', '日程表を見る', 'main', 'board');
      else h = '<p class="step">手順 ' + x.now + '／6</p><div class="dots">' + x.done.map(function (d, i) { return '<i class="' + (i + 1 === x.now ? 'cur' : d ? 'on' : '') + '"></i>'; }).join('') + '</div>' + STEPS[x.now](x);
      if (x.now !== 3 && S.inbox.length) h = inbox() + h;
      return h + '<div class="menu">' + (S.slots.length && x.now !== 3 && x.now !== 4 ? b('go', '日程表を見る', '', 'board') : '') + b('go', '家庭の一覧', '', 'fams') + (S.slots.length ? b('go', '手順の一覧', '', 'steps') : '') + b('go', '設定', '', 'set') + '</div>';
    },
    steps: function () { var x = facts(); return '<h1>手順の一覧</h1><p>やり直したい手順を押してください。</p>' + STEP.map(function (s, i) { return row('go', i ? 'step' : 'make', (i + 1) + '. ' + s, '', x.done[i] ? '<em>ずみ</em>' : i + 1 === x.now ? '<em>いま</em>' : '', x.done[i] ? 'ok' : i + 1 === x.now ? 'auto' : '', String(i + 1)); }).join(''); },
    step: function (t) { return STEPS[+t.x](facts()); },
    again: function () { return '<h1>もう一度お願いする</h1><p>全員に送っても大丈夫な文です。</p>' + sendAll('tplRemindAll'); },
    make: function () { return '<h1>懇談会をする日を、<br>ぜんぶ押してください</h1>' + cal() + '<div class="foot">' + b('daysok', gen.dates.length ? gen.dates.length + '日選びました。次へ' : '日にちを選んでください', 'main') + '</div>'; },
    make2: function () {
      var on = function (k, t) { return '<div class="pick"><button type="button" data-act="band" data-id="' + k + '" aria-pressed="' + gen[k] + '">' + t + '</button></div>'; };
      return '<h1>時間を決めます</h1><p>' + gen.dates.map(function (d) { return esc(KD.day(d)); }).join('、') + '</p><h2>1家庭は何分ですか</h2><div class="seg three">' + [30, 45].map(function (v) { return '<button type="button" data-act="len" data-id="' + v + '" aria-pressed="' + (!gen.own && gen.len === v) + '">' + v + '分</button>'; }).join('') + '<button type="button" data-act="len" data-id="own" aria-pressed="' + gen.own + '">ほか</button></div>' + (gen.own ? '<label><span>何分にしますか（数字を入れる）</span><input id="g-len" type="text" inputmode="numeric" maxlength="3" value="' + esc(gen.len) + '" placeholder="例：20"></label>' : '') +
        '<h2>いつしますか</h2>' + on('am', '授業の前') + (gen.am ? '<div class="two"><label><span>始まり</span>' + times('from', gen.from) + '</label><label><span>終わり</span>' + times('to', gen.to) + '</label><label><span>休憩の始まり</span>' + times('bfrom', gen.bfrom, 1) + '</label><label><span>休憩の終わり</span>' + times('bto', gen.bto, 1) + '</label></div>' : '') +
        on('pm', '授業の後') + (gen.pm ? '<label><span>始まり</span>' + times('pfrom', gen.pfrom) + '</label><p><b>何家庭しますか</b></p>' + seg('pn', [1, 2, 3], '家庭', 1) : '') +
        '<h2>次の家庭までの間</h2>' + seg('gap', [0, 5, 10, 15], '分') + '<h2>できる時間</h2><div id="prev" aria-live="polite">' + preview() + '</div>' + b('addSlots', 'この時間で作る', 'main') + '<p class="sub">日によって時間が違うときは、日を分けて作ってください。</p>';
    },
    made: function (t) { return '<h1>' + esc(t.x) + '</h1><p>ぜんぶで' + S.slots.length + '家庭分の時間があります。</p>' + b('home', 'これでよい。次へ', 'main') + b('make', '別の日・時間も加える') + b('go', '日程表で確かめる', '', 'board'); },
    board: function () { return '<h1>日程表</h1>' + table(facts()) + '<div class="menu">' + b('make', '日にち・時間を加える') + '</div>'; },
    slot: function (t) {
      var s = slot(t.x), a = s && at(s.id); if (!s) return '<h1>この時間は、もうありません</h1>';
      return '<h1>' + esc(KD.day(s.date)) + '<br>' + esc(s.start + ' 〜 ' + s.end) + '</h1>' + (a ? '<p><b>' + esc(fam(a.family).name) + 'さん</b>に決定しています。</p>' + b('go', 'この家庭の画面を開く', 'main', 'fam', a.family) + b('go', 'ほかの時間に変える', '', 'place', a.family) + b('undecide', '決定を取り消す', 'danger', a.family) : slotFree(s));
    },
    fams: function () {
      var l = S.families.filter(function (f) { return KD.norm(f.name + f.grade).indexOf(KD.norm(q)) >= 0; });
      return '<h1>家庭の一覧</h1>' + inbox() + (S.families.length ? '<p>名前を押すと、返事を入れたり、日時を変えたりできます。</p>' : '<p>名簿を入れておくと、まだ回答がない家庭が分かります。名簿がなくても使えます。</p>') + b('go', '名簿に人を加える', S.families.length ? '' : 'main', 'addfam') + (S.families.length > 8 ? '<label><span>名前でさがす</span><input id="q" type="search" value="' + esc(q) + '"></label>' : '') + l.map(function (f) { var a = asg(f.id); return row('go', 'fam', esc(f.name), esc(f.grade) + (a ? '<br>' + when(a.slot) : ''), tag(f), cls(a), f.id); }).join('');
    },
    fam: function (t) {
      var f = fam(t.x), a = f && asg(f.id), r = f && rep(f.id); if (!f) return '<h1>この家庭は、名簿にありません</h1>'; var l = left(f.id);
      return '<h1>' + esc(f.name) + 'さん</h1><p>' + (a ? '<b>' + when(a.slot) + '</b><br>決定・' + (f.seen ? '確認ずみです' : facts().untold.indexOf(f) >= 0 ? 'まだ知らせていません' : '知らせました。まだ見ていません') : r ? (l.length ? 'これから決めます' : '<b class="err">合う枠がありません</b><br>' + why(f)) : 'まだ回答がありません') + '</p>' + (r && r.comment && (a || l.length) ? '<p><b>日程について</b><br>' + esc(r.comment) + '</p>' : '') + (r && r.topic ? '<p><b>お話ししたいこと</b><br>' + esc(r.topic) + '</p>' : '') +
        (a ? b('go', '日時を知らせる文を送る', 'main', 'msg', f.id + '/confirm') + (f.seen ? '' : b('seen', '電話などで伝えました', '', f.id)) + b('go', 'ほかの時間に変える', '', 'place', f.id) + b('undecide', '決定を取り消す', 'danger', f.id) :
          r ? (l.length ? '<h2>来られる時間</h2><p>押すと、その時間に決定できます。</p>' + l.map(function (s) { var n = wants(s.id).length - 1; return row('decide', s.id, when(s.id), (r.first === s.id ? 'いちばんよい時間<br>' : '') + (n ? 'ほかに' + n + '人が希望' : '希望はこの家庭だけ'), '', '', f.id); }).join('') : b('go', 'ほかの時間を聞く文を送る', 'main', 'msg', f.id + '/again')) + b('go', 'そのほかの時間に入れる', '', 'place', f.id) + b('go', '返事を入れ直す', '', 'reply', f.id) :
            b('go', '聞いた返事を入れる', 'main', 'reply', f.id) + b('go', '案内の文を送る', '', 'msg', f.id + '/ask') + b('go', '時間を選んで決める', '', 'place', f.id)) +
        '<div class="menu"><details><summary>名前や学年を直す・名簿から消す</summary><label><span>名前</span><input id="f-name" value="' + esc(f.name) + '"></label><label><span>学年</span><input id="f-grade" value="' + esc(f.grade) + '"></label>' + b('saveFam', '保存する', '', f.id) + b('delFam', '名簿から消す', 'danger', f.id) + '</details></div>';
    },
    msg: function (t) { var p = t.x.split('/'), f = fam(p[0]), m = clean(KD.message(S, f, p[1], opt.base).body); return '<h1>' + esc(f.name) + 'さんだけに送る文</h1><div class="say">' + esc(m) + '</div>' + b('copyOne', copied ? '✓ コピーしました' : '文をコピーする', 'main', t.x) + '<div class="warn"><p>LINEのチャットで、<b>' + esc(f.name) + 'さんの保護者</b>を開いているか確かめてから、貼り付けて送ってください。</p></div>' + (p[1] === 'confirm' && !f.seen ? b('seen', '送りました', copied ? 'main' : '', f.id) : ''); },
    place: function (t) {
      var f = fam(t.x), a = asg(f.id), ok = KD.oks(rep(f.id)), free = S.slots.filter(function (s) { var x = at(s.id); return !s.closed && s.date >= today && (!x || x.family === f.id); });
      return '<h1>' + esc(f.name) + 'さんの時間を選ぶ</h1>' + (a ? '<p>今は <b>' + when(a.slot) + '</b> に決定しています。</p>' : '') + '<p class="key"><b class="o">○</b> 来られると答えた時間<br><b>・</b> 答えていない時間（確かめてから）</p>' + gridHtml(free, function (s) { var y = ok.indexOf(s.id) >= 0, me = a && a.slot === s.id; return { act: 'decide', x: f.id, c: me ? 'set' : y ? 'wish' : 'free', t: me ? '今' : y ? '' : '・', label: me ? '今の時間' : y ? '来られる' : '答えていない' }; }, '×');
    },
    reply: function (t) { var f = fam(t.x), r = rep(f.id), free = S.slots.filter(function (s) { return !s.closed && s.date >= today && !at(s.id); }); if (!sel) sel = r ? KD.oks(r).filter(function (i) { return free.some(function (s) { return s.id === i; }); }) : []; return '<h1>' + esc(f.name) + 'さんが来られる時間を、ぜんぶ押してください</h1>' + wishGrid(free, sel) + '<div class="menu">' + b('replyNone', 'どの時間も来られない', '', f.id) + '</div><div class="foot">' + b('replyOk', 'この返事を入れる', 'main', f.id) + '</div>'; },
    inbox: function (t) {
      var i = S.inbox.find(function (x) { return x.id === t.x; }); if (!i) return '<h1>確かめおわりました</h1>';
      return '<h1>「' + esc(i.name) + '」さんは、どの家庭ですか？</h1><p>' + esc(i.grade) + '</p><p>' + (i.none ? 'どの時間も来られない' : KD.oks(i).filter(slot).map(when).join('<br>')) + (i.comment ? '<br>日程について：' + esc(i.comment) : '') + (i.topic ? '<br>お話ししたいこと：' + esc(i.topic) : '') + '</p>' + S.families.filter(function (f) { return !asg(f.id); }).map(function (f) { return row('link', i.id, esc(f.name), esc(f.grade) + (rep(f.id) ? '<br>前の回答と入れ替わります' : ''), '', '', f.id); }).join('') + b('link', '名簿にない。新しく加える', '', i.id, 'new') + b('dropIn', 'この回答は使わない', 'danger', i.id);
    },
    addfam: function () { return '<h1>名簿に人を加える</h1><label><span>お子さまの名前</span><input id="n-name" placeholder="例：山田 花子"></label><label><span>学年</span><input id="n-grade" placeholder="例：小4"></label>' + b('addOne', '加える', 'main') + '<div class="menu"><details><summary>まとめて入れる</summary><p>1行に1人、名前と学年を書きます。表から貼り付けてもかまいません。</p><textarea id="n-many" rows="7" aria-label="名簿" placeholder="山田 花子、小4&#10;佐藤 太郎、小3"></textarea>' + b('addMany', 'まとめて加える') + '</details></div>'; },
    set: function () {
      var g = S.settings, T = [['tplAll', '全員への案内'], ['tplRemindAll', '全員へのもう一度のお願い'], ['tplConfirmAll', '全員への決定のお知らせ'], ['tplAsk', '1家庭への案内'], ['tplAgain', '1家庭へ、ほかの時間を聞く文'], ['tplConfirm', '1家庭への決定のお知らせ']];
      return '<h1>設定</h1><label><span>懇談会の名前</span><input id="s-title" value="' + esc(g.title) + '"></label>' + basics() + b('basics', '保存する', 'main') + '<div class="menu"><details><summary>LINEで送る文を直す</summary><p class="sub">{ } の中は自動で入ります。{URL} と {日時} は消さないでください。</p>' + T.map(function (t) { return '<label><span>' + t[1] + '</span><textarea id="s-' + t[0] + '" rows="9">' + esc(g[t[0]]) + '</textarea></label>'; }).join('') + b('tpls', '文を保存する') + '</details>' + (opt.handover ? '<details><summary>ほかのスマホでも使う</summary><p>専用のリンクを、使う人にLINEなどで送ります。押すだけで開けます。</p>' + b('handover', 'リンクをコピーする') + '<div class="warn"><p>名簿と回答が見えるリンクです。<b>保護者には送らないでください。</b></p></div></details>' : '') + '<details><summary>次の懇談会を始める</summary><p>いまの日程と回答を空にします。名簿と文は残ります。</p>' + b('newEvent', '次の懇談会を始める', 'danger') + '</details></div>';
    }
  };
  function draw() {
    if (!S) return; dirty = false; var t = top(), g1 = root.querySelector('.gridw'), gs = g1 && [g1.scrollLeft, g1.scrollTop];
    var open = Array.from(root.querySelectorAll('details')).map(function (d) { return d.open; }), same = root.dataset.p === t.p + t.x; root.dataset.p = t.p + t.x;
    root.innerHTML = '<div class="kd"><div class="bar">' + (stack.length > 1 ? b('back', '◀ 戻る') : opt.home ? '<a href="' + opt.home + '">◀ 一覧</a>' : '') + '<b>' + (opt.room ? esc(opt.room) + '<br>' : '') + esc(S.settings.title) + '</b></div><main>' + P[t.p](t) + '</main></div>';
    if (same && gs) { var g2 = root.querySelector('.gridw'); if (g2) { g2.scrollLeft = gs[0]; g2.scrollTop = gs[1]; } }
    if (same) root.querySelectorAll('details').forEach(function (d, i) { if (open[i]) d.open = true; });
  }
  function val(id) { var e = root.querySelector('#' + id); return e ? e.value : ''; }
  async function sure(h, p, yes, danger) { return (await ask('<h1>' + h + '</h1><p>' + p + '</p><button value="ok" class="' + (danger ? 'danger' : 'main') + '">' + yes + '</button><button value="">やめる</button>')).v === 'ok'; }
  async function decide(fid, sid) {
    var f = fam(fid), cur = asg(fid), wish = KD.oks(rep(fid)).indexOf(sid) >= 0; if (cur && cur.slot === sid) return toast('今の時間です');
    var l = lost(fid, sid), note = (wish ? '' : '<div class="warn"><p><b>来られると答えていない時間です。</b>保護者に確かめてから決定してください。</p></div>') + (l.length ? '<div class="warn"><p><b>こう決めると、次の家庭の入る枠がなくなります。</b></p><p>' + l.map(function (x) { return esc(x.name) + 'さん'; }).join('、') + '</p></div>' : '') + (cur ? '<p>今の ' + when(cur.slot) + ' は、空きに戻ります。変えたことを、もう一度保護者に知らせてください。</p>' : '');
    if (!await sure(esc(f.name) + 'さんに決定しますか？', '<b>' + when(sid) + '</b></p>' + note + '<p class="sub">決定すると、ほかの保護者はこの時間を選べなくなります。', '決定する')) return;
    var r = await act('decide', { family: fid, slot: sid, from: cur ? cur.slot : '', wish: wish }, f.name + 'さんに決定しました'); if (r && /^(slot|place)$/.test(top().p)) back();
  }
  root.oninput = function (e) { dirty = true; var i = e.target.id || ''; if (i.slice(0, 2) === 'g-') { gen[i.slice(2)] = i === 'g-len' ? e.target.value.normalize('NFKC').trim() : e.target.value; var pv = root.querySelector('#prev'); if (pv) pv.innerHTML = preview(); } if (i === 'q' && !e.isComposing) find(e.target.value); };
  function find(v) { q = v; draw(); var n = root.querySelector('#q'); if (n) { n.focus(); n.setSelectionRange(v.length, v.length); } }
  function comp(e) { if (e.target.id === 'q') find(e.target.value); } root.addEventListener('compositionend', comp);
  root.onclick = async function (e) {
    var t = e.target.closest('[data-act]'); if (!t || t.disabled) return; var a = t.dataset.act, id = t.dataset.id, x = t.dataset.x, i, r, ds;
    if (a === 'refresh') return act('state');
    if (a === 'back') return back(); if (a === 'home') return home();
    if (a === 'make' || (a === 'go' && id === 'make')) { newGen(); return go('make'); }
    if (a === 'go') { go(id, null, x); return refresh(); }
    if (a === 'month') { var y = +gen.month.slice(0, 4), m = +gen.month.slice(5) - 1 + +id; gen.month = new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 7); return draw(); }
    if (a === 'day') { i = gen.dates.indexOf(id); if (i < 0) gen.dates.push(id); else gen.dates.splice(i, 1); gen.dates.sort(); return draw(); }
    if (a === 'daysok') return gen.dates.length ? go('make2') : toast('日にちを押してください');
    if (a === 'seg') { gen[id] = +x; return draw(); }
    if (a === 'band') { gen[id] = !gen[id]; return draw(); }
    if (a === 'len') { gen.own = id === 'own'; gen.len = gen.own ? '' : +id; draw(); if (gen.own) root.querySelector('#g-len').focus(); return; }
    if (a === 'addSlots') {
      ds = plan(); if (ds.err) return toast(ds.err);
      var made = 0, list = bands(), days = gen.dates.slice();
      for (i = 0; i < list.length; i++) { r = await act('addSlots', Object.assign({ dates: days }, list[i])); if (!r) return; made += r.added; }
      home(); return go('made', null, made ? made + '家庭分の時間を作りました' : 'その時間は、もう作ってあります');
    }
    if (a === 'basics') { ds = { sender: val('s-sender'), place: val('s-place'), deadline: val('s-deadline') }; if (root.querySelector('#s-title')) ds.title = val('s-title'); if (!ds.sender || !ds.place || !ds.deadline) return toast('3つとも入れてください'); r = await act('saveSettings', { v: ds }, '保存しました'); if (r) window.scrollTo(0, 0); return; }
    if (a === 'tpls') { ds = {}; ['tplAll', 'tplRemindAll', 'tplConfirmAll', 'tplAsk', 'tplAgain', 'tplConfirm'].forEach(function (k) { ds[k] = val('s-' + k); }); return act('saveSettings', { v: ds }, '保存しました'); }
    if (a === 'copyAll' || a === 'copyOne') { ds = a === 'copyAll' ? text(id) : clean(KD.message(S, fam(id.split('/')[0]), id.split('/')[1], opt.base).body); if (await copyText(ds)) { copied = id; draw(); toast('コピーしました。LINEに貼り付けてください'); } else { toast('コピーできませんでした。文を長押ししてコピーしてください'); root.querySelectorAll('details').forEach(function (d) { d.open = true; }); } return; }
    if (a === 'handover') return toast(await copyText(opt.handover) ? 'コピーしました。使う人にだけ送ってください' : 'コピーできませんでした');
    if (a === 'announce') { if (!await sure('LINEで送りましたか？', '送り終わっていたら「はい」を押してください。', 'はい、送りました')) return; r = await act('announce', { kind: id }); if (r) home(); return; }
    if (a === 'sample') { await opt.sample(); return act('state', {}, '見本の回答が入りました'); }
    if (a === 'slot') { go('slot', null, id); return refresh(); }
    if (a === 'decide') return decide(x, id);
    if (a === 'undecide') { if (await sure('決定を取り消しますか？', esc(fam(id).name) + 'さんの日時を取り消して、枠を空きに戻します。もう知らせてあるときは、保護者にも伝えてください。', '取り消す', 1)) await act('undecide', { family: id }, '取り消しました'); return; }
    if (a === 'seen') { r = await act('mark', { id: id, kind: 'confirm' }, '記録しました'); if (r) back(); return; }
    if (a === 'closeSlot') return act('closeSlot', { id: id, closed: !slot(id).closed }, '変えました');
    if (a === 'delSlot') { if (await sure('この時間を消しますか？', '元には戻せません。', '消す', 1)) { r = await act('delSlots', { ids: [id] }, '消しました'); if (r) back(); } return; }
    if (a === 'pick') { i = sel.indexOf(id); if (i < 0) sel.push(id); else sel.splice(i, 1); t.setAttribute('aria-pressed', i < 0); return; }
    if (a === 'replyOk' || a === 'replyNone') { if (a === 'replyOk' && !sel.length) return toast('来られる時間を押してください'); i = rep(id); r = await act('reply', { id: id, ok: a === 'replyOk' ? sel : [], none: a === 'replyNone', first: i ? i.first : '', comment: i ? i.comment : '', topic: i ? i.topic : '' }, '返事を入れました'); if (r) back(); return; }
    if (a === 'link') { r = await act('inboxLink', { id: id, family: x === 'new' ? '' : x }, '回答を入れました'); if (r) back(); return; }
    if (a === 'dropIn') { if (await sure('この回答を使わずに消しますか？', '元には戻せません。', '消す', 1)) { r = await act('inboxDrop', { id: id }, '消しました'); if (r) back(); } return; }
    if (a === 'saveFam') return act('saveFamily', { id: id, name: val('f-name'), grade: val('f-grade') }, '保存しました');
    if (a === 'delFam') { if (await sure(esc(fam(id).name) + 'さんを名簿から消しますか？', '回答と日時も消えます。元には戻せません。', '消す', 1)) { r = await act('delFamily', { id: id }, '消しました'); if (r) back(); } return; }
    if (a === 'addOne' || a === 'addMany') {
      ds = a === 'addOne' ? [{ name: val('n-name'), grade: val('n-grade') }] : val('n-many').split('\n').map(function (l) { var p = l.split(/[\t,、，]/).map(function (z) { return z.trim(); }); return { name: p[0], grade: p[1] }; });
      r = await act('addFamilies', { list: ds }); if (r) { toast(r.added ? r.added + '人を加えました' + (r.dup.length ? '（' + r.dup.length + '人は、もう名簿にあります）' : '') : 'もう名簿にあります'); if (a === 'addMany') back(); } return;
    }
    if (a === 'newEvent') { if (await sure((opt.room ? opt.room + 'の、' : '') + '次の懇談会を始めますか？', 'いまの日程と回答が空になり、保護者に送ったリンクは使えなくなります。', '始める', 1)) { r = await act('newEvent', {}); if (r) { newGen(); home(); toast('新しく始めました'); } } }
  };
  function sync() { if (!dead && S && !document.hidden && /^(home|board|fams|step)$/.test(top().p)) refresh(); }
  var timer = opt.demo ? 0 : setInterval(sync, 60000); if (!opt.demo) document.addEventListener('visibilitychange', sync);
  act('state');
  return function () { dead = true; clearInterval(timer); removeEventListener('popstate', pop); document.removeEventListener('visibilitychange', sync); };
}
