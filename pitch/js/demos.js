/* =========================================================
   demos.js — 每一頁的互動內容
   ========================================================= */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const H = Deck.hooks;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  let GEN = 0;                         // 換頁時讓舊的動畫停止
  const fresh = () => ++GEN;
  const alive = g => g === GEN;
  const fmt = n => Math.round(n).toLocaleString('en-US');
  const sprite = (who, pose, face, cls, extra) =>
    `<canvas class="spr ${cls || ''}" data-who="${who}" data-pose="${pose || 'idle'}" data-face="${face || 'smile'}" ${extra || ''}></canvas>`;
  const hydrate = el => PX.hydrate(el);

  async function typeText(el, text, speed, g) {
    el.textContent = '';
    el.classList.add('typing');
    for (let i = 0; i < text.length; i++) {
      if (g !== undefined && !alive(g)) return false;
      el.textContent += text[i];
      await wait(speed || 28);
    }
    el.classList.remove('typing');
    return true;
  }
  function countUp(el, to, opt) {
    opt = opt || {};
    const dec = opt.dec || 0, pre = opt.pre || '', suf = opt.suf || '', dur = opt.dur || 900;
    const t0 = performance.now();
    function f(t) {
      const p = Math.min(1, (t - t0) / dur);
      const v = to * (1 - Math.pow(1 - p, 3));
      el.textContent = pre + (dec ? v.toFixed(dec) : fmt(v)) + suf;
      if (p < 1) requestAnimationFrame(f);
    }
    requestAnimationFrame(f);
  }

  /* ========== 角色資料 ========== */
  const HEROES = [
    { id: 'ada', role: '廣告分析師', alias: '數據獵人', mods: '今日總覽・廣告分析', say: '賠錢的廣告，一支都跑不掉！', sfx: 'ZAP!', bg: 'var(--blue)', jump: 'overview' },
    { id: 'moli', role: '社群經理', alias: '多平台指揮官', mods: '排程發文・社群數據', say: '寫一次，三個平台一起發！', sfx: 'POW!', bg: 'var(--coral-l)', jump: 'post' },
    { id: 'qing', role: '客服專員', alias: '訊息守護者', mods: 'LINE 回覆', say: '常見問題，我秒回！', sfx: 'DING!', bg: 'var(--pink)', jump: 'line' },
    { id: 'lele', role: '活動企劃', alias: '幸運製造機', mods: '活動抽獎', say: '公平公開，一鍵抽出！', sfx: 'BAM!', bg: 'var(--blue-l)', jump: 'lottery' },
    { id: 'shaka', role: '視覺設計師', alias: '像素魔法師', mods: '卡片製作', say: '沒有設計師？我就是！', sfx: 'WOW!', bg: 'var(--pink-l)', jump: 'card' },
    { id: 'wei', role: '市場研究員', alias: '情報特務', mods: '問卷生成・市場情報', say: '趨勢跟回饋，我都抓得到！', sfx: 'GO!', bg: 'var(--coral-l)', jump: 'intel' }
  ];

  /* ========== 01 開場 ========== */
  (function () {
    const img = new Image();
    img.onload = () => PX.pixelate(img, 44, $('#logoPx'));
    img.src = 'assets/logo.png';
  })();

  /* ========== 03 忙不過來 ========== */
  H.chaos = {
    step(el, n) {
      const an = $('#anChaos');
      const faces = ['smile', 'shock', 'shock', 'stress', 'stress', 'stress', 'dizzy'];
      const poses = ['idle', 'idle', 'point', 'busy', 'busy', 'busy', 'busy'];
      PX.drawSprite(an, { face: faces[n], pose: poses[n] });
      an.classList.toggle('shake', n >= 6);
      const pct = Math.round(n / 6 * 100);
      $('#stressTxt').textContent = pct + '%';
      $$('#stressMeter i').forEach((b, i) => b.classList.toggle('hot', i < Math.round(n / 6 * 10)));
      $('#clockTxt').textContent = ['09:00', '10:30', '12:00', '14:30', '17:00', '20:00', '23:59'][n];
      $('#clockBig').classList.toggle('fast', n > 0);
      $('#alarm').classList.toggle('on', n >= 6);
      const pile = $('#boxPile');
      if (n >= 6 && !pile.children.length) {
        const pos = [[0, 200], [92, 200], [184, 200], [276, 200], [46, 112], [138, 112], [230, 112], [92, 24], [184, 24]];
        pile.innerHTML = pos.map(([x, y]) => `<i class="pi" data-i="box" style="position:absolute;left:${x}px;top:${y}px;--s:8"></i>`).join('') +
          '<div class="tag coral" style="position:absolute;left:90px;top:-20px;font-size:22px">待出貨 ×38</div>';
        hydrate(pile);
      } else if (n < 6) pile.innerHTML = '';
    }
  };
  $$('#stage [data-id="chaos"] .thought').forEach(t => t.addEventListener('click', () => {
    t.classList.remove('shake'); void t.offsetWidth; t.classList.add('shake');
    setTimeout(() => t.classList.remove('shake'), 600);
  }));

  /* ========== 04 痛點 ========== */
  H.pain = {
    step(el, n) {
      const v = [100, 78, 52, 30, 8][Math.min(n, 4)];
      $('#hpBar').style.width = v + '%';
      $('#hpBar').style.background = v < 40 ? 'var(--coral)' : 'var(--blue-d)';
      $('#hpTxt').textContent = v + '%';
    }
  };

  /* ========== 05 搜尋 ========== */
  (function () {
    const st = $('#stars');
    let h = '';
    for (let i = 0; i < 40; i++) {
      const x = (i * 137) % 480 + 10, y = (i * 89) % 700 + 10;
      h += `<i style="left:${x}px;top:${y}px;opacity:${0.3 + (i % 4) * 0.2}"></i>`;
    }
    st.innerHTML = h;
  })();
  H.search = {
    async enter(el) {
      const g = fresh();
      $('#incoming').classList.remove('show');
      $('#results').style.visibility = 'hidden';
      PX.drawSprite($('#anSearch'), { face: 'stress', pose: 'idle' });
      await wait(400);
      if (!await typeText($('#searchTxt'), '行銷工作 忙不過來 怎麼辦', 90, g)) return;
      await wait(300);
      if (!alive(g)) return;
      $('#results').style.visibility = 'visible';
      PX.drawSprite($('#anSearch'), { face: 'shock', pose: 'idle' });
    },
    step(el, n) {
      $('#incoming').classList.toggle('show', n >= 1);
      if (n >= 1) { $('#results').style.visibility = 'visible'; PX.drawSprite($('#anSearch'), { face: 'happy', pose: 'wave' }); }
    }
  };
  $('#adResult').addEventListener('click', () => { if (Deck.step < 1) Deck.next(); else $('#incoming').classList.add('show'); });
  $('[data-close-incoming]').addEventListener('click', () => $('#incoming').classList.remove('show'));

  /* ========== 06 視訊 ========== */
  (function () {
    const grid = $('#callGrid');
    const tiles = [
      `<div class="tile boss" data-k="boss"><div class="cam"><img src="assets/logo.png" alt=""></div><span class="conn">連線中…</span><div class="who"><i class="mic"></i>小m總管</div></div>`
    ];
    HEROES.forEach(hh => {
      tiles.push(`<div class="tile" data-k="${hh.id}"><div class="cam" style="background:${hh.bg}">${sprite(hh.id, 'wave', 'smile', '', 'data-nocape="1"')}</div><span class="conn">等待加入…</span><div class="who"><i class="mic"></i>${PX.CHARS[hh.id].name}・${hh.role}</div></div>`);
    });
    tiles.push(`<div class="tile" data-k="an"><div class="cam" style="background:var(--pink-l)">${sprite('an', 'idle', 'stress')}</div><span class="conn">你的鏡頭</span><div class="who"><i class="mic"></i>小安（你）</div></div>`);
    grid.innerHTML = tiles.join('');
  })();
  let callTimer = null;
  H.call = {
    async enter(el) {
      const g = fresh();
      const tiles = $$('#callGrid .tile');
      tiles.forEach(t => t.classList.remove('live', 'talking'));
      $('#missionBtn').style.display = 'none';
      const anCv = $('#callGrid [data-k="an"] canvas');
      PX.drawSprite(anCv, { face: 'stress', pose: 'idle' });
      const sub = $('#callSub');
      let sec = 0;
      clearInterval(callTimer);
      callTimer = setInterval(() => { sec++; $('#callTimer').textContent = `00:${String(sec).padStart(2, '0')}`; }, 1000);
      const say = (who, text) => { sub.innerHTML = `<b>${who}：</b>${text}`; };
      const talk = k => { tiles.forEach(t => t.classList.toggle('talking', t.dataset.k === k)); };
      sub.innerHTML = '<b>系統：</b>連線中…';
      $('[data-k="an"]').classList.add('live');
      await wait(700); if (!alive(g)) return;
      $('[data-k="boss"]').classList.add('live'); talk('boss');
      say('小m總管', '小安你好！你的困擾，我們都聽到了。');
      await wait(1800); if (!alive(g)) return;
      say('小m總管', '我找來六位專家，一人負責一塊行銷工作——');
      for (const hh of HEROES) {
        await wait(650); if (!alive(g)) return;
        $(`[data-k="${hh.id}"]`).classList.add('live'); talk(hh.id);
        say(PX.CHARS[hh.id].name, `我是${hh.role}，負責「${hh.mods}」！`);
      }
      await wait(1300); if (!alive(g)) return;
      PX.drawSprite(anCv, { face: 'shock', pose: 'idle' }); talk('an');
      say('小安', '真的……全部都可以交給你們嗎？');
      await wait(1700); if (!alive(g)) return;
      tiles.forEach(t => t.classList.add('talking'));
      PX.drawSprite(anCv, { face: 'happy', pose: 'wave' });
      say('全體', '交給我們，完全沒問題！');
      $('#missionBtn').style.display = '';
    },
    leave() { clearInterval(callTimer); }
  };

  /* ========== 07 六格漫畫 ========== */
  (function () {
    $('#comic').innerHTML = HEROES.map((hh, i) => `
      <div class="panel" data-step="${i + 1}" style="--c1:${hh.bg}" data-jump-hero="${hh.jump}">
        ${sprite(hh.id, 'hero', 'determined', 'hero')}
        <div class="cap"><div class="role">${hh.role}｜${hh.alias}</div><div class="nm">${PX.CHARS[hh.id].name}</div><div class="mods">負責：${hh.mods}</div></div>
        <div class="say">${hh.say}</div>
        <div class="sfx">${hh.sfx}</div>
      </div>`).join('');
    $$('#comic .panel').forEach(p => p.addEventListener('click', () => {
      p.classList.toggle('flip');
      const cv = $('canvas', p);
      PX.drawSprite(cv, { face: p.classList.contains('flip') ? 'wink' : 'determined', pose: p.classList.contains('flip') ? 'wave' : 'hero' });
    }));
  })();

  /* ========== 08 解法地圖 ========== */
  (function () {
    const groups = [
      { g: '廣告成效', items: [['今日總覽', 'overview', 'ada', 'home'], ['廣告分析', 'ads', 'ada', 'chart']] },
      { g: '社群經營工具', items: [['社群數據', 'post', 'moli', 'chart'], ['排程發文', 'post', 'moli', 'phone'], ['LINE 回覆', 'line', 'qing', 'line'], ['活動抽獎', 'lottery', 'lele', 'gift'], ['卡片製作', 'card', 'shaka', 'card'], ['問卷生成', 'card', 'wei', 'form'], ['市場情報', 'intel', 'wei', 'search']] },
      { g: '設定', items: [['品牌檔案', 'brand', null, 'heart'], ['連線設定', 'intel', null, 'gear']] }
    ];
    $('#modMap').innerHTML = groups.map(gr => `<div class="grp">${gr.g}</div><div class="items">` +
      gr.items.map(([t, id, who, ic]) => `<div class="mod-row" data-jump="${id}"${t === '問卷生成' ? ' data-tab="form"' : ''}><i class="pi" data-i="${ic}"></i>${t}<span class="who">${who ? PX.CHARS[who].name : '小m總管'}</span></div>`).join('') +
      '</div>').join('');
  })();

  /* ========== 09 品牌檔案 ========== */
  const TONES = [
    '開會開到腦袋打結？來一顆芒果小花，酸酸甜甜，想事情的時候剛剛好。',
    '今年交換禮物，送一盒會讓人微笑的。軟軟糖聖誕禮盒：台灣水果＋台灣茶，6 種口味一次嚐。',
    '新口味報到！紅心芭樂軟糖，一咬就是熟悉的台灣味。想事情時，嚼一顆。'
  ];
  let tone = 0;
  H.brand = {
    enter() {
      fresh();
      $$('[data-bf]').forEach(f => { f.textContent = ''; });
      $('#brandOut').innerHTML = '<span class="muted">按「AI 寫一句」，看看系統怎麼用軟軟糖的語氣說話。</span>';
    }
  };
  $('#brandFill').addEventListener('click', async () => {
    const g = fresh();
    for (const f of $$('[data-bf]')) {
      if (!await typeText(f, f.dataset.bf, 30, g)) return;
    }
    Deck.toast('品牌檔案已建立，所有功能都會套用！');
  });
  $$('#toneSeg button').forEach(b => b.addEventListener('click', () => {
    $$('#toneSeg button').forEach(x => x.classList.toggle('on', x === b));
    tone = +b.dataset.tone;
  }));
  $('#brandGen').addEventListener('click', async () => {
    const g = fresh();
    const out = $('#brandOut');
    out.innerHTML = '<div class="lbl">語氣：溫暖、輕鬆、有一點俏皮・品牌標語自動帶入</div><div id="brandOutT" style="margin-top:4px"></div>';
    await typeText($('#brandOutT'), TONES[tone], 40, g);
  });

  /* ========== 廣告資料（模擬） ========== */
  const VERD = { up: ['加碼', 'v-up'], swap: ['換素材', 'v-swap'], stop: ['先暫停', 'v-stop'], land: ['檢查到達頁', 'v-land'], price: ['檢查價格／結帳', 'v-price'], keep: ['維持', 'v-keep'] };
  const ADS = [
    { ch: 'F', name: '261110_聖誕禮盒預購主視覺(圖框)', spend: 8420, ctr: 0.7, roas: 1.2, v: 'swap', obs: 'CTR 0.7%，帳戶平均 1.6%', cause: '主視覺圖框太滿，商品不夠突出', verify: '換成商品特寫，觀察 3 天 CTR' },
    { ch: 'G', name: 'SEM_產品字', spend: 5210, ctr: 2.1, roas: 0.6, v: 'stop', obs: '花費 NT$5,210，只有 2 筆訂單', cause: '關鍵字太廣，帶來不買的流量', verify: '暫停後看整體 ROAS 是否回升' },
    { ch: 'I', name: '交換禮物貼文', spend: 3980, ctr: 0.6, roas: 1.8, v: 'swap', obs: 'CTR 0.6%，同渠道平均 1.4%', cause: '主視覺沒抓住人、開頭沒有亮點', verify: '換主視覺與標題，A/B 比較 CTR' },
    { ch: 'L', name: '聖誕禮盒 LAP', spend: 6120, ctr: 1.9, roas: 2.4, v: 'land', obs: '單日花費是平常的 2.3 倍，CTR 正常', cause: '點進來沒下單，可能是到達頁問題', verify: '檢查到達頁速度與庫存顯示' },
    { ch: 'L', name: '紅心芭樂新口味', spend: 2890, ctr: 1.1, roas: 0.8, v: 'stop', obs: '近 7 天 ROAS 不到 1', cause: '新品認知度低，受眾太冷', verify: '先暫停，改用再行銷受眾測試' },
    { ch: 'F', name: '輪播_台灣茶系列', spend: 3360, ctr: 1.0, roas: 1.4, v: 'price', obs: '加入購物車多、結帳完成少', cause: '運費門檻或價格資訊不清楚', verify: '檢查結帳流程，看完成率' },
    { ch: 'I', name: 'Reels_嚼一顆短影音', spend: 4800, ctr: 2.8, roas: 6.1, v: 'up', obs: 'ROAS 6.1，高於目標 3.0', cause: '短影音開頭 3 秒抓住注意力', verify: '加碼 20%，觀察 ROAS 是否維持' },
    { ch: 'G', name: '品牌字_軟軟糖', spend: 2200, ctr: 8.5, roas: 4.3, v: 'keep', obs: 'ROAS 穩定在 4 以上', cause: '品牌搜尋者購買意圖高', verify: '維持預算，每週檢查' }
  ];
  const CHN = { F: 'FB', I: 'IG', L: 'LINE', G: 'Google' };

  /* ========== 10 今日總覽 ========== */
  (function () {
    $('#alertList').innerHTML = ADS.filter(a => a.v !== 'up' && a.v !== 'keep').map(a =>
      `<div class="it"><span class="chan ${a.ch}">${a.ch}_</span><span class="nm">${a.name}</span><span class="verdict ${VERD[a.v][1]}">${VERD[a.v][0]}</span></div>`).join('');
  })();
  $('#alertToggle').addEventListener('click', e => {
    const l = $('#alertList');
    l.classList.toggle('open');
    e.currentTarget.textContent = l.classList.contains('open') ? '收合清單' : '展開清單';
  });
  H.overview = {
    enter(el) {
      $('#alertList').classList.remove('open');
      $('#alertToggle').textContent = '展開清單';
      $$('.kpi .v', el).forEach(v => countUp(v, +v.dataset.count, { dec: +(v.dataset.dec || 0), pre: v.dataset.pre, suf: v.dataset.suf, dur: 1100 }));
    }
  };

  /* ========== 11 廣告分析 ========== */
  const FORMATS = [['Reels', 6.1], ['單圖', 3.2], ['限動', 2.3], ['輪播', 1.4]];
  let adsJudged = false;
  function adsReset() {
    adsJudged = false;
    $('#adsFiles').innerHTML = '<span class="lbl">代理商 Google 試算表（分頁 F_ I_ L_ G_）尚未匯入</span>';
    $('#adsTable tbody').innerHTML = '<tr><td colspan="6" class="muted" style="padding:14px 10px">按「① 匯入報表」開始</td></tr>';
    $('#adsJudge').disabled = true; $('#adsImport').disabled = false;
    $('#adsBars').innerHTML = FORMATS.map(([n, v], i) => `<div class="b${i === 0 ? ' top' : ''}"><span>${n}</span><div class="track"><div class="fill" data-v="${v}"></div></div><span class="num">—</span></div>`).join('');
    $('#adsReco').style.visibility = 'hidden';
    $('#adsWhy').innerHTML = '<span class="muted">按「自動判斷」後，點表格任一列查看：觀察到的數字／可能原因／怎麼驗證。</span>';
    setPeriod('w');
  }
  function setPeriod(p) {
    $$('#adsPeriod button').forEach(b => b.classList.toggle('on', b.dataset.p === p));
    $('#adsKpiLine').textContent = p === 'w' ? '週報：CTR 1.8%・CPM NT$142・ROAS 5.86' : '月報：CTR 1.6%・CPM NT$156・ROAS 4.92';
  }
  $$('#adsPeriod button').forEach(b => b.addEventListener('click', () => setPeriod(b.dataset.p)));
  H.ads = { enter() { fresh(); adsReset(); } };
  $('#adsImport').addEventListener('click', async () => {
    const g = fresh();
    $('#adsImport').disabled = true;
    const files = $('#adsFiles'); files.innerHTML = '';
    for (const k of ['F', 'I', 'L', 'G']) {
      files.insertAdjacentHTML('beforeend', `<span class="sheet-file"><span class="chan ${k}">${k}_</span>${CHN[k]} 報表</span>`);
      await wait(250); if (!alive(g)) return;
    }
    files.insertAdjacentHTML('beforeend', '<span class="lbl" style="margin-left:auto">✓ 已同步・最新到 12/01</span>');
    const tb = $('#adsTable tbody'); tb.innerHTML = '';
    for (const [i, a] of ADS.entries()) {
      tb.insertAdjacentHTML('beforeend', `<tr class="new click" data-i="${i}"><td><span class="chan ${a.ch}">${a.ch}_</span></td><td>${a.name}</td><td class="num">${fmt(a.spend)}</td><td class="num">${a.ctr.toFixed(1)}%</td><td class="num">${a.roas.toFixed(1)}</td><td class="vd"><span class="muted">—</span></td></tr>`);
      await wait(110); if (!alive(g)) return;
    }
    $$('#adsBars .fill').forEach(f => { f.style.width = (f.dataset.v / 7 * 100) + '%'; f.parentNode.nextElementSibling.textContent = (+f.dataset.v).toFixed(1); });
    $('#adsJudge').disabled = false;
  });
  $('#adsJudge').addEventListener('click', async () => {
    const g = fresh();
    $('#adsJudge').disabled = true;
    for (const tr of $$('#adsTable tbody tr')) {
      const a = ADS[+tr.dataset.i];
      $('.vd', tr).innerHTML = `<span class="verdict ${VERD[a.v][1]}">${VERD[a.v][0]}</span>`;
      await wait(140); if (!alive(g)) return;
    }
    adsJudged = true;
    $('#adsReco').style.visibility = 'visible';
    showWhy(2);
  });
  function showWhy(i) {
    if (!adsJudged) return;
    $$('#adsTable tbody tr').forEach(r => r.classList.toggle('sel', +r.dataset.i === i));
    const a = ADS[i];
    $('#adsWhy').innerHTML = `<div style="margin-bottom:6px"><span class="chan ${a.ch}">${a.ch}_</span> ${a.name} <span class="verdict ${VERD[a.v][1]}">${VERD[a.v][0]}</span></div>
      <div class="r"><span>觀察到</span><span>${a.obs}</span></div>
      <div class="r"><span>可能原因</span><span>${a.cause}（需驗證）</span></div>
      <div class="r"><span>怎麼驗證</span><span>${a.verify}</span></div>`;
  }
  $('#adsTable').addEventListener('click', e => { const tr = e.target.closest('tr[data-i]'); if (tr) showWhy(+tr.dataset.i); });

  /* ========== 12 從報表到行動 ========== */
  const kanban = {
    todo: [['F_ 聖誕禮盒主視覺', '換素材'], ['I_ 交換禮物貼文', '換素材'], ['G_ SEM_產品字', '先暫停']],
    doing: [['L_ 紅心芭樂新口味', '先暫停']],
    watch: [['L_ 聖誕禮盒 LAP', '檢查到達頁']],
    done: [['I_ 冬季暖心限動', '換素材'], ['F_ 輪播_台灣茶系列', '檢查價格']]
  };
  const KCOLS = [['todo', '待處理'], ['doing', '處理中'], ['watch', '觀察成效'], ['done', '完成']];
  let flowIdx = 0, flowOpen = null, chosenCopy = -1;
  const budget = { FB: 30, IG: 40, LINE: 15, Google: 15 };
  const FLOW = [
    { t: '① 匯入報表', p: '連結代理商每天更新的 Google 試算表，超過 6 小時自動更新，認得 F_、I_、L_、G_ 分頁。也能匯入自家後台報表，用「資料來源」切換。', tags: ['自動同步', '四個渠道'] },
    { t: '② 看懂', p: '一句話報告說明花費、訂單、ROAS 與上期比較；最新一天和前 7 天平均比，抓 ROAS 下滑、點擊率下滑、花費暴增。每天 9 點寄 Email，只寄新問題。', tags: ['一句話報告', '異常提醒', '每日 Email'] },
    { t: '③ 決定', p: '每支廣告判成換素材、先暫停、檢查到達頁、檢查價格／結帳、加碼、維持或觀察中；參考同渠道平均、ROAS 目標和最少訂單門檻。', tags: ['現有工具沒做', '小m總管補上'] },
    { t: '④ 交付代理商', p: '一張交付單：AI 寫 3 版文案、新素材圖（可到卡片製作做圖再帶回）、自動帶入 UTM、希望上線日；一鍵用 Gmail 寄出。', tags: ['現有工具沒做', '小m總管補上'] },
    { t: '⑤ 追蹤成效', p: '處理看板：待處理 → 處理中 → 觀察成效 → 完成。偵測代理商換上新素材；結案後又出問題，會自動回到待處理。', tags: ['現有工具沒做', '小m總管補上'] },
    { t: '⑥ 回報老闆', p: '一頁週報整理本週成效與待辦，可印成 PDF；依各渠道成效建議下期預算，老闆同意後一鍵寄給代理商。', tags: ['一頁週報', '預算分配'] }
  ];
  function renderFlow(i) {
    flowIdx = i;
    $$('#flowSteps .fstep').forEach(b => b.classList.toggle('on', +b.dataset.f === i));
    $('#fdTitle').textContent = FLOW[i].t;
    $('#fdText').textContent = FLOW[i].p;
    $('#fdTags').innerHTML = FLOW[i].tags.map((t, k) => `<span class="tag ${i >= 2 && i <= 4 ? 'blue' : 'pink'}">${t}</span>`).join('');
    const d = $('#fdDemo');
    if (i === 0) {
      d.innerHTML = `<div class="toolbar"><b style="font-weight:400">代理商報表（Google 試算表）</b><span class="sp"></span><button class="btn sm" id="fSync">立即同步</button></div>
        <div style="display:flex;gap:10px;flex-wrap:wrap">${['F', 'I', 'L', 'G'].map(k => `<span class="sheet-file"><span class="chan ${k}">${k}_</span>${CHN[k]}_聖誕檔期</span>`).join('')}</div>
        <div class="hp" style="padding:16px 0 0"><div class="lbl">同步進度</div><div class="bar"><i id="fSyncBar" style="width:0%"></i></div></div>
        <div id="fSyncMsg" style="margin-top:12px" class="muted">上次同步：6 小時前（超過 6 小時會自動更新）</div>`;
      $('#fSync').onclick = async () => {
        $('#fSyncBar').style.width = '100%';
        await wait(700);
        $('#fSyncMsg').innerHTML = '✓ 已同步 4 個渠道、8 支廣告・資料最新到 <b style="font-weight:400" class="hl">12/01</b>';
      };
    } else if (i === 1) {
      d.innerHTML = `<div class="card-w"><h4>一句話報告</h4><div id="fOne" style="min-height:58px"></div></div>
        <div class="card-w" style="margin-top:12px"><h4><i class="pi" data-i="mail" style="--s:2"></i> 每日 9:00 Email・異常提醒（只寄新問題）</h4>
        <div class="alert-list open" style="max-height:none">
        <div class="it"><span class="chan L">L_</span><span class="nm">聖誕禮盒 LAP：單日花費暴增到平常的 2.3 倍</span><span class="verdict v-land">花費暴增</span></div>
        <div class="it"><span class="chan L">L_</span><span class="nm">紅心芭樂新口味：近 7 天 ROAS 不到 1</span><span class="verdict v-stop">ROAS 下滑</span></div>
        <div class="it"><span class="chan I">I_</span><span class="nm">交換禮物貼文：點擊率比前 7 天低 45%</span><span class="verdict v-swap">CTR 下滑</span></div>
        </div></div>`;
      hydrate(d);
      typeText($('#fOne'), '本週花費 NT$36,980、訂單 258 筆、ROAS 5.86（比上週 +0.4）。最該處理：FB「聖誕禮盒預購主視覺」CTR 掉到 0.7%，建議換素材。', 26, GEN);
    } else if (i === 2) {
      const pick = [0, 2, 6];
      d.innerHTML = `<table class="px-t"><thead><tr><th>廣告</th><th>判斷</th><th>觀察到</th><th>可能原因</th><th>怎麼驗證</th></tr></thead><tbody>` +
        pick.map(k => { const a = ADS[k]; return `<tr><td><span class="chan ${a.ch}">${a.ch}_</span> ${a.name.replace('261110_', '')}</td><td><span class="verdict ${VERD[a.v][1]}">${VERD[a.v][0]}</span></td><td>${a.obs}</td><td>${a.cause}</td><td>${a.verify}</td></tr>`; }).join('') +
        `</tbody></table><div class="reco" style="margin-top:14px">判斷時同時參考：同渠道帳戶平均・ROAS 目標 3.0・最少 5 筆訂單門檻・學習期與沒有上期的廣告會另外標示</div>`;
    } else if (i === 3) {
      d.innerHTML = `<div class="deliver">
        <div class="f"><div class="lbl">廣告</div><span class="chan I">I_</span> 交換禮物貼文</div>
        <div class="f"><div class="lbl">判斷</div><span class="verdict v-swap">換素材</span>　主視覺沒抓住人</div>
        <div class="f wide"><div class="lbl">新文案 <button class="btn sm blue" id="fAI" style="margin-left:8px">AI 寫 3 版</button></div><div id="fCopies"><span class="muted">按「AI 寫 3 版」產生文案（用 Gemini；無法使用時改用範本）</span></div></div>
        <div class="f"><div class="lbl">素材圖</div><span id="fImg" class="muted">尚未附圖</span> <button class="btn sm white" data-jump="card">到卡片製作做圖 →</button></div>
        <div class="f"><div class="lbl">希望上線日</div>12/04（四）</div>
        <div class="f wide"><div class="lbl">UTM（自動帶入，存進共用試算表）</div><div class="utm">https://qqgummy.example/xmas?utm_source=instagram&amp;utm_medium=paid_social&amp;utm_campaign=2612_xmas_giftbox&amp;utm_content=gift_exchange_v2</div></div>
        </div>
        <div style="margin-top:12px;text-align:right"><button class="btn sm white" id="fCopy">一鍵複製</button><button class="btn" id="fSend"><i class="pi" data-i="mail" style="--s:2"></i>一鍵用 Gmail 寄給代理商</button></div>`;
      hydrate(d);
      if (window.__cardAttached) $('#fImg').innerHTML = '✓ 已附上「' + window.__cardAttached + '」圖卡';
      const COPIES = ['交換禮物不知道送什麼？一盒 6 種台灣味，拆開就有話題。', 'NT$300 有找的交換禮物：軟軟糖聖誕禮盒，送同事送朋友都剛好。', '想事情時嚼一顆，聖誕節就送一盒——台灣水果＋台灣茶軟糖禮盒。'];
      const drawCopies = () => {
        $('#fCopies').innerHTML = COPIES.map((c, k) => `<button class="copy-opt${k === chosenCopy ? ' on' : ''}" data-k="${k}">${k + 1}. ${c}</button>`).join('');
        $$('#fCopies .copy-opt').forEach(b => b.onclick = () => { chosenCopy = +b.dataset.k; drawCopies(); });
      };
      if (chosenCopy >= 0) drawCopies();
      $('#fAI').onclick = async () => { $('#fCopies').innerHTML = '<span class="typing">AI 撰寫中</span>'; await wait(700); drawCopies(); };
      $('#fCopy').onclick = () => Deck.toast('交付內容已複製，可以貼到 LINE 或 Email');
      $('#fSend').onclick = async () => {
        if (chosenCopy < 0) { Deck.toast('先選一版文案喔！'); return; }
        const m = document.createElement('i');
        m.className = 'pi fly-mail'; m.dataset.i = 'mail'; m.style.cssText = 'left:60%;top:80%;--s:5';
        d.appendChild(m); hydrate(d);
        requestAnimationFrame(() => { m.style.left = '105%'; m.style.top = '-20%'; });
        moveCard('I_ 交換禮物貼文', 'doing');
        await wait(800); m.remove();
        Deck.toast('已寄給代理商！這支廣告自動移到看板「處理中」');
      };
    } else if (i === 4) {
      d.innerHTML = `<div class="toolbar"><span class="lbl">拖曳卡片改變進度</span><span class="sp"></span><button class="btn sm blue" id="fNew">偵測新素材上線</button><button class="btn sm" id="fTwo">⏩ 模擬兩週後</button></div><div class="kanban" id="kanban"></div>`;
      drawKanban();
      $('#fNew').onclick = () => {
        if (findCard('I_ 交換禮物貼文')[0] === 'doing') { moveCard('I_ 交換禮物貼文', 'watch'); drawKanban(); Deck.toast('偵測到同活動出現新廣告 → 開始「觀察成效」'); }
        else Deck.toast('目前沒有「處理中」的新素材');
      };
      $('#fTwo').onclick = () => {
        const c = kanban.done.find(x => x[0] === 'I_ 冬季暖心限動');
        if (!c) { Deck.toast('已經回到待處理了'); return; }
        moveCard('I_ 冬季暖心限動', 'todo', '又出問題');
        drawKanban();
        Deck.toast('「完成」的廣告又變差 → 自動回到待處理，明早 9 點寄信通知');
      };
    } else if (i === 5) {
      d.innerHTML = `<div style="display:grid;grid-template-columns:1fr 1fr;gap:16px">
        <div class="report-mini"><b style="font-weight:400;font-size:18px">一頁週報｜11/24 – 11/30</b><br>花費 NT$36,980・訂單 258 筆・ROAS 5.86<br>本週處理：換素材 2、暫停 2、到達頁 1<br>最佳：IG Reels「嚼一顆短影音」ROAS 6.1<br>下週重點：聖誕禮盒到達頁、Reels 加碼<br><span class="lbl">可填官網實際營收校正・可印成 PDF</span></div>
        <div class="budget" id="budget"></div></div>
        <div style="margin-top:12px;text-align:right"><button class="btn sm white" id="fPdf">印成 PDF</button><button class="btn sm blue" id="fBoss">複製給老闆</button><button class="btn sm" id="fAgree">老闆同意 → 寄給代理商</button></div>`;
      drawBudget();
      $('#fPdf').onclick = () => Deck.toast('已產生一頁週報 PDF');
      $('#fBoss').onclick = () => {
        const txt = `下期預算建議（總額 NT$150,000）：` + Object.entries(budget).map(([k]) => `${k} NT$${fmt(amt(k))}`).join('、');
        try { navigator.clipboard && navigator.clipboard.writeText(txt); } catch (e) { /* 忽略 */ }
        Deck.toast('已複製給老闆：' + txt.slice(0, 26) + '…');
      };
      $('#fAgree').onclick = () => Deck.toast('老闆已同意，預算分配已寄給代理商！');
    }
  }
  const amt = k => { const s = Object.values(budget).reduce((a, b) => a + b, 0) || 1; return 150000 * budget[k] / s; };
  function drawBudget() {
    const el = $('#budget'); if (!el) return;
    el.innerHTML = '<div class="lbl" style="margin-bottom:6px">下期預算分配建議（依本期各渠道成效，可調整）</div>' +
      Object.keys(budget).map(k => `<div class="row"><span>${k}</span><input type="range" min="0" max="80" value="${budget[k]}" data-k="${k}" aria-label="${k}"><span class="num" data-a="${k}">NT$${fmt(amt(k))}</span></div>`).join('');
    $$('input', el).forEach(r => r.oninput = () => { budget[r.dataset.k] = +r.value; Object.keys(budget).forEach(k => { $(`[data-a="${k}"]`, el).textContent = 'NT$' + fmt(amt(k)); }); });
  }
  function findCard(name) {
    for (const [k] of KCOLS) { const i = kanban[k].findIndex(c => c[0] === name); if (i >= 0) return [k, i]; }
    return [null, -1];
  }
  function moveCard(name, to, flag) {
    const [from, i] = findCard(name);
    if (!from) return;
    const c = kanban[from].splice(i, 1)[0];
    c[2] = flag || null;
    kanban[to].unshift(c);
  }
  function drawKanban() {
    const k = $('#kanban'); if (!k) return;
    k.innerHTML = KCOLS.map(([id, t]) => `<div class="kcol" data-col="${id}"><h5>${t}<span>${kanban[id].length}</span></h5>` +
      kanban[id].map(c => `<div class="kcard${c[2] ? ' alert' : ''}" draggable="true" data-n="${c[0]}">${c[0]}<br><span class="lbl">${c[2] ? '⚠ ' + c[2] : c[1]}</span></div>`).join('') + '</div>').join('');
    $$('.kcard', k).forEach(c => {
      c.addEventListener('dragstart', e => { e.dataTransfer.setData('text/plain', c.dataset.n); c.classList.add('dragging'); });
      c.addEventListener('dragend', () => c.classList.remove('dragging'));
    });
    $$('.kcol', k).forEach(col => {
      col.addEventListener('dragover', e => { e.preventDefault(); col.classList.add('over'); });
      col.addEventListener('dragleave', () => col.classList.remove('over'));
      col.addEventListener('drop', e => {
        e.preventDefault(); col.classList.remove('over');
        const n = e.dataTransfer.getData('text/plain');
        moveCard(n, col.dataset.col); drawKanban();
        if (col.dataset.col === 'done') Deck.toast('完成！系統會在兩週內持續回頭檢查');
      });
    });
  }
  $$('#flowSteps .fstep').forEach(b => b.addEventListener('click', () => renderFlow(+b.dataset.f)));
  H.flow = {
    enter(el, st) {
      fresh();
      if (flowOpen !== null) { renderFlow(flowOpen); flowOpen = null; } else renderFlow(Math.min(st, 5));
    },
    step(el, n) { if (n !== flowIdx) renderFlow(n); }
  };
  window.__openFlow = i => { flowOpen = i; Deck.goId('flow', i); };

  /* ========== 13 排程發文 ========== */
  const PLAT = { fb: ['FB 粉專', 'var(--blue)'], ig: ['IG', 'var(--pink)'], th: ['Threads', '#fff'] };
  const POSTM = { fb: [1240, 86, 12], ig: [2310, 164, 23], th: [860, 57, 9] };
  const BASE = { fb: [6, 4820, 312, 41], ig: [5, 6130, 498, 66], th: [4, 2210, 140, 18] };
  let posted = false;
  function drawPhones() {
    const reel = $('[data-plat="reel"]').classList.contains('on');
    const txt = $('#postText').value.replace(/</g, '&lt;');
    $('#phones').innerHTML = Object.keys(PLAT).map(k => {
      const on = $(`[data-plat="${k}"]`).classList.contains('on');
      return `<div class="phone${on ? '' : ' off'}" data-ph="${k}"><div class="ph-h"><i style="background:${PLAT[k][1]}"></i>${PLAT[k][0]}・軟軟糖</div>
        <span class="badge tag white">${on ? '草稿' : '未選取'}</span>
        <div class="ph-body">${txt.slice(0, 64)}${txt.length > 64 ? '…' : ''}</div>
        <div class="ph-img">${reel ? '▶ 短影音 0:15' : '聖誕禮盒'}</div>
        <div class="ph-st"><span>觀看 <b data-m="0">0</b></span><span>讚 <b data-m="1">0</b></span><span>留言 <b data-m="2">0</b></span></div></div>`;
    }).join('');
  }
  function drawStats(add) {
    $('#postStats tbody').innerHTML = Object.keys(PLAT).map(k => {
      const b = BASE[k], a = add && add[k] ? POSTM[k] : [0, 0, 0];
      return `<tr><td>${PLAT[k][0]}</td><td class="num">${b[0] + (a[0] ? 1 : 0)}</td><td class="num">${fmt(b[1] + a[0])}</td><td class="num">${fmt(b[2] + a[1])}</td><td class="num">${fmt(b[3] + a[2])}</td></tr>`;
    }).join('');
  }
  $$('.plat').forEach(p => p.addEventListener('click', () => { p.classList.toggle('on'); drawPhones(); }));
  $('#postText').addEventListener('input', drawPhones);
  H.post = { enter() { fresh(); posted = false; $('#postGo').disabled = false; drawPhones(); drawStats(); } };
  $('#postGo').addEventListener('click', async () => {
    const g = fresh();
    $('#postGo').disabled = true;
    const on = Object.keys(PLAT).filter(k => $(`[data-plat="${k}"]`).classList.contains('on'));
    if (!on.length) { Deck.toast('至少選一個平台'); $('#postGo').disabled = false; return; }
    on.forEach(k => { const b = $(`[data-ph="${k}"] .badge`); b.className = 'badge tag yellow'; b.textContent = '已排程 12/05 20:00'; });
    Deck.toast(`已排程到 ${on.length} 個平台`);
    await wait(1400); if (!alive(g)) return;
    on.forEach(k => { const b = $(`[data-ph="${k}"] .badge`); b.className = 'badge tag blue'; b.textContent = '✓ 已發佈'; });
    await wait(500); if (!alive(g)) return;
    on.forEach(k => $$(`[data-ph="${k}"] [data-m]`).forEach(m => countUp(m, POSTM[k][+m.dataset.m], { dur: 1200 })));
    const add = {}; on.forEach(k => { add[k] = true; });
    await wait(1200); if (!alive(g)) return;
    drawStats(add);
    $$('#postStats tbody tr').forEach(r => r.classList.add('new'));
    Deck.toast('數據已自動回填到「社群數據」');
    $('#postGo').disabled = false;
  });

  /* ========== 14 活動抽獎 ========== */
  const CMTS = [
    { u: '小芸', t: '想吃！@阿哲 一起', tag: 1 }, { u: '阿哲', t: '想吃芒果小花 @小芸', tag: 1 },
    { u: 'Mia', t: '好可愛想吃 @Ken', tag: 1 }, { u: 'Ken', t: '+1 想吃 @Mia @Joy', tag: 2 },
    { u: 'Joy', t: '想吃想吃 @佩佩', tag: 1 }, { u: '佩佩', t: '我也想吃 @Joy', tag: 1 },
    { u: '大熊', t: '禮盒好美 @小魚', tag: 1 }, { u: '小魚', t: '想吃～ @大熊', tag: 1 },
    { u: 'Ruby', t: '想吃東方美人口味', tag: 0 }, { u: '阿哲', t: '再留一次 想吃 @阿明', tag: 1 },
    { u: '阿明', t: '想吃 @阿哲', tag: 1 }, { u: 'Vivi', t: '想吃 @Ruby', tag: 1 },
    { u: 'Leo', t: '想吃紅心芭樂 @Vivi', tag: 1 }, { u: '糖糖', t: '想吃 @Leo', tag: 1 },
    { u: 'Amber', t: '想吃 @糖糖', tag: 1 }, { u: 'Sam', t: '想吃 @Amber（12/11 留言）', tag: 1, late: true },
    { u: 'Nana', t: '想吃 @Sam', tag: 1 }
  ];
  let lotOK = [];
  function seeded(str) {
    let h = 1779033703 ^ str.length;
    for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; }
    let a = h >>> 0;
    return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  function lotReset() {
    $('#lotList').innerHTML = ''; $('#lotRes').innerHTML = '';
    $('#lotCount').textContent = '尚未讀取留言';
    $('#lotFilter').disabled = true; $('#lotDraw').disabled = true; $('#lotRedo').disabled = true; $('#lotLoad').disabled = false;
  }
  H.lottery = { enter() { fresh(); lotReset(); } };
  $('#lotUnique').addEventListener('click', e => e.currentTarget.classList.toggle('on'));
  $('#lotLoad').addEventListener('click', async () => {
    const g = fresh(); lotReset(); $('#lotLoad').disabled = true;
    for (const [i, c] of CMTS.entries()) {
      $('#lotList').insertAdjacentHTML('beforeend', `<div class="cmt" data-i="${i}"><span class="u">${c.u}</span><span class="x">${c.t}</span></div>`);
      $('#lotCount').textContent = `讀取中… ${i + 1} 則留言`;
      await wait(70); if (!alive(g)) return;
    }
    $('#lotCount').textContent = `共 ${CMTS.length} 則留言`;
    $('#lotFilter').disabled = false; $('#lotLoad').disabled = false;
  });
  $('#lotFilter').addEventListener('click', async () => {
    const g = fresh();
    const kw = $('#lotKw').value.trim(), min = parseInt($('#lotTag').value, 10) || 0, uniq = $('#lotUnique').classList.contains('on');
    const seen = new Set(); lotOK = [];
    for (const [i, c] of CMTS.entries()) {
      let bad = '';
      if (c.late) bad = '超過截止時間';
      else if (kw && !c.t.includes(kw)) bad = '沒有關鍵字';
      else if (c.tag < min) bad = '標記不足';
      else if (uniq && seen.has(c.u)) bad = '重複留言';
      if (!bad) { seen.add(c.u); lotOK.push(i); }
      const el = $(`.cmt[data-i="${i}"]`);
      el.classList.toggle('bad', !!bad);
      $('.why', el) && $('.why', el).remove();
      if (bad) el.insertAdjacentHTML('beforeend', `<span class="why">${bad}</span>`);
      await wait(60); if (!alive(g)) return;
    }
    $('#lotCount').innerHTML = `${CMTS.length} 則留言 → <span class="hl-c">${lotOK.length} 則符合資格</span>`;
    $('#lotDraw').disabled = lotOK.length < 1;
  });
  function drawResult(seed) {
    const r = seeded(seed + '|' + lotOK.join(','));
    const pool = lotOK.slice();
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    return pool.slice(0, 4);
  }
  async function runDraw(again) {
    const g = fresh();
    const seed = $('#lotSeed').value || 'seed';
    const pick = drawResult(seed);
    $$('.cmt').forEach(c => c.classList.remove('hit', 'win', 'alt'));
    $('#lotRes').innerHTML = '';
    for (let k = 0; k < 22; k++) {
      const i = k === 21 ? pick[0] : lotOK[Math.floor(Math.random() * lotOK.length)];
      $$('.cmt.hit').forEach(c => c.classList.remove('hit'));
      $(`.cmt[data-i="${i}"]`).classList.add('hit');
      await wait(40 + k * 6); if (!alive(g)) return;
    }
    $$('.cmt.hit').forEach(c => c.classList.remove('hit'));
    pick.forEach((i, k) => $(`.cmt[data-i="${i}"]`).classList.add(k < 2 ? 'win' : 'alt'));
    const nm = i => CMTS[i].u;
    $('#lotRes').innerHTML = `<div class="card-w" style="background:var(--coral)"><div class="lbl">正取</div>${nm(pick[0])}、${nm(pick[1])}</div>
      <div class="card-w" style="background:var(--pink)"><div class="lbl">備取</div>${nm(pick[2] ?? pick[0])}、${nm(pick[3] ?? pick[1])}</div>
      <div class="card-w"><div class="lbl">抽獎紀錄</div>種子 ${seed}・${lotOK.length} 人</div>`;
    $('#lotRedo').disabled = false;
    Deck.toast(again ? '同一個種子，結果完全一樣 → 任何人都能驗證' : '抽出 2 位正取、2 位備取！已存紀錄與公告文字');
  }
  $('#lotDraw').addEventListener('click', () => runDraw(false));
  $('#lotRedo').addEventListener('click', () => runDraw(true));

  /* ========== 15 LINE 回覆 ========== */
  const FAQ = [
    { k: '芒果小花', a: '芒果小花是台灣水果系列的人氣口味，用台灣芒果入味，每包 12 顆 NT$49，目前有現貨，下單後 2 個工作天出貨喔！', on: true },
    { k: '運費', a: '單筆滿 NT$499 免運，未滿酌收 NT$60。', on: true },
    { k: '聖誕禮盒', a: '聖誕禮盒 12/20 前下單可以指定到貨日，一盒 6 種口味各 2 包，送禮剛剛好！', on: true },
    { k: '出貨', a: '下單後 2 個工作天內出貨，出貨會再傳物流編號給你。', on: true }
  ];
  const INBOX = {
    todo: [{ n: '林小姐', note: '備註：常客，喜歡茶系列', m: '你好～想問一下' }, { n: '陳先生', note: '備註：公司採購，曾買 20 盒', m: '聖誕禮盒可以指定到貨日嗎？' }],
    done: [{ n: '王小姐', note: '備註：第一次購買', m: '運費怎麼算？' }],
    closed: [{ n: '張同學', note: '備註：已完成抽獎領獎', m: '已收到獎品，謝謝！' }]
  };
  let lineTab = 'todo', lineCur = INBOX.todo[0];
  function drawInbox() {
    $$('#lineTabs button').forEach(b => b.classList.toggle('on', b.dataset.s === lineTab));
    $('#lineList').innerHTML = INBOX[lineTab].map((m, i) => `<div class="m${m === lineCur ? ' cur' : ''}" data-i="${i}"><b>${m.n}<span class="lbl">${{ todo: '待處理', done: '已處理', closed: '已結案' }[lineTab]}</span></b><small>${m.m}</small></div>`).join('') || '<div class="lbl" style="padding:8px">（空）</div>';
    $$('#lineList .m').forEach(el => el.onclick = () => { lineCur = INBOX[lineTab][+el.dataset.i]; openChat(); drawInbox(); });
  }
  function drawFaq() {
    $('#lineFaq').innerHTML = '<div class="lbl">FAQ 關鍵字自動回覆</div>' + FAQ.map((f, i) => `<div class="r">「${f.k}」<span class="toggle${f.on ? ' on' : ''}" data-i="${i}"><span class="sw"></span></span></div>`).join('');
    $$('#lineFaq .toggle').forEach(t => t.onclick = () => { FAQ[+t.dataset.i].on = !FAQ[+t.dataset.i].on; drawFaq(); });
  }
  function openChat() {
    $('#lineWho').textContent = lineCur.n; $('#lineNote').textContent = lineCur.note;
    $('#lineMsgs').innerHTML = `<div class="msg">${lineCur.m}</div>`;
  }
  function addMsg(html, me) {
    const box = $('#lineMsgs');
    box.insertAdjacentHTML('beforeend', `<div class="msg${me ? ' me' : ''}">${html}</div>`);
    while (box.children.length > 6) box.firstElementChild.remove();
  }
  async function custSay(text) {
    if (!text.trim()) return;
    addMsg(text.replace(/</g, '&lt;'), false);
    $('#lineInput').value = '';
    await wait(650);
    const hit = FAQ.find(f => f.on && text.includes(f.k));
    if (hit) addMsg(`<span class="auto">⚡ 自動回覆・FAQ「${hit.k}」</span>${hit.a}`, true);
    else {
      addMsg(`<span class="auto">沒有符合的 FAQ → 已移到「待處理」</span>建議模板：<br><button class="btn sm white" data-tpl="退換貨">退換貨流程</button><button class="btn sm white" data-tpl="訂單">請提供訂單編號</button>`, true);
      if (!INBOX.todo.includes(lineCur)) { Object.keys(INBOX).forEach(k => { INBOX[k] = INBOX[k].filter(m => m !== lineCur); }); INBOX.todo.unshift(lineCur); }
      lineCur.m = text; lineTab = 'todo'; drawInbox();
    }
  }
  $('#lineMsgs').addEventListener('click', e => {
    const b = e.target.closest('[data-tpl]'); if (!b) return;
    const t = b.dataset.tpl === '退換貨'
      ? '不好意思造成困擾！收到商品 7 天內可申請退換貨，麻煩提供訂單編號與照片，我們會盡快處理。'
      : '可以麻煩提供訂單編號嗎？我們馬上幫你查詢 🙏';
    addMsg(`<span class="auto">客服 小安・使用模板</span>${t}`, true);
    lineCur.note = lineCur.note.includes('退換貨') ? lineCur.note : lineCur.note + '・處理中：退換貨';
    $('#lineNote').textContent = lineCur.note;
  });
  $('#lineChips').innerHTML = ['芒果小花還有貨嗎？', '運費怎麼算？', '聖誕禮盒可以指定到貨日嗎？', '我要退貨'].map(t => `<button>${t}</button>`).join('');
  $('#lineChips').addEventListener('click', e => { const b = e.target.closest('button'); if (b) custSay(b.textContent); });
  $('#lineSend').addEventListener('click', () => custSay($('#lineInput').value));
  $('#lineInput').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); custSay($('#lineInput').value); } });
  $$('#lineTabs button').forEach(b => b.addEventListener('click', () => { lineTab = b.dataset.s; drawInbox(); }));
  H.line = { enter() { lineTab = 'todo'; lineCur = INBOX.todo[0]; drawInbox(); drawFaq(); openChat(); } };

  /* ========== 16 卡片＋問卷 ========== */
  const TPL = {
    xmas: { tag: '聖誕賀卡', t: '聖誕快樂', s: '想事情時，嚼一顆。', c: 'var(--pink)', art: ['gummy', 'star', 'gummy'] },
    coupon: { tag: '優惠券', t: '冬日優惠券', s: '全館滿 NT$499 折 NT$50', c: 'var(--coral)', art: ['gift'], extra: '<div class="coupon">折扣碼 QQXMAS50</div>' },
    new: { tag: '新品上市', t: '新口味上市', s: '紅心芭樂軟糖・每包 NT$49', c: 'var(--blue)', art: ['gummy', 'gummy'] }
  };
  let cm = { tpl: 'xmas', t: TPL.xmas.t, s: TPL.xmas.s, c: TPL.xmas.c }, hist = [], fut = [];
  function cmRender() {
    const tp = TPL[cm.tpl];
    $$('#cmTpl button').forEach(b => b.classList.toggle('on', b.dataset.tpl === cm.tpl));
    $$('#cmColor button').forEach(b => b.classList.toggle('on', b.dataset.c === cm.c));
    $('#cmTitle').value = cm.t; $('#cmSub').value = cm.s;
    $('#cmPreview').style.setProperty('--pc', cm.c);
    $('#pvTag').textContent = tp.tag; $('#pvT').textContent = cm.t; $('#pvS').textContent = cm.s;
    $('#pvExtra').innerHTML = tp.extra || '';
    $('#pvArt').innerHTML = tp.art.map((a, i) => `<i class="pi" data-i="${a}"${a === 'gummy' && i ? ' data-swap="c:b,C:B"' : ''}></i>`).join('');
    hydrate($('#pvArt'));
    $('#cmUndo').disabled = !hist.length; $('#cmRedo').disabled = !fut.length;
  }
  function cmSet(patch) { hist.push(Object.assign({}, cm)); fut = []; Object.assign(cm, patch); cmRender(); }
  $$('#cmTpl button').forEach(b => b.addEventListener('click', () => { const t = TPL[b.dataset.tpl]; cmSet({ tpl: b.dataset.tpl, t: t.t, s: t.s, c: t.c }); }));
  $$('#cmColor button').forEach(b => b.addEventListener('click', () => cmSet({ c: b.dataset.c })));
  $('#cmTitle').addEventListener('change', e => cmSet({ t: e.target.value }));
  $('#cmSub').addEventListener('change', e => cmSet({ s: e.target.value }));
  $('#cmTitle').addEventListener('input', e => { $('#pvT').textContent = e.target.value; });
  $('#cmSub').addEventListener('input', e => { $('#pvS').textContent = e.target.value; });
  $('#cmUndo').addEventListener('click', () => { if (!hist.length) return; fut.push(Object.assign({}, cm)); cm = hist.pop(); cmRender(); });
  $('#cmRedo').addEventListener('click', () => { if (!fut.length) return; hist.push(Object.assign({}, cm)); cm = fut.pop(); cmRender(); });
  $('#cmReset').addEventListener('click', () => { const t = TPL[cm.tpl]; cmSet({ t: t.t, s: t.s, c: t.c }); Deck.toast('已回到模板預設'); });
  $('#cmPost').addEventListener('click', () => {
    $('#postText').value = `${cm.t}｜${cm.s}\n#軟軟糖 #想事情時嚼一顆`;
    Deck.toast('已建立貼文草稿，前往排程發文');
    setTimeout(() => Deck.goId('post'), 700);
  });
  $('#cmBack').addEventListener('click', () => {
    window.__cardAttached = cm.t;
    Deck.toast('圖卡已帶回廣告交付單');
    setTimeout(() => window.__openFlow(3), 700);
  });
  function cardTab(t) {
    $$('#cardTabs button').forEach(b => b.classList.toggle('on', b.dataset.t === t));
    $('#tabMaker').style.display = t === 'maker' ? '' : 'none';
    $('#tabForm').style.display = t === 'form' ? '' : 'none';
  }
  $$('#cardTabs button').forEach(b => b.addEventListener('click', () => cardTab(b.dataset.t)));
  window.addEventListener('deck:tab', e => { if (e.detail === 'form') setTimeout(() => cardTab('form'), 260); });
  cmRender();

  const FLAV = ['芒果小花', '紅心芭樂', '荔枝玫瑰', '東方美人', '高山烏龍', '蜜香紅茶'];
  const RESP = [[0, '剛好', '會'], [3, '剛好', '會'], [0, '太甜', '不一定'], [4, '剛好', '會'], [1, '不夠甜', '會'], [0, '剛好', '會'], [5, '剛好', '不一定'], [3, '剛好', '會'], [2, '太甜', '不會'], [0, '剛好', '會']];
  let fmN = 0;
  const fmCount = () => FLAV.map((_, i) => RESP.slice(0, fmN).filter(r => r[0] === i).length);
  function fmBars() {
    const c = fmCount(), mx = Math.max(1, ...c);
    $('#fmBars').innerHTML = FLAV.map((f, i) => `<div class="b${c[i] === mx && fmN ? ' top' : ''}" style="grid-template-columns:90px 1fr 30px"><span>${f}</span><div class="track"><div class="fill" style="width:${c[i] / mx * 100}%"></div></div><span class="num">${c[i]}</span></div>`).join('');
  }
  H.card = {
    enter() {
      fmN = 0; $('#fmRows').innerHTML = '<tr><td colspan="4" class="lbl">尚無回覆</td></tr>'; $('#fmResp').disabled = true;
      $('#gform').innerHTML = '<div class="gh"><b>（尚未建立）</b><span class="lbl">按上方按鈕建立 Google 表單</span></div>';
      fmBars();
    }
  };
  $('#fmCreate').addEventListener('click', async () => {
    const g = fresh();
    const qs = [['最喜歡哪個口味？', FLAV], ['甜度覺得如何？', ['太甜', '剛好', '不夠甜']], ['會想回購嗎？', ['會', '不一定', '不會']], ['想對軟軟糖說的話', ['（簡答）']]];
    $('#gform').innerHTML = '<div class="gh"><b>軟軟糖 試吃回饋表單</b><span class="lbl">✓ 已建立 Google 表單・回覆自動存進試算表</span></div>';
    for (const [q, o] of qs) {
      $('#gform').insertAdjacentHTML('beforeend', `<div class="q" style="animation:rowIn .3s steps(3,end)">${q}<div class="opts">${o.map(x => `<span>${x}</span>`).join('')}</div></div>`);
      await wait(220); if (!alive(g)) return;
    }
    $('#fmResp').disabled = false;
  });
  $('#fmResp').addEventListener('click', async () => {
    const g = fresh();
    if (fmN === 0) $('#fmRows').innerHTML = '';
    for (let k = 0; k < 5; k++) {
      if (fmN >= RESP.length) { fmN = 0; $('#fmRows').innerHTML = ''; }
      const r = RESP[fmN++];
      const tr = `<tr class="new"><td>12/02 ${String(14 + Math.floor(fmN / 3)).padStart(2, '0')}:${String(fmN * 7 % 60).padStart(2, '0')}</td><td>${FLAV[r[0]]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`;
      $('#fmRows').insertAdjacentHTML('beforeend', tr);
      while ($('#fmRows').children.length > 8) $('#fmRows').firstElementChild.remove();
      fmBars();
      await wait(320); if (!alive(g)) return;
    }
    Deck.toast('回覆已自動寫進試算表，直接回饋給產品開發');
  });

  /* ========== 17 市場情報＋連線 ========== */
  const NEWS = [
    { t: '冬季送禮：「小份量、可分享」的禮盒詢問度上升', idea: '交換禮物 NT$300 內提案', post: '交換禮物預算 NT$300？軟軟糖聖誕禮盒，6 種台灣味一次送。#交換禮物 #軟軟糖' },
    { t: '手搖飲紛紛推出台灣茶香冬季限定', idea: '台灣茶系列 × 冬天熱茶配軟糖', post: '冬天泡一杯熱茶，配一顆高山烏龍軟糖，剛剛好。#台灣茶 #軟軟糖' },
    { t: '12/22 冬至、12/25 聖誕節檔期倒數', idea: '冬至湯圓 vs 軟糖 留言投票', post: '冬至吃湯圓，還是嚼軟糖？留言投票，抽 3 位送聖誕禮盒！#軟軟糖' },
    { t: '年輕族群熱烈討論「解壓零食」', idea: '想事情時，嚼一顆：開會解壓', post: '開會開到腦袋打結？想事情時，嚼一顆。#解壓零食 #軟軟糖' }
  ];
  $('#newsList').innerHTML = NEWS.map((n, i) => `<div class="n"><b>${n.t}</b><div class="idea"><span>可發文題材：${n.idea}</span><button class="btn sm" data-news="${i}">轉成貼文</button></div></div>`).join('');
  $('#newsList').addEventListener('click', e => {
    const b = e.target.closest('[data-news]'); if (!b) return;
    $('#postText').value = NEWS[+b.dataset.news].post;
    Deck.toast('題材已轉成貼文草稿 → 排程發文');
    setTimeout(() => Deck.goId('post'), 700);
  });
  const CONNS = [['FB 粉絲專頁', 'ok'], ['Instagram', 'ok'], ['Threads', 'ok'], ['LINE 官方帳號', 'ok'], ['Google 試算表', 'ok'], ['Gmail 寄信', 'ok'], ['Google 表單', 'ok'], ['Meta 廣告帳號', 'warn'], ['Google Ads', 'warn']];
  function drawConns(state) {
    $('#connList').innerHTML = CONNS.map(([n, s], i) => {
      const st = state && state[i] === 'chk' ? 'chk' : s;
      return `<div class="conn"><span class="led ${st === 'ok' ? '' : st}"></span>${n}<span class="st">${st === 'chk' ? '檢查中…' : st === 'ok' ? '已連線' : '串接中（目前為模擬資料）'}</span></div>`;
    }).join('');
  }
  drawConns();
  $('#connCheck').addEventListener('click', async () => {
    const g = fresh();
    const st = CONNS.map(() => 'chk'); drawConns(st);
    for (let i = 0; i < CONNS.length; i++) { await wait(180); if (!alive(g)) return; st[i] = null; drawConns(st); }
    Deck.toast('7 個已連線、2 個串接中');
  });

  /* ========== 18 一週情境 ========== */
  const WEEK = [
    { d: '週一 9:00', t: '收到 Email 提醒', p: 'LINE「聖誕禮盒 LAP」單日花費暴增到平常的 2 倍多；LINE「紅心芭樂新口味」近 7 天 ROAS 不到 1。', face: 'shock', pose: 'idle', mods: ['異常提醒', '每日 Email'], go: ['flow', 1] },
    { d: '週一', t: '看懂並決定', p: '打開廣告分析，一句話報告說明整體狀況；素材判斷把 IG「交換禮物貼文」判成「換素材」，可能原因是主視覺沒抓住人，驗證方式也一併列出。', face: 'determined', pose: 'point', mods: ['廣告分析', '素材判斷'], go: ['ads'] },
    { d: '週二', t: '做新圖卡', p: '到卡片製作，用品牌色和聖誕模板做出新的主視覺，一鍵帶回交付單。', face: 'happy', pose: 'wave', mods: ['卡片製作'], go: ['card'] },
    { d: '週二', t: '交付代理商', p: '在交付單按「AI 寫 3 版」選一版文案；UTM 自動帶入；一鍵用 Gmail 寄給代理商，這支廣告自動移到看板「處理中」。', face: 'smile', pose: 'idle', mods: ['交付單', 'UTM'], go: ['flow', 3] },
    { d: '週三', t: '排程發文＋開抽獎', p: '把聖誕禮盒貼文一次排到 FB、IG、Threads；同時開一場留言抽獎，條件設好一鍵完成。', face: 'happy', pose: 'hero', mods: ['排程發文', '活動抽獎'], go: ['post'] },
    { d: '週三', t: '新素材上線', p: '代理商換上新素材後，工作台偵測到同活動出現新廣告，提醒開始「觀察成效」。', face: 'smile', pose: 'idle', mods: ['處理看板', '上線偵測'], go: ['flow', 4] },
    { d: '週四', t: '比較成效＋回 LINE', p: '用「自訂日期」和上線前同樣長度的區間比，確認點擊率回升；LINE 常見問題自動回覆，只處理真正需要真人的訊息。', face: 'happy', pose: 'idle', mods: ['比較基準', 'LINE 回覆'], go: ['line'] },
    { d: '週五', t: '回報老闆', p: '一頁週報印成 PDF；預算分配建議下期各渠道金額，「複製給老闆」；老闆同意後一鍵寄給代理商。', face: 'happy', pose: 'wave', mods: ['一頁週報', '預算分配'], go: ['flow', 5] },
    { d: '兩週後', t: '自動回頭檢查', p: '已經「完成」的廣告如果又變差，會標上「又出問題」回到待處理，隔天早上也會寄信通知。', face: 'wink', pose: 'hero', mods: ['處理看板', '每日 Email'], go: ['flow', 4] }
  ];
  let weekIdx = 0;
  $('#questList').innerHTML = WEEK.map((w, i) => `<button class="qi" data-w="${i}"><span class="d">${w.d}</span>${w.t}</button>`).join('');
  function drawWeek(i) {
    weekIdx = i;
    $$('#questList .qi').forEach((b, k) => { b.classList.toggle('on', k === i); b.classList.toggle('done', k < i); });
    const w = WEEK[i];
    $('#questDetail').innerHTML = `<div class="kicker">${w.d}</div><h3>${w.t}</h3><p>${w.p}</p>
      <div class="mods">${w.mods.map(m => `<span class="tag coral">${m}</span>`).join('')}</div>
      <div style="margin-top:22px"><button class="btn" id="weekGo">前往功能 →</button></div>
      ${sprite('an', w.pose, w.face)}`;
    hydrate($('#questDetail'));
    $('#weekGo').onclick = () => { if (w.go[0] === 'flow') window.__openFlow(w.go[1]); else Deck.goId(w.go[0]); };
  }
  $('#questList').addEventListener('click', e => { const b = e.target.closest('[data-w]'); if (b) drawWeek(+b.dataset.w); });
  H.week = { enter(el, st) { drawWeek(Math.min(st, 8)); }, step(el, n) { if (n !== weekIdx) drawWeek(Math.min(n, 8)); } };

  /* ========== 19 導入前後 ========== */
  const BA = [
    ['看報表', '手動整理好幾個分頁', '代理商表格自動同步，一句話報告說明整體狀況'],
    ['發現問題', '等到週會才看到', '異常提醒＋每天 9 點 Email，只寄新問題'],
    ['決定做什麼', '靠經驗猜', '每支廣告都有判斷，附可能原因與驗證方式'],
    ['交代代理商', 'LINE、Email 零散交代', '一張交付單：AI 文案、素材、UTM、上線日'],
    ['確認效果', '沒人追', '處理看板追到完成，變差自動回到待處理'],
    ['社群日常', '三個平台分別發、留言手動對', '一次排程三平台、抽獎一鍵完成、LINE 自動回'],
    ['廣告對官網', 'UTM 各自命名', '每支廣告自動產生 UTM，存在共用試算表'],
    ['回報老闆', '每週重做一份', '一頁週報＋下期預算建議，一鍵複製']
  ];
  $('#baHelpers').innerHTML = HEROES.map(hh => sprite(hh.id, 'wave', 'happy', '', 'data-nocape="1"')).join('');
  function setBA(after) {
    $$('#baSwitch button').forEach(b => b.classList.toggle('on', (b.dataset.ba === 'after') === after));
    $('#baScene').classList.toggle('after', after);
    PX.drawSprite($('#anBA'), after ? { face: 'happy', pose: 'hold' } : { face: 'stress', pose: 'busy' });
    $('#anBA').classList.toggle('shake', !after);
    const t = $('#baTable');
    t.className = 'ba-table ' + (after ? 'after' : 'before');
    t.innerHTML = BA.map(r => `<tr><td>${r[0]}</td><td class="val">${after ? '✓ ' + r[2] : '✗ ' + r[1]}</td></tr>`).join('');
  }
  $$('#baSwitch button').forEach(b => b.addEventListener('click', () => setBA(b.dataset.ba === 'after')));
  H.after = { step(el, n) { setBA(n >= 1); } };

  /* ========== 20 客群 ========== */
  $$('.pcard').forEach(c => c.addEventListener('click', () => { $$('.pcard').forEach(x => x.classList.toggle('sel', x === c)); }));

  /* ========== 21 試用路線 ========== */
  H.trial = { step(el, n) { $('#roadWalker').style.left = [205, 615, 1025, 1395][Math.min(n, 3)] + 'px'; } };

  /* ========== 23 結尾 ========== */
  $('#lineup').innerHTML = [
    sprite('ada', 'hero', 'happy'), sprite('moli', 'wave', 'happy'), sprite('qing', 'wave', 'smile'),
    sprite('an', 'hold', 'happy', 'an'),
    sprite('lele', 'hero', 'happy'), sprite('shaka', 'wave', 'wink'), sprite('wei', 'hero', 'happy')
  ].join('');
})();
