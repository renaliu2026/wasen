/* =========================================================
   deck.js — 簡報引擎：縮放、換頁、漸進步驟、HUD、轉場
   ========================================================= */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  const stage = $('#stage');
  const slides = $$('.slide', stage);
  const hooks = {};       // 各頁互動：{ enter(el, step), step(el, n), leave(el) }
  let idx = -1, step = 0, busy = false;

  /* ---------- 縮放舞台 ---------- */
  function fit() {
    const s = Math.min(window.innerWidth / 1600, window.innerHeight / 900);
    stage.style.transform = `translate(-50%, -50%) scale(${s})`;
  }
  window.addEventListener('resize', fit);
  fit();

  /* ---------- App 視窗外框（側邊選單） ---------- */
  const MENU = [
    { g: '廣告成效' },
    { t: '今日總覽', id: 'overview', dot: 'var(--coral)' },
    { t: '廣告分析', id: 'ads', dot: 'var(--pink-d)' },
    { g: '社群經營工具' },
    { t: '社群數據', id: 'post', dot: 'var(--blue-d)' },
    { t: '排程發文', id: 'post', dot: 'var(--coral)' },
    { t: 'LINE 回覆', id: 'line', dot: 'var(--blue-d)' },
    { t: '活動抽獎', id: 'lottery', dot: 'var(--pink-d)' },
    { t: '卡片製作', id: 'card', dot: 'var(--coral)' },
    { t: '問卷生成', id: 'card', tab: 'form', dot: 'var(--blue-d)' },
    { t: '市場情報', id: 'intel', dot: 'var(--pink-d)' },
    { g: '設定' },
    { t: '品牌檔案', id: 'brand', dot: 'var(--coral)' },
    { t: '連線設定', id: 'intel', dot: 'var(--blue-d)' }
  ];
  $$('.app').forEach(app => {
    const active = app.dataset.active;
    const content = Array.from(app.childNodes);
    const tb = document.createElement('div');
    tb.className = 'titlebar';
    tb.innerHTML = '<i class="sq"></i><i class="sq"></i><i class="sq"></i><span class="ttl">小m總管 · 軟軟糖 行銷工作台 V3</span><img src="assets/logo.png" alt="">';
    const body = document.createElement('div'); body.className = 'body';
    const side = document.createElement('div'); side.className = 'side';
    side.innerHTML = '<div class="brandline"><span class="q">Q</span><div>軟軟糖<small>行銷工作台 V3</small></div></div>' +
      MENU.map(m => m.g ? `<div class="sg">${m.g}</div>` :
        `<div class="si${m.id === active && (!m.tab) && !(active === 'post' && m.t === '社群數據') && !(active === 'intel' && m.t === '連線設定') ? ' cur' : ''}" style="--dot:${m.dot}" data-jump="${m.id}"${m.tab ? ` data-tab="${m.tab}"` : ''}>${m.t}</div>`).join('');
    const main = document.createElement('div'); main.className = 'main';
    content.forEach(n => main.appendChild(n));
    body.appendChild(side); body.appendChild(main);
    app.appendChild(tb); app.appendChild(body);
  });

  /* ---------- HUD ---------- */
  const hudBar = $('#hudBar');
  slides.forEach((s, i) => {
    const b = document.createElement('i');
    b.dataset.t = `${i + 1}. ${s.dataset.title}`;
    b.addEventListener('click', () => go(i));
    hudBar.appendChild(b);
  });
  const gridList = $('#gridList');
  slides.forEach((s, i) => {
    const b = document.createElement('button');
    b.innerHTML = `<small>${String(i + 1).padStart(2, '0')}</small>${s.dataset.title}`;
    b.addEventListener('click', () => { toggle('#ovGrid', false); go(i); });
    gridList.appendChild(b);
  });

  function maxStep(el) {
    if (el.dataset.steps) return +el.dataset.steps;
    let m = 0;
    $$('[data-step]', el).forEach(n => { m = Math.max(m, +n.dataset.step); });
    return m;
  }
  function applyStep(el, n) {
    $$('[data-step]', el).forEach(node => node.classList.toggle('on', +node.dataset.step <= n));
    const h = hooks[el.dataset.id];
    if (h && h.step) h.step(el, n);
    updateHud();
  }
  function updateHud() {
    const el = slides[idx];
    $$('i', hudBar).forEach((b, i) => { b.className = i < idx ? 'done' : (i === idx ? 'cur' : ''); });
    $('#hudCount').textContent = `${String(idx + 1).padStart(2, '0')} / ${slides.length}`;
    $('#hudTitle').textContent = el.dataset.title;
    const m = maxStep(el);
    $('#hudSteps').innerHTML = Array.from({ length: m }, (_, i) => `<i class="${i < step ? 'on' : ''}"></i>`).join('');
    $$('button', gridList).forEach((b, i) => b.classList.toggle('cur', i === idx));
    const nt = $('aside.notes', el);
    $('#notes').innerHTML = `<b>講者備忘｜${el.dataset.title}</b>　` + (nt ? nt.innerHTML : '（無）');
  }

  /* ---------- 像素方塊轉場 ---------- */
  const wipe = $('#wipe');
  const wctx = wipe.getContext('2d');
  const COLS = 32, ROWS = 18, CW = 50, CH = 50;
  const order = Array.from({ length: COLS * ROWS }, (_, i) => i);
  const palette = ['#FF8A73', '#F7C8D9', '#BBDCF5', '#3A2B45'];
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function pixelWipe(mid) {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { mid(); return Promise.resolve(); }
    return new Promise(res => {
      shuffle(order);
      const colors = order.map(() => palette[Math.floor(Math.random() * 3)]);
      const T = 220;
      let t0 = null, phase = 0;
      function frame(ts) {
        if (!t0) t0 = ts;
        const p = Math.min(1, (ts - t0) / T);
        const n = Math.floor(p * order.length);
        wctx.clearRect(0, 0, 1600, 900);
        for (let k = 0; k < order.length; k++) {
          const show = phase === 0 ? k < n : k >= n;
          if (!show) continue;
          const i = order[k];
          wctx.fillStyle = colors[k];
          wctx.fillRect((i % COLS) * CW, Math.floor(i / COLS) * CH, CW, CH);
        }
        if (p < 1) return requestAnimationFrame(frame);
        if (phase === 0) { phase = 1; t0 = null; mid(); requestAnimationFrame(frame); }
        else { wctx.clearRect(0, 0, 1600, 900); res(); }
      }
      requestAnimationFrame(frame);
    });
  }

  /* ---------- 換頁 ---------- */
  function show(i, atStep) {
    const prev = slides[idx];
    if (prev) {
      prev.classList.remove('active');
      const h = hooks[prev.dataset.id];
      if (h && h.leave) h.leave(prev);
    }
    idx = i;
    const el = slides[idx];
    el.classList.add('active');
    step = atStep === 'end' ? maxStep(el) : (atStep || 0);
    const h = hooks[el.dataset.id];
    if (h && h.enter) h.enter(el, step);
    applyStep(el, step);
    if (location.hash !== '#' + (idx + 1)) history.replaceState(null, '', '#' + (idx + 1));
  }
  function go(i, atStep) {
    if (busy || i < 0 || i >= slides.length) return;
    if (i === idx) { show(i, atStep); return; }
    if (idx === -1) { show(i, atStep); return; }
    busy = true;
    pixelWipe(() => show(i, atStep)).then(() => { busy = false; });
  }
  function next() {
    const el = slides[idx];
    if (step < maxStep(el)) { step++; applyStep(el, step); }
    else go(idx + 1);
  }
  function prev() {
    const el = slides[idx];
    if (step > 0) { step--; applyStep(el, step); }
    else go(idx - 1, 'end');
  }
  function goId(id, atStep) {
    const i = slides.findIndex(s => s.dataset.id === id);
    if (i >= 0) go(i, atStep);
  }

  /* ---------- 輸入 ---------- */
  function toggle(sel, force) {
    const el = $(sel);
    el.classList.toggle('show', force);
  }
  document.addEventListener('keydown', e => {
    const t = e.target;
    const typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
    if (typing) { if (e.key === 'Escape') t.blur(); return; }
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    switch (e.key) {
      case 'ArrowRight': case 'PageDown': case ' ': case 'Enter':
        if ((e.key === ' ' || e.key === 'Enter') && t && t.tagName === 'BUTTON') return;
        e.preventDefault(); next(); break;
      case 'ArrowLeft': case 'PageUp': e.preventDefault(); prev(); break;
      case 'Home': go(0); break;
      case 'End': go(slides.length - 1); break;
      case 'g': case 'G': toggle('#ovGrid'); break;
      case 'n': case 'N': toggle('#notes'); break;
      case 'f': case 'F': fullscreen(); break;
      case 'r': case 'R': show(idx, 0); break;
      case '?': case '/': toggle('#ovHelp'); break;
      case 'Escape': toggle('#ovHelp', false); toggle('#ovGrid', false); break;
    }
  });
  function fullscreen() {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen && document.documentElement.requestFullscreen();
    else document.exitFullscreen && document.exitFullscreen();
  }
  $('#hudPrev').addEventListener('click', prev);
  $('#hudNext').addEventListener('click', next);
  $('#hudGrid').addEventListener('click', () => toggle('#ovGrid'));
  $('#hudNotes').addEventListener('click', () => toggle('#notes'));
  $('#hudFull').addEventListener('click', fullscreen);
  $('#hudHelp').addEventListener('click', () => toggle('#ovHelp'));
  $$('.overlay').forEach(o => o.addEventListener('click', e => { if (e.target === o) o.classList.remove('show'); }));

  // 按鈕點完就失焦，避免空白鍵重複觸發
  stage.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (b) setTimeout(() => b.blur(), 0);
  });
  // data-go / data-jump
  stage.addEventListener('click', e => {
    const g = e.target.closest('[data-go]');
    if (g) { if (g.dataset.go === 'next') go(idx + 1); return; }
    const j = e.target.closest('[data-jump]');
    if (j) {
      goId(j.dataset.jump);
      if (j.dataset.tab) window.dispatchEvent(new CustomEvent('deck:tab', { detail: j.dataset.tab }));
    }
  });

  /* ---------- 吐司 ---------- */
  let toastTimer;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
  }

  window.Deck = {
    hooks, go, goId, next, prev, toast,
    get index() { return idx; }, get step() { return step; },
    current: () => slides[idx]
  };

  // 啟動：等字型與 demos.js 載入
  window.addEventListener('load', () => {
    if (window.PX) PX.hydrate(document);
    const start = Math.max(0, Math.min(slides.length - 1, (parseInt(location.hash.slice(1), 10) || 1) - 1));
    const begin = () => show(start, 0);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(begin); else begin();
  });
})();
