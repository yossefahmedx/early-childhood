/* ===== listen.js — زرار «اسمع»: قراءة الشرح بصوت عربي من صوت الجهاز =====
   تجربة على فصل واحد بس: سيكولوجية اللعب — الفصل الأول (play / c1).
   Web Speech API (speechSynthesis) — من غير ملفات صوت ولا أي خدمة مدفوعة.
   لو الجهاز مفيهوش صوت عربي، الزرار مبيظهرش خالص. */
(function () {
  var SR = window.speechSynthesis;
  if (!SR || typeof window.SpeechSynthesisUtterance !== 'function') return;

  var TARGET = { subject: 'play', chapter: 'c1' };
  var FIELDS = ['def', 'why', 'how', 'types', 'diff'];

  var bar = null, btn = null, txtEl = null, icEl = null, det = null;
  var playing = false, queue = [], qi = 0, voice = null, timer = null;

  var ICON_PLAY = '<svg class="lb-ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 9.2v5.6h3.6L13 19V5L7.6 9.2H4z" fill="currentColor"/><path d="M16.2 8.6a4.8 4.8 0 0 1 0 6.8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M18.8 6.2a8.2 8.2 0 0 1 0 11.6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" opacity=".5"/></svg>';
  var ICON_STOP = '<svg class="lb-ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="7" y="7" width="10" height="10" rx="2.2" fill="currentColor"/></svg>';

  /* ---------- اختيار الصوت العربي ---------- */
  function pickVoice() {
    var vs = SR.getVoices() || [], any = null;
    for (var i = 0; i < vs.length; i++) {
      var l = String(vs[i].lang || '').toLowerCase().replace('_', '-');
      if (l.indexOf('ar') !== 0) continue;
      if (l === 'ar-eg') return vs[i];          /* ar-EG الأول */
      if (!any) any = vs[i];                     /* وبعده أي صوت عربي */
    }
    return any;
  }

  /* ---------- تجهيز النص ---------- */
  function clean(s) {
    return String(s)
      .replace(/[«»]/g, '')
      .replace(/[·•]/g, '،')
      .replace(/[—–]/g, '،')
      .replace(/\s*،\s*،/g, '،')
      .replace(/\s+/g, ' ')
      .trim();
  }
  function sentences(s) {
    var out = [], parts = s.split(/([.؟!…])\s+/), buf = '';
    for (var i = 0; i < parts.length; i++) {
      if (/^[.؟!…]$/.test(parts[i])) { buf += parts[i]; if (buf.trim()) out.push(buf.trim()); buf = ''; }
      else buf += (buf ? ' ' : '') + parts[i];
    }
    if (buf.trim()) out.push(buf.trim());
    return out;
  }
  function buildQueue() {
    var ex = (window.EXPLAIN && window.EXPLAIN[TARGET.subject]) || {};
    var pts = ex[TARGET.chapter] || [], out = [];
    pts.forEach(function (p) {
      var chunk = p.t ? p.t + '.' : '';
      FIELDS.forEach(function (k) { if (p[k]) chunk += ' ' + clean(p[k]); });
      sentences(chunk).forEach(function (s) { out.push(s); });
    });
    return out;
  }

  /* ---------- الحالة على الزرار ---------- */
  function paint(on) {
    if (!btn) return;
    btn.className = 'listen-btn' + (on ? ' on' : '');
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.setAttribute('aria-label', on ? 'وقف القراءة' : 'اسمع شرح الفصل بصوت عربي');
    if (icEl) icEl.innerHTML = on ? ICON_STOP : ICON_PLAY;
    if (txtEl) txtEl.textContent = on ? 'وقف' : 'اسمع';
  }

  /* ---------- التشغيل والإيقاف ---------- */
  function stop() {
    playing = false;
    if (timer) { clearTimeout(timer); timer = null; }
    try { SR.cancel(); } catch (e) {}
    paint(false);
  }
  function next() {
    if (!playing) return;
    if (qi >= queue.length) { playing = false; paint(false); return; }
    var text = queue[qi++], u = new SpeechSynthesisUtterance(text), done = false;
    if (voice) { u.voice = voice; u.lang = voice.lang; }
    u.rate = 1; u.pitch = 1;
    function step() {
      if (done) return;
      done = true;
      if (timer) { clearTimeout(timer); timer = null; }
      if (playing) next();
    }
    u.onend = step;
    u.onerror = step;
    /* شبكة أمان لو حدث ما وصلش (بعض متصفحات الموبايل بتبلّغش دايماً) */
    if (timer) clearTimeout(timer);
    timer = setTimeout(step, Math.max(5000, text.length * 260));
    try { SR.speak(u); } catch (e) { step(); }
  }
  function start() {
    voice = voice || pickVoice();
    if (!voice) return;
    queue = buildQueue();
    if (!queue.length) return;
    qi = 0;
    playing = true;
    paint(true);
    if (det) det.open = true;
    try { SR.cancel(); } catch (e) {}
    setTimeout(function () { if (playing) next(); }, 80);
  }
  function toggle(e) {
    if (e) { e.preventDefault(); e.stopPropagation(); }
    if (playing) stop(); else start();
  }

  /* ---------- تركيب الزرار في فصل الشرح ---------- */
  function chapterIndex() {
    var c = (window.CONTENT && window.CONTENT[TARGET.subject]) || {};
    var ex = (window.EXPLAIN && window.EXPLAIN[TARGET.subject]) || {};
    var i = 0;
    for (var k = 0; k < (c.chapters || []).length; k++) {
      var ch = c.chapters[k], pts = ex[ch.id];
      if (!pts || !pts.length) continue;
      if (ch.id === TARGET.chapter) return i;
      i++;
    }
    return -1;
  }
  function onExplainPage() {
    var p = location.hash.replace(/^#\/?/, '').split('/');
    return p[0] === 's' && p[1] === TARGET.subject && p[2] === 'e';
  }
  function attach() {
    if (!voice || !onExplainPage()) return;
    var boxes = document.querySelectorAll('details.xch');
    var d = boxes[chapterIndex()];
    if (!d || d.querySelector('.listen-bar')) return;
    det = d;
    var sum = d.querySelector('summary');
    if (!sum) return;

    bar = document.createElement('span');
    bar.className = 'listen-bar';
    btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'listen-btn';
    btn.setAttribute('aria-pressed', 'false');
    icEl = document.createElement('span');
    icEl.className = 'lb-ic-wrap';
    icEl.innerHTML = ICON_PLAY;
    txtEl = document.createElement('span');
    txtEl.className = 'lb-txt';
    txtEl.textContent = 'اسمع';
    btn.appendChild(icEl);
    btn.appendChild(txtEl);
    bar.appendChild(btn);
    sum.appendChild(bar);

    btn.addEventListener('click', toggle);
    btn.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') e.stopPropagation(); });
    sum.addEventListener('click', function (e) { if (btn.contains(e.target)) e.preventDefault(); });
    d.addEventListener('toggle', function () { if (!d.open && playing) stop(); });
    paint(false);
  }

  /* ---------- الإيقاف التلقائي عند الخروج من الصفحة أو تغيير الفصل ---------- */
  function watch() {
    var root = document.getElementById('app');
    if (!root || !window.MutationObserver) return;
    new MutationObserver(function () {
      if (bar && !bar.isConnected) { if (playing) stop(); bar = null; btn = null; det = null; }
      attach();
    }).observe(root, { childList: true, subtree: true });
  }
  window.addEventListener('hashchange', function () { if (playing) stop(); setTimeout(attach, 0); });
  window.addEventListener('pagehide', function () { if (playing) stop(); });
  window.addEventListener('beforeunload', function () { try { SR.cancel(); } catch (e) {} });

  /* ---------- الأصوات بتيجي بشكل غير متزامن على الموبايل ---------- */
  var tries = 0;
  function boot() {
    voice = pickVoice();
    if (voice) { attach(); return; }
    if (tries++ > 25) return;            /* ~5 ثواني وبعدها الزرار مبيظهرش */
    setTimeout(boot, 200);
  }
  if (typeof SR.addEventListener === 'function') {
    SR.addEventListener('voiceschanged', function () { if (!voice) { voice = pickVoice(); if (voice) attach(); } });
  }
  watch();
  boot();
})();
