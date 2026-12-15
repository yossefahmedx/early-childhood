/* ===== features.js — أدوات المذاكرة (بحث، فلاش كارد، 10 أسئلة اليوم، أخطائي، الصعبة، نقاط الضعف، إحصائيات، امتحان تجريبي، يوم الامتحان، تثبيت التطبيق) ===== */
(function () {
  // خلط الاختيارات مرة واحدة عند فتح الصفحة، مع تصحيح موضع الإجابة الصحيحة
  (function shuffleOptions() {
    var C = window.CONTENT || {};
    Object.keys(C).forEach(function (k) {
      var qs = [];
      ((C[k] || {}).chapters || []).forEach(function (ch) { (ch.questions || []).forEach(function (q) { qs.push(q); }); });
      ((C[k] || {}).banks || []).forEach(function (b) { (b.questions || []).forEach(function (q) { qs.push(q); }); });
      qs.forEach(function (q) {
        if (!q.o || q.o.length < 2 || typeof q.a !== 'number') return;
        var orig = q.o.slice(), idx = orig.map(function (_, i) { return i; });
        for (var i = idx.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = idx[i]; idx[i] = idx[j]; idx[j] = t; }
        q.o = idx.map(function (i) { return orig[i]; });
        q.a = idx.indexOf(q.a);
      });
    });
    if (window.ECD && window.ECD.route) window.ECD.route();
})();
  var E = window.ECD; if (!E) return;
  var S = E.S, LS = E.LS, esc = E.esc, app = E.app, content = E.content;
  var routes = E.routes = E.routes || {};

  /* ---------- helpers ---------- */
  function today() {
    var d = new Date();
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  function hash(s) { s = String(s); var h = 0; for (var i = 0; i < s.length; i++) { h = (h * 31 + s.charCodeAt(i)) | 0; } return Math.abs(h).toString(36); }
  function qkey(subj, bank, q) { return subj + '|' + bank + '|' + hash(q.q); }
  function allQ() {
    var out = [], seen = {};
    S.forEach(function (s) {
      var c = content(s.id); if (!c) return;
      (c.banks || []).forEach(function (b) {
        (b.questions || []).forEach(function (q) {
          var k = String(q.q).replace(/[\s\u0640]+/g, ' ').replace(/[أإآ]/g, 'ا').trim();
          if (seen[k]) return; seen[k] = 1;
          out.push({ subj: s.id, subjTitle: s.title, bank: b.id, bankTitle: b.title, q: q });
        });
      });
    });
    return out;
  }
  function get(k, d) { return LS.get(k, d); }
  function set(k, v) { LS.set(k, v); }
  function wrap(inner, back) { return '<div class="wrap">' + E.header(back || '') + inner + '</div>'; }
  function crumbs(items) {
    return '<nav class="crumbs">' + items.map(function (x, i) {
      return i ? '<span aria-hidden="true">‹</span>' + (x[1] ? '<a href="' + x[1] + '">' + esc(x[0]) + '</a>' : '<span>' + esc(x[0]) + '</span>')
        : '<a href="#/">' + esc(x[0]) + '</a>';
    }).join('') + '</nav>';
  }

  /* ---------- stores ---------- */
  function wrongMap() { return get('ecd.wrong', {}); }
  function starMap() { return get('ecd.star', {}); }
  function hardMap() { return get('ecd.hard', {}); }
  function mastered() { return get('ecd.mastered', {}); }

  function bumpAct(n) {
    var a = get('ecd.act', {});
    var t = today();
    a[t] = (a[t] || 0) + n;
    var keys = Object.keys(a).sort();
    while (keys.length > 60) { delete a[keys.shift()]; }
    set('ecd.act', a);
  }
  function bumpStreak() {
    var st = get('ecd.streak', { n: 0, best: 0, last: '' });
    var t = today();
    if (st.last === t) return st;
    var y = new Date(Date.now() - 86400000);
    var yk = y.getFullYear() + '-' + ('0' + (y.getMonth() + 1)).slice(-2) + '-' + ('0' + y.getDate()).slice(-2);
    st.n = (st.last === yk) ? (st.n + 1) : 1;
    st.last = t;
    if (st.n > st.best) st.best = st.n;
    set('ecd.streak', st);
    return st;
  }

  /* record answers coming from the built-in quiz engine */
  E.record = function (subj, bankId, qs, answers) {
    var w = wrongMap(), h = hardMap();
    var answered = 0, rightN = 0;
    qs.forEach(function (q, k) {
      var pick = answers[k];
      if (pick == null) return;
      answered++;
      var key = qkey(subj, bankId, q);
      if (pick === q.a) {
        rightN++;
        if (w[key]) { w[key].ok = (w[key].ok || 0) + 1; if (w[key].ok >= 2) delete w[key]; }
      } else {
        var cur = w[key] || { n: 0, ok: 0 };
        cur.n++; cur.ok = 0; cur.due = Date.now() + 86400000; cur.subj = subj; cur.bank = bankId; cur.q = q.q;
        w[key] = cur;
        if (cur.n >= 2) { h[key] = { subj: subj, bank: bankId, q: q.q, n: cur.n }; }
      }
    });
    set('ecd.wrong', w); set('ecd.hard', h);
    if (answered) { bumpAct(answered); bumpStreak(); }
  };

  /* ---------- share result as image ---------- */
  E.share = function (o) {
    var W = 1000, H = 620;
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var x = cv.getContext('2d');
    var dark = document.documentElement.getAttribute('data-theme') === 'dark';
    x.fillStyle = dark ? '#14161a' : '#f7f6f3'; x.fillRect(0, 0, W, H);
    x.fillStyle = dark ? '#1c1f25' : '#ffffff';
    x.strokeStyle = dark ? '#2b2f37' : '#e6e3dc';
    roundRect(x, 40, 40, W - 80, H - 80, 28); x.fill(); x.stroke();
    x.fillStyle = dark ? '#8b87f7' : '#4f46e5';
    x.font = 'bold 30px Segoe UI,Tahoma,sans-serif'; x.textAlign = 'right';
    x.fillText('مراجعة الترم الأول — كلية الطفولة المبكرة', W - 90, 130);
    x.fillStyle = dark ? '#eceef2' : '#1f2328';
    x.font = 'bold 64px Segoe UI,Tahoma,sans-serif';
    x.fillText(String(o.pct) + '%', W - 90, 240);
    x.font = '600 30px Segoe UI,Tahoma,sans-serif';
    x.fillStyle = dark ? '#b6bcc8' : '#4b5260';
    x.fillText(o.correct + ' من ' + o.total + ' صح', W - 90, 300);
    x.font = '24px Segoe UI,Tahoma,sans-serif';
    x.fillText(o.subject + ' · ' + o.title, W - 90, 360);
    x.fillStyle = dark ? '#8a92a1' : '#6e7583';
    x.font = '22px Segoe UI,Tahoma,sans-serif';
    x.fillText('تصميم وتطوير: يوسف أحمد', W - 90, H - 90);
    cv.toBlob(function (blob) {
      if (!blob) return;
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'نتيجتي-' + o.pct + '.png';
      document.body.appendChild(a); a.click(); a.remove();
      var txt = encodeURIComponent('جبت ' + o.correct + ' من ' + o.total + ' (' + o.pct + '%) في ' + o.title + ' — مراجعة الترم الأول، كلية الطفولة المبكرة');
      window.open('https://wa.me/?text=' + txt, '_blank');
    });
  };
  function roundRect(c, x, y, w, h, r) {
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }

  /* ---------- home tools grid ---------- */
  E.toolsGrid = function () {
    var st = get('ecd.streak', { n: 0, best: 0 });
    var w = Object.keys(wrongMap()).length;
    var items = [
      ['#/daily', '10 أسئلة اليوم', 'من أخطائك أولًا'],
      ['#/flash', 'فلاش كارد', 'التعريفات كروت للقلب'],
      ['#/search', 'بحث', 'في الفصول والأسئلة'],
      ['#/wrong', 'أخطائي', w ? w + ' سؤال' : 'لسه فاضي'],
      ['#/hard', 'الأسئلة الصعبة', 'غلطتها مرتين أو أكتر'],
      ['#/weak', 'نقاط ضعفك', 'مستواك في كل مادة'],
      ['#/stats', 'إحصائيات المذاكرة', st.n ? 'سلسلة ' + st.n + ' يوم' : 'ابدأ سلسلتك'],
      ['#/mock', 'امتحان تجريبي', '20 سؤال بالوقت'],
      ['#/examday', 'وضع يوم الامتحان', 'العدّاد وخطة المراجعة'],
      ['#/install', 'ثبّت كتطبيق', 'يشتغل بدون إنترنت']
    ];
    return '<section class="sec"><div class="sec-h"><h2>أدوات المذاكرة</h2><span class="hint">كل حاجة بتتحفظ على جهازك</span></div>' +
      '<div class="tools">' + items.map(function (i) {
        return '<a class="tool" href="' + i[0] + '"><b>' + i[1] + '</b><span>' + i[2] + '</span></a>';
      }).join('') + '</div></section>';
  };

  /* ---------- generic quiz runner ---------- */
  function runQuiz(list, opt) {
    var st = { i: 0, pick: null, answers: {}, right: 0, wrong: 0, started: Date.now(), ends: Date.now() + (opt.secs || 0) * 1000, timer: null };
    var root = app;
    function head(sub) {
      return E.header('<a class="back" href="' + (opt.back || '#/') + '">خروج</a>') +
        '<div class="q-top"><span>' + esc(opt.title) + ' — ' + list.length + ' سؤال</span>' +
        (opt.mode === 'exam' ? '<span class="timer" id="timer">' + E.fmtTime((st.ends - Date.now()) / 1000) + '</span>' : '<span>' + esc(opt.kicker || '') + '</span>') + '</div>' + sub;
    }
    function dots() {
      var out = '';
      for (var k = 0; k < list.length; k++) {
        out += '<button class="dot' + (k === st.i ? ' now' : '') + (st.answers[k] != null ? ' done' : '') + '" data-k="' + k + '">' + (k + 1) + '</button>';
      }
      return '<div class="dots">' + out + '</div>';
    }
    function draw() {
      var item = list[st.i], q = item.q, picked = st.answers[st.i];
      var marked = opt.mode !== 'exam' && picked != null;
      var opts = q.o.map(function (o, oi) {
        var cls = 'opt';
        if (marked) { if (oi === q.a) cls += ' ok'; else if (oi === picked) cls += ' bad'; }
        else if (picked === oi) cls += ' sel';
        return '<button class="' + cls + '" data-o="' + oi + '"' + (marked ? ' disabled' : '') + '>' +
          esc(o) + (marked && oi === q.a ? ' ✓' : marked && oi === picked ? ' ✕' : '') + '</button>';
      }).join('');
      var why = marked && q.why ? '<div class="why"><b>ليه:</b> ' + esc(q.why) + '</div>' : '';
      root.innerHTML = '<div class="wrap narrow">' + head(dots()) +
        '<div class="qcard"><div class="q-head"><p class="q-text">' + esc(q.q) + '</p>' +
        '<button class="starbtn" id="starBtn" title="علّمه للمراجعة">' + (starMap()[qkey(item.subj, item.bank, q)] ? '★' : '☆') + '</button></div>' +
        '<div class="opts">' + opts + '</div>' + why +
        '<div class="cta-line"><button class="btn" id="nextBtn">' + (st.i === list.length - 1 ? 'النتيجة' : 'التالي') + '</button>' +
        '<span class="hint">' + (opt.mode === 'exam' ? 'تقدر ترجع لأي سؤال من الأرقام فوق' : esc(item.subjTitle)) + '</span></div></div></div>';
      window.scrollTo(0, 0);
      Array.prototype.forEach.call(document.querySelectorAll('.opt'), function (b) {
        b.onclick = function () {
          var oi = +b.getAttribute('data-o');
          if (opt.mode === 'exam') { st.answers[st.i] = oi; draw(); return; }
          if (st.answers[st.i] != null) return;
          st.answers[st.i] = oi;
          if (oi === q.a) st.right++; else st.wrong++;
          draw();
        };
      });
      Array.prototype.forEach.call(document.querySelectorAll('.dot'), function (b) {
        b.onclick = function () { st.i = +b.getAttribute('data-k'); draw(); };
      });
      document.getElementById('nextBtn').onclick = function () {
        if (opt.mode !== 'exam' && st.answers[st.i] == null) return;
        if (st.i === list.length - 1) return finish();
        st.i++; draw();
      };
      document.getElementById('starBtn').onclick = function () {
        var m = starMap(), k = qkey(item.subj, item.bank, q);
        if (m[k]) delete m[k]; else m[k] = { subj: item.subj, bank: item.bank, q: q.q };
        set('ecd.star', m); draw();
      };
    }
    function finish() {
      if (st.timer) clearInterval(st.timer);
      var correct = 0;
      list.forEach(function (it, k) { if (st.answers[k] === it.q.a) correct++; });
      var total = list.length, pct = Math.round(correct / total * 100);
      var bySubj = {};
      list.forEach(function (it, k) {
        bySubj[it.subj] = bySubj[it.subj] || [];
        bySubj[it.subj].push({ q: it.q, pick: st.answers[k] });
      });
      Object.keys(bySubj).forEach(function (sid) {
        var w = wrongMap(), h = hardMap();
        bySubj[sid].forEach(function (x) {
          if (x.pick == null) return;
          var k = qkey(sid, 'mix', x.q);
          if (x.pick === x.q.a) { if (w[k]) { w[k].ok = (w[k].ok || 0) + 1; if (w[k].ok >= 2) delete w[k]; } }
          else { var c = w[k] || { n: 0, ok: 0 }; c.n++; c.ok = 0; c.due = Date.now() + 86400000; c.subj = sid; c.q = x.q.q; w[k] = c; if (c.n >= 2) h[k] = { subj: sid, q: x.q.q }; }
        });
        set('ecd.wrong', w); set('ecd.hard', h);
      });
      bumpAct(total); bumpStreak();
      var review = list.map(function (it, k) {
        var pick = st.answers[k], ok = pick === it.q.a;
        return '<div class="rev ' + (ok ? 'ok' : 'no') + '"><div class="rev-q">' + (k + 1) + '. ' + esc(it.q.q) + '</div>' +
          '<div class="rev-a">إجابتك: ' + (pick == null ? 'مش متجاوب' : esc(it.q.o[pick])) + (ok ? ' ✓' : ' ✕') + '</div>' +
          (ok ? '' : '<div class="rev-a">الصح: ' + esc(it.q.o[it.q.a]) + '</div>' + (it.q.why ? '<div class="rev-w">' + esc(it.q.why) + '</div>' : '')) + '</div>';
      }).join('');
      root.innerHTML = '<div class="wrap narrow">' + E.header('<a class="back" href="' + (opt.back || '#/') + '">رجوع</a>') +
        '<div class="qcard" style="margin-top:18px"><div class="score">' +
        '<div class="big">' + correct + '<span class="of">/' + total + '</span></div>' +
        '<div class="lbl">' + pct + '%</div>' +
        '<div class="grade ' + (pct >= 80 ? 'g1' : pct >= 60 ? 'g2' : 'g3') + '">' +
        (pct >= 90 ? 'ممتاز' : pct >= 80 ? 'جيد جدًا' : pct >= 70 ? 'جيد' : pct >= 60 ? 'مقبول' : 'محتاج مراجعة') + '</div></div>' +
        '<div class="cta-line" style="justify-content:center;flex-wrap:wrap">' +
        '<button class="btn" id="again">إعادة</button>' +
        '<button class="btn ghost" id="shareBtn">شارك نتيجتك</button>' +
        '<a class="btn ghost" href="' + (opt.back || '#/') + '">رجوع</a></div></div>' +
        '<h2 class="rev-h">مراجعة الإجابات</h2>' + review + '</div>';
      window.scrollTo(0, 0);
      document.getElementById('again').onclick = function () { runQuiz(list, opt); };
      document.getElementById('shareBtn').onclick = function () {
        E.share({ title: opt.title, subject: opt.kicker || '', correct: correct, total: total, pct: pct });
      };
      try {
        var ar = get('ecd.attempts', []) || [];
        ar.unshift({ t: Date.now(), title: opt.title || 'اختبار', c: correct, n: total, m: opt.mode || 'practice' });
        set('ecd.attempts', ar.slice(0, 40));
      } catch (e) {}
      if (opt.onDone) opt.onDone(correct, total);
    }
    if (opt.mode === 'exam') {
      st.timer = setInterval(function () {
        var el = document.getElementById('timer'); if (!el) return;
        var left = (st.ends - Date.now()) / 1000;
        el.textContent = E.fmtTime(left);
        if (left <= 60) el.classList.add('low');
        if (left <= 0) { clearInterval(st.timer); finish(); }
      }, 1000);
    }
    draw();
  }

  /* ---------- 1) 10 أسئلة اليوم ---------- */
  routes.daily = function () {
    var w = wrongMap(), due = [], pool = [];
    Object.keys(w).forEach(function (k) {
      var it = w[k];
      if (!it.q) return;
      var found = findQ(it.subj, it.q);
      if (!found) return;
      if ((it.due || 0) <= Date.now()) due.push(found); else pool.push(found);
    });
    var all = allQ();
    E.shuffle(all);
    var list = due.slice(0, 10);
    for (var i = 0; list.length < 10 && i < all.length; i++) {
      var cand = all[i];
      if (list.some(function (x) { return x.q === cand.q; })) continue;
      list.push(cand);
    }
    if (!list.length) {
      app.innerHTML = wrap(crumbs([['الرئيسية', '#/'], ['10 أسئلة اليوم']]) +
        '<div class="article"><p class="empty">مفيش أسئلة كفاية دلوقتي. ابدأ من مادة وذاكر فصل وبعدها اختبر نفسك.</p></div>');
      return;
    }
    runQuiz(list, { title: '10 أسئلة اليوم', kicker: 'مراجعة سريعة', mode: 'practice', back: '#/' });
  };
  function findQ(subj, text) {
    var c = content(subj); if (!c) return null;
    var s = E.subj(subj), hit = null;
    (c.banks || []).forEach(function (b) {
      (b.questions || []).forEach(function (q) { if (!hit && q.q === text) hit = { subj: subj, subjTitle: s.title, bank: b.id, bankTitle: b.title, q: q }; });
    });
    return hit;
  }

  /* ---------- 2) فلاش كارد ---------- */
  routes.flash = function (parts) {
    var only = parts[0] || null;
    var m = mastered(), deck = [];
    S.forEach(function (s) {
      if (only && s.id !== only) return;
      var c = content(s.id); if (!c) return;
      (c.chapters || []).forEach(function (ch) {
        (ch.defs || []).forEach(function (d) {
          var k = s.id + '|' + d.t;
          if (!m[k]) deck.push({ k: k, subj: s.title, ch: ch.title, t: d.t, d: d.d });
        });
      });
    });
    if (!deck.length) {
      app.innerHTML = wrap(crumbs([['الرئيسية', '#/'], ['فلاش كارد']]) +
        '<div class="article"><p class="empty">خلصت كل الكروت 🎉 اضغط «ابدأ من الأول» لو عايز تراجع تاني.</p>' +
        '<div class="cta-line"><button class="btn" id="reset">ابدأ من الأول</button></div></div>');
      document.getElementById('reset').onclick = function () { set('ecd.mastered', {}); routes.flash(parts); };
      return;
    }
    var st = { i: 0, flip: false };
    function draw() {
      var c = deck[st.i];
      app.innerHTML = wrap(crumbs([['الرئيسية', '#/'], ['فلاش كارد', '#/flash']]) +
        '<div class="sec-h" style="margin-top:14px"><h2>فلاش كارد</h2><span class="hint">' + (st.i + 1) + ' من ' + deck.length + '</span></div>' +
        '<div class="progress"><i style="width:' + Math.round(st.i / deck.length * 100) + '%"></i></div>' +
        '<button class="flash' + (st.flip ? ' flipped' : '') + '" id="card">' +
        '<span class="flash-k">' + esc(c.subj) + ' · ' + esc(c.ch) + '</span>' +
        '<b class="flash-t">' + esc(c.t) + '</b>' +
        (st.flip ? '<span class="flash-d">' + esc(c.d) + '</span>' : '<span class="flash-h">اضغط لقلب الكارت</span>') +
        '</button>' +
        (st.flip ? '<div class="cta-line" style="justify-content:center;gap:10px">' +
          '<button class="btn" id="know">عرفتها ✓</button>' +
          '<button class="btn ghost" id="again">لسه محتاجة</button></div>' : ''));
      document.getElementById('card').onclick = function () { st.flip = !st.flip; draw(); };
      var kn = document.getElementById('know');
      if (kn) {
        kn.onclick = function () { var mm = mastered(); mm[c.k] = 1; set('ecd.mastered', mm); bumpAct(1); next(); };
        document.getElementById('again').onclick = next;
      }
      function next() {
        st.flip = false;
        st.i++;
        if (st.i >= deck.length) {
          app.innerHTML = wrap(crumbs([['الرئيسية', '#/'], ['فلاش كارد']]) +
            '<div class="article"><h2>خلّصت المجموعة 🎉</h2><p class="lead">الكروت اللي عرفتها بتتشال من المجموعة، واللي محتاجة بترجعلك تاني.</p>' +
            '<div class="cta-line"><a class="btn" href="#/flash">كمّل</a><a class="btn ghost" href="#/">الرئيسية</a></div></div>');
          return;
        }
        draw();
      }
    }
    draw();
  };

  /* ---------- 3) أخطائي ---------- */
  routes.wrong = function () {
    var w = wrongMap(), bySubj = {};
    Object.keys(w).forEach(function (k) { var it = w[k]; if (!it.subj) return; (bySubj[it.subj] = bySubj[it.subj] || []).push(it); });
    var rows = Object.keys(bySubj).map(function (sid) {
      var s = E.subj(sid); if (!s) return '';
      return '<div class="chrow"><span class="ch-icon">' + bySubj[sid].length + '</span>' +
        '<div class="ch-body"><h2>' + esc(s.title) + '</h2><p>' + bySubj[sid].length + (bySubj[sid].length === 1 ? ' سؤال محتاج مراجعة' : ' أسئلة محتاجة مراجعة') + '</p></div>' +
        '<a class="btn ghost" href="#/wrong/' + sid + '">اختبرني</a></div>';
    }).join('');
    app.innerHTML = wrap(crumbs([['الرئيسية', '#/'], ['أخطائي']]) +
      '<section class="hero" style="padding:14px 0 2px"><h1 style="font-size:26px">أخطائي</h1>' +
      '<p class="lead">كل سؤال غلطت فيه بيتسجل هنا، وبيرجعلك بعد يوم وبعد 3 أيام وبعد أسبوع لحد ما تثبته مرتين ورا بعض.</p></section>' +
      (rows ? '<div style="margin-top:14px">' + rows + '</div>' +
        '<div class="cta-line"><a class="btn" href="#/wrong/all">اختبرني في كل أخطائي</a></div>'
        : '<div class="article"><p class="empty">مفيش أخطاء متسجلة دلوقتي.</p></div>'));
  };

  routes.wrong = function (parts) {
    var sel = parts[0] || null;
    var w = wrongMap(), items = [];
    Object.keys(w).forEach(function (k) {
      var it = w[k];
      if (sel && sel !== 'all' && it.subj !== sel) return;
      var f = it.q ? findQ(it.subj, it.q) : null;
      if (f) items.push(f);
    });
    if (sel && items.length) return runQuiz(E.shuffle(items).slice(0, 20), { title: 'مراجعة أخطائي', kicker: 'أخطائي', mode: 'practice', back: '#/wrong' });
    var bySubj = {};
    Object.keys(w).forEach(function (k) { var it = w[k]; if (!it.subj) return; (bySubj[it.subj] = bySubj[it.subj] || []).push(it); });
    var rows = Object.keys(bySubj).map(function (sid) {
      var s = E.subj(sid); if (!s) return '';
      return '<div class="chrow"><span class="ch-icon">' + bySubj[sid].length + '</span>' +
        '<div class="ch-body"><h2>' + esc(s.title) + '</h2><p>' + bySubj[sid].length + (bySubj[sid].length === 1 ? ' سؤال محتاج مراجعة' : ' أسئلة محتاجة مراجعة') + '</p></div>' +
        '<a class="btn ghost" href="#/wrong/' + sid + '">اختبرني</a></div>';
    }).join('');
    app.innerHTML = wrap(crumbs([['الرئيسية', '#/'], ['أخطائي']]) +
      '<section class="hero" style="padding:14px 0 2px"><h1 style="font-size:26px">أخطائي</h1>' +
      '<p class="lead">كل سؤال غلطت فيه بيتسجل هنا، وبيرجعلك تاني لحد ما تثبته مرتين ورا بعض.</p></section>' +
      (rows ? '<div style="margin-top:14px">' + rows + '</div><div class="cta-line"><a class="btn" href="#/wrong/all">اختبرني في كل أخطائي</a></div>'
        : '<div class="article"><p class="empty">مفيش أخطاء متسجلة دلوقتي.</p></div>'));
  };

  /* ---------- 4) الأسئلة الصعبة ---------- */
  routes.hard = function (parts) {
    var h = hardMap(), items = [];
    Object.keys(h).forEach(function (k) { var it = h[k]; var f = it.q ? findQ(it.subj, it.q) : null; if (f) items.push(f); });
    if (parts[0] === 'go' && items.length) return runQuiz(E.shuffle(items).slice(0, 20), { title: 'الأسئلة الصعبة', kicker: 'الصعبة', mode: 'practice', back: '#/hard' });
    var list = items.slice(0, 40).map(function (it) {
      return '<div class="rev"><div class="rev-q">' + esc(it.q.q) + '</div><div class="rev-a">' + esc(it.subjTitle) + ' · ' + esc(it.bankTitle) + '</div></div>';
    }).join('');
    app.innerHTML = wrap(crumbs([['الرئيسية', '#/'], ['الأسئلة الصعبة']]) +
      '<section class="hero" style="padding:14px 0 2px"><h1 style="font-size:26px">الأسئلة الصعبة</h1>' +
      '<p class="lead">الأسئلة اللي غلطت فيها مرتين أو أكتر. دي اللي بتفرق في الدرجة.</p></section>' +
      (items.length ? '<div class="cta-line" style="justify-content:flex-start"><a class="btn" href="#/hard/go">اختبرني فيها</a></div>' + list
        : '<div class="article"><p class="empty">لسه مفيش أسئلة صعبة متسجلة.</p></div>'));
  };

  /* ---------- 5) نقاط الضعف ---------- */
  routes.weak = function () {
    var rows = S.map(function (s) {
      var c = content(s.id); if (!c) return '';
      var best = get('ecd.best.' + s.id + '.b1', null) || get('ecd.best.' + s.id + '.mr', null) || null;
      var w = wrongMap(), wn = 0;
      Object.keys(w).forEach(function (k) { if (w[k].subj === s.id) wn++; });
      var pct = best ? Math.round(best.score / best.total * 100) : 0;
      return '<div class="weak"><div class="weak-h"><b>' + esc(s.title) + '</b>' +
        '<span>' + (best ? pct + '%' : 'لم تختبر نفسك بعد') + '</span></div>' +
        '<div class="progress"><i style="width:' + pct + '%"></i></div>' +
        '<p class="hint">' + (wn ? wn + (wn === 1 ? ' سؤال محتاج مراجعة' : ' أسئلة محتاجة مراجعة') : 'مفيش أخطاء مسجلة') + ' · ' + (c.chapters || []).length + ' فصل</p></div>';
    }).join('');
    app.innerHTML = wrap(crumbs([['الرئيسية', '#/'], ['نقاط ضعفك']]) +
      '<section class="hero" style="padding:14px 0 2px"><h1 style="font-size:26px">نقاط ضعفك</h1>' +
      '<p class="lead">مستواك في كل مادة على حسب أفضل نتيجة سجلتها.</p></section>' + rows);
  };

  /* ---------- 6) إحصائيات المذاكرة ---------- */
  routes.stats = function () {
    var a = get('ecd.act', {}), st = get('ecd.streak', { n: 0, best: 0 });
    var days = [], max = 1, total = 0;
    for (var i = 6; i >= 0; i--) {
      var d = new Date(Date.now() - i * 86400000);
      var k = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
      var n = a[k] || 0; total += n; if (n > max) max = n;
      days.push({ k: k, n: n, label: ['الأحد', 'الاتنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'][d.getDay()] });
    }
    var bars = days.map(function (d) {
      return '<div class="sbar">' + (d.n ? '<i style="height:' + Math.round(d.n / max * 100) + '%"></i>' : '<i class="z"></i>') + '<span>' + d.label + '</span></div>';
    }).join('');
    app.innerHTML = wrap(crumbs([['الرئيسية', '#/'], ['إحصائيات المذاكرة']]) +
      '<section class="hero" style="padding:14px 0 2px"><h1 style="font-size:26px">إحصائيات المذاكرة</h1>' +
      '<p class="lead">مذاكرتك في آخر 7 أيام.</p></section>' +
      '<div class="stats"><div class="stat"><b>' + total + '</b><span>سؤال في آخر 7 أيام</span></div>' +
      '<div class="stat"><b>' + st.n + '</b><span>سلسلة أيام متتالية</span></div>' +
      '<div class="stat"><b>' + st.best + '</b><span>أطول سلسلة</span></div></div>' +
      '<div class="chart">' + bars + '</div>' +
      (total ? '' : '<p class="hint" style="margin-top:12px">لسه مفيش نشاط مسجل — ابدأ من <a href="#/daily" style="color:var(--accent)">10 أسئلة اليوم</a>.</p>'));
  };

  /* ---------- 7) امتحان تجريبي ---------- */
  routes.mock = function (parts) {
    var all = allQ();
    var n = parts && parts[0] ? (parts[0] === 'all' ? all.length : parseInt(parts[0], 10) || 0) : 0;
    if (n) {
      E.shuffle(all);
      var list = all.slice(0, n);
      if (!list.length) return;
      runQuiz(list, { title: 'امتحان تجريبي — ' + list.length + ' سؤال', kicker: 'امتحان بالوقت', mode: 'exam', secs: list.length * 45, back: '#/mock' });
      return;
    }
    app.innerHTML = wrap(crumbs([['الرئيسية', '#/'], ['كل المواد', '#/'], ['امتحان بالوقت']]) +
      '<section class="hero" style="padding:14px 0 2px"><h1 style="font-size:26px">امتحان بالوقت — كل المواد</h1>' +
      '<p class="lead">أسئلة مختلطة من كل المواد بالتساوي تقريبًا، من غير ما تعرف إجابتك صح ولا غلط غير في الآخر زي الامتحان الحقيقي. اختار عدد الأسئلة والزمن لكل سؤال.</p></section>' +
      '<h3 style="margin-top:16px">عدد الأسئلة</h3>' +
      '<div class="size-row">' +
      '<a class="btn ghost" href="#/mock/10">10 سؤال</a>' +
      '<a class="btn ghost" href="#/mock/20">20 سؤال</a>' +
      '<a class="btn ghost" href="#/mock/40">40 سؤال</a>' +
      '<a class="btn ghost" href="#/mock/all">الكل (' + all.length + ')</a>' +
      '</div>' +
      '<p class="note">لِسّه ما عملتش امتحان تجريبي، هتوصلك النتيجة هنا على جهازك.</p>');
  };

  /* ---------- 8) وضع يوم الامتحان ---------- */
  routes.examday = function () {
    var d = get('ecd.examdate', '');
    var left = '';
    if (d) {
      var diff = Math.ceil((new Date(d + 'T00:00:00') - new Date(today() + 'T00:00:00')) / 86400000);
      left = diff > 0 ? ('باقي ' + diff + ' يوم') : diff === 0 ? 'الامتحان النهارده' : 'الامتحان بدأ';
    }
    app.innerHTML = wrap(crumbs([['الرئيسية', '#/'], ['وضع يوم الامتحان']]) +
      '<section class="hero" style="padding:14px 0 2px"><h1 style="font-size:26px">وضع يوم الامتحان</h1>' +
      '<p class="lead">حدد أول يوم امتحان، والموقع يحسبلك الباقي ويقترح خطة مراجعة سريعة.</p></section>' +
      '<div class="panel" style="margin-top:14px"><label class="lbl2" for="ed">بداية الامتحانات</label>' +
      '<input id="ed" class="inp" type="date" value="' + esc(d) + '">' +
      (left ? '<p class="big-count">' + esc(left) + '</p>' : '') + '</div>' +
      '<div class="tools" style="margin-top:14px">' +
      '<a class="tool" href="#/mock"><b>امتحان بالوقت</b><span>20 سؤال زي الامتحان</span></a>' +
      '<a class="tool" href="#/wrong"><b>أخطائي</b><span>راجع اللي غلطت فيه</span></a>' +
      '<a class="tool" href="#/flash"><b>فلاش كارد</b><span>التعريفات بسرعة</span></a>' +
      '<a class="tool" href="#/hard"><b>الأسئلة الصعبة</b><span>الأهم قبل الامتحان</span></a></div>' + archiveHtml());
    document.getElementById('ed').onchange = function () { set('ecd.examdate', this.value); routes.examday(); };
  };

  function archiveHtml() {
    var ar = get('ecd.attempts', []) || [];
    var body;
    if (!ar.length) {
      body = '<div class="panel"><p class="note" style="margin:0">لسه مفيش امتحانات محفوظة. أول ما تخلّص امتحان أو تدريب، نتيجته هتتسجل هنا بتاريخها.</p></div>';
    } else {
      body = '<div class="panel" style="padding:6px 8px">' + ar.slice(0, 15).map(function (a) {
        var d = new Date(a.t);
        var when = d.getDate() + '/' + (d.getMonth() + 1) + ' · ' + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
        var pct = a.n ? Math.round(a.c / a.n * 100) : 0;
        var cls = pct >= 80 ? 'ok' : pct >= 60 ? '' : 'no';
        return '<div class="arch-row"><span class="arch-t">' + esc(a.title) + '</span>' +
          '<span class="arch-m">' + when + '</span>' +
          '<span class="arch-s ' + cls + '">' + a.c + '/' + a.n + ' · ' + pct + '%</span></div>';
      }).join('') + '</div>';
    }
    return '<h2 class="sec-h">أرشيف امتحاناتك</h2>' + body;
  }

  /* ---------- التدريب ---------- */
  routes.drill = function () {
    var items = [
      ['#/daily', '10 أسئلة اليوم', 'أسئلة مختارة، وأخطاءك بترجعلك بعد يوم و3 و7 أيام'],
      ['#/mock', 'امتحان بالوقت', 'من غير تصحيح لحد الآخر، زي الامتحان'],
      ['#/hard', 'الأسئلة الصعبة', 'اللي غلطت فيها مرتين أو أكتر'],
      ['#/wrong', 'أخطائي', 'كل غلطة محفوظة عشان تراجعها'],
      ['#/weak', 'تحليل نقاط ضعفك', 'كل مادة وانت واقف فيها فين'],
      ['#/stats', 'إحصائيات المذاكرة', 'تقدّمك وأيام مذاكرتك'],
      ['#/flash', 'فلاش كارد', 'التعريفات بسرعة قبل الامتحان'],
      ['#/examday', 'وضع يوم الامتحان', 'تاريخ الامتحان وأرشيف نتايجك']
    ];
    app.innerHTML = wrap(crumbs([['الرئيسية', '#/'], ['التدريب']]) +
      '<section class="hero" style="padding:14px 0 2px"><h1 style="font-size:26px">التدريب</h1>' +
      '<p class="lead">اختار طريقة المراجعة اللي تناسبك. كل حاجة بتتحفظ على جهازك، والأسئلة بتيجي بترتيب عشوائي كل مرة.</p></section>' +
      '<div class="tgrid" style="margin-top:14px">' + items.map(function (x) {
        return '<a href="' + x[0] + '">' + x[1] + '</a>';
      }).join('') + '</div>' +
      '<div class="panel" style="margin-top:18px"><p class="note" style="margin:0">نصيحة: ابدأ بـ «10 أسئلة اليوم» كل يوم، ولما تقرّب من الامتحان حوّل على «امتحان بالوقت».</p></div>');
    window.scrollTo(0, 0);
  };

  /* ---------- 9) تثبيت التطبيق ---------- */
  function installPage() {
    var I = window.ECDInstall || { available: function () { return false; }, installed: function () { return false; }, isIOS: function () { return false; } };
    var steps = '<div class="steps">' +
      '<div class="step"><b>آيفون (سفاري)</b><ol><li>افتح الموقع في سفاري.</li><li>اضغط زرار المشاركة (المربع اللي فيه سهم).</li><li>اختار «إضافة إلى الشاشة الرئيسية».</li><li>اضغط «إضافة».</li></ol></div>' +
      '<div class="step"><b>أندرويد (كروم)</b><ol><li>افتح الموقع في كروم.</li><li>اضغط القائمة (٣ نقط).</li><li>اختار «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».</li></ol></div>' +
      '<div class="step"><b>الكمبيوتر (كروم أو إيدج)</b><ol><li>افتح الموقع.</li><li>اضغط أيقونة التثبيت في شريط العنوان.</li><li>اضغط «تثبيت».</li></ol></div>' +
      '</div>';
    var body;
    if (I.installed()) {
      body = '<div class="panel pad"><p style="margin:0"><b>التطبيق متثبت على جهازك ✓</b></p>' +
        '<p class="note" style="margin:6px 0 0">افتحه من أيقونته على الشاشة الرئيسية، وهيشتغل من غير إنترنت بعد أول فتحة.</p></div>';
    } else if (I.available()) {
      body = '<div class="panel pad"><p style="margin:0 0 12px">متصفحك بيسمح بالتثبيت المباشر. اضغط الزرار وهتلاقي رسالة تأكيد من المتصفح.</p>' +
        '<button class="btn wide" id="doInstall" type="button">ثبّت التطبيق</button>' +
        '<p class="note" id="instMsg" style="margin:10px 0 0" role="status"></p></div>' + steps;
    } else {
      body = '<div class="panel pad"><p style="margin:0"><b>التثبيت المباشر مش متاح في المتصفح ده دلوقتي.</b></p>' +
        '<p class="note" style="margin:6px 0 0">يا إما التطبيق متثبت قبل كده، يا إما المتصفح مش بيعرض زرار التثبيت (زي سفاري على الآيفون). اتبع خطوات نظامك تحت.</p></div>' + steps;
    }
    app.innerHTML = wrap(crumbs([['الرئيسية', '#/'], ['تثبيت التطبيق']]) +
      '<section class="hero" style="padding:14px 0 2px"><h1 style="font-size:26px">ثبّت الموقع كتطبيق</h1>' +
      '<p class="lead">يفتح من على شاشة الموبايل زي أي تطبيق، ويشتغل بدون إنترنت بعد أول فتحة.</p></section>' + body);
    var b = document.getElementById('doInstall');
    if (b) b.onclick = function () {
      var msg = document.getElementById('instMsg');
      b.disabled = true;
      (window.ECDInstall ? window.ECDInstall.prompt() : Promise.resolve('unavailable')).then(function (outcome) {
        if (outcome === 'accepted') {
          if (msg) msg.textContent = 'تم التثبيت ✓ هتلاقي أيقونة الموقع على شاشتك.';
          b.style.display = 'none';
        } else if (outcome === 'dismissed') {
          if (msg) msg.textContent = 'المتصفح سأل وانت لسه ما أكدتش. تقدر تجرب تاني في أي وقت.';
          b.disabled = false;
        } else if (outcome === 'pending') {
          if (msg) msg.textContent = 'لو نافذة المتصفح لسه مفتوحة، أكد التثبيت منها. لو مقفلتش، اتبع خطوات نظامك تحت.';
          b.disabled = false;
        } else {
          if (msg) msg.textContent = 'المتصفح مأظهرش نافذة التثبيت. اتبع خطوات نظامك تحت.';
          b.disabled = false;
        }
      });
    };
  }
  window.ECD = window.ECD || {};
  window.ECD.refreshInstall = function () {
    var h = location.hash.replace(/^#\/?/, '');
    if (h === 'install') installPage();
  };

  routes.install = function () { installPage(); };

  /* ---------- 10) بحث ---------- */
  routes.search = function (parts) {
    var q = decodeURIComponent(parts[0] || '');
    var results = [];
    if (q && q.length > 1) {
      S.forEach(function (s) {
        var c = content(s.id); if (!c) return;
        (c.chapters || []).forEach(function (ch) {
          function hit(txt, kind) {
            if (!txt) return;
            if (String(txt).indexOf(q) !== -1) {
              results.push({ subj: s.title, ch: ch.title, href: '#/s/' + s.id + '/c/' + ch.id, kind: kind, txt: String(txt).slice(0, 160) });
            }
          }
          hit(ch.title, 'فصل');
          (ch.defs || []).forEach(function (d) { hit(d.t + ' — ' + d.d, 'تعريف'); });
          (ch.sections || []).forEach(function (sec) {
            hit(sec.h, 'عنوان');
            hit(sec.p, 'شرح');
            (sec.list || []).forEach(function (li) { hit((li.b ? li.b + ' ' : '') + (li.t || li), 'شرح'); });
          });
        });
        (c.banks || []).forEach(function (b) {
          (b.questions || []).forEach(function (qq) {
            if (qq.q.indexOf(q) !== -1) results.push({ subj: s.title, ch: b.title, href: '#/s/' + s.id + '/q/' + b.id, kind: 'سؤال', txt: qq.q });
          });
        });
      });
    }
    var list = results.slice(0, 50).map(function (r) {
      return '<a class="res" href="' + r.href + '"><span class="res-k">' + esc(r.kind) + '</span>' +
        '<b>' + esc(r.txt) + '</b><span class="res-s">' + esc(r.subj) + ' · ' + esc(r.ch) + '</span></a>';
    }).join('');
    app.innerHTML = wrap(crumbs([['الرئيسية', '#/'], ['بحث']]) +
      '<section class="hero" style="padding:14px 0 2px"><h1 style="font-size:26px">بحث</h1></section>' +
      '<form class="searchbar" id="sf"><input class="inp" id="sq" type="search" placeholder="اكتب كلمة: مثال «اللعب» أو «الكساح»" value="' + esc(q) + '"><button class="btn" type="submit">ابحث</button></form>' +
      (q ? (results.length ? '<p class="hint" style="margin-top:12px">' + results.length + ' نتيجة</p>' + list
        : '<div class="article"><p class="empty">مفيش نتائج مطابقة.</p></div>') : ''));
    document.getElementById('sf').onsubmit = function (e) {
      e.preventDefault();
      var v = document.getElementById('sq').value.trim();
      location.hash = v ? '#/search/' + encodeURIComponent(v) : '#/search';
    };
  };
  if (window.ECD && window.ECD.route) window.ECD.route();
})();
