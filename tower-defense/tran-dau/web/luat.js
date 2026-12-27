// Luật trận đấu, không đụng tới hình. Trạng thái S và danh sách sự kiện S.ev để phần hình đọc.
const PTS = [[-19, -.6], [-15, -2], [-10.5, -3.7], [-6, -3.6], [-2.8, -.9], [-.2, 2.3], [4, 3.9], [8, 2.6], [10.3, -.9], [11, -2.6]];
export const PATH = []; export let LEN = 0;
{ const f = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  for (let i = 0; i < PTS.length - 1; i++) { const a = PTS[Math.max(0, i - 1)], b = PTS[i], c = PTS[i + 1], d = PTS[Math.min(PTS.length - 1, i + 2)]; for (let k = 0; k < 24; k++) PATH.push({ x: f(a[0], b[0], c[0], d[0], k / 24), z: f(a[1], b[1], c[1], d[1], k / 24) }); }
  const e = PTS[PTS.length - 1]; PATH.push({ x: e[0], z: e[1] }); PATH[0].s = 0; for (let i = 1; i < PATH.length; i++) { LEN += Math.hypot(PATH[i].x - PATH[i - 1].x, PATH[i].z - PATH[i - 1].z); PATH[i].s = LEN; } }
export function at(s) { let lo = 0, hi = PATH.length - 1; const q = Math.min(LEN, Math.max(0, s)); while (hi - lo > 1) { const m = (lo + hi) >> 1; if (PATH[m].s <= q) lo = m; else hi = m; } const a = PATH[lo], b = PATH[hi], k = (q - a.s) / (b.s - a.s), l = b.s - a.s, dx = (b.x - a.x) / l, dz = (b.z - a.z) / l; return { x: a.x + (b.x - a.x) * k + dx * (s - q), z: a.z + (b.z - a.z) * k + dz * (s - q), dx, dz }; }
export function near(x, z) { let b = 0, d = 1e9; for (const p of PATH) { const e = Math.hypot(p.x - x, p.z - z); if (e < d) { d = e; b = p.s; } } return { s: b, d }; }
// bệ đá: vị trí dọc đường và phía lệch
export const PADS = [[8.2, 1], [13.2, -1], [18.6, 1], [23.2, -1], [27.6, 1], [32.2, -1]].map(([s, k]) => { const p = at(s), x = p.x - p.dz * k * 3.1, z = p.z + p.dx * k * 3.1; return { x, z, s: near(x, z).s }; });
// Tướng. dmg là một đòn, per là nhịp đánh, at là lúc đòn rời tay, v là tốc độ đạn, sk là kỹ năng riêng
export const HERO = {
  ignar: { name: 'Ignar', title: 'Long Kỵ Sĩ', rank: 'SSS', cost: 120, range: 5.4, per: 1.45, dmg: 34, at: .62, v: 18, splash: 1.5, sk: { name: 'Long Hỏa Trảm', cd: 15, dmg: 150, at: 1, T: 2.3, back: 10, v: 12 } },
  volkar: { name: 'Volkar', title: 'Lôi Vương', rank: 'SS', cost: 95, range: 6.2, per: 1.5, dmg: 30, at: .4, v: 99, chain: 2.6, air: 1, sk: { name: 'Thiên Lôi Giáng Thế', cd: 17, dmg: 62, at: .8, T: 2.6, n: 9, gap: .19, r: 7.5 } },
  seraphine: { name: 'Seraphine', title: 'Thánh Nữ', rank: 'SS', cost: 90, range: 5.6, per: 1.3, dmg: 18, at: .4, v: 11, sk: { name: 'Đôi Cánh Thánh Quang', cd: 20, dmg: 70, at: 1.1, T: 2.8, r: 6, heal: 2, haste: 8 } },
  yselda: { name: 'Yselda', title: 'Phù Thủy Băng', rank: 'S', cost: 75, range: 5.6, per: 1.4, dmg: 26, at: .4, v: 11, slow: 1.4, splash: 1.3, sk: { name: 'Kỷ Băng Hà', cd: 18, dmg: 160, at: .9, T: 1.9, r: 6.2, hold: 3 } },
  vesna: { name: 'Vesna', title: 'Bóng Đêm', rank: 'S', cost: 75, range: 4.6, per: .95, dmg: 31, at: .4, v: 16, sk: { name: 'Ảnh Vũ', cd: 14, dmg: 170, at: .34, T: 2.4, n: 3, gap: .58, kill: .3 } },
  torvald: { name: 'Torvald', title: 'Cuồng Chiến', rank: 'A', cost: 60, range: 4.5, per: 1.5, dmg: 30, at: .72, v: 16, splash: 1.1, sk: { name: 'Lốc Xoáy Rìu', cd: 16, dmg: 26, at: .25, T: 3.2, n: 9, gap: .26, r: 1.7, slam: 75 } },
  borin: { name: 'Borin', title: 'Pháo Thủ Lùn', rank: 'A', cost: 60, range: 6, per: 1.9, dmg: 30, at: .14, v: 11, splash: 1.4, sk: { name: 'Thùng Thuốc Nổ', cd: 16, dmg: 145, at: .2, T: 1.6, fly: .95, r: 2.6, back: 2.6 } },
  elara: { name: 'Elara', title: 'Cung Thủ Rừng', rank: 'B', cost: 45, range: 7, per: 1.05, dmg: 17, at: .82, v: 19, air: 1, sk: { name: 'Mưa Tên', cd: 14, dmg: 17, at: 1.7, T: 2.2, r: 2.3, n: 8, gap: .22 } },
  roland: { name: 'Roland', title: 'Khiên Vương Quốc', rank: 'B', cost: 45, range: 4.3, per: 1.2, dmg: 26, at: .42, v: 16, sk: { name: 'Tường Khiên', cd: 16, dmg: 95, at: .45, T: 1.5, back: 1.6, wall: 4 } },
  finn: { name: 'Finn', title: 'Lính Giáo', rank: 'C', cost: 28, range: 4.8, per: 1.15, dmg: 16, at: .6, v: 18, sk: { name: 'Nhất Thương', cd: 11, dmg: 105, at: .6, T: 1.5, len: 9, w: 1.2 } },
  mira: { name: 'Mira', title: 'Dược Sĩ', rank: 'C', cost: 28, range: 5.2, per: 1.5, dmg: 11, at: .62, v: 8, poison: 1.6, sk: { name: 'Bình Độc', cd: 13, dmg: 11, at: .62, T: 1.4, fly: .8, r: 2, n: 9, gap: .5 } },
  tobin: { name: 'Tobin', title: 'Thợ Săn', rank: 'C', cost: 28, range: 6, per: 1.05, dmg: 16, at: .14, v: 20, sk: { name: 'Bẫy Gai Sắt', cd: 13, dmg: 80, at: .55, T: 1.4, n: 3, hold: 2.5 } }
};
export const RULE = { grow: 1.38, up: [40, 80, 140, 220], leap: .8, leapCd: 2.2, leapDmg: 22, leapR: 3.2, gold: 125, team: 4 };
export const FOE = { orc: { name: 'Orc', hp: 105, v: 1.15, gold: 10, hit: 1, per: 1.7 }, tuong: { name: 'Orc Đầu Lĩnh', hp: 360, v: .85, gold: 30, hit: 3, per: 2.1 }, rong: { name: 'Rồng Đỏ', hp: 5600, v: 1, gold: 0, hit: 4, per: 7 } };
export const WAVES = [[['orc', 4, 2.8, 0]], [['orc', 8, 1.5, 0]], [['orc', 8, 1.3, 0], ['tuong', 1, 1, 5]], [['orc', 12, 1, 0], ['tuong', 2, 5, 4]], [['orc', 10, .8, 0], ['tuong', 4, 3, 3]], [['rong', 1, 1, 0], ['orc', 12, 3, 8], ['tuong', 2, 9, 16]]];
export const GATE = LEN - 1.1;
export function create(team = ['ignar', 'elara', 'finn', 'mira']) { return { t: 0, gate: 20, max: 20, gold: RULE.gold, wave: 0, rest: 1e9, q: [], foes: [], id: 1, kills: 0, over: 0, ev: [], team: team.slice(0, RULE.team), heroes: [], shots: [], zones: [] }; }
export const find = (S, id) => S.heroes.find(h => h.id === id);
export const power = h => RULE.grow ** h.lv;
export const upCost = h => RULE.up[h.lv] ?? null;
export const heroPos = h => { const b = PADS[h.pad]; if (h.act === 'skill' && h.run) { const p = at(h.run.s), k = h.a < .3 ? h.a / .3 : h.a > h.run.T ? Math.max(0, 1 - (h.a - h.run.T) / .5) : 1; return { x: b.x + (p.x - b.x) * k, z: b.z + (p.z - b.z) * k }; } if (h.act !== 'leap') return { x: b.x, z: b.z }; const a = PADS[h.from], k = Math.min(1, h.a / RULE.leap); return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k }; };
export const free = (S, i) => !!PADS[i] && !S.heroes.some(h => h.pad === i);
export function call(S) { if (S.over || S.wave >= WAVES.length || S.q.length || S.foes.some(f => f.hp > 0)) return false; for (const [k, n, gap, d] of WAVES[S.wave]) for (let i = 0; i < n; i++) S.q.push({ k, t: S.t + d + i * gap }); S.q.sort((a, b) => a.t - b.t); S.wave++; S.rest = 1e9; S.ev.push({ e: 'wave', n: S.wave }); return true; }
export function deploy(S, id, i) { const D = HERO[id]; if (S.over || !D || !S.team.includes(id) || find(S, id) || !free(S, i) || S.gold < D.cost) return false; S.gold -= D.cost; S.heroes.push({ id, pad: i, from: i, lv: 0, act: null, a: 0, cd: .9, sk: 4, lc: 0, stun: 0, haste: 0 }); S.ev.push({ e: 'deploy', h: id, pad: i }); return true; }
export function upgrade(S, id) { const h = find(S, id); if (!h) return false; const c = upCost(h); if (c == null || S.gold < c || S.over) return false; S.gold -= c; h.lv++; S.ev.push({ e: 'up', h: id, lv: h.lv }); return true; }
export function leap(S, id, i) { const h = find(S, id); if (!h || S.over || !free(S, i) || h.act === 'leap' || h.act === 'skill' || h.stun > 0 || h.lc > 0) return false; Object.assign(h, { from: h.pad, pad: i, act: 'leap', a: 0, lc: RULE.leapCd }); S.ev.push({ e: 'leap', h: id, from: h.from, to: i }); return true; }
export function skill(S, id) { const h = find(S, id); if (!h || S.over || h.sk > 0 || h.stun > 0 || h.act === 'leap' || h.act === 'skill') return false; h.act = 'skill'; h.a = 0; h.fired = 0; h.run = null; h.sk = HERO[id].sk.cd; S.ev.push({ e: 'skill', h: id, s: skillFrom(S, h) }); return true; }
const live = (f, air) => f.hp > 0 && f.s > 1 && (air || !(f.k === 'rong' && f.st === 'fly'));
function hurt(S, f, d, h, src = 'hit') { if (!live(f, HERO[h]?.air)) return; d = Math.round(d * (f.ice > 0 ? 1.25 : 1) * (f.toxic > 0 ? 1.3 : 1)); f.hp -= d; const H = find(S, h); if (H) H.sum = (H.sum || 0) + d; S.ev.push({ e: 'hurt', id: f.id, d, h, src }); if (f.k !== 'rong' && src === 'hit') f.slow = Math.max(f.slow, .3); if (f.hp <= 0) { S.gold += FOE[f.k].gold; S.kills++; f.dead = S.t; S.ev.push({ e: 'die', id: f.id, k: f.k, gold: FOE[f.k].gold, h }); } }
const pri = f => f.s + (f.st === 'gate' ? 50 : 0), dist = (f, p) => Math.hypot(f.x - p.x, f.z - p.z), rng = (D, f) => D.range + (f.k === 'rong' ? 1.2 : 0);
function put(f) { const p = at(f.s); f.x = p.x - p.dz * f.off; f.z = p.z + p.dx * f.off; f.dx = p.dx; f.dz = p.dz; }
function gate(S, d, id) { if (S.over) return; S.gate = Math.max(0, S.gate - d); S.ev.push({ e: 'gate', d, id }); if (!S.gate) { S.over = -1; S.ev.push({ e: 'lose' }); } }
function shove(f, d) { if (f.k === 'rong') return; f.s = Math.max(1.1, f.s - d); f.st = 'walk'; f.sw = 0; put(f); }
export const lead = (S, p, r, air) => { let b = null; for (const f of S.foes) if (live(f, air) && dist(f, p) < r + (f.k === 'rong' ? 1.2 : 0) && (!b || pri(f) > pri(b))) b = f; return b; };
// chiêu nhắm vào con đi đầu trong tầm, không có con nào thì ngang bệ
export const skillFrom = (S, h) => { const p = PADS[h.pad], f = lead(S, p, HERO[h.id].range + 1, HERO[h.id].air); return f ? f.s + (h.id === 'ignar' ? .9 : 0) : p.s + (h.id === 'ignar' ? 1.5 : 0); };
const aimAt = (S, h) => { const f = lead(S, PADS[h.pad], HERO[h.id].range + 1.5, HERO[h.id].air); if (f) return { x: f.x + (f.dx || 0) * (f.v || 0) * .7, z: f.z + (f.dz || 0) * (f.v || 0) * .7, s: f.s, id: f.id }; const q = at(PADS[h.pad].s); return { x: q.x, z: q.z, s: PADS[h.pad].s }; };
const CAST = {
  ignar(S, h, K, d) { const s = skillFrom(S, h); S.zones.push({ k: 'crack', h: h.id, s, r: 0, d, hit: {}, end: 1e9 }); S.ev.push({ e: 'crack', h: h.id, s }); },
  volkar(S, h, K, d) { S.zones.push({ k: 'bolt', h: h.id, d, n: K.n, i: 0, t: S.t, p: PADS[h.pad], end: 1e9 }); S.ev.push({ e: 'storm', h: h.id }); },
  seraphine(S, h, K, d) { S.gate = Math.min(S.max, S.gate + K.heal); for (const o of S.heroes) o.haste = K.haste; S.ev.push({ e: 'bless', h: h.id }); for (const f of S.foes) if (dist(f, PADS[h.pad]) < K.r) hurt(S, f, d, h.id, 'skill'); },
  yselda(S, h, K, d) { const L = []; for (const f of S.foes) if (live(f) && dist(f, PADS[h.pad]) < K.r) { L.push(f.id); f.ice = K.hold; if (f.k !== 'rong') f.hold = Math.max(f.hold, K.hold); } S.zones.push({ k: 'thaw', h: h.id, d, L, end: S.t + K.hold - .05 }); S.ev.push({ e: 'freeze', h: h.id, ids: L }); },
  vesna(S, h, K, d) { S.zones.push({ k: 'shadow', h: h.id, d, n: K.n, i: 0, t: S.t, end: 1e9 }); },
  torvald(S, h, K, d) { S.zones.push({ k: 'spin', h: h.id, d, n: K.n, i: 0, t: S.t, end: 1e9 }); h.run = { s: Math.min(GATE, skillFrom(S, h) + .6), T: K.at + K.n * K.gap }; S.ev.push({ e: 'spin', h: h.id }); },
  borin(S, h, K, d) { const p = aimAt(S, h); S.zones.push({ k: 'boom', h: h.id, d, p, end: S.t + K.fly }); S.ev.push({ e: 'barrel', h: h.id, x: p.x, z: p.z }); },
  elara(S, h, K, d) { const p = aimAt(S, h); S.zones.push({ k: 'rain', h: h.id, d, p, n: K.n, i: 0, t: S.t, end: 1e9 }); S.ev.push({ e: 'rain', h: h.id, x: p.x, z: p.z }); },
  roland(S, h, K, d) { const s = Math.min(GATE - .3, skillFrom(S, h) + .5); for (const f of S.foes) if (live(f) && f.s <= s + .4 && f.s > s - 3.2) { hurt(S, f, d, h.id, 'skill'); shove(f, K.back); } S.zones.push({ k: 'wall', h: h.id, s, end: S.t + K.wall }); S.ev.push({ e: 'wall', h: h.id, s }); },
  finn(S, h, K, d) { const a = PADS[h.pad], b = aimAt(S, h), L = Math.hypot(b.x - a.x, b.z - a.z) || 1, u = (b.x - a.x) / L, w = (b.z - a.z) / L; for (const f of S.foes) { const X = f.x - a.x, Z = f.z - a.z, t = X * u + Z * w; if (live(f) && t > 0 && t < K.len && Math.abs(X * w - Z * u) < K.w + (f.k === 'rong' ? .8 : 0)) hurt(S, f, d, h.id, 'skill'); } S.ev.push({ e: 'pierce', h: h.id, dx: u, dz: w }); },
  mira(S, h, K, d) { const p = aimAt(S, h); S.zones.push({ k: 'pool', h: h.id, d, p, n: K.n, i: 0, t: S.t + K.fly, end: 1e9 }); S.ev.push({ e: 'flask', h: h.id, x: p.x, z: p.z }); },
  tobin(S, h, K, d) { const p = aimAt(S, h), L = []; for (let i = 0; i < K.n; i++) L.push(Math.min(GATE - .2, p.s + .7 + i * 1.1)); for (const s of L) S.zones.push({ k: 'trap', h: h.id, d, s, t: S.t + .6, end: S.t + 14, key: S.id++ }); S.ev.push({ e: 'traps', h: h.id, L, keys: S.zones.slice(-K.n).map(z => z.key) }); }
};
const ZONE = {
  crack(S, z, dt) { const K = HERO.ignar.sk; z.r += K.v * dt; for (const f of S.foes) { const u = z.s - f.s; if (!z.hit[f.id] && live(f) && u > -1.2 && u < Math.min(z.r, K.back)) { z.hit[f.id] = 1; hurt(S, f, z.d, z.h, 'skill'); if (f.k !== 'rong') f.hold = Math.max(f.hold, .9); f.burn = 3; f.bt = .6; f.bd = z.d * .14; f.bh = z.h; } } if (z.r > K.back + 3) z.end = 0; },
  bolt(S, z) { const K = HERO.volkar.sk; if (S.t < z.t) return; z.t += K.gap; const L = S.foes.filter(f => live(f, 1) && dist(f, z.p) < K.r).sort((a, b) => pri(b) - pri(a)); if (L.length) { const f = L[z.i % L.length]; S.ev.push({ e: 'strike', h: z.h, id: f.id, x: f.x, z: f.z }); hurt(S, f, z.d, z.h, 'skill'); } if (++z.i >= z.n) z.end = 0; },
  thaw(S, z) { if (S.t < z.end) return; S.ev.push({ e: 'thaw', h: z.h, ids: z.L }); for (const f of S.foes) if (z.L.includes(f.id)) hurt(S, f, z.d, z.h, 'skill'); },
  shadow(S, z) { const K = HERO.vesna.sk; if (S.t < z.t) return; z.t += K.gap; const L = S.foes.filter(f => live(f)).sort((a, b) => pri(b) - pri(a)); const f = L.length ? L[z.i % Math.min(3, L.length)] : null; S.ev.push({ e: 'stab', h: z.h, id: f?.id, i: z.i, last: z.i === z.n - 1 }); if (f) hurt(S, f, f.k !== 'rong' && f.hp / f.max < K.kill ? f.hp + 1 : z.d, z.h, 'skill'); if (++z.i >= z.n) z.end = 0; },
  spin(S, z, dt) { const K = HERO.torvald.sk, h = find(S, z.h); if (h && h.run && h.act === 'skill') { h.run.s = Math.max(2, h.run.s - 1.1 * dt); const p = at(h.run.s); for (const f of S.foes) if (live(f) && f.k !== 'rong' && dist(f, p) < K.r + .7) f.hold = Math.max(f.hold, .3); if (S.t >= z.t) { z.t += K.gap; for (const f of S.foes) if (dist(f, p) < K.r + (f.k === 'rong' ? 1 : 0)) hurt(S, f, z.d, z.h, 'skill'); if (++z.i >= z.n) { S.ev.push({ e: 'slam', h: z.h, x: p.x, z: p.z }); for (const f of S.foes) if (dist(f, p) < 2.6) { hurt(S, f, z.d / K.dmg * K.slam, z.h, 'skill'); shove(f, .8); } z.end = 0; } } } else z.end = 0; },
  boom(S, z) { if (S.t < z.end) return; const K = HERO.borin.sk; S.ev.push({ e: 'boom', h: z.h, x: z.p.x, z: z.p.z }); for (const f of S.foes) if (dist(f, z.p) < K.r + (f.k === 'rong' ? 1 : 0)) { hurt(S, f, z.d, z.h, 'skill'); shove(f, K.back); } },
  rain(S, z) { const K = HERO.elara.sk; if (S.t < z.t) return; z.t += K.gap; for (const f of S.foes) if (dist(f, z.p) < K.r + (f.k === 'rong' ? 1 : 0)) hurt(S, f, z.d, z.h, 'skill'); if (++z.i >= z.n) z.end = 0; },
  pool(S, z) { const K = HERO.mira.sk; if (S.t < z.t) return; z.t += K.gap; for (const f of S.foes) if (dist(f, z.p) < K.r + (f.k === 'rong' ? .8 : 0)) { f.toxic = .8; hurt(S, f, z.d, z.h, 'dot'); } if (++z.i >= z.n) z.end = 0; },
  trap(S, z) { if (S.t < z.t) return; const f = S.foes.find(f => live(f) && f.k !== 'rong' && !(f.hold > .5) && Math.abs(f.s - z.s) < .3); if (f) { f.hold = HERO.tobin.sk.hold; S.ev.push({ e: 'snap', h: z.h, key: z.key, id: f.id }); hurt(S, f, z.d, z.h, 'skill'); z.end = 0; } else if (S.t > z.end) S.ev.push({ e: 'untrap', key: z.key }); },
  wall() { }
};
function act(S, h, dt) {
  const D = HERO[h.id], K = D.sk, P = PADS[h.pad], q = h.haste > 0 ? 1.45 : 1; h.sk = Math.max(0, h.sk - dt); h.lc = Math.max(0, h.lc - dt); h.cd = Math.max(0, h.cd - dt * q); h.haste = Math.max(0, h.haste - dt);
  if (h.stun > 0) { h.stun -= dt; h.act = null; h.run = null; if (h.stun <= 0) S.ev.push({ e: 'up2', h: h.id }); return; }
  if (h.act) h.a += h.act === 'swing' ? dt * q : dt;
  if (h.act === 'leap' && h.a >= RULE.leap) { h.act = null; h.cd = .25; S.ev.push({ e: 'land', h: h.id }); for (const f of S.foes) if (dist(f, P) < RULE.leapR) hurt(S, f, RULE.leapDmg * power(h), h.id, 'leap'); }
  else if (h.act === 'swing' && !h.fired && h.a >= D.at) { h.fired = 1; const f = S.foes.find(o => o.id === h.tg); if (f) { const T = Math.max(.05, dist(f, P) / D.v); S.shots.push({ t: S.t + T, id: f.id, d: D.dmg * power(h), h: h.id }); S.ev.push({ e: 'shot', h: h.id, id: f.id, T }); } }
  else if (h.act === 'swing' && h.a >= Math.max(D.at + .3, 1)) h.act = null;
  else if (h.act === 'skill') { if (!h.fired && h.a >= K.at) { h.fired = 1; CAST[h.id](S, h, K, K.dmg * power(h)); } if (h.a >= K.T) { h.act = null; h.run = null; h.cd = .2; } }
  if (!h.act && h.cd <= 0) { const b = lead(S, P, D.range, D.air); if (b) { h.act = 'swing'; h.a = 0; h.fired = 0; h.tg = b.id; h.cd = D.per; S.ev.push({ e: 'swing', h: h.id, id: b.id, q }); } }
}
export function step(S, dt) {
  S.t += dt; if (S.over) return; S.rest -= dt; if (S.rest <= 0) call(S);
  while (S.q[0] && S.q[0].t <= S.t) { const { k } = S.q.shift(), D = FOE[k], p = at(0); const f = { id: S.id++, k, hp: D.hp * (1 + .16 * (S.wave - 1) * (k !== 'rong')), s: 0, off: k === 'rong' ? 0 : ((S.id * 37) % 11 / 10 - .5) * 1.5, slow: 0, hold: 0, ice: 0, toxic: 0, chill: 0, st: k === 'rong' ? 'fly' : 'walk', a: 0, cd: k === 'rong' ? 3 : .4, x: p.x, z: p.z }; f.max = f.hp; S.foes.push(f); S.ev.push({ e: 'spawn', id: f.id, k }); }
  for (const h of S.heroes) act(S, h, dt);
  for (const c of S.shots) if (S.t >= c.t) { c.x = 1; const f = S.foes.find(q => q.id === c.id), D = HERO[c.h]; if (!f) continue; const near2 = S.foes.filter(g => g !== f && live(g) && dist(g, f) < (D.splash || D.chain || 0)); if (D.slow && f.k !== 'rong') f.chill = Math.max(f.chill, D.slow); if (D.poison) { f.burn = 3; f.bt = .6; f.bd = c.d * .5; f.bh = c.h; } hurt(S, f, c.d, c.h); const L = D.chain ? near2.slice(0, 2) : near2; if (D.chain && L.length) S.ev.push({ e: 'chain', h: c.h, id: f.id, to: L.map(g => g.id) }); for (const g of L) hurt(S, g, c.d * .6, c.h); } S.shots = S.shots.filter(c => !c.x);
  for (const z of S.zones) ZONE[z.k](S, z, dt); S.zones = S.zones.filter(z => S.t < z.end); const wall = S.zones.find(z => z.k === 'wall');
  for (const f of S.foes) { const D = FOE[f.k]; if (f.hp <= 0) continue; if (f.burn > 0 && (f.bt -= dt) <= 0) { f.bt = .6; f.burn--; hurt(S, f, f.bd, f.bh, 'dot'); if (f.hp <= 0) continue; } for (const k of ['slow', 'hold', 'ice', 'toxic', 'chill']) f[k] = Math.max(0, f[k] - dt); f.a += dt; f.cd -= dt;
    if (f.k === 'rong') dragon(S, f, dt); else if (f.st === 'walk') { f.v = f.hold > 0 ? 0 : (f.slow > 0 ? .5 : 1) * (f.chill > 0 ? .55 : 1); const block = S.foes.some(g => g !== f && g.hp > 0 && g.k !== 'rong' && g.s > f.s && g.s - f.s < .75 && Math.abs(g.off - f.off) < .5); if (block) f.v *= .35; if (wall && f.s <= wall.s && f.s > wall.s - .75) f.v = 0; f.s += D.v * f.v * dt; if (f.s >= GATE - (f.id % 3) * .45) { f.st = 'gate'; f.cd = .3; } }
    else { f.v = 0; if (f.cd <= 0 && f.hold <= 0) { f.cd = D.per; f.sw = .55; S.ev.push({ e: 'axe', id: f.id }); } if (f.sw > 0 && (f.sw -= dt) <= 0) gate(S, D.hit, f.id); }
    put(f); }
  S.foes = S.foes.filter(f => f.hp > 0 || S.t - f.dead < 9);
  if (!S.over && !S.q.length && !S.foes.some(f => f.hp > 0)) { if (S.wave >= WAVES.length) { S.over = 1; S.ev.push({ e: 'win', stars: S.gate >= 16 ? 3 : S.gate >= 8 ? 2 : 1 }); } else if (S.wave > 0 && S.rest > 1e8) { S.rest = 12; S.gold += 30; S.ev.push({ e: 'clear', n: S.wave }); } }
}
// rồng: bay vào, đáp xuống, đi, nhắm phun lửa vào bệ có tướng. Tướng kịp nhảy đi thì thoát
export const FIRE = { lock: 2.0, from: 2.75, to: 4.6, T: 6.2, range: 8.5, cd: 7, stun: 2.6 };
function dragon(S, f, dt) {
  const D = FOE.rong; f.v = 0;
  if (f.st === 'fly') { f.s += 3.1 * dt; if (f.s > 9) { f.st = 'land'; f.a = 0; S.ev.push({ e: 'rland', id: f.id }); } }
  else if (f.st === 'land') { f.s += 1.5 * Math.max(0, 1 - f.a / 1.7) * dt; if (f.a >= 5.8) { f.st = 'walk'; f.cd = 1.5; } }
  else if (f.st === 'fire') { const h = find(S, f.who); if (f.a < FIRE.lock && f.aim >= 0 && h) f.aim = h.pad; if (f.a > FIRE.from && f.a < FIRE.to && !f.done) { if (f.aim < 0) { f.done = 1; gate(S, D.hit, f.id); } else if (f.a > FIRE.from + .3) { const v = S.heroes.find(o => o.pad === f.aim && o.act !== 'leap'); if (v) { f.done = 1; v.stun = FIRE.stun; v.act = null; v.run = null; S.ev.push({ e: 'burned', h: v.id }); } } } if (f.a >= FIRE.T) { f.st = 'walk'; f.cd = FIRE.cd; } }
  else { const end = f.s >= GATE - 3.2; if (!end) { f.v = f.ice > 0 ? .5 : 1; f.s += D.v * f.v * dt; } const p0 = at(f.s); let b = null; for (const h of S.heroes) { const p = PADS[h.pad], d = dist(f, p); if (d < FIRE.range && (p.x - f.x) * p0.dx + (p.z - f.z) * p0.dz > -.5 && (!b || d < b.d)) b = { d, h }; } if (f.cd <= 0 && (end || b)) { f.st = 'fire'; f.a = 0; f.done = 0; f.aim = end ? -1 : b.h.pad; f.who = end ? null : b.h.id; S.ev.push({ e: 'rfire', id: f.id, aim: f.aim, h: f.who }); } }
}
