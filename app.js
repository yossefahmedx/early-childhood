/* ===== app.js — router + renderers ===== */
(function () {
  var S = window.SUBJECTS || [];
  var CONTENT = window.CONTENT = window.CONTENT || {};
  var app = document.getElementById('app');
  var CHANNEL_URL = 'https://whatsapp.com/channel/0029VbEeFO2CxoAq1nbxPL0E';
  var WA_ICON = '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M12.04 2c-5.5 0-9.96 4.46-9.96 9.96 0 1.76.46 3.42 1.27 4.86L2 22l5.32-1.32a9.9 9.9 0 0 0 4.72 1.2h.01c5.5 0 9.96-4.46 9.96-9.96S17.54 2 12.04 2zm0 18.13h-.01a8.2 8.2 0 0 1-4.18-1.14l-.3-.18-3.1.77.79-3.02-.2-.31a8.15 8.15 0 0 1-1.25-4.35c0-4.51 3.67-8.18 8.19-8.18 2.19 0 4.24.85 5.79 2.4a8.13 8.13 0 0 1 2.4 5.79c0 4.51-3.67 8.22-8.13 8.22zm4.49-6.13c-.25-.13-1.46-.72-1.69-.8-.23-.09-.4-.13-.56.13-.17.25-.65.8-.79.96-.15.17-.29.19-.54.06-.25-.12-1.05-.39-2-1.23-.74-.66-1.24-1.47-1.38-1.72-.15-.25-.02-.39.11-.51.11-.11.25-.29.37-.44.13-.15.17-.25.25-.42.08-.17.04-.31-.02-.44-.06-.12-.56-1.35-.77-1.85-.2-.48-.41-.42-.56-.43h-.48c-.17 0-.44.06-.67.31-.23.25-.88.86-.88 2.1s.9 2.44 1.03 2.6c.12.17 1.75 2.67 4.23 3.75.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.48-.6 1.69-1.19.21-.58.21-1.08.15-1.19-.06-.1-.23-.17-.48-.29z"/></svg>';
  function channelCard() {
    return '<a class="chan-card" href="' + CHANNEL_URL + '" target="_blank" rel="noopener noreferrer" aria-label="اشترك في قناة ملخصات كلية تربية (تدخل مبكر) على واتساب">' +
      '<img class="chan-logo" src="channel.jpg" alt="" width="56" height="56" loading="lazy">' +
      '<span class="chan-meta"><strong>قناة ملخصات كلية تربية</strong>' +
      '<span>تدخل مبكر — فرقة تانية · اشترك ليوصلك كل ملخص جديد</span></span>' +
      '<span class="chan-btn">' + WA_ICON + ' اشترك</span></a>';
  }

  var LS = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };

  /* ---------- install (PWA) ---------- */
  var deferredPrompt = null, justInstalled = false;
  function isStandalone() {
    return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  }
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredPrompt = e;
    if (window.ECD && window.ECD.refreshInstall) window.ECD.refreshInstall();
  });
  window.addEventListener('appinstalled', function () {
    justInstalled = true; deferredPrompt = null;
    if (window.ECD && window.ECD.refreshInstall) window.ECD.refreshInstall();
  });
  window.ECDInstall = {
    available: function () { return !!deferredPrompt; },
    installed: function () { return justInstalled || isStandalone(); },
    isIOS: function () { return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); },
    prompt: function () {
      if (!deferredPrompt) return Promise.resolve('unavailable');
      var ev = deferredPrompt;
      deferredPrompt = null;
      ev.prompt();
      var choice = ev.userChoice.then(function (r) {
        if (r && r.outcome === 'accepted') justInstalled = true;
        return (r && r.outcome) || 'dismissed';
      }).catch(function () { return 'dismissed'; });
      var guard = new Promise(function (res) { setTimeout(function () { res('pending'); }, 20000); });
      return Promise.race([choice, guard]);
    }
  };

  /* ---------- theme ---------- */
  var theme = LS.get('ecd.theme', null);
  if (!theme) theme = (window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', theme);
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.getAttribute) return;
    var v = t.getAttribute('data-theme-set');
    if (v) return applyTheme(v);
    if (t.closest && t.closest('[data-theme-toggle]')) {
      applyTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
    }
  });

  function themeSeg() {
    var t = document.documentElement.getAttribute('data-theme');
    return '<span class="seg" role="group" aria-label="الوضع الليلي والنهاري">' +
      '<button type="button" data-theme-set="light" class="' + (t === 'dark' ? '' : 'on') + '">نهاري</button>' +
      '<button type="button" data-theme-set="dark" class="' + (t === 'dark' ? 'on' : '') + '">ليلي</button></span>';
  }
  function applyTheme(t) {
    document.documentElement.setAttribute('data-theme', t);
    LS.set('ecd.theme', t);
    var bs = document.querySelectorAll('[data-theme-set]');
    for (var i = 0; i < bs.length; i++) {
      bs[i].className = (bs[i].getAttribute('data-theme-set') === t) ? 'on' : '';
    }
  }

  /* ---------- helpers ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function subj_(id) { for (var i = 0; i < S.length; i++) if (S[i].id === id) return S[i]; return null; }
  function content(id) { return CONTENT[id] || null; }
  function load(id, done) {
    if (CONTENT[id]) return done();
    var s = subj_(id); if (!s) return done();
    var sc = document.createElement('script');
    sc.src = 'data/' + s.file;
    sc.onload = function () { done(); };
    sc.onerror = function () { done(); };
    document.head.appendChild(sc);
  }
  function countQ(c) { var n = 0; (c.banks || []).forEach(function (b) { n += (b.questions || []).length; }); return n; }
  function totalQ() { var n = 0; S.forEach(function (s) { var c = content(s.id); if (c) n += countQ(c); }); return n; }

  /* ---------- header (term1 topbar) ---------- */
  var LOGO = '<svg class="logo" viewBox="0 0 512 512" width="34" height="34" aria-hidden="true">' +
    '<rect width="512" height="512" rx="112" fill="#4f46e5"/>' +
    '<rect x="6" y="6" width="500" height="500" rx="107" fill="none" stroke="#ffffff" stroke-opacity=".22" stroke-width="8"/>' +
    '<path d="M256 168l150 54-150 54-150-54z" fill="#fff"/>' +
    '<path d="M176 244v52c0 26 36 44 80 44s80-18 80-44v-52l-80 29z" fill="#fff" fill-opacity=".92"/>' +
    '<path d="M406 222v86" stroke="#fff" stroke-width="14" stroke-linecap="round"/>' +
    '<circle cx="406" cy="322" r="16" fill="#fff"/></svg>';
  function header(right) {
    return '<header class="topbar"><div class="topbar-in">' +
      '<a class="brand" href="#/">' + LOGO + '<span>مراجعة الترم</span></a>' +
      '<nav class="topnav" aria-label="التنقل الرئيسي">' +
      '<a href="#/">المواد</a><a href="#/drill">التدريب</a><a href="#/about">عن المطوّر</a>' +
      '<button type="button" class="themebtn" data-theme-toggle aria-label="الوضع الداكن" title="الوضع الداكن">' +
      '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
      '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"></path></svg></button>' +
      '</nav></div></header>';
  }

  function footer() {
    return '<footer class="footer">' +
      '<p class="foot-line" dir="ltr">© 2026 Syntax Development</p>' +
      '<p class="foot-line"><bdi>يوسف أحمد</bdi> · <bdi dir="ltr">Youssef Ahmed</bdi></p>' +
      '<p class="foot-line"><bdi dir="ltr">01067121687</bdi> · واتساب فقط — لا مكالمات</p>' +
      '<p class="foot-line">عندك سؤال أو ملاحظة؟ <a class="foot-link" href="https://wa.me/201067121687" target="_blank" rel="noopener noreferrer">كلمني على واتساب</a></p>' +
      '<p class="foot-line"><a class="foot-link" href="' + CHANNEL_URL + '" target="_blank" rel="noopener noreferrer">قناة الملخصات على واتساب</a></p>' +
      '<p class="foot-line"><a class="foot-link" href="#/about">عن المطوّر</a></p>' +
      '</footer>';
  }

  /* يوصل أي صفحة بالهيدر والفوتر زي term1 */
  function ensureChrome() {
    var a = document.getElementById('app'); if (!a) return;
    var tb = a.querySelector('.topbar');
    if (tb && tb.parentElement !== a) { tb.parentElement.removeChild(tb); a.insertBefore(tb, a.firstChild); }
    if (!a.querySelector('.footer')) a.insertAdjacentHTML('beforeend', footer());
    window.scrollTo(0, 0);
  }

  /* ---------- about / developer ---------- */
  var ICO = {
    web: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.6 2.6 15.4 0 18M12 3c-2.6 2.6-2.6 15.4 0 18"/></svg>',
    app: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="2.5" width="12" height="19" rx="2.6"/><path d="M10.5 5.5h3"/><circle cx="12" cy="18" r="1"/></svg>',
    code: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8.5 8 4.5 12l4 4M15.5 8l4 4-4 4M13.5 5.5l-3 13"/></svg>',
    design: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18c1.4 0 2-.9 2-1.9 0-1.5-1.6-1.8-1.6-3.1 0-1 .8-1.7 1.9-1.7H16a5 5 0 0 0 5-5C21 5.6 17 3 12 3z"/><circle cx="8" cy="9.5" r="1.1" fill="currentColor" stroke="none"/><circle cx="12" cy="7.5" r="1.1" fill="currentColor" stroke="none"/><circle cx="15.8" cy="10" r="1.1" fill="currentColor" stroke="none"/></svg>',
    cube: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.8 20.5 7v10L12 21.2 3.5 17V7z"/><path d="M3.5 7 12 11.3 20.5 7M12 11.3v9.9"/></svg>',
    video: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="6" width="13" height="12" rx="2.4"/><path d="M15.5 10.5 21 8v8l-5.5-2.5z"/></svg>'
  };

  var SVC = [
    { t: 'مواقع', i: 'web', d: 'مواقع سريعة وآمنة بتصميم نظيف يناسب الموبايل.' },
    { t: 'تطبيقات', i: 'app', d: 'تطبيقات عملية بتجربة استخدام بسيطة.' },
    { t: 'برمجيات', i: 'code', d: 'برامج وأنظمة مفصّلة على احتياج كل مشروع.' },
    { t: 'تصميم جرافيك', i: 'design', d: 'هويات بصرية وتصميمات تعبّر عن العلامة.' },
    { t: 'تصميم 3D', i: 'cube', d: 'نماذج ومشاهد ثلاثية الأبعاد.' },
    { t: 'مونتاج فيديو', i: 'video', d: 'مونتاج احترافي بإيقاع وجودة مناسبين.' }
  ];
  var MARK = '<svg viewBox="0 0 512 512" width="52" height="52" aria-hidden="true">' +
    '<path d="M256 168l150 54-150 54-150-54z" fill="#fff"/>' +
    '<path d="M176 244v52c0 26 36 44 80 44s80-18 80-44v-52l-80 29z" fill="#fff" fill-opacity=".92"/>' +
    '<path d="M406 222v86" stroke="#fff" stroke-width="14" stroke-linecap="round"/>' +
    '<circle cx="406" cy="322" r="16" fill="#fff"/></svg>';

  function renderAbout() {
    var svc = SVC.map(function (x) {
      return '<div class="svc"><span class="svc-ico" aria-hidden="true">' + (ICO[x.i] || '') + '</span><h3>' + x.t + '</h3><p>' + x.d + '</p></div>';
    }).join('');
    app.innerHTML = header() +
      '<div class="app-shell"><main><div class="wrap">' +
      '<nav class="crumbs"><a href="#/">الرئيسية</a><span aria-hidden="true">‹</span><span>عن المطوّر</span></nav>' +
      '<header class="about-hero"><div><p class="kicker">Syntax Development</p><h1>يوسف أحمد</h1>' +
      '<p class="card-en">Youssef Ahmed</p></div></header>' +
      '<p class="lead">مطوّر وصانع محتوى رقمي. بصمّم وببرمج حلول عملية من الفكرة للتنفيذ، وهدفي تكون كل حاجة بسيطة وسريعة وآمنة. الموقع ده اتعمل لمساعدة طلبة كلية الطفولة المبكرة — الفرقة التانية، في مراجعة الترم الأول.</p>' +
      '<h2 class="sec-title">بعمل إيه؟</h2>' +
      '<section class="svc-grid">' + svc + '</section>' +
      '<section class="contact"><h2>للتواصل</h2>' +
      '<p>لو عندك سؤال أو ملاحظة، أو لقيت إجابة محتاجة تصحيح، كلمني على واتساب.</p>' +
      '<div class="cta-row"><a class="btn wa" href="https://wa.me/201067121687" target="_blank" rel="noopener noreferrer">' +
      '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.5 0-2.9-.4-4.1-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1-1.4-.7-2.4-1.3-3.3-2.9-.1-.2 0-.4.2-.5l.4-.5.2-.4c.1-.1 0-.3 0-.4l-.8-1.9c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.6.3-.2.3-.9.9-.9 2.2s.9 2.5 1 2.7c.1.2 1.8 2.8 4.5 3.9 1.7.7 2.4.8 3.2.7.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.2-.2-.5-.3z"/></svg>' +
      '<span>تواصل على واتساب</span></a></div>' +
      '<p class="contact-note"><bdi dir="ltr">01067121687</bdi> — واتساب فقط، لا مكالمات</p>' +
      '</section></div></main></div>';
    window.scrollTo(0, 0);
  }

  /* ---------- home (term1 layout) ---------- */
  var FLAME_SVG = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3s5.5 4.2 5.5 9.5a5.5 5.5 0 0 1-11 0c0-1.8.8-3.4 1.6-4.5.3 1 .9 2 2 2.5C9.6 8 10.5 5 12 3z"></path></svg>';
  function toolLinks() {
    var t = [['#/mock', 'امتحان تجريبي'], ['#/flash', 'فلاش كارد'],
      ['#/wrong', 'أخطائي'], ['#/hard', 'الأسئلة الصعبة'], ['#/weak', 'تحليل نقاط ضعفك'],
      ['#/stats', 'إحصائيات المذاكرة'], ['#/examday', 'وضع يوم الامتحان'], ['#/install', 'ثبّت كتطبيق']];
    var total = 0, done = 0;
    S.forEach(function (s) {
      var c = content(s.id); if (!c) return;
      total += countQ(c);
      (c.banks || []).forEach(function (b) {
        var best = LS.get('ecd.best.' + s.id + '.' + b.id, null);
        if (best && best.total) done += best.total;
      });
    });
    if (done > total) done = total;
    var left = total - done;
    var ex = LS.get('ecd.examdate', '');
    var dnum = null;
    if (ex) {
      var d = Math.ceil((new Date(ex + 'T00:00:00') - new Date(new Date().toDateString())) / 86400000);
      if (d >= 0) dnum = d;
    }
    var daysLong = dnum === null ? '' : 'باقي <strong>' + dnum + '</strong> يوم على بداية الامتحانات';
    var daysShort = dnum === null ? '' : 'باقي ' + dnum + ' يوم';
    var FLAME = FLAME_SVG;
    var CAL = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="16" rx="2.5"></rect><path d="M3.5 10h17M8 3v4M16 3v4"></path></svg>';
    var plan = '<a class="plan" href="#/daily"><div class="plan-top"><strong>خطتك النهارده: ' +
      (left || total) + ' سؤال جديد</strong>' + (daysShort ? '<span class="plan-days">' + daysShort + '</span>' : '') + '</div>' +
      '<div class="hprog-bar"><i style="width:' + (total ? Math.round(done / total * 100) : 0) + '%"></i></div>' +
      '<div class="plan-sub">خلّصت ' + done + ' من ' + total + ' سؤال' + (daysShort ? ' · كل ما تحل أكتر الخطة بتتظبط لوحدها' : ' · حدد تاريخ الامتحان تحت عشان تشوف الباقي') + '</div></a>';
    return '<section class="home-tools">' +
      '<a class="tool" href="#/daily">' + FLAME + ' 10 أسئلة اليوم</a>' +
      '<span class="countbox">' + CAL + '<span>' + (daysLong || 'حدد بداية الامتحانات') + '</span>' +
      '<input type="date" id="examdate" aria-label="بداية الامتحانات" title="بداية الامتحانات" value="' + ex + '"></span>' +
      plan +
      '<div class="tgrid">' + t.map(function (x) {
        return '<a href="' + x[0] + '">' + x[1] + '</a>';
      }).join('') + '</div></section>';
  }

  function closeVideo() {
    var m = document.getElementById('vidModal');
    if (!m) return;
    var v = m.querySelector('video');
    if (v) { try { v.pause(); } catch (e) {} }
    m.remove();
    document.documentElement.style.overflow = '';
  }
  function openVideo() {
    if (document.getElementById('vidModal')) return;
    var d = document.createElement('div');
    d.id = 'vidModal';
    d.className = 'vid-modal';
    d.setAttribute('role', 'dialog');
    d.setAttribute('aria-modal', 'true');
    d.setAttribute('aria-label', 'شرح الموقع بالفيديو');
    d.innerHTML = '<div class="vid-box">' +
      '<div class="vid-head"><strong>شرح الموقع</strong>' +
      '<button type="button" class="vid-close" id="vidClose" aria-label="إغلاق الفيديو">✕ إغلاق</button></div>' +
      '<video id="vidEl" controls playsinline preload="metadata" poster="media/walkthrough-poster.jpg" src="media/walkthrough.mp4"></video>' +
      '</div>';
    document.body.appendChild(d);
    document.documentElement.style.overflow = 'hidden';
    d.addEventListener('click', function (e) { if (e.target === d) closeVideo(); });
    document.getElementById('vidClose').onclick = closeVideo;
    document.addEventListener('keydown', function esc(e) {
      if (e.key === 'Escape') { closeVideo(); document.removeEventListener('keydown', esc); }
    });
    var v = document.getElementById('vidEl');
    if (v) { v.muted = false; v.removeAttribute('autoplay'); }
  }

  function dayKey(d) {
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  function promoSection() {
    var PLAY = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
    return '<section class="promo">' +
      '<button type="button" class="video-card" id="watchBtn" aria-label="شاهد الشرح الكامل — يفتح في مشغل داخل الصفحة">' +
      '<span class="video-thumb" aria-hidden="true"><img src="media/walkthrough-poster.jpg" alt="" loading="lazy" width="84" height="148"><span class="video-play">' + PLAY + '</span></span>' +
      '<span class="video-meta"><strong>شاهد الشرح الكامل</strong><span>جولة كاملة في الموقع من أول المذاكرة لحد الاختبارات.</span><small>دقيقة و54 ثانية · بيشتغل من غير إنترنت بعد أول مرة</small></span></button>' +
      '<a class="chan-card" href="https://wa.me/201067121687" target="_blank" rel="noopener noreferrer" aria-label="كلّمنا على واتساب">' +
      '<img class="chan-logo" src="icon-192.png" alt="" width="48" height="48" loading="lazy">' +
      '<span class="chan-meta"><strong>عندك سؤال أو ملاحظة؟</strong><span>كلّمنا على واتساب</span></span>' +
      '<span class="chan-btn">واتساب</span></a></section>';
  }
  function streakSection() {
    var act = LS.get('ecd.act', {}) || {};
    var st = LS.get('ecd.streak', { n: 0, best: 0, last: '' }) || { n: 0, best: 0, last: '' };
    var tk = dayKey(new Date());
    var n = st.n || 0, best = Math.max(st.best || 0, n);
    var today = (act[tk] || 0) > 0 || st.last === tk;
    var letters = ['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س'];
    var dots = '';
    for (var i = 6; i >= 0; i--) {
      var d = new Date(Date.now() - i * 86400000), k = dayKey(d);
      var on = (act[k] || 0) > 0 || (i === 0 && today);
      dots += '<div class="sc-d' + (on ? ' on' : '') + (i === 0 ? ' now' : '') + '"><i></i><small>' + (i === 0 ? 'النهارده' : letters[d.getDay()]) + '</small>' +
        '<small class="sc-num">' + d.getDate() + '/' + (d.getMonth() + 1) + '</small></div>';
    }
    var msg = today ? (n >= 2 ? 'ممتاز! كمّل بكرة عشان السلسلة متقطعش.' : 'بدأت سلسلتك النهارده. كمّل بكرة.')
      : n > 0 ? 'لسه محلتش النهارده. حل سؤال واحد عشان متفقدش سلسلة ' + n + (n === 1 ? ' يوم.' : ' أيام.')
      : 'حل سؤال واحد النهارده وابدأ سلسلتك.';
    return '<section class="streak-card" aria-label="أيام المذاكرة المتتالية">' +
      '<div class="sc-top"><div class="sc-big"><span class="sc-i" aria-hidden="true">' + FLAME_SVG + '</span>' +
      '<strong>' + n + '</strong><span>' + (n === 1 ? 'يوم متتالي' : 'أيام متتالية') + '</span></div>' +
      '<span class="sc-best">أطول سلسلة: ' + best + '</span></div>' +
      '<div class="sc-dots">' + dots + '</div>' +
      '<p class="sc-msg">' + msg + '</p></section>';
  }

  function renderHome() {
    var cards = S.map(function (s, i) {
      var c = content(s.id);
      var chs = c ? (c.chapters || []).length : 0;
      var qs = c ? countQ(c) : 0;
      var chips = '';
      if (chs) chips += '<a class="chip" href="#/s/' + s.id + '">' + chs + ' فصل</a>';
      if (qs) chips += '<a class="chip" href="#/s/' + s.id + '/q">' + qs + ' سؤال</a>';
      if (!c) chips = '<span class="chip">قيد الإعداد</span>';
      var quiz = c ? ('<div class="card-quiz"><a href="#/s/' + s.id + '">المذاكرة</a><a href="#/s/' + s.id + '/q">الأسئلة</a></div>') : '';
      return '<div class="card">' +
        '<a class="card-top" href="#/s/' + s.id + '">' +
        '<span class="card-icon">' + (i + 1) + '</span>' +
        '<div><h2>' + esc(s.title) + '</h2><p class="card-en">' + esc(s.code || '') + '</p></div>' +
        '</a>' +
        '<p class="card-tag">' + esc(s.sub || '') + '</p>' +
        '<div class="chips">' + chips + '</div>' + quiz +
        '<div class="card-foot"><span>' + (qs ? 'بنك أسئلة محلول' : '') + '</span></div>' +
        '</div>';
    }).join('');
    var resume = '';
    for (var i = 0; i < S.length; i++) {
      var last = LS.get('ecd.last.' + S[i].id, null);
      if (last) { resume = '<a class="resume" href="#/s/' + S[i].id + '">كمّل من حيث وقفت: ' + esc(S[i].title) + '</a>'; break; }
    }
    app.innerHTML = header() +
      '<div class="app-shell"><main><div class="wrap">' +
      '<header class="hero"><div class="hero-txt">' +
      '<p class="kicker">مجاني · من غير تسجيل · يشتغل على الموبايل</p>' +
      '<h1>ملخصات وأسئلة الترم الأول</h1>' +
      '<p class="lead">كل مادة في صفحة لوحدها: الفصول مرتبة ومبسطة للمذاكرة، وبنك أسئلة اختيار من متعدد محلول بتصحيح فوري، واختبار موقوت زي الامتحان. كلية الطفولة المبكرة — الفرقة التانية.</p>' +
      resume + '</div><img class="hero-art" src="hero-art.svg" alt="رسمة طالب بيذاكر" width="300" height="225" loading="lazy"></header>' +
      channelCard() +
      toolLinks() +
      '<section class="gsearch"><div class="search"><input id="gq" type="search" placeholder="ابحث في الفصول والتعريفات والأسئلة…" aria-label="بحث" /></div></section>' +
      promoSection() + streakSection() +
      '<section class="grid">' + cards + '</section>' +
      '<section class="contact-home"><div class="ch-icon">؟</div><div class="ch-body">' +
      '<h2>عندك سؤال أو لقيت إجابة محتاجة تصحيح؟</h2>' +
      '<p>كلمني على واتساب، وبالتوفيق في الامتحان.</p>' +
      '<div class="cta-row"><a class="btn wa" href="https://wa.me/201067121687" target="_blank" rel="noopener noreferrer"><span>تواصل على واتساب</span></a>' +
      '<a class="btn ghost" href="#/about">عن المطوّر</a></div></div></section>' +
      '<section class="about"><h2>إزاي تستخدمه</h2><ol>' +
      '<li>افتح المادة من الكروت فوق.</li>' +
      '<li>راجع الفصول من تبويب «المذاكرة» — تعريفات الفصل، بعدها الشرح والجداول، وفي الآخر «لازم تفتكرها» وأسئلة متوقعة.</li>' +
      '<li>من تبويب «الأسئلة» تختار تدريب أو اختبار موقوت، والأسئلة بتيجي بترتيب عشوائي كل مرة.</li>' +
      '<li>الغلط بيظهرلك الإجابة الصح ومعاها السبب، وأفضل نتيجة بتتحفظ على جهازك.</li>' +
      '</ol><p class="note">الموقع مجاني بالكامل، ومحتاجش تسجيل ولا حساب.</p></section>' +
      '</div></main></div>';
    window.scrollTo(0, 0);
    var di = document.getElementById('examdate');
    if (di) di.onchange = function () { LS.set('ecd.examdate', di.value); renderHome(); };
    var wb = document.getElementById('watchBtn');
    if (wb) wb.onclick = openVideo;
    var gi = document.getElementById('gq');
    if (gi) gi.onkeydown = function (e) {
      if (e.key === 'Enter' && gi.value.trim()) location.hash = '#/search/' + encodeURIComponent(gi.value.trim());
    };
  }

  /* ---------- subject ---------- */
  function explainBody(id, c) {
    var ex = (window.EXPLAIN && window.EXPLAIN[id]) || {};
    var L = [['def', 'التعريف'], ['why', 'ليه؟'], ['how', 'إزاي؟'], ['types', 'الأنواع'], ['diff', 'فرق مهم']];
    return (c.chapters || []).map(function (ch) {
      var pts = ex[ch.id];
      if (!pts) return '';
      return '<details class="xch"><summary>' + esc(ch.title) + '<small>' + pts.length + ' نقطة</small></summary>' +
        pts.map(function (p) {
          return '<div class="xpt"><h3>' + esc(p.t) + '</h3>' + L.map(function (l) {
            return p[l[0]] ? '<p class="xl"><b class="xk xk-' + l[0] + '">' + l[1] + '</b> ' + esc(p[l[0]]) + '</p>' : '';
          }).join('') + '</div>';
        }).join('') + '</details>';
    }).join('');
  }

  function renderSubject(id, tab) {
    var s = subj_(id); if (!s) return notFound();
    var c = content(id);
    var body;
    if (!c) {
      body = '<div class="panel"><p>المادة دي لسه بتتجهز. ارجعلي بعد شوية.</p></div>';
    } else if (tab === 'e') {
      body = explainBody(id, c);
    } else if (tab === 'q') {
      body = (c.banks || []).map(function (b) {
        var best = LS.get('ecd.best.' + id + '.' + b.id, null);
        return '<a class="chrow" href="#/s/' + id + '/q/' + b.id + '">' +
          '<span class="ch-icon">' + (b.questions || []).length + '</span>' +
          '<span class="ch-body"><h2>' + esc(b.title) + '</h2>' +
          '<p>' + esc(b.desc || '') + (best ? ' · أفضل نتيجة: ' + best.score + '/' + best.total : '') + '</p></span>' +
          '<span class="chev">‹</span></a>';
      }).join('');
    } else {
      body = (c.chapters || []).map(function (ch, i) {
        return '<a class="chrow" href="#/s/' + id + '/c/' + ch.id + '">' +
          '<span class="ch-icon">' + (i + 1) + '</span>' +
          '<span class="ch-body"><h2>' + esc(ch.title) + '</h2>' +
          '<p>' + esc(ch.sub || '') + '</p></span>' +
          '<span class="chev">‹</span></a>';
      }).join('');
    }
    var chs = c ? (c.chapters || []).length : 0, qs = c ? countQ(c) : 0;
    app.innerHTML = header() +
      '<div class="app-shell"><main><div class="wrap">' +
      '<nav class="crumbs"><a href="#/">الرئيسية</a><span aria-hidden="true">‹</span><span>' + esc(s.title) + '</span></nav>' +
      '<header class="subj-head"><h1>' + esc(s.title) + '</h1>' +
      '<p class="card-en">' + esc(s.code || '') + '</p>' +
      '<div class="chips">' +
      (chs ? '<span class="chip">' + chs + ' فصل</span>' : '') +
      (qs ? '<span class="chip">' + qs + ' سؤال</span>' : '') +
      (c && c.intro ? '<span class="chip">ملخص + بنك أسئلة</span>' : '') +
      '</div>' +
      '<div class="quiz-cta">' +
      '<a class="btn" href="#/s/' + id + '/q">ابدأ الأسئلة</a>' +
      '<a class="btn ghost" href="#/s/' + id + '">المذاكرة</a>' +
      '<a class="btn ghost" href="#/flash">فلاش كارد</a>' +
      '<a class="btn ghost" href="#/mock">امتحان بالوقت</a>' +
      '</div></header>' +
      '<nav class="tabs">' +
      '<a class="tab ' + (tab ? '' : 'on') + '" href="#/s/' + id + '">المذاكرة</a>' +
      (window.EXPLAIN && window.EXPLAIN[id] ? '<a class="tab ' + (tab === 'e' ? 'on' : '') + '" href="#/s/' + id + '/e">الشرح</a>' : '') +
      '<a class="tab ' + (tab === 'q' ? 'on' : '') + '" href="#/s/' + id + '/q">الأسئلة</a>' +
      '</nav>' +
      '<section class="tab-body">' +
      (c && c.intro ? '<p class="lead">' + esc(c.intro) + '</p>' : '<p class="lead">' + esc(s.sub || '') + '</p>') +
      body + '</section></div></main></div>';
    window.scrollTo(0, 0);
  }

  /* ---------- chapter ---------- */
  function renderChapter(id, chId) {
    var s = subj_(id), c = content(id); if (!s || !c) return notFound();
    var ch = null, idx = -1;
    (c.chapters || []).forEach(function (x, i) { if (x.id === chId) { ch = x; idx = i; } });
    if (!ch) return notFound();
    var html = '';
    if (ch.defs && ch.defs.length) {
      html += '<h2>تعريفات الفصل</h2><div class="defs">' + ch.defs.map(function (d) {
        return '<details class="def" open><summary>' + esc(d.t) + '</summary><p>' + esc(d.d) + '</p></details>';
      }).join('') + '</div>';
    }
    (ch.sections || []).forEach(function (sec) {
      if (sec.h) html += '<h2>' + esc(sec.h) + '</h2>';
      if (sec.p) html += '<p>' + esc(sec.p) + '</p>';
      if (sec.list) html += '<ul>' + sec.list.map(function (li) {
        return '<li>' + (li.b ? '<b>' + esc(li.b) + '</b> ' : '') + esc(li.t || li) + '</li>';
      }).join('') + '</ul>';
      if (sec.table) html += '<table class="tbl"><thead><tr>' + sec.table.head.map(function (h) {
        return '<th>' + esc(h) + '</th>';
      }).join('') + '</tr></thead><tbody>' + sec.table.rows.map(function (r) {
        return '<tr>' + r.map(function (cell) { return '<td>' + esc(cell) + '</td>'; }).join('') + '</tr>';
      }).join('') + '</tbody></table>';
      if (sec.tip) html += '<div class="tip">' + esc(sec.tip) + '</div>';
    });
    if (ch.keys) html += '<div class="keybox"><h3>لازم تفتكرها</h3><ul>' + ch.keys.map(function (k) {
      return '<li>' + esc(k) + '</li>';
    }).join('') + '</ul></div>';
    if (ch.exam) html += '<h2>أسئلة متوقعة</h2><ul>' + ch.exam.map(function (e) {
      return '<li><b>' + esc(e.q) + '</b>' + (e.a ? '<br>' + esc(e.a) : '') + '</li>';
    }).join('') + '</ul>';

    var prev = idx > 0 ? c.chapters[idx - 1] : null;
    var next = idx < c.chapters.length - 1 ? c.chapters[idx + 1] : null;
    var nav = '<div class="qfoot">' +
      (next ? '<a class="btn" href="#/s/' + id + '/c/' + next.id + '">الفصل اللي بعده ‹</a>' : '<span></span>') +
      (prev ? '<a class="btn ghost" href="#/s/' + id + '/c/' + prev.id + '">› الفصل اللي قبله</a>' : '<span></span>') +
      '</div>';

    app.innerHTML = header() +
      '<div class="app-shell"><main><div class="wrap">' +
      '<nav class="crumbs"><a href="#/">الرئيسية</a><span aria-hidden="true">‹</span>' +
      '<a href="#/s/' + id + '">' + esc(s.title) + '</a><span aria-hidden="true">‹</span><span>الفصل</span></nav>' +
      '<header class="subj-head"><h1>' + esc(ch.title) + '</h1>' +
      '<p class="card-en">' + esc(s.title) + '</p>' +
      (ch.sub ? '<p class="lead">' + esc(ch.sub) + '</p>' : '') + '</header>' +
      '<section class="tab-body"><div class="article">' + html + nav + '</div></section>' +
      '</div></main></div>';
    window.scrollTo(0, 0);
  }

  /* ---------- quiz ---------- */
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function fmtTime(sec) {
    sec = Math.max(0, Math.round(sec));
    var m = Math.floor(sec / 60), s = sec % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  }

  /* اختيار نظام الاختبار: تدريب أو اختبار موقوت */
  function renderBank(id, bankId) {
    var s = subj_(id), c = content(id); if (!s || !c) return notFound();
    var bank = null;
    (c.banks || []).forEach(function (b) { if (b.id === bankId) bank = b; });
    if (!bank) return notFound();
    var n = bank.questions.length;
    var mins = Math.max(5, Math.round(n * 0.75));
    var best = LS.get('ecd.best.' + id + '.' + bankId, null);
    app.innerHTML = header() +
      '<div class="app-shell"><main><div class="wrap narrow">' +
      '<nav class="crumbs"><a href="#/">الرئيسية</a><span aria-hidden="true">‹</span>' +
      '<a href="#/s/' + id + '/q">' + esc(s.title) + '</a><span aria-hidden="true">‹</span><span>اختبار</span></nav>' +
      '<h1>' + esc(bank.title) + '</h1>' +
      '<p class="lead">' + n + ' سؤال اختيار من متعدد' + (bank.desc ? ' · ' + esc(bank.desc) : '') +
      (best ? ' · أفضل نتيجة: ' + best.score + '/' + best.total : '') + '</p>' +
      '<div class="size-row">' +
      '<button class="btn" data-mode="practice">تدريب فوري</button>' +
      '<button class="btn ghost" data-mode="exam">اختبار موقوت (' + mins + ' دقيقة)</button>' +
      '</div></div></main></div>';
    window.scrollTo(0, 0);
    Array.prototype.forEach.call(document.querySelectorAll('[data-mode]'), function (b) {
      b.onclick = function () { startQuiz(id, bank, b.getAttribute('data-mode'), mins); };
    });
  }

  function startQuiz(id, bank, mode, mins) {
    var s = subj_(id);
    var qs = shuffle(bank.questions.map(function (q) { return q; }));
    var st = { mode: mode, i: 0, pick: null, answers: {}, right: 0, wrong: 0, started: Date.now(), ends: Date.now() + mins * 60000, timer: null };
    var root = document.getElementById('app');

    function headerHtml(sub) {
      return header('<a class="back" href="#/s/' + id + '/q">خروج</a>') +
        '<div class="q-top"><a href="#/s/' + id + '/q">‹ خروج</a>' +
        '<span>' + esc(bank.title) + ' · ' + (mode === 'exam' ? 'اختبار موقوت' : 'تدريب') + '</span>' +
        (mode === 'exam' ? '<span class="timer" id="timer">' + fmtTime((st.ends - Date.now()) / 1000) + '</span>' : '') +
        '</div>' + sub;
    }
    function dots() {
      var out = '';
      for (var k = 0; k < qs.length; k++) {
        var cls = 'dot' + (k === st.i ? ' now' : '') + (st.answers[k] != null ? ' done' : '');
        out += '<button class="' + cls + '" data-k="' + k + '">' + (k + 1) + '</button>';
      }
      return '<div class="dots">' + out + '</div>';
    }

    function drawPractice() {
      var q = qs[st.i], picked = st.pick;
      var opts = q.o.map(function (o, oi) {
        var cls = 'opt';
        if (picked !== null) { if (oi === q.a) cls += ' ok'; else if (oi === picked) cls += ' bad'; }
        return '<button class="' + cls + '" ' + (picked !== null ? 'disabled' : '') + ' data-o="' + oi + '">' +
          esc(o) + (picked !== null && oi === q.a ? ' ✓' : picked !== null && oi === picked ? ' ✕' : '') + '</button>';
      }).join('');
      var why = picked !== null && q.why ? '<div class="why"><b>ليه:</b> ' + esc(q.why) + '</div>' : '';
      root.innerHTML = header() + '<div class="app-shell"><main><div class="wrap narrow">' + headerHtml('<div class="progress"><i style="width:' + Math.round(st.i / qs.length * 100) + '%"></i></div>') +
        '<div class="qcard"><div class="q-top"><span>سؤال ' + (st.i + 1) + ' من ' + qs.length + '</span><span>صح ' + st.right + ' · غلط ' + st.wrong + '</span></div>' +
        '<div class="q-head"><p class="q-text">' + esc(q.q) + '</p></div><div class="opts">' + opts + '</div>' + why +
        '<div class="cta-line">' +
        (picked !== null ? '<button class="btn" id="nextBtn">' + (st.i === qs.length - 1 ? 'النتيجة' : 'السؤال اللي بعده') + '</button>' : '') +
        '</div></div></div></main></div>';
      window.scrollTo(0, 0);
      Array.prototype.forEach.call(document.querySelectorAll('.opt'), function (b) {
        b.onclick = function () {
          if (st.pick !== null) return;
          st.pick = +b.getAttribute('data-o');
          if (st.pick === q.a) st.right++; else st.wrong++;
          drawPractice();
        };
      });
      var nb = document.getElementById('nextBtn');
      if (nb) nb.onclick = function () {
        if (st.i === qs.length - 1) return finish();
        st.i++; st.pick = null; drawPractice();
      };
    }

    function drawExam() {
      var q = qs[st.i], picked = st.answers[st.i];
      var opts = q.o.map(function (o, oi) {
        return '<button class="opt' + (picked === oi ? ' sel' : '') + '" data-o="' + oi + '">' + esc(o) + '</button>';
      }).join('');
      root.innerHTML = header() + '<div class="app-shell"><main><div class="wrap narrow">' + headerHtml(dots()) +
        '<div class="qcard"><div class="q-top"><span>سؤال ' + (st.i + 1) + ' من ' + qs.length + '</span><span>متجاوب: ' + Object.keys(st.answers).length + ' من ' + qs.length + '</span></div>' +
        '<div class="q-head"><p class="q-text">' + esc(q.q) + '</p></div><div class="opts">' + opts + '</div>' +
        '<div class="cta-line"><button class="btn ghost" id="prevBtn"' + (st.i === 0 ? ' disabled' : '') + '>السابق</button>' +
        '<button class="btn" id="nextBtn">' + (st.i === qs.length - 1 ? 'تسليم' : 'التالي') + '</button>' +
        '</div></div></div></main></div>';
      window.scrollTo(0, 0);
      Array.prototype.forEach.call(document.querySelectorAll('.opt'), function (b) {
        b.onclick = function () { st.answers[st.i] = +b.getAttribute('data-o'); drawExam(); };
      });
      Array.prototype.forEach.call(document.querySelectorAll('.dot'), function (b) {
        b.onclick = function () { st.i = +b.getAttribute('data-k'); drawExam(); };
      });
      var pv = document.getElementById('prevBtn');
      if (pv) pv.onclick = function () { if (st.i > 0) { st.i--; drawExam(); } };
      document.getElementById('nextBtn').onclick = function () {
        if (st.i === qs.length - 1) return finish();
        st.i++; drawExam();
      };
    }

    function tick() {
      var el = document.getElementById('timer');
      if (!el) return;
      var left = (st.ends - Date.now()) / 1000;
      el.textContent = fmtTime(left);
      if (left <= 60) el.classList.add('low');
      if (left <= 0) { clearInterval(st.timer); finish(); }
    }

    function finish() {
      if (st.timer) clearInterval(st.timer);
      var correct = 0;
      qs.forEach(function (q, k) { if (st.answers[k] === q.a) correct++; });
      var total = qs.length;
      var pct = Math.round(correct / total * 100);
      var used = Math.round((Date.now() - st.started) / 1000);
      if (window.ECD && window.ECD.record) window.ECD.record(id, bank.id, qs, st.answers);
      var key = 'ecd.best.' + id + '.' + bank.id;
      var best = LS.get(key, null);
      if (!best || correct > best.score) LS.set(key, { score: correct, total: total });
      LS.set('ecd.last.' + id + '.' + bank.id, { score: correct, total: total });
      var review = qs.map(function (q, k) {
        var pick = st.answers[k];
        var ok = pick === q.a;
        return '<div class="rev ' + (ok ? 'ok' : 'no') + '"><div class="rev-q">' + (k + 1) + '. ' + esc(q.q) + '</div>' +
          '<div class="rev-a">إجابتك: ' + (pick == null ? 'مش متجاوب' : esc(q.o[pick])) + (ok ? ' ✓' : ' ✕') + '</div>' +
          (ok ? '' : '<div class="rev-a">الصح: ' + esc(q.o[q.a]) + '</div>' +
            (q.why ? '<div class="rev-w">' + esc(q.why) + '</div>' : '')) + '</div>';
      }).join('');
      root.innerHTML = header() + '<div class="app-shell"><main><div class="wrap narrow">' +
        '<div class="qcard" style="margin-top:18px"><div class="score">' +
        '<div class="big">' + correct + '<span class="of">/' + total + '</span></div>' +
        '<div class="lbl">' + pct + '% · ' + (mode === 'exam' ? 'الوقت المستخدم ' + fmtTime(used) : 'وضع تدريب') + '</div>' +
        '<div class="grade ' + (pct >= 80 ? 'g1' : pct >= 60 ? 'g2' : 'g3') + '">' +
        (pct >= 90 ? 'ممتاز' : pct >= 80 ? 'جيد جدًا' : pct >= 70 ? 'جيد' : pct >= 60 ? 'مقبول' : 'محتاج مراجعة') + '</div>' +
        '</div><div class="qfoot" style="justify-content:center;flex-wrap:wrap">' +
        '<button class="btn" id="again">إعادة</button>' +
        (window.ECD && window.ECD.share ? '<button class="btn ghost" id="shareBtn">شارك نتيجتك</button>' : '') +
        '<a class="btn ghost" href="#/s/' + id + '/q">بنوك تانية</a>' +
        '<a class="btn ghost" href="#/s/' + id + '">المذاكرة</a></div></div>' +
        '<h2 class="rev-h">مراجعة الإجابات</h2>' + review + '</div></main></div>';
      window.scrollTo(0, 0);
      document.getElementById('again').onclick = function () { renderBank(id, bank.id); };
      var sb = document.getElementById('shareBtn');
      if (sb) sb.onclick = function () {
        window.ECD.share({ title: bank.title, subject: s.title, correct: correct, total: total, pct: pct });
      };
    }

    if (mode === 'exam') { st.timer = setInterval(tick, 1000); drawExam(); }
    else drawPractice();
  }

  function notFound() {
    app.innerHTML = '<div class="wrap narrow">' + header() +
      '<div class="article"><p>الصفحة دي مش موجودة. <a href="#/" style="color:var(--accent)">ارجع للرئيسية</a>.</p></div></div>';
  }

  /* ---------- router ---------- */
  function route() {
    var h = location.hash.replace(/^#\/?/, '');
    var parts = h.split('/').filter(Boolean);
    if (!parts.length) return renderHome();
    if (parts[0] === 'about') return renderAbout();
    if (window.ECD && window.ECD.routes && window.ECD.routes[parts[0]]) return window.ECD.routes[parts[0]](parts.slice(1));
    if (parts[0] === 's' && parts[1]) {
      var id = parts[1];
      load(id, function () {
        if (parts[2] === 'c' && parts[3]) return renderChapter(id, parts[3]);
        if (parts[2] === 'q' && parts[3]) return renderBank(id, parts[3]);
        if (parts[2] === 'q') return renderSubject(id, 'q');
        if (parts[2] === 'e') return renderSubject(id, 'e');
        renderSubject(id, '');
      });
      return;
    }
    notFound();
  }
  window.ECD = { S: S, content: content, subj: subj_, header: header, footer: footer, esc: esc, app: app, LS: LS,
    countQ: countQ, shuffle: shuffle, fmtTime: fmtTime, notFound: notFound };
  var _route = route;
  route = function () { _route(); ensureChrome(); };
  window.ECD.route = route;
  window.addEventListener('hashchange', route);
  route();
})();
