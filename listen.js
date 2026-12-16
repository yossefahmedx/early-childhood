/* ===== listen.js — زرار «اسمع»: سماع شرح الفصل بصوت عربي =====
   الأساس: ملف صوت مسجّل (AUDIO_MAP) — بيشتغل على أي جهاز من غير إعدادات.
   البديل: صوت الجهاز (speechSynthesis) لو الفصل ملوش ملف، وبس لو فيه صوت عربي متثبت.
   لو مفيش الاتنين، الزرار مبيظهرش خالص. */
(function () {
  /* الفصول اللي ليها صوت مسجّل: '<المادة>/<الفصل>' -> مسار الملف */
  var AUDIO_MAP = {
    'play/c1': 'media/play-c1.mp3',
    'play/c2': 'media/play-c2.mp3',
    'play/c3': 'media/play-c3.mp3',
    'behavior/c1': 'media/behavior-c1.mp3',
    'personality/c1': 'media/personality-c1.mp3',
    'personality/c2': 'media/personality-c2.mp3',
    'personality/c3': 'media/personality-c3.mp3',
    'personality/c4': 'media/personality-c4.mp3',
    'personality/c5': 'media/personality-c5.mp3',
    'ethics/c1': 'media/ethics-c1.mp3',
    'ethics/c2': 'media/ethics-c2.mp3',
    'ethics/c3': 'media/ethics-c3.mp3',
    'ethics/c4': 'media/ethics-c4.mp3',
    'socio/c1': 'media/socio-c1.mp3',
    'socio/c2': 'media/socio-c2.mp3',
    'materials/c1': 'media/materials-c1.mp3',
    'materials/c2': 'media/materials-c2.mp3',
    'diseases/c1': 'media/diseases-c1.mp3',
    'diseases/c2': 'media/diseases-c2.mp3',
    'diseases/c3': 'media/diseases-c3.mp3',
    'diseases/c4': 'media/diseases-c4.mp3',
    'diseases/c5': 'media/diseases-c5.mp3',
    'diseases/c6': 'media/diseases-c6.mp3',
    'diseases/c7': 'media/diseases-c7.mp3',
    'diseases/c8': 'media/diseases-c8.mp3',
    'diseases/c9': 'media/diseases-c9.mp3',
    'counseling/c1': 'media/counseling-c1.mp3',
    'counseling/c2': 'media/counseling-c2.mp3',
    'counseling/c3': 'media/counseling-c3.mp3'
  };
  var FIELDS = ['def', 'why', 'how', 'types', 'diff'];

  var SR = window.speechSynthesis;
  var canSpeech = !!(SR && typeof window.SpeechSynthesisUtterance === 'function');
  var states = {};      /* key -> state */
  var playingKey = null;

  var ICON_PLAY = '<svg class="lb-ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 9.2v5.6h3.6L13 19V5L7.6 9.2H4z" fill="currentColor"/><path d="M16.2 8.6a4.8 4.8 0 0 1 0 6.8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M18.8 6.2a8.2 8.2 0 0 1 0 11.6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" opacity=".5"/></svg>';
  var ICON_STOP = '<svg class="lb-ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="7" y="7" width="10" height="10" rx="2.2" fill="currentColor"/></svg>';
  var ICON_BACK = '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" focusable="false"><path d="M12 5V2L7 6l5 4V7a6 6 0 1 1-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var ICON_FWD = '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" focusable="false"><path d="M12 5V2l5 4-5 4V7a6 6 0 1 0 6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  /* ---------- أصوات الجهاز ---------- */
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
  function buildQueue(subj, chId) {
    var ex = (window.EXPLAIN && window.EXPLAIN[subj]) || {};
    var pts = ex[chId] || [], out = [];
    pts.forEach(function (p) {
      var chunk = p.t ? p.t + '.' : '';
      FIELDS.forEach(function (k) { if (p[k]) chunk += ' ' + clean(p[k]); });
      sentences(chunk).forEach(function (s) { out.push(s); });
    });
    return out;
  }

  function fmt(sec) {
    if (!isFinite(sec) || sec < 0) sec = 0;
    var m = Math.floor(sec / 60), s = Math.floor(sec % 60);
    return m + ':' + (s < 10 ? '0' + s : s);
  }

  /* ---------- الحالة على الزرار ---------- */
  function paint(st, on) {
    if (!st.btn) return;
    st.btn.className = 'listen-btn' + (on ? ' on' : '');
    st.btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    st.btn.setAttribute('aria-label', on ? 'وقف القراءة' : 'اسمع شرح الفصل بصوت عربي');
    if (st.icEl) st.icEl.innerHTML = on ? ICON_STOP : ICON_PLAY;
    if (st.txtEl) st.txtEl.textContent = on ? 'وقف' : 'اسمع';
    if (st.player) st.player.classList.toggle('on', !!on && st.mode === 'audio');
  }
  function syncTimes(st, cur, dur) {
    if (st.curEl) st.curEl.textContent = fmt(cur);
    if (st.durEl) st.durEl.textContent = fmt(dur);
    if (st.range && dur && isFinite(dur)) {
      var maxv = String(Math.round(dur * 10) / 10);
      if (st.range.max !== maxv) st.range.max = maxv;
      if (!st.range.dataset.dragging) st.range.value = String(cur);
      var pct = Math.max(0, Math.min(100, (cur / dur) * 100));
      st.range.style.setProperty('--pct', pct + '%');
      st.range.setAttribute('aria-valuetext', fmt(cur) + ' من ' + fmt(dur));
    }
  }

  /* ---------- إيقاف ---------- */
  function stop(st, reset) {
    if (!st) return;
    st.playing = false;
    if (st.timer) { clearTimeout(st.timer); st.timer = null; }
    if (st.mode === 'audio' && st.audio) {
      try { st.audio.pause(); } catch (e) {}
      if (reset) { try { st.audio.currentTime = 0; } catch (e) {} syncTimes(st, 0, st.audio.duration); }
    }
    if (canSpeech) { try { SR.cancel(); } catch (e) {} }
    paint(st, false);
    if (playingKey === st.key) playingKey = null;
  }
  function stopOthers(key) {
    Object.keys(states).forEach(function (k) { if (k !== key) stop(states[k], true); });
  }

  /* ---------- صوت الجهاز ---------- */
  function speakNext(st) {
    if (!st.playing) return;
    if (st.qi >= st.queue.length) { st.playing = false; paint(st, false); if (playingKey === st.key) playingKey = null; return; }
    var text = st.queue[st.qi++], u = new SpeechSynthesisUtterance(text), done = false;
    var v = pickVoice();
    if (v) { u.voice = v; u.lang = v.lang; }
    u.rate = 1; u.pitch = 1;
    function step() {
      if (done) return;
      done = true;
      if (st.timer) { clearTimeout(st.timer); st.timer = null; }
      if (st.playing) speakNext(st);
    }
    u.onend = step;
    u.onerror = step;
    if (st.timer) clearTimeout(st.timer);
    st.timer = setTimeout(step, Math.max(5000, text.length * 260));
    try { SR.speak(u); } catch (e) { step(); }
  }
  function playSpeech(st) {
    var v = pickVoice();
    if (!v) return false;
    st.queue = buildQueue(st.subj, st.chId);
    if (!st.queue.length) return false;
    st.qi = 0;
    st.mode = 'speech';
    st.playing = true;
    playingKey = st.key;
    paint(st, true);
    if (st.det) st.det.open = true;
    try { SR.cancel(); } catch (e) {}
    setTimeout(function () { if (st.playing) speakNext(st); }, 80);
    return true;
  }

  /* ---------- الملف المسجّل ---------- */
  function ensureAudio(st) {
    if (st.audio) return st.audio;
    var src = AUDIO_MAP[st.key];
    if (!src || !window.Audio) return null;
    var a = new Audio();
    a.preload = 'metadata';
    a.src = src;
    a.addEventListener('loadedmetadata', function () { syncTimes(st, a.currentTime || 0, a.duration); });
    a.addEventListener('timeupdate', function () { if (isFinite(a.duration)) syncTimes(st, a.currentTime, a.duration); });
    a.addEventListener('ended', function () {
      st.playing = false; paint(st, false); syncTimes(st, 0, a.duration);
      try { a.currentTime = 0; } catch (e) {}
      if (playingKey === st.key) playingKey = null;
    });
    a.addEventListener('error', function () {
      /* الملف مش موجود أو المتصفح مش قادر يشغّله -> صوت الجهاز */
      st.audio = null;
      if (st.playing) { st.playing = false; paint(st, false); }
      if (pickVoice()) { st.audioBroken = true; playSpeech(st); }
      else if (st.bar && st.bar.parentElement) st.bar.parentElement.removeChild(st.bar);
    });
    st.audio = a;
    return a;
  }
  function playAudio(st) {
    var a = ensureAudio(st);
    if (!a) return false;
    st.mode = 'audio';
    st.playing = true;
    playingKey = st.key;
    paint(st, true);
    if (st.det) st.det.open = true;
    try {
      var pr = a.play();
      if (pr && pr.catch) pr.catch(function () { st.playing = false; paint(st, false); });
    } catch (e) { st.playing = false; paint(st, false); return false; }
    return true;
  }

  function toggle(st, e) {
    if (e) { e.preventDefault(); e.stopPropagation(); }
    if (st.playing) { stop(st, false); return; }
    stopOthers(st.key);
    if (AUDIO_MAP[st.key] && !st.audioBroken) { if (playAudio(st)) return; }
    playSpeech(st);
  }

  function seekTo(st, sec) {
    if (!st.audio) return;
    var d = st.audio.duration;
    if (!isFinite(d) || d <= 0) return;
    var t = Math.max(0, Math.min(d - 0.05, sec));
    try { st.audio.currentTime = t; } catch (e) {}
    syncTimes(st, t, d);
  }

  /* ---------- بناء الزرار والمشغّل لفصل ---------- */
  function buildBar(det, key, subj, ch) {
    var st = { key: key, subj: subj, chId: ch.id, det: det, playing: false, mode: null, audio: null, audioBroken: false, queue: [], qi: 0, timer: null };

    var sum = det.querySelector('summary');
    if (!sum) return;

    var bar = document.createElement('span');
    bar.className = 'listen-bar';
    st.bar = bar;

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'listen-btn';
    btn.setAttribute('aria-pressed', 'false');
    st.btn = btn;

    var ic = document.createElement('span');
    ic.className = 'lb-ic-wrap';
    ic.innerHTML = ICON_PLAY;
    st.icEl = ic;

    var tx = document.createElement('span');
    tx.className = 'lb-txt';
    tx.textContent = 'اسمع';
    st.txtEl = tx;

    btn.appendChild(ic);
    btn.appendChild(tx);
    bar.appendChild(btn);
    sum.appendChild(bar);

    var player = document.createElement('div');
    player.className = 'lb-player';
    st.player = player;

    var back = document.createElement('button');
    back.type = 'button';
    back.className = 'lb-skip';
    back.setAttribute('aria-label', 'ارجع ١٠ ثواني');
    back.innerHTML = ICON_BACK + '<b>10</b>';

    var fwd = document.createElement('button');
    fwd.type = 'button';
    fwd.className = 'lb-skip';
    fwd.setAttribute('aria-label', 'قدّم ١٠ ثواني');
    fwd.innerHTML = '<b>10</b>' + ICON_FWD;

    var r = document.createElement('input');
    r.type = 'range';
    r.className = 'lb-range';
    r.min = '0';
    r.step = '0.1';
    r.value = '0';
    r.max = '100';
    r.setAttribute('aria-label', 'مكان التشغيل في الشرح الصوتي');
    st.range = r;

    var times = document.createElement('span');
    times.className = 'lb-times';
    times.dir = 'ltr';
    var cur = document.createElement('span');
    cur.className = 'lb-cur';
    cur.textContent = '0:00';
    var sep = document.createElement('span');
    sep.className = 'lb-sep';
    sep.textContent = '/';
    var dur = document.createElement('span');
    dur.className = 'lb-dur';
    dur.textContent = '0:00';
    st.curEl = cur;
    st.durEl = dur;
    times.appendChild(cur); times.appendChild(sep); times.appendChild(dur);

    back.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); if (st.audio) seekTo(st, (st.audio.currentTime || 0) - 10); });
    fwd.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); if (st.audio) seekTo(st, (st.audio.currentTime || 0) + 10); });
    r.addEventListener('input', function () {
      if (!st.audio) return;
      r.dataset.dragging = '1';
      var d = st.audio.duration || 0, t = parseFloat(r.value) || 0;
      try { st.audio.currentTime = Math.max(0, Math.min(d - 0.05, t)); } catch (e) {}
      if (st.curEl) st.curEl.textContent = fmt(t);
      if (st.durEl) st.durEl.textContent = fmt(d);
      r.style.setProperty('--pct', (d ? Math.max(0, Math.min(100, (t / d) * 100)) : 0) + '%');
    });
    function endDrag() { delete r.dataset.dragging; }
    r.addEventListener('change', endDrag);
    r.addEventListener('pointerup', endDrag);
    r.addEventListener('pointercancel', endDrag);

    player.appendChild(back);
    player.appendChild(r);
    player.appendChild(fwd);
    player.appendChild(times);

    var firstPoint = det.querySelector('.xpt');
    if (firstPoint) det.insertBefore(player, firstPoint); else det.appendChild(player);

    btn.addEventListener('click', function (e) { toggle(st, e); });
    btn.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') e.stopPropagation(); });
    sum.addEventListener('click', function (e) { if (btn.contains(e.target)) e.preventDefault(); });
    det.addEventListener('toggle', function () { if (!det.open && st.playing) stop(st, false); });

    states[key] = st;
    paint(st, false);
  }

  /* ---------- تركيب الزراير على صفحة الشرح ---------- */
  function explainSubject() {
    var p = location.hash.replace(/^#\/?/, '').split('/');
    if (p[0] !== 's' || !p[1] || p[2] !== 'e') return null;
    return p[1];
  }
  function attachAll() {
    var subj = explainSubject();
    if (!subj) { Object.keys(states).forEach(function (k) { stop(states[k], true); }); return; }
    var c = (window.CONTENT && window.CONTENT[subj]) || {};
    var ex = (window.EXPLAIN && window.EXPLAIN[subj]) || {};
    var boxes = document.querySelectorAll('details.xch');
    var bi = 0, voice = pickVoice();
    (c.chapters || []).forEach(function (ch) {
      var pts = ex[ch.id];
      if (!pts || !pts.length) return;
      var det = boxes[bi++];
      if (!det) return;
      if (det.querySelector('.listen-bar')) return;
      var key = subj + '/' + ch.id;
      if (!AUDIO_MAP[key] && !voice) return;
      buildBar(det, key, subj, ch);
    });
  }

  /* ---------- الإيقاف عند الخروج ---------- */
  function watch() {
    var root = document.getElementById('app');
    if (!root || !window.MutationObserver) return;
    new MutationObserver(function () {
      var alive = {};
      Object.keys(states).forEach(function (k) {
        var st = states[k];
        if (st.bar && st.bar.isConnected) alive[k] = st;
        else stop(st, true);
      });
      states = alive;
      attachAll();
    }).observe(root, { childList: true, subtree: true });
  }
  window.addEventListener('hashchange', function () {
    Object.keys(states).forEach(function (k) { stop(states[k], true); });
    setTimeout(attachAll, 0);
  });
  window.addEventListener('pagehide', function () { Object.keys(states).forEach(function (k) { stop(states[k], true); }); });
  window.addEventListener('beforeunload', function () {
    if (canSpeech) { try { SR.cancel(); } catch (e) {} }
    Object.keys(states).forEach(function (k) { if (states[k].audio) { try { states[k].audio.pause(); } catch (e) {} } });
  });

  /* ---------- الأصوات بتيجي غير متزامنة على الموبايل ---------- */
  var tries = 0;
  function boot() {
    attachAll();
    if (Object.keys(states).length || tries++ > 25) return;
    setTimeout(boot, 200);
  }
  if (canSpeech && typeof SR.addEventListener === 'function') {
    SR.addEventListener('voiceschanged', function () { attachAll(); });
  }
  watch();
  boot();
})();
