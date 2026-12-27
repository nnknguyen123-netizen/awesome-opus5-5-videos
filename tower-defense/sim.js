/* Luật chơi, không đụng tới DOM. Trạng thái là JSON thuần nên lưu và khôi phục được nguyên vẹn. */
(function (root) {
  'use strict';
  const N = 13;                       // bàn cờ N x N ô
  const GOAL = { x: 6, y: 6 };        // tâm thành
  const WAY = [[-1, 1], [11, 1], [11, 11], [1, 11], [1, 4], [8, 4], [8, 8], [4, 8], [4, 6], [6, 6]];
  const WIN_WAVE = 20;
  const POWER = { cooldown: 45, freeze: 3.5, dmg: 20 };

  const TOWERS = {
    no: { name: 'Nỏ Liên Châu', key: '1', air: true, info: 'Bắn nhanh, trúng cả gà lẫn quạ.',
      lv: [{ cost: 60, dmg: 10, range: 2.6, cd: .6 }, { cost: 65, dmg: 18, range: 2.9, cd: .52 }, { cost: 130, dmg: 21, range: 3.3, cd: .5, shots: 3 }],
      top: 'Nỏ Thần: mỗi lần bắn 3 mục tiêu' },
    da: { name: 'Máy Bắn Đá', key: '2', air: false, info: 'Đá nổ lan, không với tới quạ.',
      lv: [{ cost: 110, dmg: 36, range: 3, cd: 1.8, splash: 1 }, { cost: 110, dmg: 68, range: 3.3, cd: 1.7, splash: 1.15 }, { cost: 210, dmg: 125, range: 3.7, cd: 1.6, splash: 1.45 }],
      top: 'Đá tảng: vùng nổ rộng gần gấp rưỡi' },
    tr: { name: 'Trống Đồng', key: '3', air: true, info: 'Tiếng trống làm chậm cả đàn quanh tháp.',
      lv: [{ cost: 90, dmg: 4, range: 1.9, cd: 1.2, slow: .35 }, { cost: 85, dmg: 9, range: 2.2, cd: 1.1, slow: .45 }, { cost: 160, dmg: 20, range: 2.6, cd: 1, slow: .55 }],
      top: 'Trống sấm: chậm hơn một nửa' },
    ru: { name: 'Rùa Vàng', key: '4', air: true, info: 'Sét chuyền nhiều con, xuyên giáp.',
      lv: [{ cost: 180, dmg: 34, range: 2.9, cd: 1.25, chain: 3, pierce: true }, { cost: 170, dmg: 58, range: 3.2, cd: 1.15, chain: 4, pierce: true }, { cost: 300, dmg: 100, range: 3.6, cd: 1.05, chain: 6, pierce: true }],
      top: 'Kim Quy: sét chuyền 6 con' }
  };
  const FOES = {
    ga: { name: 'Gà Tinh', hp: 34, speed: 1.25, gold: 5, r: .3 },
    con: { name: 'Gà Con', hp: 17, speed: 2.1, gold: 3, r: .2 },
    choi: { name: 'Gà Chọi', hp: 95, speed: .95, gold: 10, r: .36, armor: 5 },
    qua: { name: 'Quạ Đen', hp: 42, speed: .85, gold: 8, r: .3, fly: true },
    mai: { name: 'Gà Mái Ma', hp: 100, speed: .9, gold: 9, r: .38, brood: 3 },
    boss: { name: 'Bạch Kê Tinh', hp: 700, speed: .62, gold: 120, r: .62, armor: 4, leak: 10, crow: 7 }
  };
  const MODES = {
    de: { name: 'Dễ', hp: .8, gold: 260, lives: 25 },
    vua: { name: 'Vừa', hp: 1, gold: 220, lives: 20 },
    kho: { name: 'Khó', hp: 1.15, gold: 200, lives: 12 }
  };
  const AIMS = { dau: 'Gần thành nhất', manh: 'Nhiều máu nhất', gan: 'Gần tháp nhất' };

  // --- đường đi ---
  const SEG = []; let LEN = 0;
  for (let i = 1; i < WAY.length; i++) {
    const [ax, ay] = WAY[i - 1], [bx, by] = WAY[i], l = Math.hypot(bx - ax, by - ay);
    SEG.push({ ax, ay, dx: (bx - ax) / l, dy: (by - ay) / l, l, at: LEN }); LEN += l;
  }
  const FLY_LEN = Math.hypot(GOAL.x + 1, GOAL.y - 1);
  const ROAD = new Set();
  for (const s of SEG) for (let k = 0; k <= s.l; k++) ROAD.add((s.ax + s.dx * k) + ',' + (s.ay + s.dy * k));
  const PONDS = [[3, 2], [9, 3], [10, 7], [2, 9], [6, 10], [3, 6]];
  const BLOCK = new Set([...PONDS.map(String), '5,5', '6,5', '7,5', '7,6', '5,6', '6,6']);

  function posAt(d, fly) {
    if (fly) { const t = d / FLY_LEN; return { x: -1 + (GOAL.x + 1) * t, y: 1 + (GOAL.y - 1) * t, dx: 1 }; }
    let s = SEG[0];
    for (const q of SEG) { if (q.at > d) break; s = q; }
    return { x: s.ax + s.dx * (d - s.at), y: s.ay + s.dy * (d - s.at), dx: s.dx };
  }
  const endOf = f => FOES[f.k].fly ? FLY_LEN : LEN;

  // --- đợt quái: mảng [loại, số lượng, giãn cách giây, trễ giây] ---
  function waveOf(w) {
    const g = [], n = (a, b) => Math.floor(a + w * b);
    if (w % 10 === 0) { g.push(['boss', Math.max(1, Math.floor(w / 20)), 5, 3], ['ga', n(6, .6), .7, 0], ['choi', n(1, .3), 1.3, 6]); if (w > 10) g.push(['qua', n(0, .35), .9, 8]); return g; }
    if (w % 5 === 0) return [['qua', n(3, .8), .8, 0], ['con', n(4, .8), .35, 3]];
    g.push(['ga', n(6, .7), Math.max(.4, .95 - w * .03), 0]);
    if (w >= 2 && w % 2 === 0) g.push(['con', n(4, .9), .35, 4]);
    if (w >= 4 && w % 3 !== 0) g.push(['choi', n(0, .55), 1.1, 5]);
    if (w >= 6 && w % 3 === 0) g.push(['mai', n(0, .5), 1.4, 3]);
    if (w >= 7 && w % 2 === 1) g.push(['qua', n(0, .5), .9, 6]);
    return g;
  }
  const hpScale = w => 1 + .17 * (w - 1) + .021 * (w - 1) ** 2;

  // giáp dày dần, nên về sau tên nỏ yếu đi còn đá và sét vẫn hiệu quả
  const armorOf = (k, w) => FOES[k].armor ? FOES[k].armor + Math.floor(Math.max(0, w - 4) * .5) : 0;

  function create(mode) {
    const m = MODES[mode] || MODES.vua;
    return { v: 1, mode, gold: m.gold, lives: m.lives, maxLives: m.lives, wave: 0, t: 0, id: 1, kills: 0, power: 0,
      over: null, endless: false, towers: [], foes: [], shots: [], queue: [], ev: [] };
  }
  const towerAt = (S, x, y) => S.towers.find(t => t.x === x && t.y === y);
  const canBuild = (S, x, y) => x >= 0 && y >= 0 && x < N && y < N && !ROAD.has(x + ',' + y) && !BLOCK.has(x + ',' + y) && !towerAt(S, x, y);
  const stats = t => TOWERS[t.k].lv[t.l];
  const sellValue = t => Math.floor(TOWERS[t.k].lv.slice(0, t.l + 1).reduce((a, l) => a + l.cost, 0) * .7);

  function build(S, k, x, y) {
    if (S.over || !canBuild(S, x, y) || S.gold < TOWERS[k].lv[0].cost) return null;
    S.gold -= TOWERS[k].lv[0].cost;
    const t = { id: S.id++, k, x, y, l: 0, cd: 0, aim: 'dau', ang: -1.2, stun: 0, fire: 0, kills: 0 };
    S.towers.push(t); S.ev.push({ e: 'build', x, y }); return t;
  }
  function upgrade(S, t) {
    const nx = TOWERS[t.k].lv[t.l + 1];
    if (S.over || !nx || S.gold < nx.cost) return false;
    S.gold -= nx.cost; t.l++; S.ev.push({ e: 'up', x: t.x, y: t.y }); return true;
  }
  function sell(S, t) {
    if (S.over) return; const v = sellValue(t);
    S.gold += v; S.towers = S.towers.filter(q => q !== t); S.ev.push({ e: 'sell', x: t.x, y: t.y, v });
  }

  const canCall = S => !S.over && !S.queue.length;
  const busy = S => S.queue.length > 0 || S.foes.length > 0;
  const clearBonus = w => 20 + w * 4;
  // gọi sớm: nhận luôn thưởng hoàn thành đợt đang dở, cộng thêm phần liều
  const earlyBonus = S => S.foes.length && !S.paid && S.wave ? clearBonus(S.wave) + 10 + S.wave * 2 : 0;
  function callWave(S) {
    if (!canCall(S)) return false;
    const early = earlyBonus(S);
    S.gold += early; S.wave++; S.paid = false;
    for (const [k, n, gap, delay] of waveOf(S.wave)) for (let i = 0; i < n; i++) S.queue.push({ k, at: S.t + delay + i * gap, w: S.wave });
    S.queue.sort((a, b) => a.at - b.at);
    S.ev.push({ e: 'wave', w: S.wave, early, boss: S.wave % 10 === 0 }); return true;
  }
  function spawn(S, k, w, d) {
    const hp = Math.round(FOES[k].hp * hpScale(w) * MODES[S.mode].hp);
    const f = { id: S.id++, k, w, d: d || 0, hp, max: hp, slow: 0, slowT: 0, ice: 0, hit: 0, crow: 4 };
    place(f); S.foes.push(f);
  }
  function place(f) { const p = posAt(f.d, FOES[f.k].fly); f.x = p.x; f.y = p.y; if (p.dx) f.dir = Math.sign(p.dx); }

  function hurt(S, f, dmg, pierce, t) {
    if (f.hp <= 0) return;
    const a = pierce ? 0 : armorOf(f.k, f.w);
    f.hp -= Math.max(dmg * .25, dmg - a); f.hit = .12;
    if (f.hp > 0) return;
    const F = FOES[f.k]; S.gold += F.gold; S.kills++; if (t) t.kills++;
    S.ev.push({ e: 'die', x: f.x, y: f.y, k: f.k, gold: F.gold });
    if (F.brood) for (let i = 0; i < F.brood; i++) spawn(S, 'con', f.w, Math.max(0, f.d - i * .35));
  }
  function usePower(S) {
    if (S.over || S.power > 0 || !S.foes.length) return false;
    S.power = POWER.cooldown; S.ev.push({ e: 'power' });
    for (const f of S.foes.slice()) { f.ice = f.k === 'boss' ? POWER.freeze / 2 : POWER.freeze; hurt(S, f, POWER.dmg * hpScale(f.w), true); }
    S.foes = S.foes.filter(f => f.hp > 0); return true;
  }
  function targets(S, t, st) {
    const air = TOWERS[t.k].air, r = st.range;
    const near = f => (f.x - t.x) ** 2 + (f.y - t.y) ** 2;
    const l = S.foes.filter(f => f.hp > 0 && f.x > -.6 && (air || !FOES[f.k].fly) && near(f) <= r * r);
    if (t.aim === 'manh') return l.sort((a, b) => b.hp - a.hp);
    if (t.aim === 'gan') return l.sort((a, b) => near(a) - near(b));
    return l.sort((a, b) => (endOf(a) - a.d) / FOES[a.k].speed - (endOf(b) - b.d) / FOES[b.k].speed);
  }

  function step(S, dt) {
    if (S.over) return;
    S.t += dt; S.power = Math.max(0, S.power - dt);
    while (S.queue.length && S.queue[0].at <= S.t) { const q = S.queue.shift(); spawn(S, q.k, q.w); }

    for (const f of S.foes) {
      const F = FOES[f.k];
      f.hit = Math.max(0, f.hit - dt);
      if (f.slowT > 0 && (f.slowT -= dt) <= 0) f.slow = 0;
      if (f.ice > 0) { f.ice -= dt; continue; }
      f.d += F.speed * (1 - (F.crow ? f.slow * .5 : f.slow)) * dt; place(f);
      if (F.crow && (f.crow -= dt) <= 0) {
        f.crow = F.crow; S.ev.push({ e: 'crow', x: f.x, y: f.y });
        for (const t of S.towers) if (Math.hypot(t.x - f.x, t.y - f.y) < 2.6) t.stun = 1.8;
      }
      if (f.d >= endOf(f)) { f.hp = -1; f.gone = true; const n = F.leak || 1; S.lives = Math.max(0, S.lives - n); S.ev.push({ e: 'leak', n }); }
    }

    for (const t of S.towers) {
      t.fire = Math.max(0, t.fire - dt);
      if (t.stun > 0) { t.stun -= dt; continue; }
      t.cd -= dt; if (t.cd > 0) continue;
      const st = stats(t), l = targets(S, t, st);
      if (!l.length) { t.cd = 0; continue; }
      t.cd = st.cd; t.fire = .25;
      const a = l[0]; t.ang = Math.atan2(a.y - t.y, a.x - t.x);
      if (t.k === 'no') for (const f of l.slice(0, st.shots || 1)) S.shots.push({ k: 'no', x: t.x, y: t.y - .3, to: f.id, tx: f.x, ty: f.y, dmg: st.dmg, src: t.id, v: 11 });
      if (t.k === 'da') {
        // đón đầu: bắn vào nơi mục tiêu sẽ tới sau thời gian bay cố định
        const T = .6, sp = a.ice > 0 ? 0 : FOES[a.k].speed * (1 - a.slow), p = posAt(Math.min(LEN, a.d + sp * T));
        S.shots.push({ k: 'da', x: t.x, y: t.y, ox: t.x, oy: t.y, tx: p.x, ty: p.y, age: 0, T, dmg: st.dmg, splash: st.splash, src: t.id });
      }
      if (t.k === 'tr') {
        S.ev.push({ e: 'drum', x: t.x, y: t.y, r: st.range });
        for (const f of l) { f.slow = Math.max(f.slow, st.slow); f.slowT = 1.5; hurt(S, f, st.dmg, true, t); }
      }
      if (t.k === 'ru') {
        const pts = [[t.x, t.y - .3]], hit = new Set(); let c = a, d = st.dmg;
        while (c && hit.size < st.chain) {
          hit.add(c); pts.push([c.x, c.y]); hurt(S, c, d, true, t); d *= .82;
          const o = c; c = S.foes.filter(f => f.hp > 0 && !hit.has(f) && Math.hypot(f.x - o.x, f.y - o.y) < 1.9)
            .sort((p, q) => Math.hypot(p.x - o.x, p.y - o.y) - Math.hypot(q.x - o.x, q.y - o.y))[0];
        }
        S.ev.push({ e: 'zap', pts });
      } else if (t.k !== 'tr') S.ev.push({ e: 'shoot', k: t.k });
    }

    for (const s of S.shots) {
      const src = S.towers.find(t => t.id === s.src);
      if (s.k === 'no') {
        const f = S.foes.find(q => q.id === s.to && q.hp > 0); if (f) { s.tx = f.x; s.ty = f.y; }
        const dx = s.tx - s.x, dy = s.ty - s.y, l = Math.hypot(dx, dy), m = s.v * dt; s.ang = Math.atan2(dy, dx);
        if (l <= m) { s.dead = true; if (f) hurt(S, f, s.dmg, false, src); } else { s.x += dx / l * m; s.y += dy / l * m; }
      } else if ((s.age += dt) >= s.T) {
        s.dead = true; S.ev.push({ e: 'boom', x: s.tx, y: s.ty, r: s.splash });
        for (const f of S.foes.slice()) if (!FOES[f.k].fly) { const d = Math.hypot(f.x - s.tx, f.y - s.ty); if (d < s.splash) hurt(S, f, s.dmg * (1 - .4 * d / s.splash), false, src); }
      } else { const k = s.age / s.T; s.x = s.ox + (s.tx - s.ox) * k; s.y = s.oy + (s.ty - s.oy) * k; }
    }
    S.shots = S.shots.filter(s => !s.dead); S.foes = S.foes.filter(f => f.hp > 0);

    if (S.lives <= 0) { S.over = 'thua'; S.ev.push({ e: 'lose' }); return; }
    if (S.wave && !busy(S) && !S.paid) {
      S.paid = true; const bonus = clearBonus(S.wave); S.gold += bonus; S.ev.push({ e: 'clear', w: S.wave, bonus });
      if (S.wave >= WIN_WAVE && !S.endless) { S.over = 'thang'; S.ev.push({ e: 'win' }); }
    }
  }
  function goEndless(S) { if (S.over === 'thang') { S.over = null; S.endless = true; } }

  const api = { N, WAY, GOAL, PONDS, ROAD, WIN_WAVE, POWER, TOWERS, FOES, MODES, AIMS, LEN, waveOf, hpScale, armorOf, create, towerAt, canBuild, stats, sellValue, build, upgrade, sell, canCall, busy, earlyBonus, callWave, usePower, step, goEndless, posAt };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Sim = api;
})(typeof self !== 'undefined' ? self : this);
