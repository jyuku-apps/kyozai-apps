// 本番の入口。教室ごとに別のアプリ・別の保存先。ROOMS[ROOM] がこのアプリの教室
(function () {
  var me = ROOMS[ROOM], K = me.store, HOME = '../../', code = '', stop = null;
  function get() { try { return localStorage.getItem(K) || ''; } catch (e) { return ''; } }
  function put(k, v) { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) { } }
  function app() { document.body.innerHTML = '<div id="app"></div>'; return document.getElementById('app'); }
  function live(c, fresh) {
    if (stop) stop(); code = c; var old = get(), here = location.href.split('#')[0]; put(K, c);
    stop = mountAdmin(app(), remote(me.dep, { code: c }), {
      base: new URL('../../kondan/', here).href + '#' + me.dep + '.', home: HOME, room: me.name + '教室', handover: here + '#k-' + c,
      onAuth: function (e) { stop(); stop = null; put(K, old === c ? '' : old); if (fresh) other(c, e); else first(e); }
    });
  }
  // この教室のリンクでなければ、もう1つの教室のものか確かめて、そちらのアプリを開く
  async function other(c, msg) {
    app().innerHTML = '<div class="kd"><main><p>確かめています…</p></main></div>';
    for (var i = 0; i < ROOMS.length; i++) {
      var o = ROOMS[i]; if (i === ROOM || !o.dep) continue; var r = await remote(o.dep, { code: c })({ side: 'admin', 'do': 'state' });
      if (r.ok) { put(o.store, c); location.replace('../' + o.dir + '/#k-' + c); return; } if (r.net) msg = r.error;
    }
    first(msg);
  }
  function first(msg) {
    var r = app(); window.scrollTo(0, 0);
    r.innerHTML = '<div class="kd"><div class="bar"><a href="' + HOME + '">◀ 一覧</a><b>懇談会 ' + me.name + '教室</b></div><main>' + (me.dep ? '<h1>専用のリンクから開いてください</h1><p>LINEなどで届いた<b>' + me.name + '教室の専用リンク</b>を押すと、すぐに使えます。一度開けば、次からはここを開くだけで使えます。</p><details' + (msg ? ' open' : '') + '><summary>合言葉で開く</summary><label><span>合言葉</span><input id="c-code" autocomplete="off" autocapitalize="none" value=""></label><p class="err" role="alert">' + esc(msg || '') + '</p><button type="button" class="main" id="c-go">始める</button></details>' : '<h1>' + me.name + '教室は、いま準備中です</h1>') + '<div class="menu"><p>使い方をためしたい方は、練習用のアプリへどうぞ。</p><a class="btn" href="../kondan-renshu/">練習用のアプリを開く</a></div></main></div>';
    if (me.dep) document.getElementById('c-go').onclick = function () { var v = document.getElementById('c-code').value.normalize('NFKC').replace(/[\s-]/g, '').toLowerCase(); if (!v) return toast('合言葉を入れてください'); live(v, true); };
  }
  addEventListener('hashchange', function () { if (/^#k-/.test(location.hash)) location.reload(); });
  var m = /^#k-([a-z0-9]{8,})$/.exec(location.hash); // 専用リンクで開いたら、入力なしで本番に入る
  if (m) { if (me.dep) live(m[1], true); else other(m[1], ''); } else if (me.dep && get()) live(get()); else first();
})();
