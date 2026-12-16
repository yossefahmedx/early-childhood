/* ===== listen.js — زرار «اسمع»: قراءة شرح الفصل الأول بصوت عربي =====
   التجربة على فصل واحد بس: سيكولوجية اللعب — الفصل الأول (play / c1).
   الأساس: ملف صوت مسجّل (media/play-c1.mp3) بيشتغل على أي جهاز،
   مع شريط قابل للسحب + زرارين ١٠ ثواني ورا وقدام.
   البديل: صوت الجهاز نفسه بـ speechSynthesis لو الملف مش موجود،
   وبس لو فيه صوت عربي متثبت. لو مفيش الاتنين، الزرار مبيظهرش خالص. */
(function () {
  var TARGET = { subject: 'play', chapter: 'c1' };
  var AUDIO_SRCS = ['media/play-c1.mp3', 'media/play-c1.ogg'];
  var FIELDS = ['def', 'why', 'how', 'types', 'diff'];

  var SR = window.speechSynthesis;
  var canSpeech = !!(SR && typeof window.SpeechSynthesisUtterance === 'function');

  var bar = null, btn = null, txtEl = null, icEl = null, det = null;
  var player = null, range = null, curEl = null, durEl = null;
  var playing = false, queue = [], qi = 0, voice = null, timer = null;
  var audio = null, audioReady = false, mode = null; /* 'audio' | 'speech' */

  var ICON_PLAY = '<svg class="lb-ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 9.2v5.6h3.6L13 19V5L7.6 9.2H4z" fill="currentColor"/><path d="M16.2 8.6a4.8 4.8 0 0 1 0 6.8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M18.8 6.2a8.2 8.2 0 0 1 0 11.6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" opacity=".5"/></svg>';
  var ICON_STOP = '<svg class="lb-ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="7" y="7" width="10" height="10" rx="2.2" fill="currentColor"/></svg>';

  /* ---------- صوت الجهاز: اختيار الصوت العربي ---------- */
  function pickVoice() {
    if (!canSpeech) return null;
    var vs = SR.getVoices() || [], any = null;
    for (var i = 0; i < vs.length; i++) {
      var l = String(vs[i].lang || '').toLowerCase().replace('_', '-');
      if (l.indexOf('ar') !== 0) continue;
      if (l === 'ar-eg') return vs[i];
      if (!any) any = vs[i];
    }
    return any;
  }

  /* ---------- تجهيز النص (للبديل بس) ---------- */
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
  function fmt(sec) {
    if (!isFinite(sec) || sec < 0) sec = 0;
    var m = Math.floor(sec / 60), s = Math.floor(sec % 60);
    return m + ':' + (s < 10 ? '0' + s : s);
  }
  function paint(on) {
    if (!btn) return;
    btn.className = 'listen-btn' + (on ? ' on' : '');
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.setAttribute('aria-label', on ? 'وقف القراءة' : 'اسمع شرح الفصل بصوت عربي');
    if (icEl) icEl.innerHTML = on ? ICON_STOP : ICON_PLAY;
    if (txtEl) txtEl.textContent = on ? 'وقف' : 'اسمع';
    if (player) player.classList.toggle('on', !!on && mode === 'audio');
  }
  function syncTimes(cur, dur) {
    if (curEl) curEl.textContent = fmt(cur);
    if (durEl) durEl.textContent = fmt(dur);
    if (range && dur && isFinite(dur)) {
      if (range.max !== String(dur)) range.max = String(Math.round(dur * 10) / 10);
      if (!range.dataset.dragging) range.value = String(cur);
      var pct = Math.max(0, Math.min(100, (cur / dur) * 100));
      range.style.setProperty('--pct', pct + '%');
      range.setAttribute('aria-valuetext', fmt(cur) + ' من ' + fmt(dur));
    }
  }

  /* ---------- الإيقاف ---------- */
  function stop(reset) {
    playing = false;
    if (timer) { clearTimeout(timer); timer = null; }
    if (mode === 'audio' && audio) {
      try { audio.pause(); } catch (e) {}
      if (reset) { try { audio.currentTime = 0; } catch (e) {} syncTimes(0, audio.duration); }
    }
    if (canSpeech) { try { SR.cancel(); } catch (e) {} }
    paint(false);
  }

  /* ---------- تشغيل الملف المسجّل ---------- */
  function playAudio() {
    if (!audio) return false;
    playing = true;
    mode = 'audio';
    paint(true);
    if (det) det.open = true;
    try {
      var pr = audio.play();
      if (pr && pr.catch) pr.catch(function () { playing = false; paint(false); });
    } catch (e) { playing = false; paint(false); return false; }
    return true;
  }

  /* ---------- تشغيل صوت الجهاز (بديل) ---------- */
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
    if (timer) clearTimeout(timer);
    timer = setTimeout(step, Math.max(5000, text.length * 260));
    try { SR.speak(u); } catch (e) { step(); }
  }
  function playSpeech() {
    voice = voice || pickVoice();
    if (!voice) return false;
    queue = buildQueue();
    if (!queue.length) return false;
    qi = 0;
    playing = true;
    mode = 'speech';
    paint(true);
    if (det) det.open = true;
    try { SR.cancel(); } catch (e) {}
    setTimeout(function () { if (playing) next(); }, 80);
    return true;
  }

  function toggle(e) {
    if (e) { e.preventDefault(); e.stopPropagation(); }
    if (playing) { stop(false); return; }
    if (audioReady && playAudio()) return;
    playSpeech();
  }

  /* ---------- السحب على الشريط ---------- */
  function seekTo(sec) {
    if (!audio) return;
    var d = audio.duration;
    if (!isFinite(d) || d <= 0) return;
    var t = Math.max(0, Math.min(d - 0.05, sec));
    try { audio.currentTime = t; } catch (e) {}
    syncTimes(t, d);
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

  function buildPlayer() {
    var wrap = document.createElement('div');
    wrap.className = 'lb-player';

    var back = document.createElement('button');
    back.type = 'button';
    back.className = 'lb-skip';
    back.setAttribute('aria-label', 'ارجع ١٠ ثواني');
    back.innerHTML = '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" focusable="false"><path d="M12 5V2L7 6l5 4V7a6 6 0 1 1-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg><b>10</b>';

    var fwd = document.createElement('button');
    fwd.type = 'button';
    fwd.className = 'lb-skip';
    fwd.setAttribute('aria-label', 'قدّم ١٠ ثواني');
    fwd.innerHTML = '<b>10</b><svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" focusable="false"><path d="M12 5V2l5 4-5 4V7a6 6 0 1 0 6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

    var r = document.createElement('input');
    range = r;
    r.type = 'range';
    r.className = 'lb-range';
    r.min = '0';
    r.step = '0.1';
    r.value = '0';
    r.max = '100';
    r.setAttribute('aria-label', 'مكان التشغيل في الشرح الصوتي');

    var times = document.createElement('span');
    times.className = 'lb-times';
    times.dir = 'ltr';
    curEl = document.createElement('span');
    curEl.className = 'lb-cur';
    curEl.textContent = '0:00';
    var sep = document.createElement('span');
    sep.className = 'lb-sep';
    sep.textContent = '/';
    durEl = document.createElement('span');
    durEl.className = 'lb-dur';
    durEl.textContent = '0:00';
    times.appendChild(curEl); times.appendChild(sep); times.appendChild(durEl);

    back.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); if (audio) seekTo((audio.currentTime || 0) - 10); });
    fwd.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); if (audio) seekTo((audio.currentTime || 0) + 10); });

    r.addEventListener('input', function () {
      if (!audio) return;
      r.dataset.dragging = '1';
      var d = audio.duration || 0;
      var t = parseFloat(r.value) || 0;
      try { audio.currentTime = Math.max(0, Math.min(d - 0.05, t)); } catch (e) {}
      if (curEl) curEl.textContent = fmt(t);
      if (durEl) durEl.textContent = fmt(d);
      r.style.setProperty('--pct', (d ? Math.max(0, Math.min(100, (t / d) * 100)) : 0) + '%');
    });
    function endDrag() { delete r.dataset.dragging; }
    r.addEventListener('change', endDrag);
    r.addEventListener('pointerup', endDrag);
    r.addEventListener('pointercancel', endDrag);

    wrap.appendChild(back);
    wrap.appendChild(r);
    wrap.appendChild(fwd);
    wrap.appendChild(times);
    return wrap;
  }

  function attach() {
    if (!(audioReady || voice) || !onExplainPage()) return;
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

    player = buildPlayer();
    var firstPoint = d.querySelector('.xpt');
    if (firstPoint) d.insertBefore(player, firstPoint); else d.appendChild(player);

    btn.addEventListener('click', toggle);
    btn.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') e.stopPropagation(); });
    sum.addEventListener('click', function (e) { if (btn.contains(e.target)) e.preventDefault(); });
    d.addEventListener('toggle', function () { if (!d.open && playing) stop(false); });
    if (audio && audio.duration) syncTimes(audio.currentTime || 0, audio.duration);
    paint(false);
  }

  /* ---------- الملف الصوتي ---------- */
  function initAudio() {
    if (!window.Audio) return;
    var idx = 0;
    audio = new Audio();
    audio.preload = 'metadata';
    audio.src = AUDIO_SRCS[idx];
    audio.addEventListener('loadedmetadata', function () { audioReady = true; attach(); if (audio.duration) syncTimes(audio.currentTime || 0, audio.duration); });
    audio.addEventListener('ended', function () { playing = false; paint(false); syncTimes(0, audio.duration); try { audio.currentTime = 0; } catch (e) {} });
    audio.addEventListener('timeupdate', function () {
      if (audio && isFinite(audio.duration)) syncTimes(audio.currentTime, audio.duration);
    });
    audio.addEventListener('error', function () {
      if (idx < AUDIO_SRCS.length - 1) { idx++; audio.src = AUDIO_SRCS[idx]; return; }
      audioReady = false; attach();
    });
  }

  /* ---------- الإيقاف التلقائي عند الخروج أو تغيير الفصل ---------- */
  function watch() {
    var root = document.getElementById('app');
    if (!root || !window.MutationObserver) return;
    new MutationObserver(function () {
      if (bar && !bar.isConnected) {
        if (playing) stop(true);
        bar = null; btn = null; det = null; player = null; range = null; curEl = null; durEl = null;
      }
      attach();
    }).observe(root, { childList: true, subtree: true });
  }
  window.addEventListener('hashchange', function () { if (playing) stop(true); setTimeout(attach, 0); });
  window.addEventListener('pagehide', function () { if (playing) stop(true); });
  window.addEventListener('beforeunload', function () {
    if (canSpeech) { try { SR.cancel(); } catch (e) {} }
    if (audio) { try { audio.pause(); } catch (e) {} }
  });

  /* ---------- الأصوات بتيجي بشكل غير متزامن على الموبايل ---------- */
  var tries = 0;
  function boot() {
    voice = pickVoice();
    if (voice || audioReady) { attach(); return; }
    if (tries++ > 25) return;
    setTimeout(boot, 200);
  }
  if (canSpeech && typeof SR.addEventListener === 'function') {
    SR.addEventListener('voiceschanged', function () { if (!voice) { voice = pickVoice(); if (voice) attach(); } });
  }
  initAudio();
  watch();
  boot();
})();
