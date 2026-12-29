// 画面の共通部品
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
function toast(m) { var o = document.querySelector('.toast'); if (o) o.remove(); var d = document.createElement('div'); d.className = 'toast'; d.setAttribute('role', 'status'); d.textContent = m; document.body.append(d); setTimeout(function () { d.remove(); }, 4500); }
async function copyText(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch (e) { }
  var a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;top:0;opacity:0'; (document.querySelector('dialog[open]') || document.body).append(a); a.select(); a.setSelectionRange(0, t.length);
  var ok = false; try { ok = document.execCommand('copy'); } catch (e) { } a.remove(); return ok;
}
// 画面の中の確認の箱。押されたボタンの値と入力欄を返す
function ask(html, onOpen) {
  return new Promise(function (ok) {
    var d = document.createElement('dialog'); d.innerHTML = '<form method="dialog">' + html + '</form>'; document.body.append(d);
    var val = '';
    d.addEventListener('click', function (e) { var b = e.target.closest('button[value]'); if (b) { e.preventDefault(); val = b.value; d.close(); } });
    d.querySelector('form').addEventListener('submit', function (e) { e.preventDefault(); });
    d.addEventListener('close', function () { var f = {}; d.querySelectorAll('[name]').forEach(function (x) { f[x.name] = x.type === 'checkbox' ? x.checked : x.value; }); d.remove(); ok({ v: val, f: f }); });
    d.showModal(); if (onOpen) onOpen(d);
  });
}
function byDay(slots) { var m = {}, o = []; slots.forEach(function (s) { if (!m[s.date]) { m[s.date] = []; o.push([s.date, m[s.date]]); } m[s.date].push(s); }); return o; }
// Apps Script とのやりとり
function remote(dep, extra) {
  return async function (q) {
    try {
      var r = await fetch('https://script.google.com/macros/s/' + dep + '/exec', { method: 'POST', body: JSON.stringify(Object.assign({}, q, extra)) });
      return await r.json();
    } catch (e) { return { ok: false, net: true, error: 'つながりませんでした。電波を確かめて、もう一度お試しください' }; }
  };
}
// 予約表。横に日、縦に時間。cell(s) は { t: 中身, c: クラス, act, on: 選択中か（null なら選ぶボタンではない）, label } を返す
function gridHtml(slots, cell, none) {
  var ds = byDay(slots), ts = [], len = {}; slots.forEach(function (s) { if (ts.indexOf(s.start) < 0) ts.push(s.start); len[(+s.end.slice(0, 2) * 60 + +s.end.slice(3)) - (+s.start.slice(0, 2) * 60 + +s.start.slice(3))] = 1; }); ts.sort();
  var same = Object.keys(len), wd = '日月火水木金土';
  return (same.length === 1 ? '<p class="sub">1回 ' + same[0] + '分です。</p>' : '') + (ds.length > 4 ? '<p class="sub">表は、横に動かせます。</p>' : '') + '<div class="gridw' + (ts.length > 12 ? ' tall' : '') + '" tabindex="0" role="region" aria-label="日にちと時間の表"><table class="grid"><thead><tr><th></th>' + ds.map(function (d) { var w = new Date(d[0] + 'T00:00:00Z').getUTCDay(); return '<th scope="col" class="w' + w + '">' + +d[0].slice(5, 7) + '/' + +d[0].slice(8) + '<br><small>' + wd[w] + '</small></th>'; }).join('') + '</tr></thead><tbody>' +
    ts.map(function (t) { return '<tr><th scope="row">' + esc(t) + '</th>' + ds.map(function (d) { var s = d[1].find(function (x) { return x.start === t; }); if (!s) return '<td><i>' + none + '</i></td>'; var c = cell(s); return '<td><button type="button" data-act="' + c.act + '" data-id="' + esc(s.id) + '"' + (c.x ? ' data-x="' + esc(c.x) + '"' : '') + ' class="cell ' + (c.c || '') + '"' + (c.on == null ? '' : ' aria-pressed="' + c.on + '"') + ' aria-label="' + esc(KD.when(s) + (c.label ? ' ' + c.label : '')) + '">' + (c.t || '') + (same.length > 1 ? '<small>〜' + esc(s.end) + '</small>' : '') + '</button></td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
}
function wishGrid(slots, sel) { return '<p class="key"><span><b class="o">○</b> 選べる</span><span><b class="v">✓</b> 選んだ</span><span><b>×</b> 選べない</span></p>' + gridHtml(slots, function (s) { return { act: 'pick', on: sel.indexOf(s.id) >= 0, c: 'wish' }; }, '×'); }
