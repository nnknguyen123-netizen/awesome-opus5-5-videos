// Luật trận đấu, không đụng tới hình. Trạng thái S và danh sách sự kiện S.ev để phần hình đọc.
const PTS = [[-19, -.6], [-15, -2], [-10.5, -3.7], [-6, -3.6], [-2.8, -.9], [-.2, 2.3], [4, 3.9], [8, 2.6], [10.3, -.9], [11, -2.6]];
export const PATH = []; export let LEN = 0;
{ const f = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  for (let i = 0; i < PTS.length - 1; i++) { const a = PTS[Math.max(0, i - 1)], b = PTS[i], c = PTS[i + 1], d = PTS[Math.min(PTS.length - 1, i + 2)]; for (let k = 0; k < 24; k++) PATH.push({ x: f(a[0], b[0], c[0], d[0], k / 24), z: f(a[1], b[1], c[1], d[1], k / 24) }); }
  const e = PTS[PTS.length - 1]; PATH.push({ x: e[0], z: e[1] }); PATH[0].s = 0; for (let i = 1; i < PATH.length; i++) { LEN += Math.hypot(PATH[i].x - PATH[i - 1].x, PATH[i].z - PATH[i - 1].z); PATH[i].s = LEN; } }
export function at(s) { let lo = 0, hi = PATH.length - 1; const q = Math.min(LEN, Math.max(0, s)); while (hi - lo > 1) { const m = (lo + hi) >> 1; if (PATH[m].s <= q) lo = m; else hi = m; } const a = PATH[lo], b = PATH[hi], k = (q - a.s) / (b.s - a.s), l = b.s - a.s, dx = (b.x - a.x) / l, dz = (b.z - a.z) / l; return { x: a.x + (b.x - a.x) * k + dx * (s - q), z: a.z + (b.z - a.z) * k + dz * (s - q), dx, dz }; }
export function near(x, z) { let b = 0, d = 1e9; for (const p of PATH) { const e = Math.hypot(p.x - x, p.z - z); if (e < d) { d = e; b = p.s; } } return { s: b, d }; }
// bệ đá: vị trí dọc đường và phía lệch
export const PADS = [[8.2, 1], [13.2, -1], [18.6, 1], [23.2, -1], [32.2, -1]].map(([s, k]) => { const p = at(s), x = p.x - p.dz * k * 3.1, z = p.z + p.dx * k * 3.1; return { x, z, s: near(x, z).s }; });
export const HERO = { range: 5.4, per: 1.45, hit: .62, splash: 1.5, dmg: 34, grow: 1.42, up: [70, 130, 210, 320], leap: .8, leapCd: 2.2, leapDmg: 30, leapR: 3.4, skCd: 15, skDmg: 150, skBack: 10, skV: 12, skW: 1.9, skAt: 1.0, skT: 2.3 };
export const FOE = { orc: { name: 'Orc', hp: 105, v: 1.15, gold: 12, hit: 1, per: 1.7 }, tuong: { name: 'Orc Đầu Lĩnh', hp: 340, v: .85, gold: 35, hit: 3, per: 2.1 }, rong: { name: 'Rồng Đỏ', hp: 5100, v: 1.05, gold: 0, hit: 4, per: 7 } };
export const WAVES = [[['orc', 3, 3.2, 0]], [['orc', 7, 1.7, 0]], [['orc', 6, 1.5, 0], ['tuong', 1, 1, 5]], [['orc', 10, 1.2, 0], ['tuong', 2, 5, 4]], [['rong', 1, 1, 0], ['orc', 6, 4.5, 9]]];
export const GATE = LEN - 1.1;
export function create() { return { t: 0, gate: 20, max: 20, gold: 0, wave: 0, rest: 1e9, q: [], foes: [], id: 1, kills: 0, over: 0, ev: [], hero: { pad: 2, from: 2, lv: 0, act: null, a: 0, cd: 0, sk: 0, lc: 0, stun: 0 }, burns: [], cracks: [] }; }
export const power = S => HERO.grow ** S.hero.lv;
export const heroPos = S => { const h = S.hero, b = PADS[h.pad]; if (h.act !== 'leap') return { x: b.x, z: b.z }; const a = PADS[h.from], k = Math.min(1, h.a / HERO.leap); return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k }; };
export const upCost = S => HERO.up[S.hero.lv] ?? null;
export function call(S) { if (S.over || S.wave >= WAVES.length || S.q.length || S.foes.some(f => f.hp > 0)) return false; for (const [k, n, gap, d] of WAVES[S.wave]) for (let i = 0; i < n; i++) S.q.push({ k, t: S.t + d + i * gap }); S.q.sort((a, b) => a.t - b.t); S.wave++; S.rest = 1e9; S.ev.push({ e: 'wave', n: S.wave }); return true; }
export function upgrade(S) { const c = upCost(S); if (c == null || S.gold < c || S.over) return false; S.gold -= c; S.hero.lv++; S.ev.push({ e: 'up', lv: S.hero.lv }); return true; }
export function leap(S, i) { const h = S.hero; if (S.over || i === h.pad || h.act === 'leap' || h.act === 'skill' || h.stun > 0 || h.lc > 0 || !PADS[i]) return false; Object.assign(h, { from: h.pad, pad: i, act: 'leap', a: 0, lc: HERO.leapCd }); S.ev.push({ e: 'leap', from: h.from, to: i }); return true; }
export function skill(S) { const h = S.hero; if (S.over || h.sk > 0 || h.stun > 0 || h.act === 'leap' || h.act === 'skill') return false; h.act = 'skill'; h.a = 0; h.fired = 0; h.sk = HERO.skCd; S.ev.push({ e: 'skill' }); return true; }
const live = f => f.hp > 0 && f.s > 1 && !(f.k === 'rong' && f.st === 'fly');
function hurt(S, f, d, src) { if (!live(f)) return; d = Math.round(d); f.hp -= d; S.ev.push({ e: 'hurt', id: f.id, d, src }); if (f.k !== 'rong' && src !== 'burn') f.slow = Math.max(f.slow, .5); if (f.hp <= 0) { S.gold += FOE[f.k].gold; S.kills++; f.dead = S.t; S.ev.push({ e: 'die', id: f.id, k: f.k, gold: FOE[f.k].gold }); } }
const pri = f => f.s + (f.st === 'gate' ? 50 : 0), dist = (f, p) => Math.hypot(f.x - p.x, f.z - p.z);
function gate(S, d, id) { if (S.over) return; S.gate = Math.max(0, S.gate - d); S.ev.push({ e: 'gate', d, id }); if (!S.gate) { S.over = -1; S.ev.push({ e: 'lose' }); } }
// vết nứt bắt đầu từ con quái đi đầu trong tầm, không có con nào thì từ ngang bệ
export const skillFrom = S => { const p = PADS[S.hero.pad]; let s = 0; for (const f of S.foes) if (live(f) && dist(f, p) < HERO.range + 1) s = Math.max(s, f.s + .9); return s || p.s + 1.5; };
export function step(S, dt) {
  if (S.over && S.over !== 2) { S.t += dt; return; } S.t += dt; const h = S.hero; h.sk = Math.max(0, h.sk - dt); h.lc = Math.max(0, h.lc - dt); h.cd = Math.max(0, h.cd - dt); S.rest -= dt; if (S.rest <= 0) call(S);
  while (S.q[0] && S.q[0].t <= S.t) { const { k } = S.q.shift(), D = FOE[k], p = at(0); const f = { id: S.id++, k, hp: D.hp * (1 + .14 * (S.wave - 1) * (k !== 'rong')), s: 0, off: k === 'rong' ? 0 : ((S.id * 37) % 11 / 10 - .5) * 1.5, slow: 0, hold: 0, st: k === 'rong' ? 'fly' : 'walk', a: 0, cd: k === 'rong' ? 3 : .4, x: p.x, z: p.z }; f.max = f.hp; S.foes.push(f); S.ev.push({ e: 'spawn', id: f.id, k }); }
  // tướng
  if (h.stun > 0) { h.stun -= dt; h.act = null; if (h.stun <= 0) S.ev.push({ e: 'up2' }); }
  else { const P = heroPos(S), D = power(S) * HERO.dmg; if (h.act) h.a += dt;
    if (h.act === 'leap' && h.a >= HERO.leap) { h.act = null; h.cd = .25; S.ev.push({ e: 'land' }); for (const f of S.foes) if (dist(f, PADS[h.pad]) < HERO.leapR) hurt(S, f, HERO.leapDmg * power(S), 'leap'); }
    else if (h.act === 'swing' && !h.fired && h.a >= HERO.hit) { h.fired = 1; const f = S.foes.find(q => q.id === h.tg); S.ev.push({ e: 'slash', id: h.tg }); if (f) { S.cracks.push({ t: S.t + .22, id: f.id, d: D }); } }
    else if (h.act === 'swing' && h.a >= 1.1) h.act = null;
    else if (h.act === 'skill') { if (!h.fired && h.a >= HERO.skAt) { h.fired = 1; const s0 = skillFrom(S); S.burns.push({ s0, r: 0, d: HERO.skDmg * power(S), hit: {} }); S.ev.push({ e: 'crack', s: s0 }); } if (h.a >= HERO.skT) h.act = null; }
    if (!h.act && h.cd <= 0) { let b = null; for (const f of S.foes) if (live(f) && dist(f, P) < HERO.range + (f.k === 'rong' ? 1.2 : 0) && (!b || pri(f) > pri(b))) b = f; if (b) { h.act = 'swing'; h.a = 0; h.fired = 0; h.tg = b.id; h.cd = HERO.per; S.ev.push({ e: 'swing', id: b.id }); } } }
  for (const c of S.cracks) if (S.t >= c.t && !c.x) { c.x = 1; const f = S.foes.find(q => q.id === c.id); if (f) for (const g of S.foes) if (g === f || dist(g, f) < HERO.splash) hurt(S, g, g === f ? c.d : c.d * .6, 'slash'); } S.cracks = S.cracks.filter(c => !c.x);
  for (const b of S.burns) { b.r += HERO.skV * dt; for (const f of S.foes) { const u = b.s0 - f.s; if (!b.hit[f.id] && live(f) && u > -1.2 && u < Math.min(b.r, HERO.skBack)) { b.hit[f.id] = 1; hurt(S, f, b.d, 'skill'); if (f.k !== 'rong') f.hold = Math.max(f.hold, .9); f.burn = 3; f.bt = .6; f.bd = b.d * .14; } } } S.burns = S.burns.filter(b => b.r < HERO.skBack + 3);
  // quái
  for (const f of S.foes) { const D = FOE[f.k]; if (f.hp <= 0) continue; if (f.burn > 0 && (f.bt -= dt) <= 0) { f.bt = .6; f.burn--; hurt(S, f, f.bd, 'burn'); if (f.hp <= 0) continue; } f.slow -= dt; f.hold -= dt; f.a += dt; f.cd -= dt;
    if (f.k === 'rong') dragon(S, f, dt); else if (f.st === 'walk') { f.v = f.hold > 0 ? 0 : f.slow > 0 ? .45 : 1; const block = S.foes.some(g => g !== f && g.hp > 0 && g.k !== 'rong' && g.s > f.s && g.s - f.s < .75 && Math.abs(g.off - f.off) < .5); if (block) f.v *= .35; f.s += D.v * f.v * dt; if (f.s >= GATE - (f.id % 3) * .45) { f.st = 'gate'; f.cd = .3; } }
    else { f.v = 0; if (f.cd <= 0 && f.hold <= 0) { f.cd = D.per; f.sw = .55; S.ev.push({ e: 'axe', id: f.id }); } if (f.sw > 0 && (f.sw -= dt) <= 0) gate(S, D.hit, f.id); }
    const p = at(f.s); f.x = p.x - p.dz * f.off; f.z = p.z + p.dx * f.off; f.dx = p.dx; f.dz = p.dz; }
  S.foes = S.foes.filter(f => f.hp > 0 || S.t - f.dead < 9);
  if (!S.over && !S.q.length && !S.foes.some(f => f.hp > 0)) { if (S.wave >= WAVES.length) { S.over = 1; S.ev.push({ e: 'win', stars: S.gate >= 16 ? 3 : S.gate >= 8 ? 2 : 1 }); } else if (S.wave > 0 && S.rest > 1e8) { S.rest = 9; S.gold += 25; S.ev.push({ e: 'clear', n: S.wave }); } }
}
// rồng: bay vào, đáp xuống, đi, nhắm phun lửa vào bệ tướng đang đứng. Tướng kịp nhảy đi thì thoát
export const FIRE = { lock: 2.0, from: 2.75, to: 4.6, T: 6.2, range: 8.5, cd: 7, stun: 2.6 };
function dragon(S, f, dt) {
  const D = FOE.rong, h = S.hero; f.v = 0;
  if (f.st === 'fly') { f.s += 3.1 * dt; if (f.s > 9) { f.st = 'land'; f.a = 0; S.ev.push({ e: 'rland', id: f.id }); } }
  else if (f.st === 'land') { f.s += 1.5 * Math.max(0, 1 - f.a / 1.7) * dt; if (f.a >= 5.8) { f.st = 'walk'; f.cd = 1.5; } }
  else if (f.st === 'fire') { if (f.a < FIRE.lock && f.aim >= 0) f.aim = h.pad; if (f.a > FIRE.from && f.a < FIRE.to) { if (f.aim < 0) { if (!f.done) { f.done = 1; gate(S, D.hit, f.id); } } else if (!f.done && h.pad === f.aim && h.act !== 'leap' && f.a > FIRE.from + .3) { f.done = 1; h.stun = FIRE.stun; h.act = null; S.ev.push({ e: 'burned' }); } } if (f.a >= FIRE.T) { f.st = 'walk'; f.cd = FIRE.cd; } }
  else { const end = f.s >= GATE - 3.2; if (!end) { f.v = 1; f.s += D.v * dt; } const p = PADS[h.pad], p0 = at(f.s), d = dist(f, p), front = (p.x - f.x) * p0.dx + (p.z - f.z) * p0.dz > -.5; if (f.cd <= 0 && (end || (d < FIRE.range && front))) { f.st = 'fire'; f.a = 0; f.done = 0; f.aim = end ? -1 : h.pad; S.ev.push({ e: 'rfire', id: f.id, aim: f.aim }); } }
}
