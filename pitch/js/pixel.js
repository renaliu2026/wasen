/* =========================================================
   pixel.js — 像素角色 / 圖示產生器
   所有角色都是程式即時畫出來的（32×40 邏輯像素），自動描邊。
   ========================================================= */
(function () {
  'use strict';

  // 調色盤：以珊瑚橘、櫻花粉、寶寶藍為主軸
  const P = {
    k: '#3A2B45', // 墨色（描邊／文字）
    K: '#6B5A78', // 淡墨
    w: '#FFFFFF',
    n: '#FFF8F3', // 奶油白
    c: '#FF8A73', // 珊瑚橘
    C: '#E2654F', // 深珊瑚
    p: '#F7C8D9', // 櫻花粉
    P: '#E59DBA', // 深櫻花
    b: '#BBDCF5', // 寶寶藍
    B: '#86BCE6', // 深寶寶藍
    s: '#FFE3D3', // 膚色
    S: '#F5C2AE', // 膚色陰影
    y: '#FFE59A', // 點綴黃（星星）
    g: '#D9D0DE'  // 灰
  };

  /* ---------- 基本工具 ---------- */
  function grid(w, h) { return Array.from({ length: h }, () => Array(w).fill(null)); }
  function rect(g, x, y, w, h, c) {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) {
      if (j >= 0 && j < g.length && i >= 0 && i < g[0].length) g[j][i] = c;
    }
  }
  function dot(g, x, y, c) { rect(g, x, y, 1, 1, c); }
  function outline(g, c) {
    const H = g.length, W = g[0].length;
    const out = g.map(r => r.slice());
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (g[y][x]) continue;
      const n = (yy, xx) => yy >= 0 && yy < H && xx >= 0 && xx < W && g[yy][xx];
      if (n(y - 1, x) || n(y + 1, x) || n(y, x - 1) || n(y, x + 1)) out[y][x] = c;
    }
    return out;
  }
  function toCanvas(g, canvas) {
    const H = g.length, W = g[0].length;
    const cv = canvas || document.createElement('canvas');
    cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, W, H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const c = g[y][x];
      if (!c) continue;
      ctx.fillStyle = P[c] || c;
      ctx.fillRect(x, y, 1, 1);
    }
    return cv;
  }

  /* ---------- 角色 ---------- */
  const CHARS = {
    // 主角：小安（軟糖網拍店店員）
    an:   { name: '小安', hair: 'short', hc: '#5B3A3A', hs: '#3F2828', outfit: 'w', outfitD: 'g', apron: true, pants: 'B' },
    // 六位專家
    ada:  { name: '艾黛', hair: 'bob', hc: '#4A3650', hs: '#33243A', outfit: 'b', outfitD: 'B', cape: 'c', capeD: 'C', glasses: true, skirt: true, emblem: 'c' },
    moli: { name: '茉莉', hair: 'ponytail', hc: '#8A5A44', hs: '#6B4433', outfit: 'c', outfitD: 'C', cape: 'b', capeD: 'B', skirt: true, emblem: 'b' },
    qing: { name: '小晴', hair: 'long', hc: '#5B3A3A', hs: '#3F2828', outfit: 'p', outfitD: 'P', cape: 'c', capeD: 'C', headset: true, skirt: true, emblem: 'c' },
    lele: { name: '樂樂', hair: 'buns', hc: 'c', hs: 'C', outfit: 'b', outfitD: 'B', cape: 'p', capeD: 'P', skirt: true, emblem: 'p' },
    shaka:{ name: '夏卡', hair: 'wavy', hc: 'B', hs: '#5E9BCB', outfit: 'p', outfitD: 'P', cape: 'b', capeD: 'B', beret: 'c', skirt: true, emblem: 'b' },
    wei:  { name: '薇薇', hair: 'braid', hc: '#4A3650', hs: '#33243A', outfit: 'c', outfitD: 'C', cape: 'p', capeD: 'P', star: true, skirt: true, emblem: 'p' }
  };

  function sprite(spec, opt) {
    opt = opt || {};
    const g = grid(32, 40);
    const pose = opt.pose || 'idle';
    const face = opt.face || 'smile';
    const hc = spec.hc, hs = spec.hs;
    const O = spec.outfit, OD = spec.outfitD;

    // 1. 披風（在最後面）
    if (spec.cape && !opt.noCape) {
      for (let y = 18; y <= 35; y++) {
        const half = Math.round(6 + (y - 18) / 17 * 5);
        rect(g, 16 - half, y, half * 2, 1, spec.cape);
        dot(g, 16 - half, y, spec.capeD);
        dot(g, 16 + half - 1, y, spec.capeD);
      }
    }
    // 2. 後髮
    if (spec.hair === 'long' || spec.hair === 'wavy') {
      rect(g, 8, 6, 16, 18, hc);
      rect(g, 9, 24, 4, 1, hc); rect(g, 19, 24, 4, 1, hc);
      if (spec.hair === 'wavy') {
        for (let y = 9; y < 24; y += 3) { dot(g, 7, y, hc); dot(g, 24, y + 1, hc); }
        dot(g, 11, 25, hc); dot(g, 20, 25, hc);
      }
      rect(g, 8, 20, 2, 4, hs); rect(g, 22, 20, 2, 4, hs);
    }
    if (spec.hair === 'ponytail') {
      rect(g, 21, 5, 4, 4, hc); rect(g, 23, 8, 3, 9, hc); rect(g, 24, 17, 2, 3, hc);
      rect(g, 25, 9, 1, 8, hs); dot(g, 22, 6, 'c'); dot(g, 23, 6, 'c');
    }
    if (spec.hair === 'buns') {
      rect(g, 7, 1, 5, 5, hc); rect(g, 20, 1, 5, 5, hc);
      dot(g, 7, 1, null); dot(g, 24, 1, null); dot(g, 8, 2, 'w'); dot(g, 21, 2, 'w');
      rect(g, 10, 5, 2, 1, 'p'); rect(g, 20, 5, 2, 1, 'p');
    }

    // 3. 下半身
    if (spec.skirt) {
      rect(g, 11, 28, 10, 1, OD); rect(g, 10, 29, 12, 2, OD);
      dot(g, 12, 29, O); dot(g, 15, 29, O); dot(g, 18, 29, O);
      rect(g, 12, 31, 2, 3, 's'); rect(g, 18, 31, 2, 3, 's');
      rect(g, 11, 34, 3, 3, spec.cape || OD); rect(g, 18, 34, 3, 3, spec.cape || OD);
      dot(g, 13, 34, spec.capeD || 'k'); dot(g, 20, 34, spec.capeD || 'k');
    } else {
      rect(g, 11, 28, 10, 6, spec.pants || 'B');
      rect(g, 15, 31, 2, 3, null);
      rect(g, 11, 34, 4, 2, 'K'); rect(g, 17, 34, 4, 2, 'K');
    }

    // 4. 身體
    rect(g, 11, 18, 10, 10, O);
    rect(g, 20, 18, 1, 10, OD); rect(g, 11, 27, 10, 1, OD);
    dot(g, 13, 18, 'w'); dot(g, 18, 18, 'w');
    if (spec.apron) {
      dot(g, 12, 18, 'c'); dot(g, 12, 19, 'c'); dot(g, 19, 18, 'c'); dot(g, 19, 19, 'c');
      rect(g, 12, 20, 8, 9, 'c'); rect(g, 14, 24, 4, 2, 'C'); rect(g, 19, 20, 1, 9, 'C');
      dot(g, 15, 21, 'w'); dot(g, 16, 21, 'w');
    }
    if (spec.emblem) {
      rect(g, 14, 20, 4, 3, 'w'); rect(g, 15, 21, 2, 1, spec.emblem);
      rect(g, 11, 25, 10, 1, spec.capeD || 'K');
    }

    // 5. 手臂（依姿勢）
    const sleeve = O, hand = 's';
    const leftIdle = () => { rect(g, 9, 18, 2, 7, sleeve); rect(g, 9, 25, 2, 2, hand); };
    const rightIdle = () => { rect(g, 21, 18, 2, 7, sleeve); rect(g, 21, 25, 2, 2, hand); };
    if (pose === 'idle') { leftIdle(); rightIdle(); }
    else if (pose === 'wave') {
      leftIdle();
      rect(g, 21, 18, 2, 2, sleeve); rect(g, 22, 12, 2, 7, sleeve); rect(g, 22, 9, 3, 3, hand);
    } else if (pose === 'hero') {
      rect(g, 21, 18, 2, 2, sleeve); rect(g, 22, 9, 2, 10, sleeve); rect(g, 21, 6, 4, 3, hand);
      rect(g, 9, 18, 2, 3, sleeve); rect(g, 8, 21, 2, 3, sleeve); rect(g, 10, 23, 2, 2, hand);
    } else if (pose === 'busy') {
      rect(g, 9, 18, 2, 1, sleeve); rect(g, 8, 11, 2, 8, sleeve); rect(g, 7, 8, 3, 3, hand);
      rect(g, 21, 18, 2, 1, sleeve); rect(g, 22, 11, 2, 8, sleeve); rect(g, 22, 8, 3, 3, hand);
    } else if (pose === 'hold') {
      rect(g, 9, 18, 2, 6, sleeve); rect(g, 21, 18, 2, 6, sleeve);
      rect(g, 10, 22, 12, 7, 'p'); rect(g, 15, 22, 2, 7, 'P'); rect(g, 10, 22, 12, 1, 'P');
      rect(g, 9, 24, 2, 2, hand); rect(g, 21, 24, 2, 2, hand);
    } else if (pose === 'point') {
      leftIdle();
      rect(g, 21, 18, 2, 2, sleeve); rect(g, 23, 17, 4, 2, sleeve); rect(g, 27, 16, 3, 2, hand);
    }

    // 6. 脖子與頭
    rect(g, 14, 17, 4, 1, 'S');
    rect(g, 10, 5, 12, 12, 's');
    dot(g, 10, 5, null); dot(g, 21, 5, null); dot(g, 10, 16, null); dot(g, 21, 16, null);
    rect(g, 11, 16, 10, 1, 'S');

    // 7. 前髮
    if (spec.hair === 'short') {
      rect(g, 10, 3, 12, 1, hc); rect(g, 9, 4, 14, 4, hc);
      rect(g, 10, 8, 12, 1, hc); dot(g, 14, 8, 's'); dot(g, 17, 8, 's');
      rect(g, 9, 8, 1, 4, hc); rect(g, 22, 8, 1, 4, hc); dot(g, 10, 9, hc); dot(g, 21, 9, hc);
      rect(g, 12, 4, 3, 1, hs); dot(g, 18, 3, hc); dot(g, 19, 2, hc);
    } else {
      rect(g, 10, 3, 12, 1, hc); rect(g, 9, 4, 14, 4, hc);
      rect(g, 10, 8, 12, 1, hc); dot(g, 14, 8, 's'); dot(g, 17, 8, 's');
      rect(g, 10, 9, 2, 1, hc); rect(g, 15, 9, 2, 1, hc); rect(g, 20, 9, 2, 1, hc);
      rect(g, 12, 4, 4, 1, hs);
      const sideEnd = spec.hair === 'bob' ? 16 : 13;
      const sx = spec.hair === 'bob' ? 8 : 9;
      rect(g, sx, 8, 10 - sx + 1, sideEnd - 8 + 1, hc);
      rect(g, 21, 8, 23 - 21 + (spec.hair === 'bob' ? 1 : 0), sideEnd - 8 + 1, hc);
      if (spec.hair === 'bob') { rect(g, 8, 15, 3, 2, hs); rect(g, 21, 15, 3, 2, hs); }
      if (spec.hair === 'braid') {
        for (let y = 13; y < 27; y++) { rect(g, 21, y, 3, 1, (y % 2) ? hc : hs); }
        rect(g, 21, 27, 3, 1, 'c'); rect(g, 22, 28, 1, 1, hc);
      }
    }
    if (spec.beret) {
      rect(g, 8, 2, 15, 3, spec.beret); rect(g, 10, 1, 11, 1, spec.beret);
      dot(g, 16, 0, spec.beret); rect(g, 8, 4, 15, 1, 'C');
    }
    if (spec.star) { rect(g, 19, 5, 3, 1, 'y'); rect(g, 20, 4, 1, 3, 'y'); }

    // 8. 表情
    const eye = 'k';
    if (face === 'smile' || face === 'talk') {
      rect(g, 13, 11, 1, 2, eye); rect(g, 18, 11, 1, 2, eye);
      if (face === 'talk') rect(g, 15, 14, 2, 2, 'C'); else rect(g, 15, 14, 2, 1, 'C');
    } else if (face === 'happy') {
      dot(g, 12, 12, eye); dot(g, 13, 11, eye); dot(g, 14, 12, eye);
      dot(g, 17, 12, eye); dot(g, 18, 11, eye); dot(g, 19, 12, eye);
      rect(g, 14, 14, 4, 1, 'C'); rect(g, 15, 15, 2, 1, 'C');
    } else if (face === 'stress') {
      dot(g, 12, 11, eye); dot(g, 13, 12, eye); dot(g, 12, 13, eye);
      dot(g, 19, 11, eye); dot(g, 18, 12, eye); dot(g, 19, 13, eye);
      dot(g, 14, 15, 'C'); dot(g, 15, 14, 'C'); dot(g, 16, 15, 'C'); dot(g, 17, 14, 'C');
      rect(g, 22, 9, 1, 2, 'B'); dot(g, 23, 10, 'B');
    } else if (face === 'dizzy') {
      dot(g, 12, 11, eye); dot(g, 14, 11, eye); dot(g, 13, 12, eye); dot(g, 12, 13, eye); dot(g, 14, 13, eye);
      dot(g, 17, 11, eye); dot(g, 19, 11, eye); dot(g, 18, 12, eye); dot(g, 17, 13, eye); dot(g, 19, 13, eye);
      rect(g, 15, 14, 2, 2, 'k');
      rect(g, 22, 9, 1, 2, 'B'); dot(g, 23, 10, 'B');
    } else if (face === 'determined') {
      dot(g, 12, 9, 'k'); dot(g, 13, 10, 'k'); dot(g, 19, 9, 'k'); dot(g, 18, 10, 'k');
      rect(g, 13, 11, 1, 2, eye); rect(g, 18, 11, 1, 2, eye);
      rect(g, 14, 14, 4, 1, 'C');
    } else if (face === 'wink') {
      rect(g, 13, 11, 1, 2, eye);
      dot(g, 17, 12, eye); dot(g, 18, 11, eye); dot(g, 19, 12, eye);
      rect(g, 15, 14, 2, 1, 'C');
    } else if (face === 'shock') {
      rect(g, 12, 10, 2, 3, eye); rect(g, 18, 10, 2, 3, eye); dot(g, 12, 10, 'w'); dot(g, 18, 10, 'w');
      rect(g, 15, 14, 2, 2, 'k');
    }
    if (face !== 'dizzy') { dot(g, 12, 14, '#FF9C8A'); dot(g, 19, 14, '#FF9C8A'); }

    // 9. 配件
    if (spec.glasses) {
      rect(g, 11, 10, 4, 4, 'k'); rect(g, 12, 11, 2, 2, 'b');
      rect(g, 17, 10, 4, 4, 'k'); rect(g, 18, 11, 2, 2, 'b');
      rect(g, 15, 11, 2, 1, 'k');
      if (face === 'smile' || face === 'talk' || face === 'determined') { dot(g, 13, 11, 'k'); dot(g, 13, 12, 'k'); dot(g, 18, 11, 'k'); dot(g, 18, 12, 'k'); }
      else if (face === 'happy' || face === 'wink') { dot(g, 12, 12, 'k'); dot(g, 13, 11, 'k'); dot(g, 18, 11, 'k'); dot(g, 19, 12, 'k'); }
    }
    if (spec.headset) {
      rect(g, 9, 2, 14, 1, 'K');
      rect(g, 7, 9, 2, 4, 'c'); rect(g, 23, 9, 2, 4, 'c');
      dot(g, 9, 13, 'K'); dot(g, 10, 14, 'K'); dot(g, 11, 15, 'K'); rect(g, 12, 15, 2, 1, 'C');
    }
    return toCanvas(outline(g, 'k'));
  }

  /* ---------- 圖示（字串地圖） ---------- */
  const ICONS = {
    home: [
      '.....kk.....', '....kcck....', '...kcccck...', '..kcccccck..', '.kcccccccck.', 'kkkkkkkkkkkk',
      '.kwwwwwwwwk.', '.kwbbwwkkwk.', '.kwbbwwkkwk.', '.kwwwwwkkwk.', '.kkkkkkkkkk.'
    ],
    chart: [
      '............', '.k..........', '.k.......cc.', '.k.......cc.', '.k....bb.cc.', '.k....bb.cc.',
      '.k.pp.bb.cc.', '.k.pp.bb.cc.', '.k.pp.bb.cc.', '.kkkkkkkkkk.', '............'
    ],
    cart: [
      'kk..........', '.k..........', '.kkkkkkkkkkk', '.kkccccccccc', '..kccccccck.', '..kccccccck.',
      '...kkkkkkkk.', '...k........', '...kkkkkkkk.', '...kk...kk..', '...kk...kk..'
    ],
    chat: [
      '..kkkkkkkk..', '.kbbbbbbbbk.', 'kbbbbbbbbbbk', 'kbbwbbwbbwbk', 'kbbbbbbbbbbk', '.kbbbbbbbbk.',
      '..kkkkbkkk..', '.....kbk....', '....kbk.....', '....kk......'
    ],
    line: [
      '..kkkkkkkk..', '.kccccccccck', 'kcccccccccck', 'kcwcwcwwcwck', 'kcwcwcwccwck', 'kcwcwcwwcwck',
      'kcwwcwcwcwck', 'kcccccccccck', '.kcccccccck.', '..kkkcckkk..', '....kck.....', '....kk......'
    ],
    gift: [
      '..kk....kk..', '.kcck..kcck.', '..kcckkcck..', 'kkkkkkkkkkkk', 'kpppppcppppk', 'kkkkkkkkkkkk',
      '.kppppcpppk.', '.kppppcpppk.', '.kppppcpppk.', '.kppppcpppk.', '.kkkkkkkkkk.'
    ],
    card: [
      'kkkkkkkkkkkk', 'kwwwwwwwwwwk', 'kwbbbbbbbbwk', 'kwbbbbbbybwk', 'kwbbpbbbbbwk', 'kwbpppbbbbwk',
      'kwpppppbbbwk', 'kwwwwwwwwwwk', 'kwkkkkwwwwwk', 'kwwwwwwwwwwk', 'kkkkkkkkkkkk'
    ],
    form: [
      '....kkkk....', '.kkkcwwckkk.', '.kwkkkkkkwk.', '.kwwwwwwwwk.', '.kwckkkkwwk.', '.kwwwwwwwwk.',
      '.kwckkkkwwk.', '.kwwwwwwwwk.', '.kwckkkkwwk.', '.kwwwwwwwwk.', '.kkkkkkkkkk.'
    ],
    search: [
      '...kkkk.....', '..kbbbbk....', '.kbwbbbbk...', '.kbwbbbbk...', '.kbbbbbbk...', '..kbbbbk....',
      '...kkkkkk...', '.......kck..', '........kck.', '.........kk.'
    ],
    gear: [
      '....kkkk....', '.kk.kbbk.kk.', '.kbkkbbkkbk.', '..kbbbbbbk..', 'kkkbbkkbbkkk', 'kbbbk..kbbbk',
      'kbbbk..kbbbk', 'kkkbbkkbbkkk', '..kbbbbbbk..', '.kbkkbbkkbk.', '.kk.kbbk.kk.', '....kkkk....'
    ],
    heart: [
      '............', '.kkk...kkk..', 'kcwck.kcccck', 'kwccckccccck', 'kccccccccck.', '.kccccccck..',
      '..kccccck...', '...kccck....', '....kck.....', '.....k......'
    ],
    mail: [
      'kkkkkkkkkkkk', 'kpkwwwwwwkpk', 'kwwkwwwwkwwk', 'kwwwkwwkwwwk', 'kwwwwkkwwwwk', 'kwwwwwwwwwwk',
      'kwwwwwwwwwwk', 'kkkkkkkkkkkk'
    ],
    box: [
      '............', '.kkkkkkkkkk.', 'kppppcpppppk', 'kkkkkkkkkkkk', '.kppppcpppk.', '.kppppcpppk.',
      '.kppwwwpppk.', '.kppppcpppk.', '.kppppcpppk.', '.kkkkkkkkkk.'
    ],
    clock: [
      '...kkkkkk...', '..kwwwwwwk..', '.kwwwkwwwwk.', 'kwwwwkwwwwwk', 'kwwwwkwwwwwk', 'kwwwwkkkwwwk',
      'kwwwwwwwwwwk', '.kwwwwwwwwk.', '..kwwwwwwk..', '...kkkkkk...'
    ],
    gummy: [
      '....kkkk....', '...kcwcck...', '..kcwcccck..', '..kcccccck..', '..kcccccck..', '..kCcccccCk.',
      '...kCCCCk...', '....kkkk....'
    ],
    star: [
      '.....k......', '....kyk.....', '....kyk.....', 'kkkkyyykkkk.', '.kyyyyyyyk..', '..kyyyyyk...',
      '..kyykyyk...', '.kyk...kyk..', '.kk.....kk..'
    ],
    phone: [
      '.kkkkkkk.', 'kbbbbbbbk', 'kbwwwwwbk', 'kbwwwwwbk', 'kbwwwwwbk', 'kbwwwwwbk', 'kbwwwwwbk',
      'kbbbbbbbk', 'kbbbkbbbk', '.kkkkkkk.'
    ],
    plug: [
      '..k...k...', '..k...k...', '.kkkkkkk..', '.kcccccck.', '.kcccccck.', '..kccccck.', '...kkkkk..',
      '.....k....', '.....k....', '.....kk...'
    ],
    bolt: [
      '.....kkk', '....kyyk', '...kyyk.', '..kyyyk.', '.kyyyyyk', '.kkkyyk.', '...kyk..', '..kyk...', '..kk....'
    ],
    check: [
      '..........', '........kk', '.......kbk', 'kk....kbk.', 'kbk..kbk..', '.kbkkbk...', '..kbbk....', '...kk.....'
    ],
    cross: [
      'kk....kk', 'kck..kck', '.kckkck.', '..kcck..', '..kcck..', '.kckkck.', 'kck..kck', 'kk....kk'
    ],
    cloud: [
      '......kkkk......', '....kkwwwwkk....', '...kwwwwwwwwk...', '.kkwwwwwwwwwwkk.', 'kwwwwwwwwwwwwwwk',
      'kwwwwwwwwwwwwwwk', '.kkwwwwwwwwwwkk.', '...kkkkkkkkkk...'
    ],
    flag: [
      'kkkkkkkk.', 'kcccccck.', 'kcwcccck.', 'kcccccck.', 'kkkkkkkk.', 'k........', 'k........', 'k........', 'k........'
    ],
    laptop: [
      '..kkkkkkkkkkkk..', '..kbbbbbbbbbbk..', '..kbwwwwwwwwbk..', '..kbwkkwkkwwbk..', '..kbwwwwwwwwbk..',
      '..kbwkkkwkkwbk..', '..kbbbbbbbbbbk..', '..kkkkkkkkkkkk..', 'kkkkkkkkkkkkkkkk', 'kggggggggggggggk', '.kkkkkkkkkkkkkk.'
    ]
  };

  function iconCanvas(name, swap) {
    const rows = ICONS[name];
    if (!rows) return document.createElement('canvas');
    const W = Math.max.apply(null, rows.map(r => r.length));
    const g = grid(W, rows.length);
    rows.forEach((r, y) => {
      for (let x = 0; x < r.length; x++) {
        let ch = r[x];
        if (ch === '.') continue;
        if (swap && swap[ch]) ch = swap[ch];
        g[y][x] = ch;
      }
    });
    return toCanvas(g);
  }

  /* ---------- 像素化圖片（LOGO） ---------- */
  function pixelate(img, size, canvas) {
    const cv = canvas || document.createElement('canvas');
    cv.width = size; cv.height = size;
    const ctx = cv.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(img, 0, 0, size, size);
    return cv;
  }

  /* ---------- 掃描 DOM 自動畫上去 ---------- */
  function hydrate(root) {
    root = root || document;
    root.querySelectorAll('canvas.spr').forEach(cv => drawSprite(cv));
    root.querySelectorAll('i.pi').forEach(el => {
      if (el.dataset.done) return;
      const swap = el.dataset.swap ? Object.fromEntries(el.dataset.swap.split(',').map(s => s.split(':'))) : null;
      const cv = iconCanvas(el.dataset.i, swap);
      el.appendChild(cv);
      el.dataset.done = '1';
    });
  }
  function drawSprite(cv, over) {
    const who = (over && over.who) || cv.dataset.who;
    const spec = CHARS[who];
    if (!spec) return;
    const pose = (over && over.pose) || cv.dataset.pose || 'idle';
    const face = (over && over.face) || cv.dataset.face || 'smile';
    const noCape = cv.dataset.nocape === '1';
    const src = sprite(spec, { pose, face, noCape });
    cv.width = src.width; cv.height = src.height;
    cv.getContext('2d').clearRect(0, 0, cv.width, cv.height);
    cv.getContext('2d').drawImage(src, 0, 0);
    if (over) { if (over.pose) cv.dataset.pose = over.pose; if (over.face) cv.dataset.face = over.face; }
  }

  window.PX = { P, CHARS, sprite, iconCanvas, hydrate, drawSprite, pixelate };
})();
