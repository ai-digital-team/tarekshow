/* المنصّة مع تركي العجمة: سكربت الموقع (كل الصفحات)
   كل صفحة عليها <body data-page="home|episodes|episode|fans|about|404"> و <html data-root="../"> */
(() => {
const ROOT = document.documentElement.dataset.root || '';
const PAGE = document.body.dataset.page || '';
const $ = (id) => document.getElementById(id);
const PROG_KEY = 'mnassa-prog';
let prog = {};
try { prog = JSON.parse(localStorage.getItem(PROG_KEY) || '{}'); } catch (_) {}
const saveProg = () => { try { localStorage.setItem(PROG_KEY, JSON.stringify(prog)); } catch (_) {} };
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

const thumb = (id, q = 'hqdefault') => `https://i.ytimg.com/vi/${encodeURIComponent(id)}/${q}.jpg`;
const fmt = (n) => new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(n || 0);
const fmtAr = (n) => new Intl.NumberFormat('ar-EG').format(n || 0);
const dur = (s) => { s = Math.round(s || 0); if (!s) return ''; const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`; };
const date = (d, o = { day: 'numeric', month: 'long', year: 'numeric' }) => { const t = new Date(d); return isNaN(t) ? '' : t.toLocaleDateString('ar-SA-u-ca-gregory-nu-arab', o); };
const ago = (d) => { const t = new Date(d); if (isNaN(t)) return ''; const days = Math.floor((Date.now() - t) / 864e5);
  if (days < 1) return 'اليوم'; if (days < 2) return 'أمس'; if (days < 3) return 'قبل يومين'; if (days < 7) return `قبل ${fmtAr(days)} أيام`;
  const w = Math.floor(days / 7); if (days < 30) return w === 1 ? 'قبل أسبوع' : w === 2 ? 'قبل أسبوعين' : `قبل ${fmtAr(w)} أسابيع`; return date(d, { month: 'long', year: 'numeric' }); };
const when = (e) => e.date ? ago(e.date) : (e.age || '');
const isNew = (d) => !!d && (Date.now() - new Date(d)) / 864e5 < 4;
// العنوان المختصر: يحذف اسم البرنامج والمقدّم ليظهر الموضوع أو الضيف
const short = (t) => (t || '').replace(/\s*[|｜\-–—:]\s*(برنامج\s*)?(ال)?منص[ةه]\s*/g, ' ').replace(/(برنامج\s*)?(ال)?منص[ةه]\s*[|｜\-–—:]\s*/g, '').replace(/\s*[|｜\-–—]?\s*مع\s+تركي\s+العجم[ةه]\s*/g, ' ').replace(/\s{2,}/g, ' ').trim() || t;
const toast = (m) => { const t = $('toast'); if (!t) return; t.textContent = m; t.classList.add('show'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('show'), 2400); };
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; };
const epUrl = (e) => `${ROOT}e/${e.no}/`;
const PLAY_SVG = '<svg width="24" height="24" viewBox="0 0 24 24" fill="#fff" aria-hidden="true"><path d="M8 4.5l12 7.5-12 7.5z"/></svg>';

/* ============ أصوات الواجهة (Web Audio بلا ملفات) ============ */
const sfx = (() => {
  let ac = null, out = null, on = true, lastHover = 0, lastEl = null;
  try { on = localStorage.getItem('mnassa-snd') !== '0'; } catch (_) {}
  const ctx = () => {
    if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = .9; out.connect(ac.destination); } catch (_) { return null; } }
    if (ac.state === 'suspended') ac.resume();
    return ac.state === 'running' ? ac : null;
  };
  const blip = (f, d, vol, type = 'sine', bend = 1, delay = 0) => {
    const a = ctx(); if (!a) return;
    const t = a.currentTime + delay, o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (bend !== 1) o.frequency.exponentialRampToValueAtTime(f * bend, t + d);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g).connect(out); o.start(t); o.stop(t + d + .02);
  };
  const tap = (freq, d, vol) => {
    const a = ctx(); if (!a) return;
    const n = Math.floor(a.sampleRate * d), buf = a.createBuffer(1, n, a.sampleRate), x = buf.getChannelData(0);
    for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 4);
    const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 1.2; g.gain.value = vol;
    s.buffer = buf; s.connect(f).connect(g).connect(out); s.start();
  };
  const play = {
    hover: () => { tap(5200, .012, .16); blip(2400, .03, .012); },
    click: () => { tap(2600, .018, .5); blip(620, .06, .05, 'sine', .7); },
    select: () => { blip(880, .09, .05); blip(1320, .14, .045, 'sine', 1, .055); },
    toggle: (up) => { blip(up ? 660 : 990, .07, .05); blip(up ? 990 : 660, .09, .045, 'sine', 1, .05); },
    open: () => { blip(520, .18, .035, 'sine', 1.6); tap(1800, .02, .2); },
  };
  const api = (name, ...a) => { if (on && play[name]) play[name](...a); };
  api.set = (v) => { on = v; try { localStorage.setItem('mnassa-snd', v ? '1' : '0'); } catch (_) {} };
  api.get = () => on;
  api.unlock = () => ctx();
  api.hover = (x) => { const t = performance.now(); if (x === lastEl || t - lastHover < 70) return; lastEl = x; lastHover = t; api('hover'); };
  api.leave = (x) => { if (x === lastEl) lastEl = null; };
  return api;
})();

// صوت الضغط على رابط ينتقل لصفحة أخرى: ننتظر جزءًا صغيرًا من الثانية حتى يُسمع
const SAME = (a) => a && a.href && !a.target && a.origin === location.origin && !a.hasAttribute('download') && a.getAttribute('href')[0] !== '#';
function wireUi() {
  const HOVER = '.btn,.chip,.qi,.ep,.tc,.ncard,.feat .md,.links a,.tabbar a,.logo,.snd,.ph,.find input,.opt:not([disabled]),.fgrid a,.seeall,.crumbs a';
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const sndBtn = $('snd'); if (sndBtn) sndBtn.setAttribute('aria-pressed', sfx.get());
  ['pointerdown', 'keydown'].forEach((e) => addEventListener(e, () => sfx.unlock(), { once: true, capture: true }));
  if (fine) {
    document.addEventListener('pointerover', (ev) => { const x = ev.target.closest(HOVER); if (x && !x.disabled) sfx.hover(x); });
    document.addEventListener('pointerout', (ev) => { const x = ev.target.closest(HOVER); if (x && !x.contains(ev.relatedTarget)) sfx.leave(x); });
  }
  document.addEventListener('click', (ev) => {
    const t = ev.target;
    if (t.closest('#snd')) return;
    if (t.closest('.qi,.ep,.tc,.feat .md,#playLatest,.ph,.opt:not([disabled])')) sfx('select');
    else if (t.closest('#auto')) sfx('toggle', !!(window.__auto));
    else if (t.closest('[data-sort],#moreBtn')) sfx('open');
    else if (t.closest('.btn,.chip,.links a,.tabbar a,.logo,.ncard,.fgrid a,.seeall,.crumbs a')) sfx('click');
    const a = t.closest('a');
    if (sfx.get() && SAME(a) && !ev.defaultPrevented && !ev.metaKey && !ev.ctrlKey && !ev.shiftKey && ev.button === 0) {
      ev.preventDefault(); setTimeout(() => { location.href = a.href; }, 110);
    }
  });
  const q = $('q'); if (q) q.addEventListener('focus', () => sfx('open'));
  if (sndBtn) sndBtn.onclick = () => { const v = !sfx.get(); sfx.set(v); sndBtn.setAttribute('aria-pressed', v); if (v) { sfx.unlock(); sfx('toggle', true); } toast(v ? 'تم تشغيل أصوات الموقع' : 'تم إيقاف أصوات الموقع'); };
}

function reveal() {
  const nav = $('nav'); const onScroll = () => nav && nav.classList.toggle('solid', scrollY > 40); addEventListener('scroll', onScroll, { passive: true }); onScroll();
  const io = new IntersectionObserver((en) => en.forEach((x) => { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); } }), { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('.rv:not(.in)').forEach((x) => io.observe(x));
}

/* ============ البيانات ============ */
let DATA = null, EPS = [];
function prep(data) {
  DATA = data || { episodes: [] };
  EPS = (DATA.episodes || []).filter((e) => e && e.id).slice()
    .sort((a, b) => (b.pos || 0) - (a.pos || 0) || new Date(b.date || 0) - new Date(a.date || 0));
  const N = EPS.length; EPS.forEach((e, i) => { e.no = e.pos || N - i; e.short = short(e.title); });
  const ch = DATA.channel || {}, pl = DATA.playlist ? `https://www.youtube.com/playlist?list=${DATA.playlist}` : '#';
  document.querySelectorAll('.sub').forEach((a) => { a.href = ch.url ? ch.url.replace(/\/$/, '') + '?sub_confirmation=1' : pl; });
  document.querySelectorAll('.plLink').forEach((a) => { a.href = pl; });
  if (DATA.updated) document.querySelectorAll('.upd').forEach((x) => { x.textContent = 'آخر تحديث للحلقات: ' + date(DATA.updated); });
}
const totals = () => ({ eps: EPS.length, views: EPS.reduce((a, e) => a + (e.views || 0), 0), hours: Math.round(EPS.reduce((a, e) => a + (e.seconds || 0), 0) / 3600) });

function countUp() {
  const vals = totals();
  document.querySelectorAll('[data-count]').forEach((b) => {
    const k = b.dataset.count, end = vals[k];
    if (!end) { b.textContent = '—'; return; }
    const show = (x) => b.textContent = Math.round(x).toLocaleString('en');
    if (reduce) { show(end); return; }
    show(0);
    const go = () => { const t0 = performance.now() + 350, D = k === 'views' ? 3000 : 2200;
      const f = (t) => { const p = Math.max(0, Math.min(1, (t - t0) / D)), e = 1 - Math.pow(1 - p, 3); show(end * e); b.classList.toggle('ticking', p < 1); if (p < 1) requestAnimationFrame(f); };
      requestAnimationFrame(f); };
    new IntersectionObserver((en, o) => { if (en[0].isIntersecting) { o.disconnect(); go(); } }, { threshold: .6 }).observe(b);
  });
  const ld = $('lastDate'); if (ld && EPS[0]) ld.textContent = date(EPS[0].date, { day: 'numeric', month: 'short' }) || '—';
}

/* ============ مكوّنات ============ */
function thumbBox(e, q) {
  const th = el('span', 'th'); const im = new Image(); im.alt = ''; im.loading = 'lazy'; im.decoding = 'async';
  im.src = thumb(e.id, q); im.onerror = () => { if (q !== 'mqdefault') { im.onerror = null; im.src = thumb(e.id, 'mqdefault'); } };
  th.appendChild(im);
  if (e.seconds) th.appendChild(el('span', 'du', dur(e.seconds)));
  const p = prog[e.id]; if (p && p.d) { const b = el('i', 'pb'); b.style.width = (p.w ? 100 : Math.min(100, p.t / p.d * 100)) + '%'; th.appendChild(b); }
  return th;
}
function card(e) {
  const a = el('a', 'ep'); a.href = epUrl(e);
  const th = thumbBox(e, 'hq720'); const no = el('span', 'no'); no.textContent = `#${e.no}`; th.appendChild(no);
  if (e.kind === 'clip') th.appendChild(el('span', 'new clip', 'مقطع خاص'));
  else if (isNew(e.date)) th.appendChild(el('span', 'new', 'جديد'));
  const t = el('b'); t.textContent = e.short; const s = el('small'); s.textContent = [e.views ? fmt(e.views) + ' مشاهدة' : '', when(e)].filter(Boolean).join(' · ');
  a.append(th, t, s); return a;
}
function top5(box) {
  const list = EPS.filter((e) => e.views).slice().sort((a, b) => b.views - a.views).slice(0, 5);
  const sec = $('top5'); if (list.length < 3) return; if (sec) sec.hidden = false;
  box.textContent = '';
  list.forEach((e, k) => {
    const a = el('a', 'tc'); a.href = epUrl(e);
    const im = new Image(); im.alt = ''; im.loading = 'lazy'; im.src = thumb(e.id, k ? 'hq720' : 'maxresdefault'); im.onerror = () => { im.onerror = null; im.src = thumb(e.id, 'mqdefault'); };
    const md = el('span', 'md'); md.append(im, el('span', 'rk'), el('span', 'play', PLAY_SVG));
    a.append(md, el('span', 'cap', '<span class="tx"><b></b><span></span></span>'));
    a.querySelector('.rk').textContent = k + 1;
    a.querySelector('.cap b').textContent = e.short;
    a.querySelector('.cap .tx>span').textContent = `${fmt(e.views)} مشاهدة · الحلقة ${e.no}`;
    box.appendChild(a);
  });
}
function metaLine(box, e) {
  box.textContent = '';
  [['الحلقة', e.no], ['', e.date ? date(e.date) : (e.age || '')], ['', e.views ? fmt(e.views) + ' مشاهدة' : ''], ['', dur(e.seconds)]].forEach(([k, v]) => {
    if (!v) return; const s = el('span'); if (k) { s.append(k + ' '); const b = el('b'); b.textContent = v; s.append(b); } else s.textContent = v; box.append(s);
  });
}

/* ============ الصفحات ============ */
const pages = {
  home() {
    // روابط قديمة من الصفحة الواحدة: #e98 أو #e98-t600 تنتقل لصفحة الحلقة
    const m = location.hash.match(/^#e(\d+)(?:-t(\d+))?$/);
    if (m) { location.replace(`${ROOT}e/${m[1]}/` + (m[2] ? `?t=${m[2]}` : '')); return; }
    countUp();
    const e = EPS[0]; if (!e) return;
    $('kick').textContent = `أحدث حلقة · ${when(e)}`;
    $('playLatest').href = epUrl(e);
    const F = $('feat');
    F.querySelector('.md').href = epUrl(e);
    const im = F.querySelector('.md img'); im.src = thumb(e.id, 'maxresdefault'); im.onerror = () => { im.onerror = null; im.src = thumb(e.id, 'hq720'); };
    metaLine(F.querySelector('.meta'), e);
    F.querySelector('h3').textContent = e.short;
    F.querySelector('.go').href = epUrl(e);
    F.hidden = false;
    const R = $('latest'); R.textContent = ''; EPS.slice(1, 9).forEach((x) => R.appendChild(card(x)));
    top5($('t5'));
    const cnt = $('epCount'); if (cnt) cnt.textContent = fmtAr(EPS.length);
  },

  episodes() {
    const st = { sort: 'new', q: '', shown: 24 };
    const sp = new URLSearchParams(location.search), q0 = sp.get('q'), s0 = sp.get('sort');
    if (q0) { st.q = q0; $('q').value = q0; }
    const paintSort = () => document.querySelectorAll('[data-sort]').forEach((x) => { const on = x.dataset.sort === st.sort; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
    if (['new', 'old', 'views'].includes(s0)) { st.sort = s0; paintSort(); }
    const render = () => {
      const q = st.q.trim().toLowerCase(), qn = q.replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/^#/, '');
      let list = EPS.filter((e) => !q || (e.title || '').toLowerCase().includes(q) || String(e.no) === qn);
      if (st.sort === 'old') list = list.slice().reverse();
      if (st.sort === 'views') list = list.slice().sort((a, b) => (b.views || 0) - (a.views || 0));
      const G = $('grid'); G.textContent = '';
      $('found').textContent = q ? `${fmtAr(list.length)} نتيجة` : `${fmtAr(EPS.length)} حلقة`;
      if (!list.length) { G.innerHTML = '<div class="empty">لا توجد حلقات بهذا الاسم. جرّب كلمة أخرى.</div>'; $('moreBtn').hidden = true; return; }
      list.slice(0, st.shown).forEach((e) => G.appendChild(card(e)));
      $('moreBtn').hidden = list.length <= st.shown;
    };
    $('q').addEventListener('input', (ev) => { st.q = ev.target.value; st.shown = 24; render(); });
    document.querySelectorAll('[data-sort]').forEach((b) => b.onclick = () => {
      st.sort = b.dataset.sort; st.shown = 24; paintSort(); render();
    });
    $('moreBtn').onclick = () => { st.shown += 24; render(); };
    render();
  },

  episode() {
    const no = +document.body.dataset.no, i = EPS.findIndex((e) => e.no === no), e = EPS[i];
    if (!e) return;
    const newer = EPS[i - 1], older = EPS[i + 1];
    metaLine($('nMeta'), e);
    const ytUrl = `https://www.youtube.com/watch?v=${encodeURIComponent(e.id)}` + (DATA.playlist ? `&list=${DATA.playlist}` : '');
    $('ytl').href = ytUrl;
    const setNav = (id, x) => { const a = $(id); if (x) { a.href = epUrl(x); a.title = x.title; a.removeAttribute('aria-disabled'); } else { a.removeAttribute('href'); a.setAttribute('aria-disabled', 'true'); a.classList.add('off'); } };
    setNav('prev', newer); setNav('next', older);
    // القائمة الجانبية
    const L = $('ql'); L.textContent = '';
    EPS.forEach((x) => {
      const a = el('a', 'qi'); a.href = epUrl(x); if (x === e) a.setAttribute('aria-current', 'true');
      if ((prog[x.id] || {}).w) a.classList.add('seen');
      const n = el('span', 'n'); n.textContent = x === e ? '▶' : x.no;
      a.append(n, thumbBox(x, 'mqdefault'));
      const tx = el('span'); const tt = el('span', 'tt'); tt.textContent = x.short; const sb = el('span', 'sub'); sb.textContent = `الحلقة ${x.no}` + (x.views ? ` · ${fmt(x.views)} مشاهدة` : '') + (when(x) ? ` · ${when(x)}` : '');
      tx.append(tt, sb); a.append(tx); L.appendChild(a);
    });
    const cur = L.querySelector('[aria-current=true]'); if (cur) L.scrollTop = cur.offsetTop - L.offsetTop - L.clientHeight / 2 + cur.offsetHeight / 2;
    const seen = EPS.filter((x) => (prog[x.id] || {}).w).length;
    $('qM').textContent = `${fmtAr(EPS.length)} حلقة` + (seen ? ` · شاهدت ${fmtAr(seen)}` : '');
    $('qP').style.width = (seen / EPS.length * 100) + '%';
    // حلقات أخرى: الأقرب زمنيًا ثم الأكثر مشاهدة
    const R = $('more'); R.textContent = '';
    const near = [EPS[i + 1], EPS[i + 2], EPS[i - 1], EPS[i + 3], EPS[i - 2]].filter(Boolean);
    const pop = EPS.filter((x) => x !== e && !near.includes(x)).sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 4);
    near.concat(pop).slice(0, 8).forEach((x) => R.appendChild(card(x)));

    // المشاركة
    const pageUrl = () => { let u = location.origin + location.pathname; try { const t = live && yt ? Math.floor(yt.getCurrentTime()) : 0; if (t > 5) u += `?t=${t}`; } catch (_) {} return u; };
    const shareTxt = `${e.title}\nشاهد الحلقة على المنصّة:`;
    const pick = (c) => document.querySelectorAll('.acts .chip').forEach((x) => x.classList.toggle('picked', x === c));
    document.querySelector('.acts').addEventListener('click', (ev) => { const c = ev.target.closest('.chip'); if (c && c.id !== 'auto' && !c.classList.contains('off')) pick(c); });
    $('share').onclick = async () => {
      const url = pageUrl();
      if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ title: e.title, url }); return; } catch (_) {} }
      try { await navigator.clipboard.writeText(url); toast(url.includes('?t=') ? 'تم نسخ رابط الحلقة من هذه الدقيقة' : 'تم نسخ رابط الحلقة'); } catch (_) { toast(url); }
    };
    $('shWa').onclick = (ev) => { ev.currentTarget.href = 'https://wa.me/?text=' + encodeURIComponent(shareTxt + ' ' + pageUrl()); };
    $('shX').onclick = (ev) => { ev.currentTarget.href = 'https://x.com/intent/post?text=' + encodeURIComponent(e.title + ' #المنصة') + '&url=' + encodeURIComponent(pageUrl()); };
    $('shCp').onclick = async () => { try { await navigator.clipboard.writeText(pageUrl()); toast('تم نسخ الرابط'); } catch (_) { toast(pageUrl()); } };

    // تشغيل تلقائي للحلقة الأقدم بعد الانتهاء
    let auto = true; try { auto = localStorage.getItem('mnassa-auto') !== '0'; } catch (_) {}
    window.__auto = auto; $('auto').setAttribute('aria-pressed', auto);
    $('auto').onclick = () => { auto = !auto; window.__auto = auto; $('auto').setAttribute('aria-pressed', auto); try { localStorage.setItem('mnassa-auto', auto ? '1' : '0'); } catch (_) {} toast(auto ? 'تم تفعيل التشغيل التلقائي' : 'تم إيقاف التشغيل التلقائي'); };

    // مشغّل يوتيوب الرسمي: المشاهدات تُحتسب للقناة
    const t0 = +(new URLSearchParams(location.search).get('t') || 0) || ((prog[e.id] && !prog[e.id].w && prog[e.id].t > 30) ? Math.floor(prog[e.id].t) : 0);
    let yt = null, live = false, want = false, endTimer = null;
    const ph = $('ph');
    ph.style.backgroundImage = `url('${thumb(e.id, 'maxresdefault')}'),url('${thumb(e.id, 'hq720')}')`;
    const start = () => { if (live) { yt.playVideo(); ph.hidden = true; } else { want = true; toast('جارٍ تحميل المشغّل…'); } };
    ph.onclick = start;
    const ended = () => {
      prog[e.id] = Object.assign(prog[e.id] || { t: 0, d: 0 }, { w: true }); saveProg();
      if (!older) return;
      const box = $('endc'); box.hidden = false;
      box.querySelector('b').textContent = older.title; box.querySelector('.go').href = epUrl(older);
      if (!auto) { box.querySelector('small').textContent = 'الحلقة التالية'; return; }
      let n = 6; const tick = () => { box.querySelector('small').textContent = `الحلقة التالية خلال ${fmtAr(n)} ثوانٍ`; if (n-- <= 0) location.href = epUrl(older) + '?auto=1'; else endTimer = setTimeout(tick, 1000); };
      tick();
    };
    $('endStop').onclick = () => { clearTimeout(endTimer); $('endc').hidden = true; };
    const mk = () => {
      yt = new YT.Player('yt', {
        host: 'https://www.youtube.com', videoId: e.id,
        playerVars: Object.assign({ rel: 0, playsinline: 1, modestbranding: 1 }, t0 > 5 ? { start: t0 } : {}),
        events: {
          onReady: () => { live = true; if (want || new URLSearchParams(location.search).get('auto')) { yt.playVideo(); ph.hidden = true; } },
          onStateChange: (ev) => { if (ev.data === 1) ph.hidden = true; if (ev.data === 0) ended(); }
        }
      });
    };
    if (window.YT && window.YT.Player) mk(); else window.onYouTubeIframeAPIReady = mk;
    setTimeout(() => { if (!live) $('phNote').textContent = 'يعمل المشغّل عند فتح الصفحة على الإنترنت'; }, 4000);
    setInterval(() => {
      if (!live || !yt.getPlayerState || yt.getPlayerState() !== 1) return;
      const t = yt.getCurrentTime(), d = yt.getDuration(); if (!d) return;
      const was = (prog[e.id] || {}).w; prog[e.id] = { t, d, w: was || t / d > .92 }; saveProg();
    }, 5000);
  },

  fans() {},
  about() { countUp(); },
};

