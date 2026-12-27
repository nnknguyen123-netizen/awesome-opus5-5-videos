/* Vẽ bàn chơi bằng canvas. Đơn vị: 1 = một ô, tâm ô (x, y) nằm ở toạ độ nguyên. */
(function () {
  'use strict';
  const G = window.Sim, T = Math.PI * 2;
  const calm = matchMedia('(prefers-reduced-motion:reduce)');
  const C = { line: '#2b1a12', clay: '#d9925a', clayLo: '#a85f34', red: '#c5301f', gold: '#f6c445', wood: '#8a5630', woodLo: '#5f3820', stone: '#b9b3a4', bronze: '#4d8f7b' };
  const rnd = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
  const oval = (c, x, y, rx, ry, f) => { c.beginPath(); c.ellipse(x, y, rx, ry == null ? rx : ry, 0, 0, T); if (f) { c.fillStyle = f; c.fill(); } };
  const poly = (c, pts, f) => { c.beginPath(); pts.forEach(p => c.lineTo(p[0], p[1])); c.closePath(); if (f) { c.fillStyle = f; c.fill(); } };
  const ink = (c, w, s) => { c.lineWidth = w; c.strokeStyle = s || C.line; c.stroke(); };
  const road = (c, w, s) => { c.beginPath(); G.WAY.forEach(p => c.lineTo(p[0], p[1])); c.lineWidth = w; c.strokeStyle = s; c.lineJoin = c.lineCap = 'round'; c.stroke(); };

  // ---------- nền: ruộng, đường đất, ao sen, thành ----------
  function ground(c) {
    for (let x = 0; x < G.N; x++) for (let y = 0; y < G.N; y++) {
      c.fillStyle = ['#6fae3c', '#7ab943', '#66a338'][Math.floor(rnd(x, y) * 3)];
      c.fillRect(x - .5, y - .5, 1.01, 1.01);
      c.lineWidth = .035; c.lineCap = 'round';
      for (let i = 0; i < 9; i++) {
        const u = x - .36 + (i % 3) * .34 + rnd(x + i, y) * .06, v = y - .22 + Math.floor(i / 3) * .3;
        c.strokeStyle = i % 2 ? '#4c8a2b' : '#a3d25a';
        c.beginPath(); c.moveTo(u - .06, v - .11); c.quadraticCurveTo(u - .02, v - .05, u, v); c.quadraticCurveTo(u + .02, v - .06, u + .07, v - .1); c.moveTo(u, v); c.lineTo(u, v - .15); c.stroke();
      }
      c.strokeStyle = '#4f8b2c66'; c.lineWidth = .03; c.strokeRect(x - .5, y - .5, 1, 1);
    }
    road(c, 1.04, '#3f7424'); road(c, .92, C.clayLo); c.save(); c.translate(0, -.05); road(c, .8, C.clay); c.restore();
    for (let d = .3; d < G.LEN - .8; d += .28) {
      const p = G.posAt(d), a = rnd(d, 1) - .5, b = rnd(d, 2) - .5;
      oval(c, p.x + a * .6, p.y + b * .55 - .05, .03 + rnd(d, 3) * .04, .025, rnd(d, 4) > .5 ? '#efb27c' : '#bd7443');
    }
    for (const [x, y] of G.PONDS) {
      oval(c, x, y, .47, .42, '#3f7424'); oval(c, x, y + .02, .42, .36, '#2f8fa3'); oval(c, x - .1, y - .08, .22, .1, '#6cc3cc');
      for (const [a, b] of [[-.2, .12], [.16, -.1], [.2, .16]]) oval(c, x + a, y + b, .11, .075, '#2f7d3c');
      for (const k of [-1, 0, 1]) { c.save(); c.translate(x + .02, y + .06); c.rotate(k * .6); oval(c, 0, -.1, .05, .12, k ? '#f58fb0' : '#ffd0de'); c.restore(); }
    }
    citadel(c);
  }
  function roof(c, y, w, h) {
    c.beginPath(); c.moveTo(-w, y); c.quadraticCurveTo(-w * .62, y - h * .3, -w * .42, y - h); c.lineTo(w * .42, y - h); c.quadraticCurveTo(w * .62, y - h * .3, w, y);
    c.quadraticCurveTo(w * 1.08, y - .1, w * 1.12, y - .2); c.quadraticCurveTo(w * .8, y + .06, 0, y + .06); c.quadraticCurveTo(-w * .8, y + .06, -w * 1.12, y - .2); c.closePath();
    c.fillStyle = C.red; c.fill(); ink(c, .045);
    c.lineWidth = .025; c.strokeStyle = '#8b1d14';
    for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(i * w * .12, y - h + .03); c.lineTo(i * w * .24, y); c.stroke(); }
  }
  function citadel(c) {
    c.save(); c.translate(G.GOAL.x, G.GOAL.y);
    oval(c, 0, .42, 1.35, .22, '#2b1a1244');
    c.beginPath(); c.rect(-1.3, -.3, 2.6, .72); c.fillStyle = '#cfa36a'; c.fill(); ink(c, .05);
    c.lineWidth = .025; c.strokeStyle = '#9a6c3c';
    c.save(); c.beginPath(); c.rect(-1.28, -.28, 2.56, .68); c.clip();
    for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) { const x = -1.28 + i * .3 + (r % 2) * .13; c.strokeRect(x, -.28 + r * .175, .29, .17); }
    c.restore();
    for (let i = -4; i <= 4; i++) { c.beginPath(); c.rect(i * .3 - .09, -.44, .18, .16); c.fillStyle = '#cfa36a'; c.fill(); ink(c, .035); }
    c.beginPath(); c.moveTo(-.26, .42); c.lineTo(-.26, .08); c.arc(0, .08, .26, Math.PI, 0); c.lineTo(.26, .42); c.closePath(); c.fillStyle = C.woodLo; c.fill(); ink(c, .05);
    c.lineWidth = .03; c.beginPath(); c.moveTo(0, -.16); c.lineTo(0, .42); c.stroke();
    c.fillStyle = '#7d1d14'; c.fillRect(-.72, -.8, 1.44, .42); c.fillStyle = C.gold; for (const x of [-.5, -.17, .17, .5]) c.fillRect(x - .08, -.72, .16, .28);
    roof(c, -.75, .98, .34);
    c.fillStyle = '#7d1d14'; c.fillRect(-.36, -1.3, .72, .25); c.fillStyle = C.gold; c.fillRect(-.09, -1.27, .18, .2);
    roof(c, -1.25, .6, .32);
    oval(c, 0, -1.63, .08, .08, C.gold); ink(c, .03);
    c.restore();
  }

  // ---------- tháp ----------
  const LVC = ['#c9b08a', '#dfe5e8', C.gold];
  function base(c, l) {
    oval(c, 0, .32, .42, .13, '#1d2b1055');
    c.beginPath(); c.roundRect(-.36, .02, .72, .32, .08); c.fillStyle = C.stone; c.fill(); ink(c, .04);
    c.fillStyle = LVC[l]; c.fillRect(-.33, .06, .66, .07);
    for (let i = 0; i <= l; i++) { oval(c, (i - l / 2) * .17, .23, .055, .055, LVC[l]); ink(c, .02); }
  }
  function tower(c, k, l, o) {
    o = o || {}; const fire = o.fire || 0, ang = o.ang == null ? -1 : o.ang, t = o.t || 0;
    base(c, l);
    if (k === 'no') {
      poly(c, [[-.24, .08], [-.15, -.3], [.15, -.3], [.24, .08]], C.wood); ink(c, .04);
      c.save(); c.translate(0, -.32); c.rotate(ang); const b = fire * .3;
      c.beginPath(); c.moveTo(.1, -.36); c.quadraticCurveTo(.34, 0, .1, .36); ink(c, .11); ink(c, .055, l === 2 ? C.gold : '#c5301f');
      c.beginPath(); c.moveTo(.1, -.36); c.lineTo(-.16 + b, 0); c.lineTo(.1, .36); ink(c, .02, '#fff1d6');
      c.beginPath(); c.roundRect(-.3, -.07, .56, .14, .04); c.fillStyle = C.woodLo; c.fill(); ink(c, .03);
      if (!fire) for (const y of l === 2 ? [-.1, 0, .1] : [0]) { c.beginPath(); c.moveTo(-.1, y); c.lineTo(.4, y * 1.4); ink(c, .035, '#fff1d6'); }
      c.restore();
    } else if (k === 'da') {
      const s = Math.cos(ang) < 0 ? -1 : 1; c.save(); c.scale(s, 1);
      poly(c, [[-.28, .1], [0, -.34], [.28, .1], [.16, .1], [0, -.16], [-.16, .1]], C.wood); ink(c, .035);
      c.translate(0, -.26); c.rotate(-.55 + fire * 5.2);
      c.beginPath(); c.rect(-.46, -.04, .72, .08); c.fillStyle = C.woodLo; c.fill(); ink(c, .03);
      c.beginPath(); c.roundRect(.16, -.12, .2, .24, .04); c.fillStyle = LVC[l]; c.fill(); ink(c, .03);
      oval(c, -.46, -.05, .12, .1, C.woodLo); ink(c, .03);
      if (!fire) { oval(c, -.46, -.12, .1 + l * .015, .1 + l * .015, '#8d8a80'); ink(c, .03); }
      c.restore();
    } else if (k === 'tr') {
      const q = 1 + fire * .5;
      c.save(); c.translate(0, -.1); c.scale(q, 2 - q);
      c.beginPath(); c.moveTo(-.34, -.2); c.quadraticCurveTo(-.36, 0, -.2, .06); c.lineTo(-.28, .2); c.lineTo(.28, .2); c.lineTo(.2, .06); c.quadraticCurveTo(.36, 0, .34, -.2); c.closePath(); c.fillStyle = C.bronze; c.fill(); ink(c, .04);
      oval(c, 0, -.2, .35, .19, '#74b8a0'); ink(c, .04); oval(c, 0, -.2, .26, .13); ink(c, .02, '#2c5e50');
      c.save(); c.translate(0, -.2); c.scale(1, .55); c.beginPath(); for (let i = 0; i < 24; i++) { const r = i % 2 ? .08 : .2, a = i / 24 * T; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fillStyle = l === 2 ? C.gold : '#d9efe2'; c.fill(); c.restore();
      c.restore();
    } else {
      const s = Math.cos(ang) < 0 ? -1 : 1, h = Math.sin(t * 2) * .02;
      c.save(); c.scale(s, 1); c.translate(0, -.04);
      if (fire) oval(c, 0, -.15, .5, .42, '#fff6b588');
      for (const x of [-.24, .2]) { oval(c, x, .07, .11, .08, '#c98f1f'); ink(c, .03); }
      oval(c, .37, -.17 + h, .14, .12, '#ffd96b'); ink(c, .035); oval(c, .41, -.2 + h, .025, .03, C.line);
      c.beginPath(); c.moveTo(.42, -.1 + h); c.lineTo(.5, -.12 + h); ink(c, .02);
      c.beginPath(); c.ellipse(-.03, .03, .36, .36 + l * .03, 0, Math.PI, 0); c.closePath(); c.fillStyle = C.gold; c.fill(); ink(c, .045);
      c.beginPath(); c.moveTo(-.14, -.31); c.lineTo(-.2, -.14); c.lineTo(-.1, .03); c.moveTo(.08, -.31); c.lineTo(.13, -.14); c.lineTo(.05, .03); c.moveTo(-.2, -.14); c.lineTo(.13, -.14); ink(c, .03, '#a86f12');
      if (l) { oval(c, -.03, -.4 - l * .03, .06 + l * .015, null, l === 2 ? '#8ff3ff' : '#fff1d6'); ink(c, .025); }
      c.restore();
    }
  }

  // ---------- quái ----------
  const BIRD = {
    ga: { b: '#d9702b', w: '#a84a18', tail: '#2f5d50', s: .3 }, con: { b: '#ffd84a', w: '#eeb21f', s: .19 },
    choi: { b: '#8f2417', w: '#5c120d', tail: '#24344f', s: .36, arm: 1 }, mai: { b: '#d8c7e8', w: '#a68cc4', tail: '#7d63a3', s: .38 },
    boss: { b: '#fffaf0', w: '#dcd6cc', tail: '#c9e6ea', s: .6, crown: 1 }
  };
  function foe(c, f, t) {
    const F = G.FOES[f.k], run = f.ice > 0 ? 0 : t * F.speed * 9 + f.id;
    c.save(); c.translate(f.x, f.y);
    if (F.fly) {
      const w = Math.sin(run) * .22; oval(c, 0, .3, .2, .06, '#1d2b1055'); c.translate(0, -.25 + Math.sin(run * .3) * .04);
      for (const s of [-1, 1]) { poly(c, [[-.05, 0], [-.2 + s * .06, -w * s - .3 * s], [.2 + s * .04, -w * .5 * s - .02]], s < 0 ? '#3d4260' : '#262a42'); ink(c, .03, '#0e1020'); }
      oval(c, 0, 0, .25, .13, f.hit ? '#fff' : '#2c3150'); ink(c, .035, '#0e1020'); poly(c, [[-.22, 0], [-.42, -.08], [-.42, .08]], '#262a42');
      oval(c, .22, -.06, .11, .1, f.hit ? '#fff' : '#2c3150'); ink(c, .03, '#0e1020'); poly(c, [[.31, -.09], [.46, -.03], [.31, 0]], '#f2a13a'); oval(c, .25, -.08, .03, .03, '#ff5a4a');
    } else {
      const B = BIRD[f.k], s = B.s, hop = Math.abs(Math.sin(run)) * .1 * s, body = f.hit ? '#fff' : B.b;
      oval(c, 0, s * .95, s * .9, s * .25, '#2b1a1244'); c.scale((f.dir || 1) * s, s); c.translate(0, -hop / s);
      for (const [i, x] of [[0, -.15], [1, .2]]) { const k = Math.sin(run + i * 3.14) * .25; c.beginPath(); c.moveTo(x, .45); c.lineTo(x + k, .95); c.lineTo(x + k + .2, .95); ink(c, .11, '#e58a1f'); }
      if (B.tail) for (const a of [-.5, 0, .5]) { c.save(); c.translate(-.6, -.1); c.rotate(-.6 + a); c.beginPath(); c.ellipse(-.35, -.15, .5, .16, .5, 0, T); c.fillStyle = B.tail; c.fill(); ink(c, .07); c.restore(); }
      oval(c, 0, .05, .8, .62, body); ink(c, .09);
      oval(c, .55, -.55, .42, .42, body); ink(c, .09); c.save(); oval(c, .42, -.25, .36, .32, body); c.restore();
      if (f.k !== 'con') { poly(c, [[.25, -.86], [.24, -1.24], [.46, -1.02], [.58, -1.32], [.7, -1.02], [.92, -1.16], [.84, -.82]], C.red); ink(c, .06); oval(c, .82, -.2, .1, .18, C.red); }
      poly(c, [[.9, -.66], [1.28, -.48], [.9, -.36]], '#f5a623'); ink(c, .06);
      oval(c, .68, -.62, .13, .15, '#fff'); oval(c, .73, -.6, .07, .09, f.k === 'boss' ? C.red : C.line);
      c.beginPath(); c.moveTo(.48, -.82); c.lineTo(.84, -.72); ink(c, .08);
      c.beginPath(); c.ellipse(-.12, .06, .42, .28, .15 + Math.sin(run) * .15, 0, T); c.fillStyle = B.w; c.fill(); ink(c, .07);
      if (B.arm) { poly(c, [[.02, -.42], [.6, -.2], [.62, .42], [.12, .56]], '#9fb0b8'); ink(c, .07); }
      if (B.crown) { poly(c, [[.18, -.92], [.1, -1.45], [.36, -1.2], [.55, -1.58], [.72, -1.2], [1, -1.42], [.9, -.9]], C.gold); ink(c, .06); oval(c, .55, -1.1, .07, .07, C.red); }
    }
    c.restore();
    const r = F.r;
    if (f.slow > 0) { c.beginPath(); c.ellipse(f.x, f.y + r * .7, r * 1.1, r * .4, 0, 0, T); ink(c, .05, '#8fe0cf'); }
    if (f.ice > 0) { oval(c, f.x, f.y - .05, r * 1.35, r * 1.35, '#c9f7ff77'); ink(c, .04, '#fff'); }
    if (f.hp < f.max) {
      const w = Math.max(.5, r * 1.8), y = f.y - r * (f.k === 'boss' ? 1.9 : 1.5) - (F.fly ? .18 : .08);
      c.fillStyle = C.line; c.fillRect(f.x - w / 2 - .03, y - .03, w + .06, .14); c.fillStyle = f.hp / f.max > .5 ? '#b9ee5b' : f.hp / f.max > .25 ? C.gold : '#ff6a4d'; c.fillRect(f.x - w / 2, y, w * Math.max(0, f.hp / f.max), .08);
    }
  }

  // ---------- hiệu ứng ----------
  let fx = [], shake = 0;
  function add(e) {
    if (fx.length > 160) fx.splice(0, 40);
    const p = (T, o) => fx.push(Object.assign({ a: 0, T }, o));
    if (e.e === 'boom') { p(.35, { k: 'ring', x: e.x, y: e.y, r: e.r, c: '#ffe2a0' }); puff(e.x, e.y, 8, '#a87b52'); }
    if (e.e === 'drum') p(.5, { k: 'ring', x: e.x, y: e.y, r: e.r, c: '#8fe0cf' });
    if (e.e === 'crow') { p(.6, { k: 'ring', x: e.x, y: e.y, r: 2.6, c: '#ff8a6a' }); p(1, { k: 'txt', x: e.x, y: e.y - 1.3, s: 'Ò ó o!', c: '#fff' }); }
    if (e.e === 'zap') p(.22, { k: 'zap', pts: e.pts, seed: Math.random() * 99 });
    if (e.e === 'die') { puff(e.x, e.y, e.k === 'boss' ? 26 : 6, e.k === 'qua' ? '#2c3150' : BIRD[e.k].b); p(.8, { k: 'txt', x: e.x, y: e.y - .3, s: '+' + e.gold, c: C.gold }); }
    if (e.e === 'build' || e.e === 'up') p(.4, { k: 'ring', x: e.x, y: e.y, r: .9, c: e.e === 'up' ? C.gold : '#fff' });
    if (e.e === 'sell') p(.8, { k: 'txt', x: e.x, y: e.y - .2, s: '+' + e.v, c: C.gold });
    if (e.e === 'leak') { shake = .3; p(.9, { k: 'txt', x: 6, y: 4.4, s: '−' + e.n, c: '#ff8a6a' }); }
    if (e.e === 'power') p(.9, { k: 'ring', x: 6, y: 6, r: 10, c: '#c9f7ff' });
  }
  function puff(x, y, n, c) { if (!calm.matches) for (let i = 0; i < n; i++) { const a = Math.random() * T, v = .6 + Math.random() * 1.6; fx.push({ a: 0, T: .55, k: 'dot', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - .8, c, r: .06 + Math.random() * .07, q: a }); } }
  function drawFx(c, dt) {
    for (const p of fx) {
      p.a += dt; const k = Math.min(1, p.a / p.T); c.globalAlpha = 1 - k * k;
      if (p.k === 'ring') { oval(c, p.x, p.y, Math.max(.01, p.r * (1 - (1 - k) ** 2))); ink(c, .1 * (1 - k) + .02, p.c); }
      if (p.k === 'dot') { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 4 * dt; c.save(); c.translate(p.x, p.y); c.rotate(p.q + p.a * 6); oval(c, 0, 0, p.r * 1.6, p.r * .7, p.c); c.restore(); }
      if (p.k === 'txt') { c.font = '800 .42px "Baloo 2",sans-serif'; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = .1; c.strokeStyle = C.line; const y = p.y - k * .6; c.strokeText(p.s, p.x, y); c.fillStyle = p.c; c.fillText(p.s, p.x, y); }
      if (p.k === 'zap') {
        c.beginPath(); p.pts.forEach((q, i) => { if (!i) return c.moveTo(q[0], q[1]); const o = p.pts[i - 1]; for (let j = 1; j <= 4; j++) { const u = j / 4, m = j < 4 ? .22 : 0; c.lineTo(o[0] + (q[0] - o[0]) * u + (rnd(p.seed + i, j) - .5) * m * 2, o[1] + (q[1] - o[1]) * u + (rnd(p.seed + j, i) - .5) * m * 2); } });
        c.lineJoin = 'round'; ink(c, .14, '#ffe27a'); ink(c, .05, '#fff');
      }
    }
    c.globalAlpha = 1; fx = fx.filter(p => p.a < p.T);
  }

  // ---------- khung hình ----------
  let bg = null;
  function draw(cv, S, ui, dt) {
    const c = cv.getContext('2d'), W = cv.width, u = W / G.N;
    if (!bg || bg.width !== W) { bg = document.createElement('canvas'); bg.width = bg.height = W; const b = bg.getContext('2d'); b.scale(u, u); b.translate(.5, .5); ground(b); }
    c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(bg, 0, 0);
    c.setTransform(u, 0, 0, u, u / 2, u / 2);
    if (shake > 0 && !calm.matches) { shake -= dt; c.translate((Math.random() - .5) * .12, (Math.random() - .5) * .12); }
    const sel = S.towers.find(t => t.id === ui.sel), cell = ui.cell;
    if (ui.pick) for (let x = 0; x < G.N; x++) for (let y = 0; y < G.N; y++) if (G.canBuild(S, x, y)) { c.fillStyle = '#ffffff2e'; c.beginPath(); c.roundRect(x - .42, y - .42, .84, .84, .12); c.fill(); }
    const reach = (x, y, r, ok) => { oval(c, x, y, r, r, ok ? '#fff6d62e' : '#ff4a3a33'); ink(c, .05, ok ? '#fff6d6' : '#ff6a4d'); };
    if (sel) reach(sel.x, sel.y, G.stats(sel).range, true);
    if (cell && !sel) {
      const ok = G.canBuild(S, cell.x, cell.y);
      if (ui.pick) reach(cell.x, cell.y, G.TOWERS[ui.pick].lv[0].range, ok);
      c.beginPath(); c.roundRect(cell.x - .46, cell.y - .46, .92, .92, .12); ink(c, .07, ok ? '#fff' : '#ff6a4d');
      if (ui.pick && ok) { c.save(); c.globalAlpha = .65; c.translate(cell.x, cell.y); tower(c, ui.pick, 0); c.restore(); }
    }
    const items = [...S.towers.map(t => ({ y: t.y, t })), ...S.foes.filter(f => !G.FOES[f.k].fly).map(f => ({ y: f.y, f }))].sort((a, b) => a.y - b.y);
    for (const { t, f } of items) {
      if (f) { foe(c, f, S.t); continue; }
      c.save(); c.translate(t.x, t.y); tower(c, t.k, t.l, { fire: t.fire, ang: t.ang, t: S.t });
      if (t.stun > 0) for (let i = 0; i < 3; i++) { const a = S.t * 5 + i * 2.1; oval(c, Math.cos(a) * .3, -.55 + Math.sin(a) * .09, .06, .06, C.gold); ink(c, .02); }
      c.restore();
    }
    for (const s of S.shots) {
      if (s.k === 'no') { c.save(); c.translate(s.x, s.y); c.rotate(s.ang || 0); c.beginPath(); c.moveTo(-.22, 0); c.lineTo(.12, 0); ink(c, .07); ink(c, .035, '#fff1d6'); poly(c, [[.1, -.06], [.22, 0], [.1, .06]], C.gold); c.restore(); }
      else { const h = Math.sin(s.age / s.T * Math.PI) * 1.1; oval(c, s.x, s.y, .1, .05, '#2b1a1255'); oval(c, s.x, s.y - h, .14, .14, '#8d8a80'); ink(c, .035); }
    }
    for (const f of S.foes) if (G.FOES[f.k].fly) foe(c, f, S.t);
    drawFx(c, dt);
  }
  function icon(cv, k) { cv.width = cv.height = 112; const c = cv.getContext('2d'); c.scale(100, 100); c.translate(.56, .66); tower(c, k, 0); }
  window.Render = { draw, add, icon, reset() { fx = []; shake = 0; } };
})();
