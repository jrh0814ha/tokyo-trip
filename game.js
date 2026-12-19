'use strict';
(function () {
  const TRIP = window.TRIP;
  const days = TRIP.days;
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const hex2rgb = (h) => { h = h.replace('#', ''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; };
  const mixHex = (a, b, t) => { const A = hex2rgb(a), B = hex2rgb(b); let s = '#'; for (let i = 0; i < 3; i++) s += ('0' + Math.round(lerp(A[i], B[i], t)).toString(16)).slice(-2); return s; };
  function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  /* =====================================================================
     世界與類型設定
  ===================================================================== */
  const WORLDS = [
    { name: '啟程之空', sub: '高雄 → 成田', theme: 'sky' },
    { name: '動漫電光街', sub: '池袋・秋葉原', theme: 'neon' },
    { name: '淺草紅門', sub: '淺草寺・晴空塔', theme: 'asakusa' },
    { name: '原宿森林', sub: '明治神宮・六本木', theme: 'harajuku' },
    { name: '築地銀座', sub: '日本橋・銀座', theme: 'ginza' },
    { name: '中央線小鎮', sub: '中野・吉祥寺', theme: 'kichi' },
    { name: '歸途', sub: '成田 → 高雄', theme: 'home' }
  ];

  const THEME = {
    sky:      { top: '#2d3a8c', bot: '#ff9a62', far: '#4a4f8f', mid: '#3a3f7a', ground: '#4a4e63', curb: '#6b7088', line: '#5d6178', lane: '#8d92aa', accent: '#ffd34d', win: '#ffe9a0', night: .25, sun: 1, sunY: .72, cloud: .55 },
    neon:     { top: '#6aa8ff', bot: '#ffd0f0', far: '#8a86c8', mid: '#6a58a8', ground: '#4a4a66', curb: '#6a6a8c', line: '#5a5a7c', lane: '#ff7ad8', accent: '#ff4fd8', win: '#7ff3ff', night: 0, sun: .8, sunY: .3, cloud: .8 },
    asakusa:  { top: '#58b8ff', bot: '#d8f2ff', far: '#8fb3d9', mid: '#b56a4a', ground: '#c9b79a', curb: '#e6d8bc', line: '#b3a283', lane: '#d9caa9', accent: '#d93a2b', win: '#fff3c0', night: 0, sun: .9, sunY: .28, cloud: .9 },
    harajuku: { top: '#79d2c0', bot: '#eafbd2', far: '#4f9a6b', mid: '#2f7a4a', ground: '#d8c9a0', curb: '#6fbf5f', line: '#c4b488', lane: '#e3d6b0', accent: '#e84f6b', win: '#fff3c0', night: 0, sun: .8, sunY: .3, cloud: .8 },
    ginza:    { top: '#ffb0c8', bot: '#fff1dc', far: '#c9a0b8', mid: '#8e7a9c', ground: '#9a96a8', curb: '#c9c5d4', line: '#858196', lane: '#aaa6b8', accent: '#f2c14e', win: '#fff3c0', night: 0, sun: .7, sunY: .36, cloud: .85 },
    kichi:    { top: '#f4934a', bot: '#ffe3a6', far: '#b7794e', mid: '#8a5a3c', ground: '#9c7a5a', curb: '#c9a47a', line: '#866a4e', lane: '#b08e6a', accent: '#6bbf59', win: '#fff0b0', night: .1, sun: 1, sunY: .62, cloud: .7 },
    home:     { top: '#4d6fa8', bot: '#d6e6f5', far: '#7d93b3', mid: '#5f7597', ground: '#54586a', curb: '#7c8196', line: '#666a7e', lane: '#8d92aa', accent: '#ff8c42', win: '#ffe9a0', night: 0, sun: .5, sunY: .5, cloud: .8 }
  };

  const CATS = {
    airport:  { label: '傳送門',   color: '#6fc3ff', flavor: '傳送門啟動！進入下一張地圖。' },
    plane:    { label: '空中關卡', color: '#ff9a3c', flavor: '搭上飛行坐騎，穿越雲層！' },
    hotel:    { label: '存檔點',   color: '#9be37a', flavor: 'SAVE 完成！HP 全回復。' },
    food:     { label: '補給站',   color: '#ff6b5a', flavor: '補給成功！HP 回復中……' },
    shop:     { label: '寶物店',   color: '#c58bff', flavor: '發現寶物店！錢包 HP 正在下降……' },
    shrine:   { label: '祈福神殿', color: '#ff5a4a', flavor: '參拜完成，獲得加護 BUFF。' },
    sight:    { label: '名勝地城', color: '#59d0ff', flavor: '登上名勝！視野大開。' },
    town:     { label: '城鎮',     color: '#ffd34d', flavor: '抵達新城鎮，開始探索！' },
    exchange: { label: '兌換所',   color: '#ffd34d', flavor: '日圓金幣補給中……' },
    costume:  { label: '換裝屋',   color: '#ff8fc4', flavor: '換裝完成！造型大改造。' }
  };

  /* =====================================================================
     關卡座標
  ===================================================================== */
  const SP = 140, GAP = 90, START_X = 30;
  const nodes = [], gates = [], dayRange = [];
  (function layout() {
    let x = 220;
    days.forEach((d, di) => {
      gates.push({ x: x - 110, day: di });
      const first = nodes.length;
      d.stops.forEach((s, si) => {
        nodes.push(Object.assign({}, s, { x, day: di, si, idx: nodes.length, label: (di + 1) + '-' + (si + 1), key: s.k || ((di + 1) + '-' + (si + 1)), date: d.date }));
        x += SP;
      });
      dayRange.push({ first, last: nodes.length - 1 });
      x += GAP;
    });
  })();
  const N = nodes.length;
  const GOAL_X = nodes[N - 1].x + 190;
  const posX = (p) => (p < 0 ? START_X : p >= N ? GOAL_X : nodes[p].x);

  const modeOf = (m) => {
    if (!m) return null;
    if (/公車|巴士/.test(m) && !/線|JR|Skyliner/.test(m)) return 'bus';
    if (/計程車/.test(m) && !/線|JR|Skyliner/.test(m)) return 'taxi';
    if (/JR|線|Skyliner|地下鐵/.test(m)) return 'train';
    if (/步行/.test(m)) return 'walk';
    return 'train';
  };
  nodes.forEach((n) => { n.mode = modeOf(n.move); const m = n.time.split(':'); const mins = (+m[0]) * 60 + (+m[1]); n.dark = clamp((mins - 960) / 90, 0, 1); if (n.key === '4-7') n.dark = .62; if (n.key === '4-7b') n.dark = .95; n.story = (window.STORY || {})[n.key] || ''; n.px = (window.PXPH || {})[n.key] || []; });
  const FLY = { '1-2': 3.4, '1-2b': 4.0, '1-3': 2.8, '7-2p': 3.4, '7-3': 5.4 };
  nodes.forEach((n) => {
    const mv = n.move || '', mm = mv.match(/(\d+)(?:-\d+)?\s*分/g) || [];
    let mins = mm.reduce((a, x) => a + parseInt(x, 10), 0);
    if (FLY[n.key]) { n.vm = 'plane'; n.dur = FLY[n.key]; return; }
    if (/Skyliner/.test(mv)) { n.vm = 'sky'; n.dur = 4.6; return; }
    if (n.mode === 'bus') { n.vm = 'bus'; n.dur = clamp(1.3 + (mins || 15) * .06, 1.8, 3.4); return; }
    if (n.mode === 'taxi') { n.vm = 'taxi'; n.dur = clamp(1.1 + (mins || 10) * .07, 1.5, 2.6); return; }
    if (n.mode === 'train') { n.vm = 'train'; n.dur = clamp(1.3 + (mins || 15) * .065, 1.7, 4.2); return; }
    n.vm = 'walk'; n.dur = clamp(.7 + (mins || 5) * .07, .8, 1.9);
  });
  function darkAt(wx) {
    if (wx <= nodes[0].x) return nodes[0].dark; if (wx >= nodes[N - 1].x) return nodes[N - 1].dark;
    let i = 0; while (i < N - 2 && nodes[i + 1].x < wx) i++;
    const a = nodes[i], b = nodes[i + 1], t = clamp((wx - a.x) / (b.x - a.x), 0, 1);
    if (a.day !== b.day) return t < .5 ? a.dark : b.dark;
    return lerp(a.dark, b.dark, smooth(t));
  }
  function outfitAt(wx) { let b = nodes[0]; for (const n of nodes) if (Math.abs(n.x - wx) < Math.abs(b.x - wx)) b = n; return outfitKeys(b); }

  /* =====================================================================
     像素素材：角色與圖示
  ===================================================================== */
  const HEAD = [
    '...kkkkkk...', '..khhhhhhk..', '.khhHHhhhhk.', '.khhhhhhhhk.', '.khsssssshk.', '.khsksskshk.',
    '.khsssssshk.', '...kssssk...', '..kcccccck..', '.kcccccccck.', '.ksccccccsk.', '..kcccccck..'
  ];
  const LEGS = [
    ['...kppppk...', '...kpkkpk...', '..koo..ook..', '..kkk..kkk..'],
    ['...kppppk...', '..kppk.kpk..', '..koo...ok..', '..kkk...kk..'],
    ['...kppppk...', '..kpk.kppk..', '..ko...ook..', '..kk...kkk..']
  ];
  HEAD.concat(LEGS[0], LEGS[1], LEGS[2]).forEach((r) => { if (r.length !== 12) throw new Error('sprite row ' + r); });
  const SKIRT = [
    ['..kppppppk..', '.kppppppppk.', '..koo..ook..', '..kkk..kkk..'],
    ['..kppppppk..', '.kppppppppk.', '..koo...ok..', '..kkk...kk..'],
    ['..kppppppk..', '.kppppppppk.', '..ko...ook..', '..kk...kkk..']
  ];
  SKIRT.forEach((l) => l.forEach((r) => { if (r.length !== 12) throw new Error('skirt row ' + r); }));
  const LONGHAIR = [[3, 0, 'h'], [4, 0, 'h'], [5, 0, 'h'], [6, 0, 'k'], [3, 11, 'h'], [4, 11, 'h'], [5, 11, 'h'], [6, 11, 'k']];
  const BUN = [[0, 4, 'h'], [0, 5, 'h'], [0, 6, 'h'], [0, 7, 'h'], [6, 3, 'r'], [6, 8, 'r']];
  const HAT = {
    beret: ['...kbbbbk...', '..kbbBbbbk..', '.kbbbbbbbbk.'],
    cap: ['...kkkkkk...', '..kbbbbbbk..', '.kbbbBbbbbk.', '.khbbbbbbhk.']
  };
  // 外型設定：依照片的穿搭（me = 我、fr = 雋亞）
  const OUTFITS = {
    me_d1: { c: '#f0b8c8', p: '#5a6ea8', long: 1 }, me_d2: { c: '#d9c2e0', p: '#5a6ea8', long: 1 },
    me_d4: { c: '#cfcad8', p: '#4a4f7a', long: 1 }, me_d4b: { c: '#f1efe9', p: '#5b5568', skirt: 1, long: 1 },
    me_d5: { c: '#e8c0b8', p: '#5a6ea8', long: 1 }, me_d6: { c: '#e6d6c8', p: '#4a4f7a', long: 1 },
    me_d7: { c: '#b8b4d4', p: '#5a6ea8', long: 1, hat: 'beret', hc: '#7a5a46' },
    me_kimono: { c: '#f4ecdc', p: '#d9a0b8', skirt: 1, bun: 1 },
    fr_d1: { c: '#c8a878', p: '#3b3f52', hat: 'cap', hc: '#22222c', gl: 1 }, fr_d2: { c: '#2c2c38', p: '#3b3f52', hat: 'cap', hc: '#22222c', gl: 1 },
    fr_d4: { c: '#3f4350', p: '#2f3342', hat: 'cap', hc: '#22222c', gl: 1 }, fr_d5: { c: '#6c7078', p: '#3b3f52', hat: 'cap', hc: '#22222c', gl: 1 },
    fr_d6: { c: '#5f7a78', p: '#3b3f52', hat: 'cap', hc: '#4a4a56', gl: 1 }, fr_d7: { c: '#7a7e86', p: '#3b3f52', hat: 'cap', hc: '#22222c', gl: 1 },
    fr_kimono: { c: '#8c8c98', p: '#2f2f3a', skirt: 1, gl: 1, check: 1 }
  };
  const HAIR = { me: { h: '#b9977a', H: '#dcc2a2' }, fr: { h: '#23232f', H: '#4a4a63' } };
  const spriteCache = {};
  function buildSprite(who, o, frame, flip) {
    const legs = o.skirt ? SKIRT[frame] : LEGS[frame];
    const rows = HEAD.concat(legs).map((r) => r.split(''));
    if (who === 'me') (o.bun ? BUN : LONGHAIR).forEach(([r, c, ch]) => { rows[r][c] = ch; if (o.long) rows[6][3] = 'r'; });
    if (who === 'me' && o.long) { rows[6][3] = 'r'; rows[6][8] = 'r'; }
    if (o.hat) HAT[o.hat].forEach((r, i) => { rows[i] = r.split(''); });
    if (o.gl) { 'gkggkg'.split('').forEach((ch, i) => { rows[5][3 + i] = ch; }); }
    const pal = { k: '#2b1b3a', h: HAIR[who].h, H: HAIR[who].H, s: who === 'me' ? '#f7d0b0' : '#f2c8a2', c: o.c, p: o.p, o: who === 'me' ? '#6b3f2a' : '#d9d9e2', r: '#ff9aa8', b: o.hc || '#333', B: o.hc ? mixHex(o.hc, '#ffffff', .25) : '#555', g: '#14142a', w: '#3a3a46' };
    if (who === 'fr') pal.k = '#1b1b2a';
    const cv = document.createElement('canvas'); cv.width = 12; cv.height = 16;
    const c = cv.getContext('2d');
    rows.forEach((row, y) => row.forEach((ch, x) => {
      if (ch === '.') return;
      let col = pal[ch]; if (!col) return;
      c.fillStyle = col; c.fillRect(flip ? 11 - x : x, y, 1, 1);
    }));
    if (o.check) { c.fillStyle = '#3a3a46'; for (let y = 8; y < 11; y++) for (let x = 2; x < 10; x++) if ((x + y) % 2) c.fillRect(x, y, 1, 1); }
    if (who === 'me' && o.skirt && !o.bun) { c.fillStyle = mixHex(o.p, '#ffffff', .3); c.fillRect(4, 12, 1, 1); c.fillRect(7, 13, 1, 1); }
    return cv;
  }
  function spriteSet(key) {
    if (spriteCache[key]) return spriteCache[key];
    const who = key.slice(0, 2), o = OUTFITS[key], set = [];
    for (let f = 0; f < 3; f++) set[f] = [buildSprite(who, o, f, false), buildSprite(who, o, f, true)];
    return (spriteCache[key] = set);
  }
  // 依關卡決定目前的服裝
  function outfitKeys(n) {
    if (!n) return ['me_d2', 'fr_d2'];
    const d = n.day + 1, lb = n.key;
    if (d === 3 && ['3-1', '3-2', '3-3', '3-3b', '3-4', '3-5'].indexOf(lb) >= 0) return ['me_kimono', 'fr_kimono'];
    if (d === 3) return ['me_d2', 'fr_d2'];
    if (d === 4 && ['4-5', '4-6', '4-7', '4-7b'].indexOf(lb) >= 0) return ['me_d4b', 'fr_d4'];
    if (d === 1) return ['me_d1', 'fr_d1'];
    if (d === 2) return ['me_d2', 'fr_d2'];
    if (d === 4) return ['me_d4', 'fr_d4'];
    if (d === 5) return ['me_d5', 'fr_d5'];
    if (d === 6) return ['me_d6', 'fr_d6'];
    return ['me_d7', 'fr_d7'];
  }
  const SPR = { me: spriteSet('me_d2'), fr: spriteSet('fr_d2') };

  function iconCanvas(pat, pal) {
    const cv = document.createElement('canvas'); cv.width = 8; cv.height = 8;
    const c = cv.getContext('2d');
    pat.forEach((row, y) => { if (row.length !== 8) throw new Error('icon row'); [...row].forEach((ch, x) => { if (ch !== '.') { c.fillStyle = pal[ch]; c.fillRect(x, y, 1, 1); } }); });
    return cv;
  }
  const STAR = ['...yy...', '...yy...', 'yyyyyyyy', '.yyyyyy.', '..yyyy..', '.yyyyyy.', '.yy..yy.', 'y......y'];
  const ICC = {
    star: iconCanvas(STAR, { y: '#ffd34d' }),
    starE: iconCanvas(STAR, { y: '#4a4688' }),
    coin: iconCanvas(['..kkkk..', '.kyyyyk.', 'kyyYYyyk', 'kyyYyyyk', 'kyyYyyyk', 'kyyYYyyk', '.kyyyyk.', '..kkkk..'], { k: '#7a4b00', y: '#ffd34d', Y: '#fff3b0' }),
    pin: iconCanvas(['..rrrr..', '.rrrrrr.', '.rrwwrr.', '.rrwwrr.', '.rrrrrr.', '..rrrr..', '...rr...', '....r...'], { r: '#ff5a5a', w: '#fff' }),
    train: iconCanvas(['.kkkkkk.', 'kbbbbbbk', 'kwwbbwwk', 'kwwbbwwk', 'kbbbbbbk', 'kyybbyyk', '.kkkkkk.', '..k..k..'], { k: '#1b1b3a', b: '#6fe3ff', w: '#fff', y: '#ffd34d' }),
    walk: iconCanvas(['...kk...', '..kssk..', '...kk...', '..kbbk..', '.kkbbkk.', '..kbbk..', '..k..k..', '.kk..kk.'], { k: '#1b1b3a', s: '#f7d0b0', b: '#6fe3ff' }),
    taxi: iconCanvas(['........', '..kkkk..', '.kwwwwk.', 'kyyyyyyk', 'kyyyyyyk', 'kkkkkkkk', '.kk..kk.', '........'], { k: '#1b1b3a', y: '#ffd34d', w: '#bfe8ff' }),
    bus: iconCanvas(['kkkkkkkk', 'kwwwwwwk', 'kbwbwbwk', 'kwwwwwwk', 'kgggggggk'.slice(0,8), 'kkkkkkkk', '.kk..kk.', '........'], { k: '#1b1b3a', w: '#e8f4ff', b: '#6fb8ff', g: '#3fa86a' }),
    plane: iconCanvas(['...ww...', '...ww...', 'w..ww..w', 'wwwwwwww', 'wwwwwwww', '...ww...', '..wwww..', '...ww...'], { w: '#dff6ff' }),
    camera: iconCanvas(['........', '...kkk..', 'kkkkkkkk', 'kggwwggk', 'kgwkkwgk', 'kgwkkwgk', 'kggwwggk', 'kkkkkkkk'], { k: '#1b1b3a', g: '#7e7aa8', w: '#bfe8ff' })
  };
  const IC = {}; Object.keys(ICC).forEach((k) => { IC[k] = ICC[k].toDataURL(); });
  const MODE_TXT = { train: '電車', walk: '步行', taxi: '計程車', bus: '公車' };

  /* =====================================================================
     背景特徵（視差層）
  ===================================================================== */
  const FP = .4, MP = .7;
  const FAR = [], MID = [];
  function mkFar(th, r, fr) {
    const s = (r() * 1e6) | 0;
    switch (th) {
      case 'neon': return { k: 'blk', w: (12 + r() * 14) | 0, h: (26 + r() * 38) | 0, s, win: 1 };
      case 'harajuku': return fr > .62 ? { k: 'blk', w: (14 + r() * 14) | 0, h: (30 + r() * 40) | 0, s, win: 1 } : { k: 'tree', w: (22 + r() * 14) | 0, h: (26 + r() * 18) | 0, s };
      case 'kichi': return r() < .4 ? { k: 'tree', w: (20 + r() * 12) | 0, h: (22 + r() * 14) | 0, s } : { k: 'blk', w: (14 + r() * 12) | 0, h: (12 + r() * 16) | 0, s, roof: 1 };
      case 'asakusa': return { k: 'blk', w: (12 + r() * 12) | 0, h: (10 + r() * 14) | 0, s, roof: 1 };
      case 'ginza': return { k: 'blk', w: (16 + r() * 14) | 0, h: (24 + r() * 26) | 0, s, win: 1 };
      default: return { k: 'blk', w: (16 + r() * 16) | 0, h: (8 + r() * 16) | 0, s };
    }
  }
  function mkMid(th, r, fr) {
    const s = (r() * 1e6) | 0;
    switch (th) {
      case 'neon': return r() < .35 ? { k: 'sign', w: 7, h: (26 + r() * 22) | 0, s } : { k: 'blk', w: (22 + r() * 16) | 0, h: (20 + r() * 22) | 0, s, win: 1 };
      case 'harajuku': return fr > .62 ? { k: 'blk', w: (24 + r() * 14) | 0, h: (26 + r() * 22) | 0, s, win: 1 } : { k: 'tree', w: (26 + r() * 10) | 0, h: (32 + r() * 14) | 0, s };
      case 'kichi': return r() < .45 ? { k: 'tree', w: (24 + r() * 10) | 0, h: (26 + r() * 12) | 0, s } : { k: 'blk', w: (24 + r() * 14) | 0, h: (16 + r() * 12) | 0, s, roof: 1, win: 1 };
      case 'asakusa': return { k: 'blk', w: (24 + r() * 14) | 0, h: (14 + r() * 10) | 0, s, roof: 1, win: 1 };
      case 'ginza': return { k: 'blk', w: (26 + r() * 14) | 0, h: (26 + r() * 14) | 0, s, win: 1 };
      default: return { k: 'blk', w: (30 + r() * 20) | 0, h: (12 + r() * 8) | 0, s };
    }
  }
  const dayExtent = (di) => [gates[di].x - 120, di < days.length - 1 ? gates[di + 1].x - 120 : GOAL_X + 260];
  (function genLayers() {
    days.forEach((d, di) => {
      const th = WORLDS[di].theme, [a, b] = dayExtent(di), r = rng(900 + di * 131);
      for (let lx = a * FP; lx < b * FP;) { const f = mkFar(th, r, (lx - a * FP) / ((b - a) * FP)); f.x = lx; f.th = th; FAR.push(f); lx += f.w - 2 + ((r() * 6) | 0); }
      for (let lx = a * MP; lx < b * MP;) { const f = mkMid(th, r, (lx - a * MP) / ((b - a) * MP)); f.x = lx; f.th = th; MID.push(f); lx += f.w + 3 + ((r() * 14) | 0); }
    });
  })();
  const CLOUDS = []; { const r = rng(77); for (let i = 0; i < 16; i++) CLOUDS.push({ x: r() * 2400, y: r(), w: 24 + (r() * 30 | 0), v: 2 + r() * 5 }); }
  const STARS = []; { const r = rng(5); for (let i = 0; i < 70; i++) STARS.push({ x: r() * 900, y: r() * .8, p: r() * 6 }); }
  const PROPS = []; (function genProps() {
    const r = rng(333);
    for (let x = 60; x < GOAL_X + 120; x += 34 + ((r() * 40) | 0)) {
      if (nodes.some((n) => Math.abs(n.x - x) < 46) || gates.some((g) => Math.abs(g.x - x) < 36)) continue;
      const di = clamp(gates.filter((g) => g.x < x).length - 1, 0, 6), th = WORLDS[di].theme;
      const pick = r();
      let k = pick < .45 ? 'lamp' : pick < .7 ? 'vend' : pick < .85 ? 'bush' : 'bench';
      if ((th === 'harajuku' || th === 'kichi') && pick < .5) k = 'bush';
      PROPS.push({ x, k, th, c: (r() * 5) | 0 });
    }
  })();

  /* =====================================================================
     畫布
  ===================================================================== */
  const cv = $('#cv'), stage = $('#stage'), ctx = cv.getContext('2d');
  let W = 320, H = 150, S = 3, G = 98;
  const GH = 52; // 地面高度
  function R(x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  function disc(cx, cy, r, c) { ctx.fillStyle = c; for (let y = -r; y <= r; y++) { const w = Math.round(Math.sqrt(r * r - y * y)); ctx.fillRect(Math.round(cx - w), Math.round(cy + y), w * 2, 1); } }

  function resize() {
    const b = stage.getBoundingClientRect();
    const cw = Math.max(200, b.width), ch = Math.max(120, b.height);
    S = Math.max(2, Math.min(5, Math.floor(ch / 118)));
    S = Math.min(S, Math.max(2, Math.floor(cw / 170)));
    W = Math.ceil(cw / S); H = Math.ceil(ch / S); G = H - GH;
    cv.width = W; cv.height = H;
    cv.style.width = (W * S) + 'px'; cv.style.height = (H * S) + 'px';
    ctx.imageSmoothingEnabled = false;
  }

  /* ---------- 調色盤混合 ---------- */
  function blendPal(A, B, t) {
    const o = {};
    for (const k in A) o[k] = typeof A[k] === 'string' ? mixHex(A[k], B[k], t) : lerp(A[k], B[k], t);
    return o;
  }
  function palAt(cx) {
    let f = 0;
    for (let d = 1; d < gates.length; d++) f += smooth((cx - (gates[d].x - 70)) / 140);
    const b = clamp(Math.floor(f), 0, 6), fr = f - b;
    const A = THEME[WORLDS[b].theme], B = THEME[WORLDS[Math.min(6, b + 1)].theme];
    return fr < .001 ? A : blendPal(A, B, fr);
  }

  /* ---------- 特徵繪製 ---------- */
  function drawFeat(f, sx, g, far, t) {
    const T = THEME[f.th], col = far ? T.far : T.mid;
    switch (f.k) {
      case 'blk': {
        if (f.roof) {
          const rh = Math.min(9, f.w >> 1);
          for (let r = 0; r < rh; r++) { const ins = Math.floor((rh - r) * (f.w / 2) / (rh + 1)); R(sx + ins, g - f.h - rh + r, f.w - ins * 2, 1, far ? T.mid : '#6b3a2c'); }
        }
        R(sx, g - f.h, f.w, f.h, col);
        R(sx, g - f.h, f.w, 1, mixHex(col, '#ffffff', .22));
        if (f.win) {
          for (let j = 0, yy = g - f.h + 4; yy < g - 4; yy += 5, j++) for (let i = 0, xx = sx + 3; xx < sx + f.w - 4; xx += 5, i++) {
            const hsh = ((i * 7 + j * 13 + f.s) & 7);
            if (hsh < 3) R(xx, yy, 2, 2, f.th === 'neon' ? ((hsh + i) % 2 ? '#ff4fd8' : '#7ff3ff') : T.win);
          }
        }
        break;
      }
      case 'tree': {
        const ch = Math.floor(f.h * .72);
        R(sx + (f.w >> 1) - 1, g - f.h + ch - 2, 3, f.h - ch + 2, '#4b3626');
        for (let r = 0; r < ch; r++) { const dy = (r - ch / 2) / (ch / 2), ww = Math.round(f.w * Math.sqrt(Math.max(0, 1 - dy * dy))); R(sx + (f.w - ww) / 2, g - f.h + r, ww, 1, col); }
        const hi = mixHex(col, '#ffffff', .18);
        for (let r = 2; r < ch * .55; r++) { const dy = (r - ch * .3) / (ch * .3), ww = Math.round(f.w * .5 * Math.sqrt(Math.max(0, 1 - dy * dy))); R(sx + f.w * .2, g - f.h + r, ww, 1, hi); }
        break;
      }
      case 'sign': {
        R(sx, g - f.h, f.w, f.h, '#1a1040');
        for (let yy = g - f.h + 3, i = 0; yy < g - 6; yy += 7, i++) {
          const on = ((t * 2 + f.s + i) % 5) < 4.2;
          R(sx + 1, yy, f.w - 2, 5, on ? (i % 2 ? '#ff4fd8' : '#7ff3ff') : '#3b2a6a');
        }
        break;
      }
      case 'skytree': {
        const c = '#a9bbd6';
        for (let i = 0; i < 58; i++) { const w = 3 + Math.round((58 - i) / 58 * 6); R(sx + 7 - (w >> 1), g - 14 - i, w, 1, c); }
        R(sx + 7 - 7, g - 14, 14, 14, c);
        R(sx + 7 - 6, g - 44, 12, 4, '#8fa6c8'); R(sx + 7 - 5, g - 49, 10, 3, '#8fa6c8');
        R(sx + 7, g - 80, 1, 24, c);
        if ((t * 1.5 | 0) % 2) R(sx + 7, g - 81, 1, 2, '#ff5a5a');
        break;
      }
      case 'pagoda': {
        const cx = sx + 17;
        for (let k = 0; k < 5; k++) {
          const w = 30 - k * 4, y = g - 10 - k * 10;
          R(cx - (w - 8) / 2, y - 8, w - 8, 8, '#b3452e');
          R(cx - w / 2 - 2, y - 11, w + 4, 3, '#3b3b4f');
          R(cx - w / 2 - 4, y - 13, 2, 2, '#3b3b4f'); R(cx + w / 2 + 2, y - 13, 2, 2, '#3b3b4f');
        }
        R(cx, g - 66, 1, 12, '#3b3b4f');
        break;
      }
      case 'clock': {
        R(sx + 2, g - 44, 14, 44, '#c9bfd6'); R(sx, g - 50, 18, 8, '#8e7a9c'); R(sx + 7, g - 58, 4, 8, '#8e7a9c');
        disc(sx + 9, g - 34, 5, '#fff'); R(sx + 9, g - 38, 1, 5, '#222'); R(sx + 9, g - 34, 3, 1, '#222');
        break;
      }
    }
  }
  function drawLayer(arr, par, far, g, t) {
    const off = camX * par;
    for (let i = 0; i < arr.length; i++) { const f = arr[i], sx = Math.round(f.x - off); if (sx > W + 6 || sx + f.w + 14 < 0) continue; drawFeat(f, sx, g, far, t); }
  }

  /* ---------- 地面、門、指標 ---------- */
  function drawGround(P) {
    R(0, G, W, H - G, P.ground);
    R(0, G, W, 4, P.curb);
    R(0, G + 4, W, 1, P.line);
    R(0, G + 20, W, 1, P.line); R(0, G + 36, W, 1, P.line);
    const off = Math.floor(camX);
    for (let wx = Math.floor(off / 24) * 24; wx < off + W + 24; wx += 24) {
      const sx = wx - off, row = Math.floor(wx / 24);
      R(sx + (row % 2 ? 12 : 0), G + 5, 1, 15, P.line);
      R(sx + (row % 2 ? 0 : 12), G + 21, 1, 15, P.line);
      R(sx + (row % 2 ? 12 : 0), G + 37, 1, 15, P.line);
    }
    for (let wx = Math.floor(off / 36) * 36; wx < off + W + 36; wx += 36) R(wx - off, G + 28, 14, 2, P.lane);
  }
  function drawGate(g, di, t) {
    const sx = Math.round(g.x - camX); if (sx < -50 || sx > W + 50) return;
    const T = THEME[WORLDS[di].theme];
    R(sx - 30, G - 44, 5, 44, T.accent); R(sx + 26, G - 44, 5, 44, T.accent);
    R(sx - 36, G - 50, 72, 6, T.accent); R(sx - 33, G - 54, 66, 4, '#22203a');
    R(sx - 34, G - 76, 68, 22, '#14102e'); R(sx - 32, G - 74, 64, 18, '#241f55');
    ctx.fillStyle = '#ffd34d'; ctx.textBaseline = 'top'; ctx.font = '8px "Press Start 2P", monospace';
    ctx.fillText('WORLD', sx - 20, G - 71); ctx.fillStyle = '#fff'; ctx.fillText(String(di + 1), sx - 4, G - 62);
    R(sx - 22, G - 44, 1, 8 + ((t * 3 + di) % 2 | 0), T.accent);
  }
  function drawStartGoal(t) {
    let sx = Math.round(START_X - camX);
    if (sx > -50 && sx < W + 50) {
      R(sx - 3, G - 34, 3, 34, '#8a6a4a'); R(sx - 24, G - 40, 48, 14, '#8a6a4a'); R(sx - 22, G - 38, 44, 10, '#2a1d12');
      ctx.fillStyle = '#ffd34d'; ctx.textBaseline = 'top'; ctx.font = '8px "Press Start 2P", monospace'; ctx.fillText('START', sx - 20, G - 36);
    }
    sx = Math.round(GOAL_X - camX);
    if (sx > -70 && sx < W + 70) {
      R(sx - 38, G - 34, 76, 34, '#e9d3b0'); for (let r = 0; r < 14; r++) R(sx - 44 + r * 2, G - 48 + r, 88 - r * 4, 1, '#c0392b');
      R(sx - 6, G - 18, 12, 18, '#5a3a22'); R(sx - 30, G - 26, 12, 10, '#ffe27a'); R(sx + 18, G - 26, 12, 10, '#ffe27a');
      R(sx + 50, G - 58, 2, 58, '#ddd');
      const wv = (t * 4 | 0) % 2;
      for (let yy = 0; yy < 4; yy++) for (let xx = 0; xx < 6; xx++) R(sx + 52 + xx * 3 + (yy % 2 ? 0 : wv), G - 58 + yy * 3, 3, 3, (xx + yy) % 2 ? '#111' : '#fff');
      ctx.fillStyle = '#fff'; ctx.textBaseline = 'top'; ctx.font = '8px "Press Start 2P", monospace'; ctx.fillText('GOAL', sx - 16, G - 64);
    }
  }
  function drawSign(n, prev, t) {
    if (!n.mode) return;
    const x = prev && prev.day === n.day ? (prev.x + n.x) / 2 : n.x - 72;
    const sx = Math.round(x - camX); if (sx < -20 || sx > W + 20) return;
    R(sx - 1, G + 2, 2, 8, '#6b5a4a');
    R(sx - 8, G - 12, 16, 15, '#fff'); R(sx - 7, G - 11, 14, 13, '#22203a');
    ctx.drawImage(ICC[n.mode], sx - 4, G - 9);
  }

  /* ---------- 建築 ---------- */
  const SHOPC = ['#e0577a', '#4aa3df', '#f2b134', '#6cc070', '#a06ad6'];
  const BUILD = {
    airport(x, g) {
      R(x - 26, g - 24, 52, 24, '#dfe6ef'); R(x - 28, g - 28, 56, 4, '#7f8da6');
      for (let i = 0; i < 6; i++) { R(x - 23 + i * 8, g - 21, 6, 10, '#7fd0ff'); R(x - 23 + i * 8, g - 21, 2, 10, '#cdeeff'); }
      R(x - 4, g - 12, 8, 12, '#34415f');
      R(x + 30, g - 46, 5, 46, '#c3cddc'); R(x + 27, g - 54, 11, 9, '#7fd0ff'); R(x + 26, g - 56, 13, 3, '#7f8da6');
      R(x + 32, g - 60, 1, 4, (T_ * 2 | 0) % 2 ? '#ff5050' : '#822');
    },
    plane(x, g) {
      R(x - 32, g - 17, 64, 9, '#f2f2f2'); R(x + 32, g - 15, 5, 6, '#f2f2f2'); R(x + 36, g - 14, 2, 4, '#c9ced8');
      R(x - 34, g - 32, 7, 16, '#ff7a1a'); R(x - 30, g - 26, 14, 3, '#d4d9e2');
      R(x - 32, g - 13, 64, 2, '#ff7a1a');
      for (let i = 0; i < 9; i++) R(x - 20 + i * 5, g - 15, 2, 2, '#3b4a6a');
      R(x - 6, g - 10, 26, 3, '#c9ced8'); R(x + 4, g - 8, 8, 4, '#8a93a6');
      R(x - 14, g - 6, 2, 6, '#555'); R(x + 20, g - 6, 2, 6, '#555'); R(x - 16, g - 2, 6, 2, '#222'); R(x + 18, g - 2, 6, 2, '#222');
    },
    hotel(x, g) {
      for (let r = 0; r < 10; r++) R(x - 8 - r * 2.6, g - 48 + r * 2, 16 + r * 5.2, 2, '#b3452e');
      R(x - 20, g - 28, 40, 28, '#e9d3b0'); R(x - 20, g - 28, 40, 2, '#cdb78f');
      R(x - 14, g - 22, 9, 9, '#ffe27a'); R(x + 5, g - 22, 9, 9, '#ffe27a'); R(x - 14, g - 22, 9, 1, '#fff'); R(x + 5, g - 22, 9, 1, '#fff');
      R(x - 4, g - 14, 8, 14, '#5a3a22'); R(x + 14, g - 56, 5, 12, '#8a6a4a');
      const b = Math.round(Math.sin(T_ * 3) * 2), cy = g - 66 + b;
      R(x - 1, cy - 5, 2, 10, '#7ff3ff'); R(x - 3, cy - 3, 6, 6, '#7ff3ff'); R(x - 5, cy - 1, 10, 2, '#bff9ff'); R(x - 1, cy - 1, 2, 2, '#fff');
    },
    food(x, g, n) {
      R(x - 22, g - 26, 44, 26, '#6b3f2a'); R(x - 24, g - 30, 48, 5, '#d9382c');
      for (let i = 0; i < 5; i++) R(x - 20 + i * 8, g - 24, 7, 10, i % 2 ? '#fff' : '#e04a3a');
      R(x - 14, g - 40, 28, 9, '#fff0c2'); R(x - 14, g - 40, 28, 1, '#c9a064');
      R(x - 7, g - 37, 14, 4, '#c0392b'); R(x - 5, g - 34, 10, 2, '#7a1f16'); R(x - 3, g - 37, 6, 1, '#fff');
      R(x - 30, g - 22, 6, 9, '#ff4d3d'); R(x - 30, g - 23, 6, 1, '#3a2a1a'); R(x - 28, g - 13, 2, 2, '#3a2a1a');
      for (let i = 0; i < 3; i++) { const k = ((T_ * 14 + i * 9) % 18); R(x - 8 + i * 8 + Math.round(Math.sin(T_ * 4 + i) * 1.5), g - 44 - k * .5, 2, 2, 'rgba(255,255,255,' + (0.7 - k / 30).toFixed(2) + ')'); }
    },
    shop(x, g, n) {
      const c = SHOPC[n.idx % SHOPC.length];
      R(x - 22, g - 32, 44, 32, mixHex(c, '#14102e', .35));
      R(x - 24, g - 26, 48, 7, '#fff'); for (let i = 0; i < 6; i++) R(x - 24 + i * 8, g - 26, 4, 7, c);
      R(x - 18, g - 17, 36, 14, '#bfe8ff'); R(x - 18, g - 17, 36, 2, '#e8f8ff');
      for (let i = 0; i < 6; i++) R(x - 16 + i * 6, g - 9 - (i % 3) * 2, 4, 4 + (i % 3) * 2, SHOPC[(i + n.idx) % 5]);
      R(x - 16, g - 42, 32, 10, '#fff'); R(x - 16, g - 42, 32, 1, '#ccc');
      R(x - 2, g - 40, 4, 6, c); R(x - 5, g - 38, 10, 2, c);
    },
    shrine(x, g) {
      R(x - 32, g - 11, 6, 11, '#9aa0a6'); R(x - 33, g - 14, 8, 3, '#7b8188'); R(x + 26, g - 11, 6, 11, '#9aa0a6'); R(x + 25, g - 14, 8, 3, '#7b8188');
      R(x - 18, g - 36, 5, 36, '#d93a2b'); R(x + 13, g - 36, 5, 36, '#d93a2b');
      R(x - 26, g - 42, 52, 4, '#222'); R(x - 24, g - 45, 48, 3, '#d93a2b'); R(x - 16, g - 30, 32, 3, '#d93a2b'); R(x - 3, g - 27, 6, 8, '#222');
      R(x - 18, g - 36, 1, 36, '#ff7a6a'); R(x + 13, g - 36, 1, 36, '#ff7a6a');
    },
    sight(x, g) {
      R(x - 9, g - 12, 18, 12, '#cfd5de');
      for (let i = 0; i < 40; i++) { const w = 3 + Math.round((40 - i) / 40 * 6); R(x - (w >> 1), g - 12 - i, w, 1, i % 8 === 0 ? '#8ea0b8' : '#e6edf5'); }
      R(x - 10, g - 36, 20, 5, '#9bb4d0'); R(x - 8, g - 41, 16, 5, '#6f8fb8'); R(x - 8, g - 40, 16, 1, '#bfe8ff');
      R(x, g - 62, 1, 21, '#cfd5de'); if ((T_ * 1.5 | 0) % 2) R(x, g - 63, 1, 2, '#ff5a5a');
    },
    town(x, g) {
      R(x - 28, g - 26, 56, 26, '#c9c3d9'); R(x - 30, g - 31, 60, 5, '#5d5a7a');
      R(x - 22, g - 14, 44, 7, '#2f8f5b'); R(x - 20, g - 12, 6, 3, '#fff'); R(x - 10, g - 12, 6, 3, '#fff'); R(x, g - 12, 6, 3, '#fff');
      R(x - 6, g - 12, 12, 12, '#394067'); disc(x, g - 20, 5, '#fff'); R(x, g - 24, 1, 5, '#222'); R(x, g - 20, 3, 1, '#222');
      R(x - 36, g - 28, 2, 28, '#555'); R(x + 34, g - 28, 2, 28, '#555'); R(x - 36, g - 28, 72, 1, '#333');
    },
    exchange(x, g) {
      R(x - 13, g - 32, 26, 32, '#2d6cdf'); R(x - 13, g - 32, 26, 2, '#6aa0ff'); R(x - 10, g - 28, 20, 12, '#bfe8ff'); R(x - 10, g - 28, 20, 2, '#e8f8ff');
      R(x - 10, g - 14, 20, 3, '#14275a'); R(x - 6, g - 10, 12, 3, '#1b2a4a'); R(x - 4, g - 8, 8, 1, '#7ff3ff');
      disc(x, g - 41, 7, '#ffd34d'); disc(x, g - 41, 5, '#fff3b0'); R(x - 1, g - 45, 2, 8, '#c9921a'); R(x - 3, g - 43, 6, 1, '#c9921a'); R(x - 3, g - 40, 6, 1, '#c9921a');
    },
    costume(x, g, n) {
      R(x - 22, g - 30, 44, 30, '#7a4b8f'); R(x - 27, g - 36, 54, 6, '#2d2a4a'); R(x - 24, g - 38, 48, 2, '#4a4580');
      R(x - 18, g - 26, 36, 22, '#f6e9d0');
      const cs = ['#e84f6b', '#4aa3df', '#f2b134'];
      for (let i = 0; i < 3; i++) { const cx = x - 12 + i * 12, c = cs[i]; R(cx - 5, g - 24, 10, 3, c); R(cx - 3, g - 21, 6, 14, c); R(cx - 3, g - 15, 6, 2, '#ffd34d'); R(cx, g - 26, 1, 2, '#555'); }
      R(x - 4, g - 6, 8, 6, '#5a3a22');
    }
  };
  /* =====================================================================
     每一站專屬場景
  ===================================================================== */
  const FONT = '"DotGothic16","Press Start 2P",monospace';
  function lab(t, cx, y, c, sz) {
    ctx.font = (sz || 8) + 'px ' + FONT; ctx.textBaseline = 'top'; ctx.textAlign = 'center'; ctx.fillStyle = c;
    ctx.fillText(t, Math.round(cx), Math.round(y)); ctx.textAlign = 'left';
  }
  const X = {
    tri(cx, top, w, h, c) { for (let i = 0; i < h; i++) { const ww = Math.max(1, Math.round(w * (i + 1) / h)); R(cx - ww / 2, top + i, ww, 1, c); } },
    tree(cx, g, h, c) { R(cx - 1, g - Math.round(h * .38), 3, Math.round(h * .38), '#4b3626'); disc(cx, g - Math.round(h * .66), Math.round(h * .36), c); disc(cx - 2, g - Math.round(h * .74), Math.round(h * .18), mixHex(c, '#ffffff', .2)); },
    pine(cx, g, h, c) { R(cx - 1, g - 4, 3, 4, '#4b3626'); for (let k = 0; k < 3; k++) X.tri(cx, g - h + k * Math.round(h * .24), Math.round(h * .5) + k * 3, Math.round(h * .4), mixHex(c, '#000000', k * .08)); },
    palm(cx, g, h) {
      let tx = cx; for (let i = 0; i < h; i++) { tx = cx + Math.round(Math.sin(i / h * 1.4) * 3); R(tx, g - i, 2, 1, i % 4 ? '#8a6a4a' : '#6a4a2a'); }
      const ty = g - h;
      for (let k = 1; k <= 9; k++) { const dy = Math.round(k * k / 18); R(tx + k, ty + dy - 1, 1, 2, '#2f9a4a'); R(tx - k, ty + dy - 1, 1, 2, '#2f9a4a'); }
      R(tx - 1, ty - 3, 4, 3, '#3fbf5a'); R(tx, ty - 5, 2, 2, '#3fbf5a'); R(tx, ty + 1, 2, 2, '#6a4a2a'); R(tx + 2, ty + 1, 2, 2, '#6a4a2a');
    },
    sakura(cx, g, h) { R(cx - 1, g - Math.round(h * .4), 3, Math.round(h * .4), '#5a3b2a'); disc(cx, g - Math.round(h * .66), Math.round(h * .36), '#ffb7c9'); disc(cx - 3, g - Math.round(h * .74), Math.round(h * .2), '#ffd9e3'); R(cx + 4, g - Math.round(h * .5), 2, 2, '#ff8fb0'); },
    lantern(cx, y, c) { R(cx - 3, y, 6, 1, '#222'); R(cx - 3, y + 1, 6, 6, c || '#d93a2b'); R(cx - 3, y + 4, 6, 1, '#7a1f16'); R(cx - 1, y + 1, 1, 5, '#ff8a7a'); R(cx - 3, y + 7, 6, 1, '#222'); R(cx, y - 2, 1, 2, '#222'); },
    noren(x, y, w, c) { for (let i = 0; i < w; i += 6) { R(x + i, y, 5, 9, c); R(x + i + 1, y + 2, 3, 1, '#fff'); } R(x - 1, y - 1, w + 1, 1, '#4a2a18'); },
    person(cx, g, body, hair, lift) { const y = g - (lift || 0); R(cx - 2, y - 11, 4, 4, '#f2c8a2'); R(cx - 2, y - 12, 4, 2, hair || '#2b1b3a'); R(cx - 3, y - 7, 6, 5, body); R(cx - 2, y - 2, 2, 2, '#2b2b44'); R(cx, y - 2, 2, 2, '#2b2b44'); },
    window(x, y, w, h, c) { R(x, y, w, h, c || '#bfe8ff'); R(x, y, w, 1, '#fff'); R(x + (w >> 1), y, 1, h, 'rgba(0,0,0,.25)'); },
    block(cx, g, w, h, c, rows, cols, wc, lit) {
      R(cx - w / 2, g - h, w, h, c); R(cx - w / 2, g - h, w, 2, mixHex(c, '#fff', .3));
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const wx = cx - w / 2 + 3 + i * Math.floor((w - 4) / cols), wy = g - h + 5 + j * Math.floor((h - 12) / rows); R(wx, wy, 3, 3, (lit || ((i * 5 + j * 3) % 4)) ? wc : mixHex(c, '#000', .35)); }
    },
    vend(cx, g, c) { R(cx - 5, g - 20, 10, 20, c); R(cx - 4, g - 18, 8, 9, '#bfe8ff'); for (let i = 0; i < 4; i++) R(cx - 3 + i * 2, g - 17 + (i % 2) * 3, 1, 3, SHOPC[(i + 2) % 5]); R(cx - 4, g - 7, 8, 2, '#222'); R(cx - 3, g - 4, 6, 1, '#7ff3ff'); },
    gacha(cx, g, c) { R(cx - 4, g - 5, 8, 5, c); R(cx - 4, g - 15, 8, 10, '#dff3ff'); R(cx - 4, g - 15, 8, 1, '#fff'); for (let i = 0; i < 5; i++) disc(cx - 2 + (i % 2) * 3, g - 13 + i * 2 - (i % 2), 1, SHOPC[i % 5]); R(cx - 1, g - 3, 3, 2, '#222'); },
    claw(cx, g, c) { R(cx - 7, g - 24, 14, 24, c); R(cx - 6, g - 22, 12, 12, '#cfeeff'); R(cx - 6, g - 22, 12, 1, '#fff'); R(cx, g - 22, 1, 5 + Math.round(Math.sin(T_ * 2) * 2 + 2), '#555'); R(cx - 2, g - 17 + Math.round(Math.sin(T_ * 2) * 2 + 2), 5, 2, '#999'); for (let i = 0; i < 4; i++) disc(cx - 4 + i * 3, g - 12, 2, SHOPC[(i + 1) % 5]); R(cx - 6, g - 8, 12, 2, '#222'); R(cx - 2, g - 5, 4, 1, '#ffd34d'); },
    bag(cx, g, c) { R(cx - 3, g - 9, 7, 9, c); R(cx - 3, g - 9, 7, 1, mixHex(c, '#000', .25)); R(cx - 2, g - 12, 1, 3, '#555'); R(cx + 2, g - 12, 1, 3, '#555'); R(cx - 3, g - 12, 6, 1, '#555'); R(cx - 1, g - 6, 3, 3, '#fff'); },
    luggage(cx, g, c, w, h) { R(cx - w / 2, g - h - 2, w, h, c); R(cx - w / 2, g - h - 2, w, 1, mixHex(c, '#fff', .4)); for (let i = 1; i < 4; i++) R(cx - w / 2 + 1 + Math.round((w - 2) * i / 4), g - h, 1, h - 3, mixHex(c, '#000', .2)); R(cx - 2, g - h - 6, 4, 4, '#444'); R(cx - 3, g - h - 7, 6, 1, '#444'); R(cx - w / 2 + 1, g - 2, 2, 2, '#222'); R(cx + w / 2 - 3, g - 2, 2, 2, '#222'); },
    cat(cx, g, c) { R(cx - 4, g - 10, 8, 10, c); R(cx - 3, g - 15, 6, 6, c); R(cx - 3, g - 17, 2, 3, c); R(cx + 1, g - 17, 2, 3, c); R(cx - 2, g - 13, 1, 1, '#222'); R(cx + 1, g - 13, 1, 1, '#222'); R(cx - 2, g - 9, 4, 2, '#d93a2b'); R(cx + 4, g - 6, 3, 6, c); },
    torii(cx, g, w, h, c, top) { c = c || '#d93a2b'; R(cx - w / 2, g - h, 4, h, c); R(cx + w / 2 - 4, g - h, 4, h, c); R(cx - w / 2 - 4, g - h - 4, w + 8, 4, top || '#222'); R(cx - w / 2 - 2, g - h - 7, w + 4, 3, c); R(cx - w / 2 + 3, g - h + 8, w - 6, 3, c); R(cx - 2, g - h + 4, 4, 7, '#222'); },
    fuji(cx, g, w, h, c) { for (let i = 0; i < h; i++) { const ww = Math.round(w * (i + 1) / h); R(cx - ww / 2, g - h + i, ww, 1, i < h * .22 ? '#f4f7ff' : (c || '#6a7fb8')); } },
    skytree(cx, g, h, c) {
      c = c || '#b8c9e0'; for (let i = 0; i < h; i++) { const w = 2 + Math.round((h - i) / h * 5); R(cx - (w >> 1), g - i, w, 1, i % 9 === 0 ? '#8fa6c8' : c); }
      R(cx - 5, g - Math.round(h * .62), 10, 3, '#8fa6c8'); R(cx - 4, g - Math.round(h * .62) - 4, 8, 3, '#6f8fb8'); R(cx, g - h - 12, 1, 12, c); if ((T_ * 1.5 | 0) % 2) R(cx, g - h - 13, 1, 2, '#ff5a5a');
    },
    tokyoTower(cx, g, h, lit) {
      const c = lit ? '#ff7a2a' : '#d9532b';
      for (let i = 0; i < h; i++) { const w = 2 + Math.round((h - i) / h * 24); R(cx - (w >> 1), g - i, 2, 1, i % 6 < 3 ? c : '#fff'); R(cx + (w >> 1) - 1, g - i, 2, 1, i % 6 < 3 ? c : '#fff'); if (i % 14 === 0 && w > 4) R(cx - (w >> 1), g - i, w, 1, c); }
      R(cx - 6, g - Math.round(h * .55), 13, 3, c); R(cx - 4, g - Math.round(h * .8), 9, 2, c); R(cx, g - h - 8, 1, 8, '#ddd');
    },
    smoke(cx, y, n) { for (let i = 0; i < (n || 3); i++) { const k = ((T_ * 14 + i * 9) % 18); R(cx - 4 + i * 4 + Math.round(Math.sin(T_ * 4 + i) * 1.5), y - k * .6, 2, 2, 'rgba(255,255,255,' + (0.75 - k / 28).toFixed(2) + ')'); } },
    glow(cx, g, w, h, rgb) { for (let r = Math.round(w / 2); r > 8; r -= 8) disc(cx, g - Math.round(h * .45), r, 'rgba(' + rgb + ',.07)'); },
    bowl(cx, y, c) { R(cx - 4, y + 2, 9, 3, '#fff'); R(cx - 3, y + 5, 7, 1, '#ddd'); R(cx - 3, y, 7, 2, c); R(cx - 1, y - 1, 3, 1, '#ffe27a'); },
    sign(cx, y, w, h, bg, fg, txt, sz) { R(cx - w / 2, y, w, h, bg); R(cx - w / 2, y, w, 1, mixHex(bg, '#fff', .3)); R(cx - w / 2, y + h - 1, w, 1, mixHex(bg, '#000', .3)); if (txt) lab(txt, cx, y + Math.max(0, (h - (sz || 8)) / 2), fg, sz); },
    apt(cx, g, c, opt) {
      opt = opt || {};
      R(cx - 22, g - 50, 44, 50, c); R(cx - 24, g - 54, 48, 5, mixHex(c, '#000', .25)); R(cx - 22, g - 50, 44, 1, mixHex(c, '#fff', .3));
      for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { const wx = cx - 17 + i * 12, wy = g - 44 + j * 13; R(wx, wy, 8, 7, (i + j * 2) % 3 === 1 && opt.dark ? '#2a3050' : '#ffe27a'); R(wx, wy, 8, 1, '#fff6c0'); R(wx - 1, wy + 8, 10, 2, '#7a7a8a'); }
      R(cx - 5, g - 14, 10, 14, '#5a3a22'); R(cx - 4, g - 13, 8, 4, '#ffe27a');
      const b = Math.round(Math.sin(T_ * 3) * 2), cy = g - 64 + b; R(cx - 1, cy - 4, 2, 8, '#7ff3ff'); R(cx - 3, cy - 2, 6, 4, '#7ff3ff'); R(cx - 1, cy - 1, 2, 2, '#fff');
    },
    terminal(cx, g, txt, roofc) {
      R(cx - 32, g - 26, 64, 26, '#e9eef7'); R(cx - 34, g - 31, 68, 6, roofc || '#2f6fb0');
      for (let i = 0; i < 6; i++) { R(cx - 29 + i * 9, g - 22, 7, 12, '#8fd4ff'); R(cx - 29 + i * 9, g - 22, 2, 12, '#d6f1ff'); }
      R(cx - 4, g - 12, 8, 12, '#34415f'); X.sign(cx, g - 44, 30, 12, '#14102e', '#ffd34d', txt, 8);
    }
  };

  function mannequin(cx, g, top, bot) { R(cx - 1, g - 22, 3, 3, '#f2c8a2'); R(cx - 3, g - 19, 7, 7, top); R(cx - 4, g - 12, 9, 7, bot); R(cx - 1, g - 5, 3, 5, '#888'); }

  const SC = {};
  /* ---------- Day 1 ---------- */
  SC['1-1'] = (x, g) => {
    X.palm(x - 46, g, 36); X.palm(x + 48, g, 28); X.terminal(x, g, 'KHH');
    R(x + 38, g - 46, 1, 46, '#ddd'); R(x + 39, g - 46, 10, 7, '#d9382c'); R(x + 39, g - 46, 4, 4, '#2a4fb5'); R(x + 40, g - 45, 2, 2, '#fff');
  };
  SC['1-2'] = (x, g, n) => {
    const t = T_; BUILD.plane(x, g, n);
    for (const c of [[-46, 2, 6], [-26, 5, 5], [20, 4, 7], [44, 2, 6], [0, 6, 4]]) { disc(x + c[0], g + c[1], c[2], '#fff'); disc(x + c[0] + 5, g + c[1] + 1, c[2] - 1, '#e8f0ff'); }
    R(x - 8, g - 38 + Math.round(Math.sin(t) * 1), 2, 2, '#ffe9a0'); R(x + 20, g - 44, 2, 2, '#ffe9a0');
  };
  SC['1-3'] = (x, g) => { X.fuji(x - 28, g - 26, 70, 36, '#5a6aa0'); X.terminal(x, g, 'NRT', '#d93a2b'); X.tree(x + 46, g, 22, '#3f9a4a'); };
  SC['1-4'] = (x, g) => {
    R(x - 26, g - 28, 52, 28, '#f4e3c4'); R(x - 29, g - 34, 58, 7, '#d9582b'); R(x - 29, g - 34, 58, 1, '#ff9a6a');
    X.sign(x, g - 48, 38, 12, '#d9382c', '#fff', '牛丼', 9); X.noren(x - 12, g - 24, 24, '#c0392b');
    X.window(x - 24, g - 22, 9, 10); X.vend(x + 32, g, '#6a6a7a'); R(x + 29, g - 17, 6, 4, '#7ff3ff'); X.bowl(x - 33, g - 8, '#ffd34d'); X.smoke(x - 10, g - 36, 3);
  };
  SC['1-5'] = (x, g) => { X.apt(x, g, '#e6dccd'); X.bag(x - 30, g, '#7a5ad8'); };
  /* ---------- Day 2 ---------- */
  SC['2-1'] = (x, g) => {
    X.block(x - 24, g, 26, 70, '#8fa7c6', 8, 3, '#e8f6ff'); R(x - 24, g - 76, 1, 6, '#ddd'); if ((T_ * 1.5 | 0) % 2) R(x - 24, g - 77, 1, 2, '#ff5a5a');
    X.block(x + 10, g, 22, 44, '#c9a4a0', 4, 3, '#fff0b0');
    for (let i = 0; i < 3; i++) X.gacha(x + 36 + i * 9 - 6, g, SHOPC[(i + 1) % 5]);
    const ox = x - 2; R(ox - 4, g - 18, 9, 12, '#7a5a3a'); R(ox - 5, g - 22, 11, 6, '#8a6a4a'); R(ox - 4, g - 20, 3, 3, '#fff'); R(ox + 1, g - 20, 3, 3, '#fff'); R(ox - 3, g - 19, 1, 1, '#000'); R(ox + 2, g - 19, 1, 1, '#000'); R(ox - 1, g - 17, 2, 2, '#ffb02e'); R(ox - 3, g - 6, 7, 6, '#9a9aa8');
  };
  SC['2-2'] = (x, g) => {
    R(x - 28, g - 46, 40, 46, '#ffb3d4'); R(x - 28, g - 46, 40, 3, '#ff7ab8'); X.sign(x - 8, g - 56, 36, 10, '#2f6fb0', '#fff', 'ANIME', 8);
    disc(x - 8, g - 32, 9, '#f2c8a2'); R(x - 18, g - 41, 20, 7, '#7a5ad8'); R(x - 19, g - 36, 3, 12, '#7a5ad8'); R(x + 1, g - 36, 3, 12, '#7a5ad8'); R(x - 12, g - 34, 2, 3, '#222'); R(x - 5, g - 34, 2, 3, '#222'); R(x - 9, g - 28, 3, 1, '#d9382c');
    X.claw(x + 22, g, '#ff7ab8'); X.claw(x + 40, g, '#4aa3df');
    for (let i = 0; i < 4; i++) { R(x - 26 + i * 6, g - 6, 4, 6, SHOPC[i]); R(x - 25 + i * 6, g - 9, 2, 3, '#f2c8a2'); }
  };
  SC['2-3'] = (x, g) => {
    R(x - 26, g - 36, 52, 36, '#f6e9e0'); R(x - 28, g - 40, 56, 5, '#e8a0b8'); X.sign(x, g - 52, 30, 10, '#fff', '#c75a7a', 'SHOP', 8);
    R(x - 22, g - 30, 24, 24, '#dff0ff'); mannequin(x - 10, g - 4, '#fff', '#8d8d9a'); for (let i = 0; i < 6; i++) R(x - 13 + i * 2, g - 22 + (i % 2), 2, 2, '#fff');
    R(x + 6, g - 28, 16, 22, '#f0d4e0'); R(x + 8, g - 24, 12, 3, '#fff'); R(x + 8, g - 18, 12, 3, '#d98aa8'); X.tree(x + 40, g, 22, '#5fbf6a');
  };
  SC['2-5'] = (x, g) => {
    R(x - 26, g - 40, 52, 40, '#23202e'); R(x - 28, g - 44, 56, 5, '#ff7ab8'); X.sign(x, g - 58, 34, 11, '#14102e', '#ff7ab8', '♥ ♥ ♥', 8);
    R(x - 22, g - 34, 20, 28, '#3a3550'); mannequin(x - 12, g - 6, '#14102e', '#14102e'); R(x - 14, g - 21, 5, 2, '#ff7ab8'); R(x - 12, g - 23, 1, 3, '#ff7ab8'); R(x - 9, g - 23, 1, 3, '#ff7ab8');
    R(x + 4, g - 34, 18, 28, '#3a3550'); mannequin(x + 13, g - 6, '#ff7ab8', '#23202e'); R(x - 1, g - 11, 3, 3, '#ff7ab8');
  };
  SC['2-4'] = (x, g) => {
    R(x - 28, g - 30, 56, 30, '#fff'); R(x - 30, g - 36, 60, 7, '#d9382c'); for (let i = 0; i < 7; i++) R(x - 30 + i * 9, g - 36, 4, 7, '#fff');
    X.sign(x, g - 52, 36, 13, '#d9382c', '#fff', '壽司', 10);
    R(x - 24, g - 22, 48, 14, '#7a4a2a'); R(x - 24, g - 22, 48, 2, '#9a6a4a');
    for (let i = 0; i < 5; i++) { const px = x - 22 + ((i * 10 + T_ * 8) % 46); R(px, g - 20, 6, 3, '#fff'); R(px + 1, g - 22, 4, 2, i % 2 ? '#ff7a5a' : '#ffd0a0'); }
    X.lantern(x - 36, g - 28, '#d9382c'); X.lantern(x + 36, g - 28, '#d9382c');
  };
  SC['2-6'] = (x, g) => {
    const f = (a) => ((T_ * 2 + a) % 5) < 4.2;
    R(x - 30, g - 64, 14, 64, '#14102e'); for (let i = 0; i < 5; i++) R(x - 28, g - 60 + i * 12, 10, 9, f(i) ? (i % 2 ? '#ff4fd8' : '#7ff3ff') : '#3b2a6a');
    X.block(x + 2, g, 30, 48, '#2a1f55', 5, 4, '#7ff3ff'); X.sign(x + 2, g - 58, 32, 10, '#ff4fd8', '#fff', 'AKIBA', 8);
    R(x + 24, g - 52, 8, 30, '#14102e'); for (let i = 0; i < 3; i++) R(x + 25, g - 50 + i * 9, 6, 7, f(i + 1) ? '#ffd34d' : '#6a4a10');
    X.person(x - 36, g + 2, '#14102e', '#4a2f3f'); R(x - 38, g - 8, 5, 3, '#fff'); R(x - 38, g - 14, 5, 2, '#fff');
  };
  SC['2-7'] = (x, g) => {
    R(x - 26, g - 28, 52, 28, '#ffe6a8'); R(x - 29, g - 34, 58, 7, '#e8812a'); R(x - 29, g - 34, 58, 1, '#ffbf6a');
    X.sign(x, g - 50, 40, 14, '#e8812a', '#fff', '咖哩', 9); X.bowl(x + 22, g - 53, '#c9801a');
    X.window(x - 22, g - 22, 12, 11); X.noren(x + 4, g - 24, 18, '#e8812a');
    for (let i = 0; i < 5; i++) { R(x - 40 + (i % 3) * 5, g - 4 - Math.floor(i / 3) * 4, 4, 4, '#e84f6b'); R(x - 40 + (i % 3) * 5, g - 5 - Math.floor(i / 3) * 4, 4, 1, '#3f9a4a'); }
    X.bowl(x + 36, g - 10, '#ffd34d');
  };
  SC['2-8'] = (x, g) => {
    X.apt(x, g, '#e6dccd', { dark: 1 }); R(x - 15, g - 38, 12, 8, '#7ff3ff'); R(x - 13, g - 36, 8, 4, '#fff');
    for (let i = 0; i < 4; i++) { disc(x + 26 + i * 4 - 4, g - 3, 2, SHOPC[(i + 3) % 5]); }
  };
  /* ---------- Day 3 ---------- */
  SC['3-1'] = (x, g, n) => { X.sakura(x - 44, g, 34); X.sakura(x + 46, g, 28); BUILD.costume(x, g, n); X.lantern(x - 30, g - 40, '#d93a2b'); X.lantern(x + 30, g - 40, '#d93a2b'); };
  SC['3-2'] = (x, g) => {
    for (let i = 0; i < 7; i++) { X.lantern(x - 48 + i * 16, g - 60 + (i % 2) * 3, '#d93a2b'); }
    R(x - 54, g - 53, 108, 1, '#333');
    for (const s of [-30, 24]) { R(x + s - 16, g - 20, 32, 20, '#7a4a2a'); for (let i = 0; i < 4; i++) { R(x + s - 18 + i * 9, g - 32, 9, 12, i % 2 ? '#fff' : '#d93a2b'); } R(x + s - 18, g - 20, 36, 1, '#4a2a18'); X.bowl(x + s - 6, g - 16, '#c9801a'); X.bowl(x + s + 6, g - 16, '#c9801a'); }
    X.smoke(x - 30, g - 34, 3);
  };
  SC['3-3'] = (x, g) => {
    X.tri(x + 38, g - 62, 20, 8, '#3b3b4f');
    for (let k = 0; k < 5; k++) { const w = 20 - k * 3, y = g - 8 - k * 11; R(x + 38 - (w - 6) / 2, y - 9, w - 6, 9, '#b3452e'); R(x + 38 - w / 2 - 1, y - 11, w + 2, 2, '#3b3b4f'); }
    R(x - 28, g - 40, 56, 5, '#2b2b3a'); R(x - 32, g - 44, 64, 5, '#3b3b4f'); R(x - 24, g - 36, 5, 36, '#d93a2b'); R(x + 20, g - 36, 5, 36, '#d93a2b'); R(x - 24, g - 36, 48, 4, '#d93a2b');
    const sw = Math.round(Math.sin(T_ * 2) * 1);
    R(x - 8 + sw, g - 36, 16, 3, '#222'); R(x - 8 + sw, g - 33, 16, 22, '#e0392b'); R(x - 8 + sw, g - 27, 16, 2, '#222'); R(x - 8 + sw, g - 19, 16, 2, '#222'); R(x - 8 + sw, g - 11, 16, 3, '#222'); lab('雷門', x + sw, g - 31, '#fff3c0', 8);
  };
  SC['3-4'] = (x, g) => {
    R(x - 24, g - 34, 48, 34, '#ffd9e6'); R(x - 26, g - 38, 52, 5, '#ff8fb8'); X.sign(x, g - 52, 38, 11, '#fff', '#d9568a', '護手霜', 8);
    X.window(x - 20, g - 28, 22, 18, '#fff0f6'); for (let i = 0; i < 4; i++) { R(x - 18 + i * 5, g - 22, 3, 10, SHOPC[i]); R(x - 18 + i * 5, g - 24, 3, 2, '#fff'); }
    R(x + 6, g - 26, 14, 24, '#f6c0d6'); R(x + 10, g - 20, 6, 6, '#ff5a8a'); R(x + 8, g - 18, 10, 2, '#ff5a8a'); R(x + 12, g - 22, 2, 10, '#ff5a8a');
  };
  SC['3-5'] = (x, g) => {
    R(x - 24, g - 30, 48, 30, '#fff3d6'); R(x - 26, g - 34, 52, 5, '#e8a24a'); R(x - 18, g - 56, 36, 20, '#e8a24a'); R(x - 18, g - 56, 36, 3, '#ffd37a'); R(x - 14, g - 52, 28, 14, '#ffe9a8'); R(x - 14, g - 52, 28, 5, '#8a4a1a'); R(x - 1, g - 58, 3, 3, '#d9382c');
    X.window(x - 20, g - 26, 40, 16, '#fff'); const cs = ['#ffe27a', '#e8a24a', '#ffb0c8', '#9be37a', '#d9a0ff', '#8a4a1a']; for (let i = 0; i < 6; i++) { R(x - 18 + i * 6, g - 22, 5, 7, '#fff'); R(x - 17 + i * 6, g - 20, 3, 4, cs[i]); }
  };
  SC['3-6'] = (x, g) => {
    X.skytree(x + 34, g - 14, 76); R(x - 30, g - 22, 56, 22, '#d6dce8'); R(x - 32, g - 26, 60, 5, '#6f7ea8'); X.window(x - 26, g - 18, 14, 10); X.noren(x - 6, g - 22, 18, '#e8812a');
    X.bowl(x - 38, g - 8, '#ffd34d'); X.smoke(x - 38, g - 12, 2);
  };
  SC['3-7'] = (x, g) => {
    X.skytree(x + 6, g - 16, 90); X.bag(x - 36, g, '#ff9ac8'); X.bag(x + 40, g, '#7a5ad8'); R(x - 16, g - 8, 12, 8, '#f6f6fa'); disc(x - 10, g - 11, 5, '#f6f6fa'); R(x - 12, g - 12, 2, 2, '#222'); R(x - 8, g - 12, 2, 2, '#222'); R(x - 15, g - 13, 2, 5, '#222'); R(x - 5, g - 13, 2, 5, '#222');
  };
  SC['3-7b'] = (x, g) => {
    R(x - 38, g - 40, 76, 40, '#2a4fb5'); R(x - 40, g - 44, 80, 5, '#6aa0ff'); X.sign(x, g - 58, 46, 11, '#14102e', '#9ad8ff', '水族館', 8);
    R(x - 32, g - 34, 64, 26, '#0f2a6a'); for (let i = 0; i < 6; i++) { const jx = x - 26 + i * 10, jy = g - 24 + Math.round(Math.sin(T_ * 2 + i) * 3); disc(jx, jy, 3, '#ff9ae0'); R(jx - 1, jy + 3, 1, 4, '#ff9ae0'); R(jx + 1, jy + 3, 1, 4, '#ff9ae0'); }
    R(x + 6, g - 14, 5, 2, '#ff8a2a'); R(x + 11, g - 15, 2, 4, '#ff8a2a'); R(x - 20, g - 10, 4, 2, '#ffd34d');
  };
  SC['1-2b'] = (x, g, n) => {
    SC['1-2'](x, g, n);
    for (let i = 0; i < 14; i++) { const lx = x - 50 + i * 7 + ((i * 5) % 4), ly = g + 14 + ((i * 3) % 5); R(lx, ly, 2, 1, (i + (T_ * 2 | 0)) % 5 === 0 ? '#fff3b0' : '#ffd27a'); }
  };
  SC['1-3b'] = (x, g) => {
    R(x - 44, g - 48, 88, 4, '#4a4f6a'); R(x - 42, g - 44, 3, 44, '#6a6f8a'); R(x + 39, g - 44, 3, 44, '#6a6f8a');
    X.sign(x, g - 62, 46, 12, '#14102e', '#ffd34d', '日暮里', 9);
    R(x - 34, g - 28, 68, 20, '#f6f8fb'); R(x - 34, g - 17, 68, 4, '#244fa0'); R(x - 34, g - 10, 68, 2, '#9aa6b4');
    for (let i = 0; i < 5; i++) R(x - 29 + i * 12, g - 25, 8, 6, '#9fc8ff'); R(x + 34, g - 24, 3, 16, '#f6f8fb'); disc(x - 24, g - 5, 2, '#222'); disc(x + 24, g - 5, 2, '#222');
  };
  SC['7-1b'] = SC['1-3b'];
  SC['3-3b'] = (x, g) => {
    for (let k = 0; k < 5; k++) { const w = 34 - k * 5, y = g - 8 - k * 10; R(x - (w - 8) / 2, y - 9, w - 8, 9, '#b3452e'); R(x - w / 2 - 2, y - 11, w + 4, 3, '#3b3b4f'); R(x - w / 2 - 4, y - 13, 2, 2, '#3b3b4f'); R(x + w / 2 + 2, y - 13, 2, 2, '#3b3b4f'); }
    R(x, g - 70, 1, 8, '#c9a227'); X.lantern(x - 46, g - 30, '#d93a2b'); X.lantern(x + 46, g - 30, '#d93a2b'); X.sakura(x - 52, g, 24);
  };
  SC['4-7b'] = (x, g) => {
    X.tokyoTower(x - 26, g, 82, true);
    R(x + 8, g - 76, 22, 76, '#3a4a7a'); R(x + 8, g - 76, 22, 3, '#7a9ad0'); for (let j = 0; j < 9; j++) R(x + 10, g - 70 + j * 8, 18, 4, j % 2 === 0 ? '#ffe9a0' : '#5a70a8'); R(x + 18, g - 82, 1, 6, '#ddd');
    X.block(x + 44, g, 14, 36, '#34406a', 4, 2, '#ffe9a0'); disc(x + 46, g - 74, 4, '#fff6c8'); R(x - 44, g - 70, 1, 1, '#fff'); R(x - 8, g - 66, 1, 1, '#fff'); R(x + 36, g - 60, 1, 1, '#fff');
  };
  SC['3-8'] = (x, g) => {
    X.apt(x, g, '#e6dccd'); R(x + 30, g - 20, 7, 12, '#e0a860'); X.tri(x + 33, g - 8, 7, 8, '#e0a860'); R(x + 29, g - 28, 9, 9, '#6a3a1a'); R(x + 31, g - 31, 5, 4, '#8a5a2a');
    R(x - 36, g - 6, 6, 6, '#e8506a'); R(x - 36, g - 8, 6, 2, '#ffd34d');
  };
  /* ---------- Day 4 ---------- */
  SC['4-1'] = (x, g) => {
    X.tree(x - 44, g, 30, '#3f9a4a'); X.tree(x + 46, g, 26, '#4fb85a');
    R(x - 28, g - 22, 56, 22, '#f3ecd8'); R(x - 28, g - 22, 56, 2, '#a07a4a'); for (let i = 0; i < 6; i++) R(x - 24 + i * 9, g - 20, 2, 20, '#8a6a4a');
    X.tri(x, g - 54, 26, 14, '#3a6a5a'); R(x - 10, g - 40, 20, 18, '#f3ecd8'); disc(x, g - 32, 5, '#fff'); R(x, g - 36, 1, 5, '#222'); R(x, g - 32, 3, 1, '#222');
    X.tri(x - 22, g - 36, 14, 10, '#3a6a5a'); X.tri(x + 22, g - 36, 14, 10, '#3a6a5a');
    X.vend(x + 36, g, '#6a6a7a'); R(x + 33, g - 17, 6, 5, '#ffd34d'); lab('¥', x + 36, g - 18, '#7a4b00', 6);
  };
  SC['4-2'] = (x, g) => {
    for (let i = 0; i < 4; i++) X.tree(x - 50 + i * 34 + (i % 2) * 6, g, 52 + (i % 3) * 6, '#2f6a3a');
    X.torii(x, g, 34, 48, '#8a4a2a', '#2b2018');
    for (let i = 0; i < 4; i++) { R(x + 40, g - 10 - i * 9, 14, 9, '#b3452e'); R(x + 40, g - 10 - i * 9, 14, 1, '#e8a060'); R(x + 44, g - 8 - i * 9, 6, 2, '#fff'); }
  };
  SC['4-3'] = (x, g) => {
    for (let i = 0; i < 3; i++) X.pine(x - 48 + i * 52, g, 44, '#2f6a3a');
    X.torii(x, g, 22, 34, '#d93a2b'); R(x - 26, g - 12, 5, 12, '#9aa0a6'); R(x - 27, g - 15, 7, 3, '#7b8188'); R(x + 21, g - 12, 5, 12, '#9aa0a6'); R(x + 20, g - 15, 7, 3, '#7b8188');
    const gx = x + 40; R(gx - 6, g - 7, 12, 3, '#6a6a7a'); disc(gx - 5, g - 3, 3, '#444'); disc(gx + 5, g - 3, 3, '#444'); R(gx - 3, g - 15, 6, 8, '#9a6ab8'); R(gx - 2, g - 20, 4, 5, '#f2c8a2'); R(gx - 3, g - 22, 6, 3, '#eee'); R(gx + 5, g - 14, 1, 11, '#8a6a4a');
  };
  SC['4-4'] = (x, g) => {
    R(x - 26, g - 28, 52, 28, '#fff3d6'); R(x - 29, g - 34, 58, 7, '#2f8f5b'); for (let i = 0; i < 7; i++) R(x - 29 + i * 9, g - 34, 5, 7, '#d9382c');
    X.sign(x, g - 50, 34, 14, '#d9382c', '#fff', '', 8);
    R(x - 8, g - 46, 16, 3, '#e8a24a'); R(x - 8, g - 43, 16, 2, '#4a8a3a'); R(x - 8, g - 41, 16, 3, '#6a3a1a'); R(x - 8, g - 38, 16, 2, '#e8a24a');
    X.window(x - 22, g - 22, 12, 11); R(x + 2, g - 20, 12, 20, '#5a3a22'); R(x + 4, g - 18, 8, 6, '#ffe27a'); X.smoke(x + 20, g - 30, 2);
    X.bag(x - 36, g, '#d9382c');
  };
  SC['4-5'] = (x, g) => {
    R(x - 28, g - 40, 56, 40, '#ffe0ec'); R(x - 30, g - 44, 60, 5, '#23202e'); X.sign(x, g - 58, 40, 12, '#23202e', '#ff7ab8', 'COSME', 8);
    X.window(x - 24, g - 34, 48, 20, '#fff0f6'); for (let i = 0; i < 8; i++) { R(x - 22 + i * 6, g - 28, 3, 8, SHOPC[i % 5]); R(x - 22 + i * 6, g - 30, 3, 2, '#ddd'); }
    R(x - 24, g - 22, 48, 1, '#d9a0b8');
    X.bag(x - 40, g + 2, '#ff7ab8'); X.bag(x - 33, g + 2, '#fff'); X.bag(x + 36, g + 2, '#ffd34d'); X.bag(x + 43, g + 2, '#7ff3ff'); X.bag(x + 39, g - 5, '#e8506a');
  };
  SC['4-6'] = (x, g) => {
    R(x - 46, g - 62, 26, 62, '#d9cfc4'); for (let j = 0; j < 7; j++) R(x - 46, g - 60 + j * 8, 26, 3, '#c0382b'); R(x - 46, g - 62, 26, 2, '#a02a2a');
    X.block(x + 12, g, 34, 40, '#2a3a6a', 4, 4, '#7ff3ff'); X.sign(x + 12, g - 50, 32, 9, '#ffd34d', '#1b2a8a', '激安', 8);
    R(x - 18, g + 1, 38, 1, '#fff'); for (let i = 0; i < 6; i++) R(x - 18 + i * 7, g - 2, 4, 4, '#fff');
    const hx = x - 14; R(hx - 5, g - 8, 10, 8, '#7a6a5a'); R(hx + 3, g - 14, 5, 6, '#7a6a5a'); R(hx + 6, g - 16, 2, 3, '#7a6a5a'); R(hx - 7, g - 10, 3, 5, '#7a6a5a'); R(hx - 5, g - 2, 10, 2, '#9a9aa8');
  };
  SC['4-7'] = (x, g) => {
    X.glow(x, g, 124, 84, '255,140,60'); X.tokyoTower(x - 26, g, 82, true);
    R(x + 8, g - 76, 22, 76, '#5a7aaa'); R(x + 8, g - 76, 22, 3, '#9ac0ee'); for (let j = 0; j < 9; j++) R(x + 10, g - 70 + j * 8, 18, 4, j % 3 === 0 ? '#ffe9a0' : '#9ac0ee'); R(x + 18, g - 82, 1, 6, '#ddd');
    X.block(x + 44, g, 14, 36, '#4a5a8a', 4, 2, '#ffe9a0');
  };
  SC['4-8'] = (x, g) => {
    R(x - 26, g - 30, 52, 30, '#3a2a22'); R(x - 29, g - 36, 58, 7, '#8a2a1a'); X.sign(x, g - 52, 40, 13, '#d9382c', '#fff', '焼肉', 10);
    X.noren(x - 12, g - 22, 24, '#2a1a12'); X.lantern(x - 36, g - 28, '#d9382c'); X.lantern(x + 36, g - 28, '#d9382c');
    R(x + 30, g - 8, 14, 8, '#222'); R(x + 31, g - 9, 12, 1, '#c9801a'); R(x + 33, g - 11, 3, 2, '#ff5a5a'); R(x + 38, g - 11, 3, 2, '#ff8a7a'); X.smoke(x + 36, g - 14, 4);
    R(x - 24, g - 14, 8, 5, '#8a2a3a'); R(x - 23, g - 13, 6, 1, '#ffb0b0'); R(x - 44, g - 4, 4, 4, '#e84f6b');
  };
  SC['4-9'] = (x, g) => {
    X.apt(x, g, '#e6dccd'); const bc = ['#ffd34d', '#4aa3df', '#ff7ab8', '#e84f6b', '#7ff3ff', '#6cc070'];
    for (let i = 0; i < 6; i++) X.bag(x - 42 + i * 5 + (i > 2 ? 40 : 0), g + 2 - (i % 2) * 3, bc[i]); R(x + 30, g - 3, 8, 3, '#fff');
  };
  /* ---------- Day 5 ---------- */
  SC['5-1'] = (x, g) => {
    R(x - 36, g - 44, 4, 44, '#6a4a2a'); R(x + 32, g - 44, 4, 44, '#6a4a2a'); R(x - 38, g - 50, 76, 8, '#e8812a'); X.sign(x, g - 62, 40, 12, '#fff', '#c0392b', '築地', 9);
    for (const [s, c] of [[-30, '#4aa3df'], [2, '#d9382c'], [-14, '#2f8f5b'], [18, '#e8812a']]) { R(x + s - 7, g - 28, 15, 5, c); R(x + s - 7, g - 28, 15, 1, '#fff'); }
    for (let i = 0; i < 4; i++) { R(x - 30 + i * 16, g - 12, 12, 8, '#cfe8f4'); R(x - 28 + i * 16, g - 11, 3, 2, '#ff7a5a'); R(x - 23 + i * 16, g - 10, 4, 2, '#ffd0a0'); R(x - 26 + i * 16, g - 8, 5, 2, '#d9382c'); }
    R(x + 44, g - 6, 8, 3, '#e8506a'); for (let i = 0; i < 5; i++) X.person(x - 30 + i * 15, g + 8, SHOPC[i], i % 2 ? '#2b1b3a' : '#7a5468');
  };
  SC['5-2'] = (x, g) => {
    X.pine(x - 48, g, 46, '#2f6a3a'); X.torii(x - 6, g, 24, 36, '#d93a2b'); R(x - 26, g - 14, 5, 14, '#9aa0a6'); R(x + 14, g - 14, 5, 14, '#9aa0a6');
    for (let i = 0; i < 5; i++) X.person(x + 4 + i * 11, g + 6, SHOPC[(i + 2) % 5], i % 2 ? '#2b1b3a' : '#4a2f3f');
    for (let i = 0; i < 5; i++) { const cx = x + 10 + i * 11; X.tri(cx, g + 1, 5, 6, '#ff8a1a'); R(cx - 1, g + 3, 3, 1, '#fff'); }
  };
  SC['5-3'] = (x, g) => {
    R(x - 30, g - 34, 38, 34, '#e9dfe8'); R(x - 32, g - 38, 42, 5, '#8e7a9c'); X.sign(x - 11, g - 52, 34, 11, '#7a1f2a', '#fff', '文具', 9);
    X.window(x - 26, g - 28, 14, 14); X.window(x - 8, g - 28, 14, 14); R(x - 24, g - 20, 10, 5, '#d9382c'); R(x - 6, g - 20, 10, 5, '#4aa3df');
    R(x + 14, g - 56, 12, 56, '#c9bfd6'); R(x + 12, g - 62, 16, 7, '#8e7a9c'); R(x + 18, g - 70, 4, 8, '#8e7a9c'); disc(x + 20, g - 42, 5, '#fff'); R(x + 20, g - 46, 1, 5, '#222'); R(x + 20, g - 42, 3, 1, '#222');
    X.luggage(x + 42, g, '#2a5fd6', 14, 22);
  };
  SC['5-4'] = (x, g) => {
    R(x - 26, g - 26, 52, 26, '#fff3d6'); R(x - 29, g - 32, 58, 7, '#e8812a'); X.sign(x, g - 48, 40, 14, '#e8812a', '#fff', '牛丼', 9);
    X.window(x - 22, g - 20, 12, 10); X.noren(x - 4, g - 22, 18, '#e8812a');
    R(x + 30, g - 18, 10, 18, '#6a6a7a'); R(x + 32, g - 16, 6, 5, '#7ff3ff'); for (let i = 0; i < 3; i++) R(x + 32, g - 9 + i * 2, 6, 1, SHOPC[i]);
    R(x - 42, g - 10, 12, 4, '#222'); R(x - 40, g - 12, 8, 2, '#c0392b'); X.smoke(x - 36, g - 12, 3);
  };
  /* ---------- Day 6 ---------- */
  SC['6-1'] = (x, g) => {
    R(x - 26, g - 32, 52, 32, '#8a1f1f'); R(x - 29, g - 38, 58, 6, '#ffd34d'); X.sign(x, g - 54, 42, 13, '#c0392b', '#ffd34d', '新仙', 10);
    X.window(x - 22, g - 26, 24, 16, '#ffe6c0'); for (let i = 0; i < 3; i++) { R(x - 18 + i * 8, g - 26, 1, 4, '#333'); R(x - 20 + i * 8, g - 22, 5, 8, '#8a4a1a'); R(x - 19 + i * 8, g - 22, 3, 2, '#c9801a'); }
    X.lantern(x - 36, g - 30, '#d9382c'); X.lantern(x + 36, g - 30, '#d9382c'); R(x + 6, g - 16, 14, 16, '#5a1a1a'); R(x + 12, g - 14, 2, 12, '#ffd34d');
  };
  SC['6-2'] = (x, g) => {
    X.tree(x - 48, g, 40, '#2f6a3a'); X.tree(x + 50, g, 34, '#3f8a4a'); X.torii(x, g, 22, 30, '#d93a2b');
    X.cat(x - 24, g, '#8d93a0'); R(x - 19, g - 8, 4, 4, '#8d93a0'); X.cat(x + 26, g, '#8d93a0');
    R(x - 8, g - 8, 7, 8, '#fff'); disc(x - 5, g - 5, 2, '#ffd34d'); R(x + 1, g - 8, 7, 8, '#2a2a4a'); disc(x + 4, g - 5, 2, '#fff');
  };
  SC['6-3'] = (x, g) => {
    R(x - 32, g - 40, 64, 40, '#c9a47a'); R(x - 34, g - 44, 68, 5, '#8a5a3c'); X.sign(x, g - 58, 50, 12, '#c0392b', '#ffd34d', '中野', 10);
    R(x - 18, g - 30, 36, 30, '#2a1f35'); R(x - 14, g - 26, 28, 26, '#4a3a5a');
    for (let i = 0; i < 4; i++) X.gacha(x - 24 + i * 16, g, SHOPC[i % 5]);
    for (let i = 0; i < 5; i++) X.lantern(x - 30 + i * 15, g - 42, '#d93a2b');
  };
  SC['6-4'] = (x, g) => {
    R(x - 24, g - 30, 48, 30, '#f4e8d0'); R(x - 27, g - 36, 54, 6, '#2a4a8a'); X.sign(x - 6, g - 50, 38, 12, '#2a4a8a', '#fff', '韓式料理', 8); R(x - 8, g - 24, 12, 24, '#5a3a22'); X.window(x - 22, g - 22, 10, 10);
    X.vend(x + 24, g, '#7a8aa8'); X.vend(x + 36, g, '#a8a8b8'); for (let i = 0; i < 3; i++) R(x + 20 + i * 2, g - 17, 1, 6, ['#fff', '#4aa3df', '#2f8f5b'][i]);
  };
  SC['6-5'] = (x, g) => {
    R(x - 56, g - 12, 112, 12, '#cfd5de'); R(x - 56, g - 10, 112, 3, '#e8812a'); for (let i = 0; i < 9; i++) R(x - 52 + i * 12, g - 9, 8, 5, '#bfe8ff');
    X.tree(x - 44, g, 44, '#6cc070'); X.tree(x + 46, g, 40, '#5fb85a');
    R(x - 22, g - 38, 28, 38, '#a07a5a'); disc(x - 8, g - 40, 14, '#7a9a5a'); R(x - 16, g - 20, 12, 20, '#4a2a1a'); disc(x - 10, g - 20, 6, '#4a2a1a'); R(x - 14, g - 18, 8, 16, '#ffd37a'); X.window(x - 20, g - 34, 6, 6, '#ffe9a0'); X.window(x - 2, g - 34, 6, 6, '#ffe9a0');
    R(x + 12, g - 26, 26, 26, '#f6e9e0'); R(x + 10, g - 30, 30, 5, '#e8a0b8'); R(x + 20, g - 18, 6, 6, '#ffd34d'); R(x + 22, g - 12, 2, 3, '#ffd34d'); R(x + 28, g - 18, 5, 5, '#ff7a8a');
  };
  SC['6-6'] = (x, g) => {
    R(x - 26, g - 32, 52, 32, '#7a1f1f'); R(x - 29, g - 38, 58, 6, '#ffd34d'); X.sign(x, g - 54, 42, 13, '#c0392b', '#ffd34d', '石庫門', 9);
    R(x - 20, g - 24, 40, 24, '#5a1414'); R(x - 3, g - 24, 6, 24, '#ffd34d'); X.lantern(x - 36, g - 30, '#d9382c'); X.lantern(x + 36, g - 30, '#d9382c');
    for (let i = 0; i < 3; i++) { R(x + 30, g - 6 - i * 5, 12, 5, '#d9a860'); R(x + 30, g - 6 - i * 5, 12, 1, '#f0d090'); } X.smoke(x + 36, g - 20, 3);
  };
  /* ---------- Day 7 ---------- */
  SC['6-7'] = (x, g) => {
    R(x - 30, g - 34, 60, 34, '#1c3f9a'); R(x - 33, g - 40, 66, 6, '#ffd21f');
    X.sign(x, g - 56, 46, 14, '#ffd21f', '#c4161c', '驚安', 10);
    R(x - 26, g - 28, 24, 18, '#fff4c0'); for (let i = 0; i < 4; i++) R(x - 24 + i * 6, g - 26 + (i % 2) * 6, 4, 5, SHOPC[i % SHOPC.length]);
    R(x + 4, g - 26, 18, 26, '#8fd3ff'); R(x + 13, g - 26, 1, 26, '#1c3f9a');
    X.luggage(x - 42, g, '#f4f4f8', 12, 18);
    X.person(x + 42, g, '#7a5ad8', '#2b1b3a'); R(x + 45, g - 8, 7, 4, '#b5651d'); R(x + 50, g - 13, 1, 6, '#5a3a1a');
    const by = Math.round(Math.sin(T_ * 4) * 2);
    R(x + 54, g - 22 + by, 2, 5, '#ffd34d'); R(x + 56, g - 23 + by, 3, 1, '#ffd34d'); R(x + 51, g - 28 - by, 2, 4, '#7ff3ff'); R(x + 53, g - 29 - by, 3, 1, '#7ff3ff');
    R(x + 36, g - 1, 7, 2, '#ffd34d');
  };
  SC['7-1'] = (x, g) => { X.apt(x, g, '#e6dccd'); X.luggage(x + 36, g, '#f4f4f8', 12, 18); X.bag(x - 34, g, '#7a5ad8'); };
  SC['7-2'] = (x, g) => {
    X.fuji(x - 30, g - 26, 70, 36, '#5a6aa0'); X.terminal(x, g, 'NRT', '#d93a2b');
    const px = x - 70 + ((T_ * 18) % 150), py = g - 70 - (px - x + 70) * .18; R(px, py, 14, 3, '#f2f2f2'); R(px + 12, py - 1, 3, 2, '#f2f2f2'); R(px - 3, py - 4, 3, 5, '#ff7a1a'); R(px + 4, py + 3, 7, 1, '#c9ced8');
  };
  SC['7-3'] = (x, g) => {
    X.palm(x - 48, g, 38); X.palm(x + 50, g, 30); X.terminal(x, g, 'KHH'); X.sign(x, g - 62, 54, 11, '#d93a2b', '#fff3b0', '歡迎回家', 8);
    X.luggage(x - 20, g + 6, '#2a5fd6', 12, 20); X.luggage(x - 6, g + 6, '#f4f4f8', 10, 15); for (let i = 0; i < 5; i++) X.bag(x + 8 + i * 6, g + 6, SHOPC[i]);
  };
  SC['7-4'] = (x, g) => {
    R(x - 26, g - 26, 52, 26, '#f2e1c8'); R(x - 32, g - 30, 64, 4, '#b3452e'); R(x - 26, g - 34, 52, 4, '#c45a3e'); R(x - 18, g - 38, 36, 4, '#d06a4a'); R(x - 10, g - 42, 20, 4, '#dc7c58');
    R(x + 14, g - 48, 6, 10, '#8a3a2a'); X.smoke(x + 17, g - 50, 4);
    X.window(x - 22, g - 20, 12, 10, '#ffe9a0'); X.window(x + 10, g - 20, 12, 10, '#ffe9a0'); R(x - 5, g - 20, 10, 20, '#7a4a2a'); R(x + 2, g - 10, 2, 2, '#ffd34d');
    X.cat(x + 36, g, '#e8a35a'); X.cat(x + 47, g, '#5a5a66'); X.tree(x - 44, g, 30, '#4fb85a');
    const hb = Math.round(Math.sin(T_ * 3) * 1.5);
    R(x - 4, g - 52 + hb, 3, 2, '#ff5a7a'); R(x + 1, g - 52 + hb, 3, 2, '#ff5a7a'); R(x - 5, g - 50 + hb, 10, 2, '#ff5a7a'); R(x - 4, g - 48 + hb, 8, 2, '#ff5a7a'); R(x - 2, g - 46 + hb, 4, 2, '#ff5a7a');
  };

  let T_ = 0, camX = 0;

  function drawNode(n) {
    const sx = Math.round(n.x - camX); if (sx < -60 || sx > W + 60) return;
    R(sx - 32, G, 64, 2, 'rgba(0,0,0,.28)');
    (SC[n.key] || BUILD[n.cat])(sx, G, n);
    // 旗幟
    const px = sx - 42, vis = visited.has(n.idx);
    R(px, G - 38, 2, 38, '#e6e6f2');
    const wv = ((T_ * 5 + n.idx) | 0) % 2;
    R(px + 2, G - 38, 11 + wv, 7, vis ? '#ffd34d' : '#ff5a5a'); R(px + 2, G - 32, 7, 1, vis ? '#c9921a' : '#a02a2a');
    ctx.font = '8px "Press Start 2P", monospace'; ctx.textBaseline = 'top';
    ctx.fillStyle = '#000'; ctx.fillText(n.label, px - 6, G - 49); ctx.fillStyle = '#fff'; ctx.fillText(n.label, px - 7, G - 50);
    if (vis) { R(px - 2, G - 58, 2, 2, '#7be26a'); R(px, G - 56, 2, 2, '#7be26a'); R(px + 2, G - 60, 2, 6, '#7be26a'); R(px + 4, G - 62, 2, 4, '#7be26a'); }
  }

  function drawProp(p, P) {
    const sx = Math.round(p.x - camX); if (sx < -20 || sx > W + 20) return;
    const g = G + 9;
    switch (p.k) {
      case 'lamp': R(sx, g - 30, 2, 30, '#40405a'); R(sx - 3, g - 33, 8, 4, '#40405a'); R(sx - 2, g - 29, 6, 2, THEME[p.th].night > .4 || p.th === 'neon' ? '#ffe9a0' : '#ddd'); break;
      case 'vend': { const c = SHOPC[p.c]; R(sx - 6, g - 22, 12, 22, c); R(sx - 4, g - 20, 8, 10, '#bfe8ff'); R(sx - 4, g - 8, 8, 3, '#222'); for (let i = 0; i < 4; i++) R(sx - 3 + i * 2, g - 19, 1, 4, SHOPC[(p.c + i) % 5]); break; }
      case 'bush': R(sx - 8, g - 10, 16, 10, '#3f9a4a'); R(sx - 6, g - 13, 12, 5, '#4fb85a'); R(sx - 4, g - 8, 2, 2, '#e84f6b'); break;
      case 'bench': R(sx - 9, g - 8, 18, 2, '#8a6a4a'); R(sx - 8, g - 6, 2, 6, '#555'); R(sx + 6, g - 6, 2, 6, '#555'); R(sx - 9, g - 13, 18, 3, '#8a6a4a'); break;
    }
  }

  /* ---------- 角色與粒子 ---------- */
  const player = { x: START_X, dir: 1, moving: false, anim: 0 };
  const fol = { x: START_X - 16, moving: false, anim: 0 };
  let outKeys = ['me_d2', 'fr_d2'];
  function drawChar(set, x, moving, anim, dir, lead, t) {
    const frame = moving ? 1 + (Math.floor(anim) % 2) : 0;
    const bob = moving && Math.floor(anim * 2) % 2 ? -1 : 0;
    const img = spriteSet(set === 'me' ? outKeys[0] : outKeys[1])[frame][dir > 0 ? 0 : 1];
    const fy = G + 26;
    R(x - 5, fy, 10, 2, 'rgba(0,0,0,.3)');
    ctx.drawImage(img, Math.round(x - 6), Math.round(fy - 16 + bob));
    if (lead && !moving) { const by = Math.round(Math.sin(t * 6) * 1.5); ctx.fillStyle = '#ffd34d'; ctx.fillRect(Math.round(x) - 2, fy - 24 + by, 5, 1); ctx.fillRect(Math.round(x) - 1, fy - 23 + by, 3, 1); ctx.fillRect(Math.round(x), fy - 22 + by, 1, 1); }
  }
  const VHAIR = ['#7a4a3a', '#1c1c24'];
  function drawVehicle(vm, vx, dir, pr, t, anim) {
    const fy = G + 26, fl = Math.floor(anim) % 2;
    const RR = (x, y, w, h, c) => R(dir > 0 ? vx + x : vx - x - w, fy + y, w, h, c);
    const head = (x, y, hc) => { RR(x, y, 4, 4, '#ffd9b8'); RR(x, y - 1, 4, 2, hc); RR(x, y + 1, 1, 2, hc); };
    // 速度線
    const L = vm === 'sky' ? 40 : vm === 'train' ? 32 : vm === 'plane' ? 36 : vm === 'bus' ? 30 : 22;
    for (let i = 0; i < 4; i++) { const o = (t * 220 + i * 27) % 46; RR(-L - 4 - o, -6 - i * (vm === 'plane' ? 4 : 5), 10 + i * 3, 1, 'rgba(255,255,255,.45)'); }
    if (vm === 'train') {
      const by = fl ? 0 : 0;
      RR(-30, by - 26, 60, 2, '#aab6bd'); RR(-30, by - 24, 60, 19, '#e8eef2'); RR(-6, by - 30, 12, 1, '#333'); RR(-3, by - 29, 1, 3, '#333'); RR(2, by - 29, 1, 3, '#333');
      RR(-30, by - 12, 60, 3, '#7cc243'); RR(-30, by - 8, 60, 3, '#8b979e');
      for (let i = 0; i < 6; i++) { RR(-27 + i * 9.5, by - 22, 7, 8, '#223a55'); RR(-26 + i * 9.5, by - 21, 5, 6, '#bfe6ff'); }
      head(-16, by - 20, VHAIR[0]); head(-7, by - 20, VHAIR[1]);
      RR(28, by - 24, 2, 19, '#cfd8de'); RR(29, by - 9, 1, 2, '#fff7a0');
      RR(-24, -5, 12, 3, '#2b2b33'); RR(12, -5, 12, 3, '#2b2b33');
      [-22, -16, 14, 20].forEach((x, i) => { RR(x, -3, 3, 3, '#111'); RR(x + ((fl + i) % 2), -2, 1, 1, '#999'); });
    } else if (vm === 'sky') {
      RR(-38, -24, 72, 2, '#d6dde6'); RR(-38, -22, 72, 17, '#f6f8fb'); RR(-38, -12, 72, 5, '#244fa0'); RR(-38, -7, 72, 2, '#9aa6b4');
      RR(34, -21, 3, 16, '#f6f8fb'); RR(37, -19, 2, 13, '#f6f8fb'); RR(39, -15, 2, 9, '#244fa0'); RR(40, -10, 1, 2, '#fff7a0');
      RR(-34, -20, 62, 6, '#1c3560');
      for (let i = 0; i < 8; i++) RR(-33 + i * 7.6, -19, 5, 4, '#9fd3ff');
      head(-22, -19, VHAIR[0]); head(-13, -19, VHAIR[1]);
      RR(-30, -5, 12, 3, '#2b2b33'); RR(14, -5, 12, 3, '#2b2b33');
      [-28, -22, 16, 22].forEach((x, i) => { RR(x, -3, 3, 3, '#111'); RR(x + ((fl + i) % 2), -2, 1, 1, '#999'); });
    } else if (vm === 'bus') {
      const by = fl ? -1 : 0;
      RR(-28, by - 24, 56, 20, '#f4f7f2'); RR(-28, by - 26, 56, 2, '#d5ddd8'); RR(-28, by - 10, 56, 4, '#2f9a5a'); RR(-28, by - 6, 56, 2, '#22764a');
      for (let i = 0; i < 6; i++) RR(-25 + i * 8.6, by - 22, 7, 8, '#2b4a6a'), RR(-24 + i * 8.6, by - 21, 5, 6, '#bfe6ff');
      head(-22, by - 20, VHAIR[0]); head(-13, by - 20, VHAIR[1]); RR(24, by - 22, 4, 12, '#bfe6ff'); RR(27, by - 9, 1, 2, '#fff7a0'); RR(-28, by - 9, 1, 2, '#ff4d4d');
      RR(-6, by - 27, 12, 2, '#2f9a5a'); RR(-4, by - 27, 8, 1, '#fff');
      [-17, 14].forEach((x) => { RR(x, -5, 7, 7, '#111'); RR(x + 2, -3, 3, 3, '#bbb'); if (fl) RR(x + 3, -5, 1, 1, '#bbb'); });
    } else if (vm === 'taxi') {
      const by = fl ? -1 : 0;
      RR(-18, by - 10, 36, 8, '#f2c200'); RR(-10, by - 17, 20, 7, '#f2c200'); RR(-10, by - 18, 20, 1, '#d8a900'); RR(-3, by - 20, 6, 2, '#fff');
      RR(-8, by - 16, 16, 5, '#bfe6ff'); head(-6, by - 15, VHAIR[0]); head(1, by - 15, VHAIR[1]);
      RR(15, by - 8, 3, 2, '#fff7a0'); RR(-18, by - 8, 2, 2, '#ff4d4d'); RR(-18, by - 4, 36, 2, '#c99c00');
      [-12, 6].forEach((x) => { RR(x, -5, 6, 6, '#111'); RR(x + 2, -3, 2, 2, '#bbb'); if (fl) RR(x + 2, -5, 2, 1, '#bbb'); });
    } else if (vm === 'plane') {
      const alt = Math.min(fy - 34, Math.pow(Math.sin(Math.PI * clamp(pr, 0, 1)), .6) * 48);
      if (alt > 2) R(vx - 16 * (1 - alt / 70), fy + 1, 32 * (1 - alt / 70), 2, 'rgba(0,0,0,.22)');
      const ay = -alt, tilt = clamp(Math.cos(Math.PI * pr) * -2, -2, 2) | 0;
      for (let i = 0; i < 5; i++) RR(-38 - i * 8, ay - 5 + tilt + (i % 2), 5 - (i >> 1), 2, 'rgba(255,255,255,' + (.6 - i * .11).toFixed(2) + ')');
      RR(-33, ay - 18 + tilt, 5, 10, '#ff6a00'); RR(-35, ay - 10 + tilt, 8, 2, '#ffd0b0');
      RR(-33, ay - 9 + tilt, 66, 8, '#fff'); RR(33, ay - 8 + tilt, 3, 5, '#fff'); RR(36, ay - 7 + tilt, 1, 3, '#cfd8de');
      RR(-33, ay - 4 + tilt, 66, 1, '#ff6a00');
      for (let i = 0; i < 9; i++) RR(-24 + i * 5, ay - 7 + tilt, 2, 2, '#4a6a9c');
      RR(-6, ay - 2 + tilt, 20, 2, '#cfd8de'); RR(-10, ay + tilt, 18, 2, '#aab6c2'); RR(2, ay + 2 + tilt, 7, 3, '#8a949c');
      RR(30, ay - 8 + tilt, 3, 2, '#7bb7ff');
    }
  }
  function drawRail() {
    const fy = G + 26;
    let a = Math.round(Math.min(tr.startX, tr.tgt) - camX) - 14, b = Math.round(Math.max(tr.startX, tr.tgt) - camX) + 14;
    a = Math.max(0, a); b = Math.min(W, b); if (b <= a) return;
    for (let wx = Math.floor((camX + a) / 5) * 5; wx < camX + b; wx += 5) { const sx = wx - camX; if (sx >= a && sx < b) R(sx, fy + 2, 2, 3, '#4b3a2c'); }
    R(a, fy + 1, b - a, 1, '#a4aeb6'); R(a, fy + 4, b - a, 1, '#5b6770');
  }
  const parts = [];
  function burst(wx, n) { for (let i = 0; i < n; i++) parts.push({ x: wx + (Math.random() - .5) * 24, y: G - 26, vx: (Math.random() - .5) * 40, vy: -70 - Math.random() * 50, life: 1 }); }
  function drawParts(dt) {
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.life -= dt * 1.1; p.vy += 260 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.life <= 0) { parts.splice(i, 1); continue; }
      const sx = Math.round(p.x - camX), w = (Math.floor(p.life * 10) % 2) ? 5 : 3;
      R(sx - (w >> 1), p.y, w, 5, '#ffd34d'); R(sx - (w >> 1), p.y, w, 1, '#fff3b0');
    }
  }

  /* ---------- 天空 ---------- */
  function drawSky(P, t, dk) {
    const bands = 12;
    for (let i = 0; i < bands; i++) { const y0 = Math.floor(G * i / bands), y1 = Math.floor(G * (i + 1) / bands); R(0, y0, W, y1 - y0 + 1, mixHex(mixHex(P.top, P.bot, i / (bands - 1)), mixHex('#0b0c2e', '#3a2a70', i / (bands - 1)), dk * .86)); }
    if (P.night > .05) {
      ctx.globalAlpha = clamp(P.night, 0, 1);
      for (const s of STARS) { const sx = ((s.x - camX * .05) % W + W) % W; if (Math.sin(t * 2 + s.p) > -.4) R(sx, s.y * G * .75, 1, 1, '#fff'); }
      if (P.night > .6) { disc(W * .16, G * .26, 7, '#fff6d0'); disc(W * .16 + 3, G * .26 - 2, 6, mixHex(P.top, P.bot, .15)); }
      ctx.globalAlpha = 1;
    }
    if (P.sun > .05) { ctx.globalAlpha = clamp(P.sun * (1 - dk), 0, 1); const sy = G * P.sunY; disc(W * .76, sy, 11, '#ffe9a8'); disc(W * .76, sy, 8, '#fff6d0'); ctx.globalAlpha = 1; }
    ctx.globalAlpha = clamp(P.cloud, 0, 1);
    for (const c of CLOUDS) {
      const span = W + 160, sx = (((c.x - camX * .12 + t * c.v) % span) + span) % span - 80, cy = 6 + c.y * Math.max(10, G * .5 - 12);
      R(sx + 5, cy + 5, c.w - 10, 5, '#fff'); R(sx, cy + 8, c.w, 5, '#fff'); R(sx + 10, cy + 1, c.w * .45, 6, '#fff'); R(sx, cy + 11, c.w, 2, '#dfe9f7');
    }
    ctx.globalAlpha = 1;
  }

  /* =====================================================================
     狀態與 HUD
  ===================================================================== */
  const visited = new Set(), clearedDays = new Set();
  let pos = -1, arrived = -1, coins = 0;
  const dlgBody = $('#dlg-body'), banner = $('#banner'), titleEl = $('#title'), clearEl = $('#clear');
  const wnav = $('#worlds');
  days.forEach((d, i) => {
    const b = document.createElement('button'); b.className = 'wbtn'; b.dataset.day = i; b.type = 'button';
    const md = d.date.slice(5).replace('-0', '-').replace('-', '/');
    b.innerHTML = 'W' + (i + 1) + '<small>' + md + '</small>';
    b.title = WORLDS[i].name + '・' + WORLDS[i].sub;
    b.addEventListener('click', () => { setPos(dayRange[i].first); });
    wnav.appendChild(b);
  });
  function updateHud() {
    $('#st-stage').textContent = visited.size + '/' + N;
    const cur = pos < 0 ? -1 : pos >= N ? 6 : nodes[pos].day;
    wnav.querySelectorAll('.wbtn').forEach((b) => {
      const d = +b.dataset.day, rg = dayRange[d]; let all = true;
      for (let i = rg.first; i <= rg.last; i++) if (!visited.has(i)) { all = false; break; }
      b.classList.toggle('cur', d === cur); b.classList.toggle('done', all);
    });
  }

  /* ---------- 音效 ---------- */
  let AC = null, sndOn = true;
  try { sndOn = localStorage.getItem('tq-snd') !== '0'; } catch (e) { /* 無儲存空間也沒關係 */ }
  function ac() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; } } if (AC && AC.state === 'suspended') AC.resume().catch(() => {}); return AC; }
  function tone(f, d, type, vol, delay) {
    if (!sndOn) return; const a = ac(); if (!a) return;
    try { const o = a.createOscillator(), g = a.createGain(), t0 = a.currentTime + (delay || 0); o.type = type || 'square'; o.frequency.value = f; g.gain.setValueAtTime(vol || .035, t0); g.gain.exponentialRampToValueAtTime(.0001, t0 + d); o.connect(g); g.connect(a.destination); o.start(t0); o.stop(t0 + d + .03); } catch (e) { /* ignore */ }
  }
  const sfx = {
    arrive() { tone(660, .08); tone(880, .14, 'square', .035, .08); },
    coin() { tone(988, .07, 'square', .03, .16); tone(1319, .16, 'square', .03, .23); },
    world() { [523, 659, 784, 1047].forEach((f, i) => tone(f, .14, 'square', .04, i * .1)); },
    clear() { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, .18, 'square', .045, i * .13)); },
    step() { tone(180, .03, 'triangle', .02); },
    ride(vm) { if (vm === 'plane') tone(70, .12, 'triangle', .02); else if (vm === 'taxi') tone(130, .05, 'square', .012); else tone(95, .06, 'triangle', .02); },
    depart(vm) {
      if (vm === 'plane') [330, 392, 494, 659].forEach((f, i) => tone(f, .16, 'triangle', .03, i * .08));
      else if (vm === 'taxi') { tone(520, .08, 'square', .025); tone(520, .1, 'square', .025, .13); }
      else { tone(784, .1, 'square', .025); tone(988, .22, 'square', .025, .11); }
    }
  };
  const sndBtn = $('#snd');
  const syncSnd = () => { sndBtn.classList.toggle('off', !sndOn); sndBtn.setAttribute('aria-pressed', String(sndOn)); };
  syncSnd();
  sndBtn.addEventListener('click', () => { sndOn = !sndOn; try { localStorage.setItem('tq-snd', sndOn ? '1' : '0'); } catch (e) { /* ignore */ } syncSnd(); if (sndOn) sfx.coin(); });

  /* ---------- 橫幅 ---------- */
  let bnTimer = 0;
  function showBanner(html, ms) {
    clearTimeout(bnTimer); banner.innerHTML = '<div class="bn">' + html + '</div>';
    const el = banner.firstChild; el.style.setProperty('--d', ms + 'ms'); void el.offsetWidth; el.classList.add('show');
    bnTimer = setTimeout(() => { banner.innerHTML = ''; }, ms + 50);
  }
  const WK = ['日', '一', '二', '三', '四', '五', '六'];
  const dateLabel = (ds) => { const [y, m, d] = ds.split('-').map(Number); return y + '/' + String(m).padStart(2, '0') + '/' + String(d).padStart(2, '0') + '（' + WK[new Date(Date.UTC(y, m - 1, d)).getUTCDay()] + '）'; };

  /* ---------- 對話框 ---------- */
  let typeTimer = 0;
  function typeText(el, text) {
    clearInterval(typeTimer); let i = 0; el.textContent = ''; el.classList.add('typing');
    const done = () => { clearInterval(typeTimer); el.textContent = text; el.classList.remove('typing'); };
    typeTimer = setInterval(() => { i += 1; el.textContent = text.slice(0, i); if (i >= text.length) done(); }, 22);
    el.onclick = done;
  }
  const lightbox = $('#lightbox'), lbImg = $('#lb-img');
  function openLightbox(src, w, h) {
    const sc = Math.max(2, Math.floor(Math.min(innerWidth * .92 / w, innerHeight * .78 / h)));
    lbImg.src = src; lbImg.style.width = (w * sc) + 'px'; lbImg.style.height = (h * sc) + 'px';
    lightbox.hidden = false; sfx.coin();
  }
  lightbox.addEventListener('click', () => { lightbox.hidden = true; });
  addEventListener('keydown', (e) => { if (!lightbox.hidden && (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.stopImmediatePropagation(); lightbox.hidden = true; } }, true);
  function showTravel(i) {
    const n = nodes[i];
    clearInterval(typeTimer);
    const ic = IC[n.vm === 'sky' ? 'train' : (n.vm || 'walk')] || IC.walk;
    dlgBody.innerHTML = '<div class="travel"><img class="ic" src="' + ic + '" alt=""><div>前往 <b>STAGE ' + n.label + '</b><br>' + esc(n.name) + '</div></div>';
    dlgBody.classList.remove('pop');
  }
  function renderDialog(i) {
    const n = nodes[i], c = CATS[n.cat];
    const ds = n.date.slice(5).replace('-', '/');
    let h = '<div class="hd"><span class="badge" style="--c:' + c.color + '">STAGE ' + n.label + '</span><span class="cat">' + c.label + '</span><span class="when">' + ds + ' ' + n.time + '</span></div>';
    h += '<h2 class="name">' + esc(n.name) + '</h2><p class="story" id="story"></p>';
    if (n.px.length) h += '<div class="pxrow">' + n.px.map((p, k) => '<button class="pxph" type="button" data-k="' + k + '" aria-label="放大第 ' + (k + 1) + ' 張像素照片"><img src="' + p[0] + '" width="' + p[1] + '" height="' + p[2] + '" alt="' + esc(n.name) + ' 像素照片 ' + (k + 1) + '"></button>').join('') + '</div>';
    dlgBody.innerHTML = h; dlgBody.scrollTop = 0;
    dlgBody.classList.remove('pop'); void dlgBody.offsetWidth; dlgBody.classList.add('pop');
    dlgBody.querySelectorAll('.pxph').forEach((b) => b.addEventListener('click', () => { const p = n.px[+b.dataset.k]; openLightbox(p[0], p[1], p[2]); }));
    typeText($('#story'), n.story || c.flavor);
  }


  /* ---------- 通關後飛來的信 ---------- */
  const LETTER_TEXT = "謝謝你把珍貴第一次的出國經驗給了我\n希望你也玩得很開心～\n雖然行程前我和你吵了一架\n但是行程中你的很照顧我\n我弄丟西瓜卡很自責的時候你也想辦法哄我開心\n我真的覺得很幸福\n那幾天你都負責拿很多東西\n然後幫迷迷糊糊的我注意很多東西\n我在買衣服的時候認真提供建議 沒有漏出不耐煩\n真的很感謝你\n這趟旅程是我除了跟家人以外\n第二個自己從規劃到實踐的旅程\n其實我會比較高度緊張因為前任的陰影\n但你帶給我滿滿的安全感\n我真的覺得你很好 我很感動\n無論之後我們如何 \n我都會很珍惜和你、和這趟旅程的記憶\n謝謝你 ";
  const LETTER_SIGN = "-1C";
  function mkEnv(kind) {
    const c = document.createElement('canvas'); c.width = 22; c.height = 16; const x = c.getContext('2d');
    const P = (px, py, w, h, col) => { x.fillStyle = col; x.fillRect(px, py, w, h); };
    const wing = (up) => { for (const m of [0, 1]) { const f = (a, b, w, h, col) => P(m ? 22 - a - w : a, b, w, h, col); if (up) { f(1, 3, 3, 2, '#fff'); f(0, 4, 2, 2, '#fff'); f(2, 5, 2, 1, '#cfdcf0'); } else { f(1, 8, 3, 2, '#fff'); f(0, 7, 2, 2, '#fff'); f(2, 7, 2, 1, '#cfdcf0'); } } };
    if (kind === 'open') {
      P(4, 8, 14, 7, '#7a4b00'); P(5, 9, 12, 5, '#fff3d6');
      P(6, 4, 10, 6, '#7a4b00'); P(7, 5, 8, 5, '#ffffff'); P(8, 6, 6, 1, '#c9b79a'); P(8, 8, 6, 1, '#c9b79a');
      for (let r = 0; r < 4; r++) { const w = 4 + r * 3; P(11 - Math.floor(w / 2), r, w, 1, '#7a4b00'); if (w > 2) P(12 - Math.floor(w / 2), r, w - 2, 1, '#e8b25a'); }
      P(5, 9, 12, 1, '#c9921a');
    } else {
      P(4, 5, 14, 10, '#7a4b00'); P(5, 6, 12, 8, '#fff3d6');
      for (let i = 0; i < 6; i++) { P(5 + i, 6 + i, 1, 1, '#c9921a'); P(16 - i, 6 + i, 1, 1, '#c9921a'); }
      P(10, 10, 2, 2, '#e8506a'); P(10, 10, 1, 1, '#ff9aa8');
      if (kind === 'a') wing(true); else if (kind === 'b') wing(false);
    }
    return c.toDataURL();
  }
  const ENV = { a: mkEnv('a'), b: mkEnv('b'), closed: mkEnv('closed'), open: mkEnv('open') };
  const mailBtn = $('#mail'), mailImg = $('#mail-img'), letterEl = $('#letter'), envBig = $('#env-big'), paperEl = $('#paper');
  let wingTimer = 0, wingF = 0, mailT1 = 0, mailT2 = 0;
  function startWings() { clearInterval(wingTimer); mailImg.src = ENV.a; wingTimer = setInterval(() => { wingF ^= 1; mailImg.src = wingF ? ENV.b : ENV.a; }, 220); }
  function flyMail() {
    clearTimeout(mailT1); mailBtn.hidden = false; mailBtn.classList.remove('fly', 'idle'); void mailBtn.offsetWidth;
    startWings(); mailBtn.classList.add('fly'); sfx.world();
    mailT1 = setTimeout(() => { mailBtn.classList.remove('fly'); mailBtn.classList.add('idle'); mailImg.src = ENV.closed; clearInterval(wingTimer); sfx.arrive(); }, 2450);
  }
  function openLetter() {
    clearTimeout(mailT2); clearInterval(wingTimer);
    $('#letter-body').textContent = LETTER_TEXT; $('#letter-sign').textContent = LETTER_SIGN;
    letterEl.className = 'letter stage1'; letterEl.hidden = false; envBig.src = ENV.closed; sfx.coin();
    mailT2 = setTimeout(() => { envBig.src = ENV.open; sfx.arrive(); }, 500);
    mailT2 = setTimeout(() => { letterEl.className = 'letter stage2'; paperEl.scrollTop = 0; paperEl.focus({ preventScroll: true }); sfx.clear(); }, 1300);
  }
  function closeLetter() { clearTimeout(mailT2); letterEl.hidden = true; mailBtn.focus({ preventScroll: true }); }
  mailBtn.addEventListener('click', openLetter);
  $('#letter-close').addEventListener('click', closeLetter);
  letterEl.addEventListener('click', (e) => { if (e.target === letterEl) closeLetter(); });
  addEventListener('keydown', (e) => { if (!letterEl.hidden) { if (e.key === 'Escape') { e.preventDefault(); closeLetter(); } e.stopImmediatePropagation(); } }, true);

  /* ---------- 到達關卡 ---------- */
  function collect(i) {
    if (visited.has(i)) return 0;
    const n = nodes[i], gain = 10 + n.px.length * 3;
    visited.add(i); coins += gain;
    return gain;
  }
  function arrive(p) {
    if (p < 0) { titleEl.classList.remove('hidden'); updateHud(); return; }
    if (p >= N) { showClear(); return; }
    const n = nodes[p], first = !visited.has(p);
    renderDialog(p);
    if (first) {
      const gain = collect(p);
      burst(n.x, 6 + n.px.length);
      const rg = dayRange[n.day]; let all = true;
      for (let i = rg.first; i <= rg.last; i++) if (!visited.has(i)) { all = false; break; }
      if (all && !clearedDays.has(n.day)) {
        clearedDays.add(n.day);
        let ps = 0; for (let i = rg.first; i <= rg.last; i++) ps += nodes[i].px.length;
        showBanner('<div class="t1">WORLD ' + (n.day + 1) + ' CLEAR!</div><div class="t2">' + esc(WORLDS[n.day].name) + '</div><div class="t3">' + (rg.last - rg.first + 1) + ' 關・像素照片 ' + ps + ' 張</div>', 2600);
        sfx.world();
      } else if (n.si === 0) {
        showBanner('<div class="t1">WORLD ' + (n.day + 1) + '</div><div class="t2">' + esc(WORLDS[n.day].name) + '</div><div class="t3">' + dateLabel(n.date) + '・' + esc(WORLDS[n.day].sub) + '</div>', 2400);
        sfx.world();
      } else {
        showBanner('<div class="t1">STAGE CLEAR!</div>', 1500);
        sfx.arrive(); sfx.coin();
      }
    } else sfx.arrive();
    updateHud();
  }
  const POLA_PICKS = ['1-1_5', '3-1_1', '4-2_2', '5-1_6', '6-5_3', '7-1_4'], POLA_ROT = [-4, 3, -2, 4, -3, 2];
  function buildClear() {
    const all = []; Object.keys(window.PXPH || {}).forEach((k) => window.PXPH[k].forEach((p) => all.push(p)));
    const pl = $('#polas'); pl.innerHTML = '';
    POLA_PICKS.forEach((nm, i) => {
      const p = (window.PXPH || {})[nm.split('_')[0]] && (window.PXPH[nm.split('_')[0]] || [])[parseInt(nm.split('_')[1], 10) - 1]; if (!p) return;
      const b = document.createElement('button'); b.type = 'button'; b.className = 'pola'; b.style.setProperty('--r', POLA_ROT[i % POLA_ROT.length] + 'deg'); b.style.setProperty('--d', (.15 + i * .18).toFixed(2) + 's');
      b.setAttribute('aria-label', '放大回憶照片'); b.innerHTML = '<img src="' + p[0] + '" width="' + p[1] + '" height="' + p[2] + '" alt="">';
      b.addEventListener('click', () => openLightbox(p[0], p[1], p[2]));
      pl.appendChild(b);
    });
    const cf = $('#confetti'); if (!cf.children.length) {
      const cols = ['#ffd34d', '#ff7ab8', '#7ff3ff', '#9be37a', '#ffffff', '#a39dff'];
      for (let i = 0; i < 26; i++) { const s = document.createElement('span'); s.style.left = (Math.random() * 100).toFixed(1) + '%'; s.style.background = cols[i % cols.length]; s.style.setProperty('--dx', ((Math.random() - .5) * 60).toFixed(0) + 'px'); s.style.animationDuration = (4 + Math.random() * 4).toFixed(1) + 's'; s.style.animationDelay = (-Math.random() * 6).toFixed(1) + 's'; s.style.animationTimingFunction = 'steps(' + (18 + (Math.random() * 12 | 0)) + ')'; cf.appendChild(s); }
    }
  }
  function showClear() {
    buildClear();
    clearEl.classList.remove('hidden'); sfx.clear(); updateHud(); flyMail();
  }

  /* =====================================================================
     移動與輸入
  ===================================================================== */
  const tr = { active: false, veh: null, startX: 0, tgt: 0, dist: 1, vmax: 100, rt: 0 };
  function startTravel(from, to) {
    tr.active = false; tr.veh = null;
    const tgt = posX(to), dist = Math.abs(tgt - player.x);
    if (from < 0 || to < 0 || from >= N || to >= N || Math.abs(to - from) !== 1 || dist < 6) return;
    const n = to > from ? nodes[to] : nodes[from];
    let dur = n.dur; if (player.moving) dur *= .5;
    tr.active = true; tr.veh = n.vm === 'walk' ? null : n.vm; tr.startX = player.x; tr.tgt = tgt; tr.dist = dist; tr.vmax = dist / dur / .85; tr.rt = 0;
    if (tr.veh) sfx.depart(tr.veh);
  }
  function setPos(p) {
    p = clamp(p, -1, N);
    if (p === pos) return;
    startTravel(pos, p);
    if (pos >= 0 && pos < N && arrived !== pos && Math.abs(p - pos) === 1) collect(pos); // 邊按邊走過的關卡也算通過
    pos = p; ac();
    clearInterval(typeTimer);
    titleEl.classList.add('hidden'); clearEl.classList.add('hidden');
    if (p >= 0 && p < N) showTravel(p); else if (p < 0) dlgBody.innerHTML = '';
    updateHud();
  }
  let lastKey = 0;
  const go = (d) => { const now = performance.now(); if (now - lastKey < 120) return; lastKey = now; setPos(pos + d); };
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key;
    if (k === 'ArrowRight' || k === 'd' || k === 'D' || ((k === ' ' || k === 'Enter') && !/^(BUTTON|A)$/.test(document.activeElement && document.activeElement.tagName))) { e.preventDefault(); go(1); }
    else if (k === 'ArrowLeft' || k === 'a' || k === 'A') { e.preventDefault(); go(-1); }
    else if (k === 'Home') { e.preventDefault(); setPos(-1); }
    else if (k === 'End') { e.preventDefault(); setPos(N - 1); }
  });
  $('#next').addEventListener('click', () => setPos(pos + 1));
  $('#prev').addEventListener('click', () => setPos(pos - 1));
  $('#start').addEventListener('click', () => setPos(0));
  $('#back-last').addEventListener('click', () => setPos(N - 1));
  $('#again').addEventListener('click', () => { visited.clear(); clearedDays.clear(); coins = 0; mailBtn.hidden = true; setPos(-1); });

  let tx = 0, ty = 0, tt = 0, tracking = false;
  const app = $('#app');
  app.addEventListener('touchstart', (e) => { if (e.touches.length !== 1 || (e.target.closest && e.target.closest('.lightbox, .letter'))) { tracking = false; return; } tracking = true; tx = e.touches[0].clientX; ty = e.touches[0].clientY; tt = Date.now(); }, { passive: true });
  app.addEventListener('touchend', (e) => {
    if (!tracking) return; tracking = false;
    const t = e.changedTouches[0], dx = t.clientX - tx, dy = t.clientY - ty;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5 && Date.now() - tt < 900) go(dx < 0 ? 1 : -1);
  }, { passive: true });
  // 滑鼠也能拖曳
  let mx = null, my = 0;
  stage.addEventListener('mousedown', (e) => { mx = e.clientX; my = e.clientY; });
  addEventListener('mouseup', (e) => { if (mx === null) return; const dx = e.clientX - mx, dy = e.clientY - my; mx = null; if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? 1 : -1); });

  /* =====================================================================
     主迴圈
  ===================================================================== */
  let lastT = 0;
  function update(dt) {
    const tgt = posX(pos), dx = tgt - player.x;
    if (Math.abs(dx) > .5) {
      let sp;
      if (tr.active) { const pr = clamp(Math.abs(player.x - tr.startX) / Math.max(1, tr.dist), 0, 1); sp = tr.vmax * clamp(.3 + 3.4 * Math.min(pr, 1 - pr), .3, 1); }
      else sp = 100 + Math.abs(dx) * 2.4;
      const st = Math.min(Math.abs(dx), sp * dt);
      player.x += Math.sign(dx) * st; player.dir = Math.sign(dx); player.moving = true;
      const a0 = Math.floor(player.anim); player.anim += dt * (tr.veh ? 14 : 9);
      if (tr.veh) { tr.rt += dt; if (tr.rt > (tr.veh === 'taxi' ? .14 : .24)) { tr.rt = 0; sfx.ride(tr.veh); } }
      else if (Math.floor(player.anim) !== a0 && (Math.floor(player.anim) % 2)) sfx.step();
    } else {
      player.x = tgt; player.moving = false;
      if (tr.veh) { fol.x = player.x - player.dir * 16; }
      tr.active = false; tr.veh = null;
      if (arrived !== pos) { arrived = pos; arrive(pos); }
    }
    const fdx = (player.x - player.dir * 16) - fol.x;
    if (tr.veh && player.moving) fol.x = player.x; else fol.x += fdx * (1 - Math.exp(-dt * 8));
    fol.moving = Math.abs(fdx) > .6 || player.moving; if (fol.moving) fol.anim += dt * 9;
    const want = clamp(player.x - W * .4, 0, Math.max(0, GOAL_X + 90 - W));
    camX += (want - camX) * (1 - Math.exp(-dt * 5));
    if (Math.abs(want - camX) < .3) camX = want;
  }
  function render(t, dt) {
    T_ = t; camX = Math.round(camX);
    const P0 = palAt(camX + W * .5), dk = darkAt(camX + W * .4);
    const P = Object.assign({}, P0, { night: Math.max(P0.night, dk * .95), cloud: P0.cloud * (1 - dk * .55) });
    drawSky(P, t, dk);
    drawLayer(FAR, FP, true, G, t);
    R(0, G - 3, W, 3, mixHex(P.far, P.bot, .35));
    drawLayer(MID, MP, false, G, t);
    if (dk > .02) { ctx.fillStyle = 'rgba(10,10,48,' + (dk * .5).toFixed(3) + ')'; ctx.fillRect(0, 0, W, G); }
    outKeys = outfitAt(player.x);
    drawGround(P);
    drawStartGoal(t);
    gates.forEach((g, i) => drawGate(g, i, t));
    nodes.forEach((n, i) => drawSign(n, nodes[i - 1], t));
    nodes.forEach(drawNode);
    PROPS.forEach((p) => drawProp(p, P));
    const sxA = player.x - camX, sxB = fol.x - camX;
    if (tr.active && tr.veh && player.moving) {
      if (tr.veh === 'train' || tr.veh === 'sky') drawRail();
      drawVehicle(tr.veh, sxA, player.dir, Math.abs(player.x - tr.startX) / Math.max(1, tr.dist), t, player.anim);
    } else if (sxA >= sxB) { drawChar('fr', sxB, fol.moving, fol.anim, player.dir, false, t); drawChar('me', sxA, player.moving, player.anim, player.dir, true, t); }
    else { drawChar('me', sxA, player.moving, player.anim, player.dir, true, t); drawChar('fr', sxB, fol.moving, fol.anim, player.dir, false, t); }
    drawParts(dt);
    if (dk > .02) { ctx.fillStyle = 'rgba(14,10,60,' + (dk * .2).toFixed(3) + ')'; ctx.fillRect(0, 0, W, H); }
  }
  function frame(ts) {
    const t = ts / 1000, dt = Math.min(.05, t - lastT || .016); lastT = t;
    update(dt); render(t, dt);
    requestAnimationFrame(frame);
  }

  /* ---------- 標題畫面 ---------- */
  $('#hero-a').src = spriteSet('me_d7')[0][0].toDataURL(); $('#hero-b').src = spriteSet('fr_d7')[0][0].toDataURL();
  $('#title-sub').hidden = true;
  $('#title-meta').textContent = '2026.01.20 → 01.26';

  try { window.focus(); } catch (e) { /* ignore */ }
  addEventListener('pointerdown', () => { try { window.focus(); } catch (e) { /* ignore */ } });
  addEventListener('resize', resize);
  new ResizeObserver(resize).observe(stage);
  resize(); updateHud();
  const start = () => requestAnimationFrame(frame);
  if (document.fonts && document.fonts.load) Promise.race([document.fonts.load('8px "Press Start 2P"'), new Promise((r) => setTimeout(r, 1200))]).then(start, start); else start();
})();