/* ============ صوت الجمهور: تصويت + اسأل تركي (إعدادات fans.json) ============ */
function fans() {
  if (!$('pollOpts') && !$('askF')) return;
  const POLL_KEY = 'mnassa-vote-', fdata = (o) => { const f = new URLSearchParams(); Object.entries(o).forEach(([k, v]) => k && f.append(k, v)); return f; };
  const send = (action, body) => fetch(action, { method: 'POST', mode: 'no-cors', body: fdata(body) });
  const csv = (t) => { const rows = [[]]; let cell = '', q = false; for (let i = 0; i < t.length; i++) { const c = t[i];
      if (q) { if (c === '"') { if (t[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
      else if (c === '"') q = true; else if (c === ',') { rows[rows.length - 1].push(cell); cell = ''; }
      else if (c === '\n') { rows[rows.length - 1].push(cell); rows.push([]); cell = ''; } else if (c !== '\r') cell += c; }
    rows[rows.length - 1].push(cell); return rows; };

  function poll(cfg) {
    if (!$('pollOpts')) return;
    const P = cfg.poll || {}, opts = P.options || [];
    if (!P.question || !opts.length) { $('pollQ').textContent = 'التصويت القادم قريبًا'; return; }
    $('pollQ').textContent = P.question;
    const mineKey = POLL_KEY + P.id; let mine = null; try { mine = localStorage.getItem(mineKey); } catch (_) {}
    const box = $('pollOpts'); box.textContent = '';
    const btns = opts.map((o) => { const b = el('button', 'opt'); b.type = 'button'; b.dataset.o = o;
      b.append(el('span', 'bar'), el('span', 'ck'), el('span', 'lb'), el('span', 'pc')); b.querySelector('.lb').textContent = o; box.appendChild(b); return b; });
    let counts = null;
    const paint = () => {
      const voted = mine !== null; box.classList.toggle('voted', voted);
      const c = Object.assign({}, counts || {}); if (voted && !(counts && counts.__mineIn)) c[mine] = (c[mine] || 0) + 1;
      const total = opts.reduce((a, o) => a + (c[o] || 0), 0);
      btns.forEach((b) => { const o = b.dataset.o, n = c[o] || 0, pct = total ? Math.round(n / total * 100) : 0;
        b.disabled = voted; b.classList.toggle('mine', o === mine); b.setAttribute('aria-pressed', o === mine);
        const show = voted && !!counts; b.querySelector('.bar').style.width = show ? pct + '%' : (o === mine ? '100%' : '0'); b.querySelector('.pc').textContent = show ? pct + '%' : ''; });
      $('pollNote').textContent = !P.action ? 'التصويت يُفتح قريبًا' : voted ? (counts ? `${fmtAr(total)} صوتًا حتى الآن` : 'وصل صوتك، وستظهر النتيجة أولًا بأول') : 'اختر إجابة واحدة، وستظهر لك النتيجة فورًا';
    };
    const load = () => { if (!P.results) return Promise.resolve();
      return fetch(P.results + (P.results.includes('?') ? '&' : '?') + 't=' + Date.now()).then((r) => r.ok ? r.text() : '').then((t) => {
        if (!t) return; const rows = csv(t), h = rows.shift() || [];
        const ip = h.findIndex((x) => /poll|التصويت|رقم/i.test(x)), ic = h.findIndex((x) => /choice|اختيار|الإجابة/i.test(x));
        const c = {}; rows.forEach((r) => { if (ip >= 0 && r[ip] !== String(P.id)) return; const v = (r[ic >= 0 ? ic : r.length - 1] || '').trim(); if (v) c[v] = (c[v] || 0) + 1; });
        counts = c; if (mine !== null) counts.__mineIn = !!localStorage.getItem(mineKey + '-synced'); paint();
      }).catch(() => {}); };
    box.addEventListener('click', (ev) => {
      const b = ev.target.closest('.opt'); if (!b || mine !== null) return;
      if (!P.action) { toast('التصويت يُفتح قريبًا'); return; }
      mine = b.dataset.o; try { localStorage.setItem(mineKey, mine); } catch (_) {}
      paint(); toast('تم تسجيل صوتك');
      send(P.action, { [P.fields.poll]: P.id, [P.fields.choice]: mine }).then(() => setTimeout(() => { try { localStorage.setItem(mineKey + '-synced', '1'); } catch (_) {} load(); }, 2500)).catch(() => {});
    });
    paint(); load();
  }

  function ask(cfg) {
    if (!$('askF')) return;
    const A = cfg.ask || {}, T = $('askT');
    T.addEventListener('input', () => { $('askC').textContent = `${T.value.length} / 280`; });
    $('askF').addEventListener('submit', async (ev) => {
      ev.preventDefault(); const text = T.value.trim();
      if (text.length < 5) { toast('اكتب سؤالك أولًا'); T.focus(); return; }
      if (!A.action) { toast('استقبال الأسئلة يبدأ قريبًا'); return; }
      const b = $('askB'); b.disabled = true;
      try { await send(A.action, { [A.fields.name]: $('askN').value.trim(), [A.fields.text]: text, [A.fields.episode || '']: EPS[0] ? EPS[0].no : '' });
        $('askF').hidden = true; $('askOk').hidden = false; sfx('toggle', true); T.value = ''; $('askC').textContent = '0 / 280';
      } catch (_) { toast('تعذّر الإرسال الآن، حاول مرة أخرى'); }
      b.disabled = false;
    });
    $('askAgain').onclick = () => { $('askOk').hidden = true; $('askF').hidden = false; T.focus(); };
  }

  fetch(ROOT + 'fans.json?' + Date.now()).then((r) => r.ok ? r.json() : {}).catch(() => ({})).then((cfg) => { poll(cfg); ask(cfg); });
}

/* ============ التشغيل ============ */
wireUi();
fetch(ROOT + 'episodes.json?' + Date.now()).then((r) => r.ok ? r.json() : null).catch(() => null).then((j) => {
  prep(j);
  if (pages[PAGE]) pages[PAGE]();
  fans();
  reveal();
});
})();
