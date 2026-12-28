// Luật trận đấu, không đụng tới hình. Trạng thái S và danh sách sự kiện S.ev để phần hình đọc.
import { AI, LOAI } from './ban.js';
const cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
export function uon(P, nx, m = 24) { const o = [], n = P.length; for (let i = 0; i < n - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[i + 2] || nx || P[n - 1]; for (let k = 0; k < m; k++) o.push({ x: cr(a[0], b[0], c[0], d[0], k / m), z: cr(a[1], b[1], c[1], d[1], k / m) }); } o.push({ x: P[n - 1][0], z: P[n - 1][1] }); return o; }
// Mọi ngả dùng chung thước s tính theo cổng: cùng s là cùng quãng đường còn lại tới cổng. Từ MS trở đi các ngả trùng nhau
export let MAP = null, PATHS = [], PATH = [], LEN = 0, GATE = 0, MS = 0, PADS = [], WAVES = [];
const thuoc = (P, end) => { let l = 0; for (let i = 0; i < P.length; i++) { if (i) l += Math.hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z); P[i].s = l; } if (end != null) for (const p of P) p.s += end - l; return l; };
export function setMap(i) {
  const M = MAP = { i, ...AI[i] }; PATH = uon(M.duong); LEN = thuoc(PATH); PATHS = [PATH]; MS = 0; GATE = LEN - 1.1; WAVES = M.dot;
  if (M.nga) { const [P, j] = M.nga, q = uon([...P, M.duong[j]], M.duong[j + 1]), k = j * 24; MS = PATH[k].s; const B = [...q.slice(0, -1), ...PATH.slice(k).map(p => ({ x: p.x, z: p.z }))]; thuoc(B, LEN); PATHS.push(B); }
  PADS = (M.be || []).map(([x, z, k]) => ({ x, z, k, ...near(x, z) })); return M;
}
export function at(s, ln = 0) { const P = PATHS[ln] || PATH; let lo = 0, hi = P.length - 1; const q = Math.min(LEN, Math.max(P[0].s, s)); while (hi - lo > 1) { const m = (lo + hi) >> 1; if (P[m].s <= q) lo = m; else hi = m; } const a = P[lo], b = P[hi], l = b.s - a.s, k = (q - a.s) / l, dx = (b.x - a.x) / l, dz = (b.z - a.z) / l; return { x: a.x + (b.x - a.x) * k + dx * (s - q), z: a.z + (b.z - a.z) * k + dz * (s - q), dx, dz }; }
export function near(x, z) { let b = 0, d = 1e9, ln = 0; PATHS.forEach((P, i) => { for (const p of P) { const e = Math.hypot(p.x - x, p.z - z); if (e < d - 1e-6) { d = e; b = p.s; ln = i; } } }); return { s: b, d, ln }; }
export const s0 = ln => PATHS[ln][0].s;
const same = (a, b) => (a.ln || 0) === (b.ln || 0) || (a.s >= MS && b.s >= MS);
// Tướng. dmg là một đòn, per là nhịp đánh, at là lúc đòn rời tay, v là tốc độ đạn, sk là kỹ năng riêng
export const HERO = {
  ignar: { name: 'Ignar', phep: 1, am: 1, title: 'Long Kỵ Sĩ', rank: 'SSS', cost: 120, range: 5.4, per: 1.45, dmg: 34, at: .62, v: 18, splash: 1.5, sk: { name: 'Long Hỏa Trảm', cd: 15, dmg: 150, at: 1, T: 2.3, back: 10, v: 12 } },
  volkar: { name: 'Volkar', phep: 1, title: 'Lôi Vương', rank: 'SS', cost: 95, range: 6.2, per: 1.5, dmg: 30, at: .4, v: 99, chain: 2.6, air: 1, sk: { name: 'Thiên Lôi Giáng Thế', cd: 17, dmg: 62, at: .8, T: 2.6, n: 9, gap: .19, r: 7.5 } },
  seraphine: { name: 'Seraphine', phep: 1, air: 1, title: 'Thánh Nữ', rank: 'SS', cost: 90, range: 5.6, per: 1.3, dmg: 18, at: .4, v: 11, sk: { name: 'Đôi Cánh Thánh Quang', cd: 20, dmg: 70, at: 1.1, T: 2.8, r: 6, heal: 2, haste: 8 } },
  yselda: { name: 'Yselda', phep: 1, am: 1, air: 1, title: 'Phù Thủy Băng', rank: 'S', cost: 75, range: 5.6, per: 1.4, dmg: 26, at: .4, v: 11, slow: 1.4, splash: 1.3, sk: { name: 'Kỷ Băng Hà', cd: 18, dmg: 160, at: .9, T: 1.9, r: 6.2, hold: 3 } },
  vesna: { name: 'Vesna', title: 'Bóng Đêm', rank: 'S', cost: 75, range: 4.6, per: .95, dmg: 31, at: .4, v: 16, sk: { name: 'Ảnh Vũ', cd: 14, dmg: 170, at: .34, T: 2.4, n: 3, gap: .58, kill: .3 } },
  torvald: { name: 'Torvald', title: 'Cuồng Chiến', rank: 'A', cost: 60, range: 4.5, per: 1.5, dmg: 30, at: .72, v: 16, splash: 1.1, sk: { name: 'Lốc Xoáy Rìu', cd: 16, dmg: 26, at: .25, T: 3.2, n: 9, gap: .26, r: 1.7, slam: 75 } },
  borin: { name: 'Borin', title: 'Pháo Thủ Lùn', rank: 'A', cost: 60, range: 6, per: 1.9, dmg: 30, at: .14, v: 11, splash: 1.4, sk: { name: 'Thùng Thuốc Nổ', cd: 16, dmg: 145, at: .2, T: 1.6, fly: .95, r: 2.6, back: 2.6 } },
  elara: { name: 'Elara', title: 'Cung Thủ Rừng', rank: 'B', cost: 45, range: 7, per: 1.05, dmg: 17, at: .82, v: 19, air: 1, sk: { name: 'Mưa Tên', cd: 14, dmg: 17, at: 1.7, T: 2.2, r: 2.3, n: 8, gap: .22 } },
  roland: { name: 'Roland', title: 'Khiên Vương Quốc', rank: 'B', cost: 45, range: 4.3, per: 1.2, dmg: 26, at: .42, v: 16, sk: { name: 'Tường Khiên', cd: 16, dmg: 95, at: .45, T: 1.5, back: 1.6, wall: 4 } },
  finn: { name: 'Finn', title: 'Lính Giáo', rank: 'C', cost: 28, range: 4.8, per: 1.15, dmg: 16, at: .6, v: 18, sk: { name: 'Nhất Thương', cd: 11, dmg: 105, at: .6, T: 1.5, len: 9, w: 1.2 } },
  mira: { name: 'Mira', phep: 1, title: 'Dược Sĩ', rank: 'C', cost: 28, range: 5.2, per: 1.5, dmg: 11, at: .62, v: 8, poison: 1.6, sk: { name: 'Bình Độc', cd: 13, dmg: 11, at: .62, T: 1.4, fly: .8, r: 2, n: 9, gap: .5 } },
  tobin: { name: 'Tobin', air: 1, title: 'Thợ Săn', rank: 'C', cost: 28, range: 6, per: 1.05, dmg: 16, at: .14, v: 20, sk: { name: 'Bẫy Gai Sắt', cd: 13, dmg: 80, at: .55, T: 1.4, n: 3, hold: 2.5 } }
};
export const RULE = { grow: 1.38, up: [40, 80, 140, 220], leap: .8, leapCd: 2.2, leapDmg: 22, leapR: 3.2, team: 4 };
// giap: phần sát thương vật lý chặn được, khang: phần phép chặn được, air: bay, chỉ tướng có air đánh tới
export const FOE = {
  orc: { name: 'Orc', hp: 105, v: 1.15, gold: 10, hit: 1, per: 1.7, ta: 'Lính thường' },
  soi: { name: 'Orc Trinh Sát', hp: 58, v: 2, gold: 8, hit: 1, per: 1.4, ta: 'Nhỏ và chạy rất nhanh' },
  khien: { name: 'Orc Khiên Sắt', hp: 170, v: .95, gold: 16, hit: 1, per: 1.8, giap: .5, ta: 'Chặn nửa sát thương vật lý, sợ phép' },
  phap: { name: 'Thầy Cúng', hp: 150, v: 1, gold: 20, hit: 1, per: 2, khang: .5, heal: .16, ta: 'Hồi máu cho cả đám, kháng phép' },
  bay: { name: 'Phi Long', hp: 100, v: 1.35, gold: 15, hit: 1, per: 1.8, air: 1, ta: 'Bay, chỉ tướng bắn xa đánh tới' },
  tuong: { name: 'Orc Đầu Lĩnh', hp: 360, v: .85, gold: 30, hit: 3, per: 2.1, ta: 'To khỏe, đập cổng rất đau' },
  chua: { name: 'Orc Chúa', hp: 2300, v: .72, gold: 90, hit: 4, per: 6, boss: 1, ta: 'Ném đá làm choáng tướng' },
  golem: { name: 'Golem Đền Cổ', hp: 2500, v: .6, gold: 80, hit: 4, per: 6, boss: 1, giap: .35, ta: 'Da đá dày, đập đất choáng mọi tướng đứng gần' },
  moc: { name: 'Mộc Tinh', hp: 2700, v: .62, gold: 0, hit: 4, per: 6, boss: 1, khang: .25, ta: 'Rễ trói tướng rồi hút máu để hồi sức' },
  tuky: { name: 'Tử Kỵ Sĩ', hp: 2900, v: .78, gold: 80, hit: 4, per: 6, boss: 1, ta: 'Chém sóng băng và gọi thêm quân' },
  quy: { name: 'Quỷ Lò Rèn', hp: 4300, v: .66, gold: 0, hit: 5, per: 6, boss: 1, khang: .2, ta: 'Nện búa, dung nham phun dưới hai bệ một lúc' },
  bang: { name: 'Băng Long', hp: 4300, v: 1, gold: 0, hit: 4, per: 7, boss: 1, bay: 1, ta: 'Phun băng, khóa cứng tướng' },
  rong: { name: 'Rồng Đỏ', hp: 5600, v: 1, gold: 0, hit: 4, per: 7, boss: 1, bay: 1, ta: 'Trùm cuối, phun lửa' }
};
export const TAI = { bao: { dau: 9, cach: 24, bao: 3, dai: 8, cham: .55 }, nham: { dau: 7, cach: 13, bao: 2.6, stun: 2.6, r: 3, dmg: 110 } };
export function create(team = ['finn', 'mira', 'tobin', 'elara'], sao = {}) { return { t: 0, gate: 20, max: 20, gold: MAP.vang, wave: 0, rest: 1e9, q: [], foes: [], id: 1, kills: 0, over: 0, ev: [], team: team.slice(0, RULE.team), sao, heroes: [], shots: [], zones: [], bao: 0, tai: MAP.v === 2 ? TAI.bao.dau : MAP.v === 3 ? TAI.nham.dau : 1e9, nham: null, rn: 7 + MAP.i }; }
const boss = f => !!FOE[f.k].boss, rand = S => (S.rn = S.rn * 16807 % 2147483647) / 2147483647;
export const find = (S, id) => S.heroes.find(h => h.id === id);
export const power = h => RULE.grow ** h.lv * (1 + .07 * ((h.star || 1) - 1)) * (PADS[h.pad]?.k === 'chien' ? 1.25 : 1);
export const rangeOf = (id, i) => HERO[id].range * (PADS[i]?.k === 'cao' ? 1.25 : 1);
export const upCost = h => RULE.up[h.lv] ?? null;
export const heroPos = h => { const b = PADS[h.pad]; if (h.act === 'skill' && h.run) { const p = at(h.run.s, h.run.ln), k = h.a < .3 ? h.a / .3 : h.a > h.run.T ? Math.max(0, 1 - (h.a - h.run.T) / .5) : 1; return { x: b.x + (p.x - b.x) * k, z: b.z + (p.z - b.z) * k }; } if (h.act !== 'leap') return { x: b.x, z: b.z }; const a = PADS[h.from], k = Math.min(1, h.a / RULE.leap); return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k }; };
export const free = (S, i) => !!PADS[i] && !S.heroes.some(h => h.pad === i);
export function call(S) { if (S.over || S.wave >= WAVES.length || S.q.length || S.foes.some(f => f.hp > 0)) return false; for (const [k, n, gap, d, ln = 0] of WAVES[S.wave]) for (let i = 0; i < n; i++) S.q.push({ k, t: S.t + d + i * gap, ln: ln === 2 ? i % 2 : ln }); S.q.sort((a, b) => a.t - b.t); S.wave++; S.rest = 1e9; S.ev.push({ e: 'wave', n: S.wave }); return true; }
export function deploy(S, id, i) { const D = HERO[id]; if (S.over || !D || !S.team.includes(id) || find(S, id) || !free(S, i) || S.gold < D.cost) return false; S.gold -= D.cost; S.heroes.push({ id, star: S.sao[id] || 1, pad: i, from: i, lv: 0, act: null, a: 0, cd: .9, sk: 4, lc: 0, stun: 0, haste: 0 }); S.ev.push({ e: 'deploy', h: id, pad: i }); return true; }
export function upgrade(S, id) { const h = find(S, id); if (!h) return false; const c = upCost(h); if (c == null || S.gold < c || S.over) return false; S.gold -= c; h.lv++; S.ev.push({ e: 'up', h: id, lv: h.lv }); return true; }
export function leap(S, id, i) { const h = find(S, id); if (!h || S.over || !free(S, i) || h.act === 'leap' || h.act === 'skill' || h.stun > 0 || h.lc > 0) return false; Object.assign(h, { from: h.pad, pad: i, act: 'leap', a: 0, lc: RULE.leapCd }); S.ev.push({ e: 'leap', h: id, from: h.from, to: i }); return true; }
export function skill(S, id) { const h = find(S, id); if (!h || S.over || h.sk > 0 || h.stun > 0 || h.act === 'leap' || h.act === 'skill') return false; h.act = 'skill'; h.a = 0; h.fired = 0; h.run = null; h.sk = HERO[id].sk.cd; S.ev.push({ e: 'skill', h: id, ...skillFrom(S, h) }); return true; }
const live = (f, air) => f.hp > 0 && f.s > s0(f.ln || 0) + 1 && (air || f.st === 'gate' || !(f.st === 'fly' || FOE[f.k].air));
function hurt(S, f, d, h, src = 'hit') { if (!live(f, HERO[h]?.air)) return; const F = FOE[f.k], tot = 1 - ((HERO[h]?.phep ? F.khang : F.giap) || 0); d = Math.max(1, Math.round(d * tot * (f.ice > 0 ? 1.25 : 1) * (f.toxic > 0 ? 1.3 : 1))); f.hp -= d; const H = find(S, h); if (H) H.sum = (H.sum || 0) + d; S.ev.push({ e: 'hurt', id: f.id, d, h, src, do: tot < 1 ? 1 : 0 }); if (!boss(f) && src === 'hit') f.slow = Math.max(f.slow, .3); if (f.hp <= 0) { S.gold += FOE[f.k].gold; S.kills++; f.dead = S.t; S.ev.push({ e: 'die', id: f.id, k: f.k, gold: FOE[f.k].gold, h }); } }
const pri = f => f.s + (f.st === 'gate' ? 50 : 0), dist = (f, p) => Math.hypot(f.x - p.x, f.z - p.z), to = f => FOE[f.k].bay ? 1.2 : boss(f) ? .6 : 0;
function put(f) { const p = at(f.s, f.ln); f.x = p.x - p.dz * f.off; f.z = p.z + p.dx * f.off; f.dx = p.dx; f.dz = p.dz; }
function gate(S, d, id) { if (S.over) return; S.gate = Math.max(0, S.gate - d); S.ev.push({ e: 'gate', d, id }); if (!S.gate) { S.over = -1; S.ev.push({ e: 'lose' }); } }
function shove(f, d) { if (boss(f) || FOE[f.k].air) return; f.s = Math.max(s0(f.ln || 0) + 1.1, f.s - d); f.st = 'walk'; f.sw = 0; put(f); }
export const lead = (S, p, r, air) => { let b = null; for (const f of S.foes) if (live(f, air) && dist(f, p) < r + to(f) && (!b || pri(f) > pri(b))) b = f; return b; };
// chiêu nhắm vào con đi đầu trong tầm, không có con nào thì ngang bệ
export const skillFrom = (S, h) => { const p = PADS[h.pad], D = HERO[h.id], f = lead(S, p, rangeOf(h.id, h.pad) + 1, D.air), k = h.id === 'ignar'; return f ? { s: f.s + (k ? .9 : 0), ln: f.ln || 0 } : { s: p.s + (k ? 1.5 : 0), ln: p.ln }; };
const aimAt = (S, h) => { const p = PADS[h.pad], D = HERO[h.id], f = lead(S, p, rangeOf(h.id, h.pad) + 1.5, D.air); if (f) return { x: f.x + (f.dx || 0) * (f.v || 0) * .7, z: f.z + (f.dz || 0) * (f.v || 0) * .7, s: f.s, ln: f.ln || 0, id: f.id }; const q = at(p.s, p.ln); return { x: q.x, z: q.z, s: p.s, ln: p.ln }; };
const CAST = {
  ignar(S, h, K, d) { const q = skillFrom(S, h); S.zones.push({ k: 'crack', h: h.id, ...q, r: 0, d, hit: {}, end: 1e9 }); S.ev.push({ e: 'crack', h: h.id, ...q }); },
  volkar(S, h, K, d) { S.zones.push({ k: 'bolt', h: h.id, d, n: K.n, i: 0, t: S.t, p: PADS[h.pad], end: 1e9 }); S.ev.push({ e: 'storm', h: h.id }); },
  seraphine(S, h, K, d) { S.gate = Math.min(S.max, S.gate + K.heal); for (const o of S.heroes) o.haste = K.haste; S.ev.push({ e: 'bless', h: h.id }); for (const f of S.foes) if (dist(f, PADS[h.pad]) < K.r) hurt(S, f, d, h.id, 'skill'); },
  yselda(S, h, K, d) { const L = []; for (const f of S.foes) if (live(f, 1) && dist(f, PADS[h.pad]) < K.r) { L.push(f.id); f.ice = K.hold; if (!boss(f)) f.hold = Math.max(f.hold, K.hold); } S.zones.push({ k: 'thaw', h: h.id, d, L, end: S.t + K.hold - .05 }); S.ev.push({ e: 'freeze', h: h.id, ids: L }); },
  vesna(S, h, K, d) { S.zones.push({ k: 'shadow', h: h.id, d, n: K.n, i: 0, t: S.t, end: 1e9 }); },
  torvald(S, h, K, d) { S.zones.push({ k: 'spin', h: h.id, d, n: K.n, i: 0, t: S.t, end: 1e9 }); const q = skillFrom(S, h); h.run = { s: Math.min(GATE, q.s + .6), ln: q.ln, T: K.at + K.n * K.gap }; S.ev.push({ e: 'spin', h: h.id }); },
  borin(S, h, K, d) { const p = aimAt(S, h); S.zones.push({ k: 'boom', h: h.id, d, p, end: S.t + K.fly }); S.ev.push({ e: 'barrel', h: h.id, x: p.x, z: p.z }); },
  elara(S, h, K, d) { const p = aimAt(S, h); S.zones.push({ k: 'rain', h: h.id, d, p, n: K.n, i: 0, t: S.t, end: 1e9 }); S.ev.push({ e: 'rain', h: h.id, x: p.x, z: p.z }); },
  roland(S, h, K, d) { const q = skillFrom(S, h), s = Math.min(GATE - .3, q.s + .5), w = { s, ln: q.ln }; for (const f of S.foes) if (live(f) && same(f, w) && f.s <= s + .4 && f.s > s - 3.2) { hurt(S, f, d, h.id, 'skill'); shove(f, K.back); } S.zones.push({ k: 'wall', h: h.id, ...w, end: S.t + K.wall }); S.ev.push({ e: 'wall', h: h.id, ...w }); },
  finn(S, h, K, d) { const a = PADS[h.pad], b = aimAt(S, h), L = Math.hypot(b.x - a.x, b.z - a.z) || 1, u = (b.x - a.x) / L, w = (b.z - a.z) / L; for (const f of S.foes) { const X = f.x - a.x, Z = f.z - a.z, t = X * u + Z * w; if (live(f) && t > 0 && t < K.len && Math.abs(X * w - Z * u) < K.w + to(f) * .7) hurt(S, f, d, h.id, 'skill'); } S.ev.push({ e: 'pierce', h: h.id, dx: u, dz: w }); },
  mira(S, h, K, d) { const p = aimAt(S, h); S.zones.push({ k: 'pool', h: h.id, d, p, n: K.n, i: 0, t: S.t + K.fly, end: 1e9 }); S.ev.push({ e: 'flask', h: h.id, x: p.x, z: p.z }); },
  tobin(S, h, K, d) { const p = aimAt(S, h), L = []; for (let i = 0; i < K.n; i++) L.push(Math.min(GATE - .2, p.s + .7 + i * 1.1)); for (const s of L) S.zones.push({ k: 'trap', h: h.id, d, s, ln: p.ln, t: S.t + .6, end: S.t + 14, key: S.id++ }); S.ev.push({ e: 'traps', h: h.id, L, ln: p.ln, keys: S.zones.slice(-K.n).map(z => z.key) }); }
};
const ZONE = {
  crack(S, z, dt) { const K = HERO.ignar.sk; z.r += K.v * dt; for (const f of S.foes) { const u = z.s - f.s; if (!z.hit[f.id] && live(f) && same(f, z) && u > -1.2 && u < Math.min(z.r, K.back)) { z.hit[f.id] = 1; hurt(S, f, z.d, z.h, 'skill'); if (!boss(f)) f.hold = Math.max(f.hold, .9); f.burn = 3; f.bt = .6; f.bd = z.d * .14; f.bh = z.h; } } if (z.r > K.back + 3) z.end = 0; },
  bolt(S, z) { const K = HERO.volkar.sk; if (S.t < z.t) return; z.t += K.gap; const L = S.foes.filter(f => live(f, 1) && dist(f, z.p) < K.r).sort((a, b) => pri(b) - pri(a)); if (L.length) { const f = L[z.i % L.length]; S.ev.push({ e: 'strike', h: z.h, id: f.id, x: f.x, z: f.z }); hurt(S, f, z.d, z.h, 'skill'); } if (++z.i >= z.n) z.end = 0; },
  thaw(S, z) { if (S.t < z.end) return; S.ev.push({ e: 'thaw', h: z.h, ids: z.L }); for (const f of S.foes) if (z.L.includes(f.id)) hurt(S, f, z.d, z.h, 'skill'); },
  shadow(S, z) { const K = HERO.vesna.sk; if (S.t < z.t) return; z.t += K.gap; const L = S.foes.filter(f => live(f)).sort((a, b) => pri(b) - pri(a)); const f = L.length ? L[z.i % Math.min(3, L.length)] : null; S.ev.push({ e: 'stab', h: z.h, id: f?.id, i: z.i, last: z.i === z.n - 1 }); if (f) hurt(S, f, !boss(f) && f.hp / f.max < K.kill ? f.hp * 2 + 1 : z.d, z.h, 'skill'); if (++z.i >= z.n) z.end = 0; },
  spin(S, z, dt) { const K = HERO.torvald.sk, h = find(S, z.h); if (h && h.run && h.act === 'skill') { h.run.s = Math.max(s0(h.run.ln) + 2, h.run.s - 1.1 * dt); const p = at(h.run.s, h.run.ln); for (const f of S.foes) if (live(f) && !boss(f) && dist(f, p) < K.r + .7) f.hold = Math.max(f.hold, .3); if (S.t >= z.t) { z.t += K.gap; for (const f of S.foes) if (dist(f, p) < K.r + to(f)) hurt(S, f, z.d, z.h, 'skill'); if (++z.i >= z.n) { S.ev.push({ e: 'slam', h: z.h, x: p.x, z: p.z }); for (const f of S.foes) if (dist(f, p) < 2.6) { hurt(S, f, z.d / K.dmg * K.slam, z.h, 'skill'); shove(f, .8); } z.end = 0; } } } else z.end = 0; },
  boom(S, z) { if (S.t < z.end) return; const K = HERO.borin.sk; S.ev.push({ e: 'boom', h: z.h, x: z.p.x, z: z.p.z }); for (const f of S.foes) if (dist(f, z.p) < K.r + to(f)) { hurt(S, f, z.d, z.h, 'skill'); shove(f, K.back); } },
  rain(S, z) { const K = HERO.elara.sk; if (S.t < z.t) return; z.t += K.gap; for (const f of S.foes) if (dist(f, z.p) < K.r + to(f)) hurt(S, f, z.d, z.h, 'skill'); if (++z.i >= z.n) z.end = 0; },
  pool(S, z) { const K = HERO.mira.sk; if (S.t < z.t) return; z.t += K.gap; for (const f of S.foes) if (dist(f, z.p) < K.r + to(f)) { f.toxic = .8; hurt(S, f, z.d, z.h, 'dot'); } if (++z.i >= z.n) z.end = 0; },
  trap(S, z) { if (S.t < z.t) return; const f = S.foes.find(f => live(f) && !boss(f) && same(f, z) && !(f.hold > .5) && Math.abs(f.s - z.s) < .3); if (f) { f.hold = HERO.tobin.sk.hold; S.ev.push({ e: 'snap', h: z.h, key: z.key, id: f.id }); hurt(S, f, z.d, z.h, 'skill'); z.end = 0; } else if (S.t > z.end) S.ev.push({ e: 'untrap', key: z.key }); },
  wall() { }
};
function act(S, h, dt) {
  const D = HERO[h.id], K = D.sk, P = PADS[h.pad], q = (h.haste > 0 ? 1.45 : 1) * (S.bao > 0 && !D.am ? TAI.bao.cham : 1); h.sk = Math.max(0, h.sk - dt * (P.k === 'phep' ? 1.4 : 1)); h.lc = Math.max(0, h.lc - dt); h.cd = Math.max(0, h.cd - dt * q); h.haste = Math.max(0, h.haste - dt);
  if (h.stun > 0) { h.stun -= dt; h.act = null; h.run = null; if (h.stun <= 0) S.ev.push({ e: 'up2', h: h.id }); return; }
  if (h.act) h.a += h.act === 'swing' ? dt * q : dt;
  if (h.act === 'leap' && h.a >= RULE.leap) { h.act = null; h.cd = .25; S.ev.push({ e: 'land', h: h.id }); for (const f of S.foes) if (dist(f, P) < RULE.leapR) hurt(S, f, RULE.leapDmg * power(h), h.id, 'leap'); }
  else if (h.act === 'swing' && !h.fired && h.a >= D.at) { h.fired = 1; const f = S.foes.find(o => o.id === h.tg); if (f) { const T = Math.max(.05, dist(f, P) / D.v); S.shots.push({ t: S.t + T, id: f.id, d: D.dmg * power(h), h: h.id }); S.ev.push({ e: 'shot', h: h.id, id: f.id, T }); } }
  else if (h.act === 'swing' && h.a >= Math.max(D.at + .3, 1)) h.act = null;
  else if (h.act === 'skill') { if (!h.fired && h.a >= K.at) { h.fired = 1; CAST[h.id](S, h, K, K.dmg * power(h)); } if (h.a >= K.T) { h.act = null; h.run = null; h.cd = .2; } }
  if (!h.act && h.cd <= 0) { const b = lead(S, P, rangeOf(h.id, h.pad), D.air); if (b) { h.act = 'swing'; h.a = 0; h.fired = 0; h.tg = b.id; h.cd = D.per; S.ev.push({ e: 'swing', h: h.id, id: b.id, q }); } }
}
export function step(S, dt) {
  S.t += dt; if (S.over) return; S.rest -= dt; if (S.rest <= 0) call(S);
  while (S.q[0] && S.q[0].t <= S.t) { const { k, ln } = S.q.shift(); sinh(S, k, ln, s0(ln)); }
  if (S.wave) tai(S, dt);
  for (const h of S.heroes) act(S, h, dt);
  for (const c of S.shots) if (S.t >= c.t) { c.x = 1; const f = S.foes.find(q => q.id === c.id), D = HERO[c.h]; if (!f) continue; const near2 = S.foes.filter(g => g !== f && live(g, D.air) && dist(g, f) < (D.splash || D.chain || 0)); if (D.slow && !boss(f)) f.chill = Math.max(f.chill, D.slow); if (D.poison) { f.burn = 3; f.bt = .6; f.bd = c.d * .5; f.bh = c.h; } hurt(S, f, c.d, c.h); const L = D.chain ? near2.slice(0, 2) : near2; if (D.chain && L.length) S.ev.push({ e: 'chain', h: c.h, id: f.id, to: L.map(g => g.id) }); for (const g of L) hurt(S, g, c.d * .6, c.h); } S.shots = S.shots.filter(c => !c.x);
  for (const z of S.zones) ZONE[z.k](S, z, dt); S.zones = S.zones.filter(z => S.t < z.end); const wall = S.zones.filter(z => z.k === 'wall');
  for (const f of S.foes) { const D = FOE[f.k]; if (f.hp <= 0) continue; if (f.burn > 0 && (f.bt -= dt) <= 0) { f.bt = .6; f.burn--; hurt(S, f, f.bd, f.bh, 'dot'); if (f.hp <= 0) continue; } for (const k of ['slow', 'hold', 'ice', 'toxic', 'chill']) f[k] = Math.max(0, f[k] - dt); f.a += dt; f.cd -= dt;
    if (D.boss) dragon(S, f, dt); else if (f.st === 'walk') { f.v = f.hold > 0 ? 0 : (f.slow > 0 ? .5 : 1) * (f.chill > 0 ? .55 : 1); if (D.heal && f.cd <= 0) { f.cd = 4; const L = S.foes.filter(g => g.hp > 0 && g.hp < g.max && !boss(g) && dist(g, f) < 3.4); if (L.length) { for (const g of L) g.hp = Math.min(g.max, g.hp + g.max * D.heal); f.sw2 = 1; S.ev.push({ e: 'heal', id: f.id, to: L.map(g => g.id) }); } } const block = !D.air && S.foes.some(g => g !== f && g.hp > 0 && !boss(g) && !FOE[g.k].air && same(g, f) && g.s > f.s && g.s - f.s < .75 && Math.abs(g.off - f.off) < .5); if (block) f.v *= .35; if (!D.air && wall.some(w => same(f, w) && f.s <= w.s && f.s > w.s - .75)) f.v = 0; f.s += D.v * f.v * dt; if (f.s >= GATE - (f.id % 3) * .45) { f.st = 'gate'; f.cd = .3; } }
    else { f.v = 0; if (f.cd <= 0 && f.hold <= 0) { f.cd = D.per; f.sw = .55; S.ev.push({ e: 'axe', id: f.id }); } if (f.sw > 0 && (f.sw -= dt) <= 0) gate(S, D.hit, f.id); }
    put(f); }
  S.foes = S.foes.filter(f => f.hp > 0 || S.t - f.dead < 9);
  if (!S.over && !S.q.length && !S.foes.some(f => f.hp > 0)) { if (S.wave >= WAVES.length) { S.over = 1; S.ev.push({ e: 'win', stars: saoCong(S.gate) }); } else if (S.wave > 0 && S.rest > 1e8) { S.rest = 14; S.gold += 30; S.ev.push({ e: 'clear', n: S.wave }); } }
}
// thiên tai: bão tuyết làm chậm nhịp đánh, đất nứt phun dung nham dưới bệ
function tai(S, dt) {
  if (S.bao > 0 && (S.bao -= dt) <= 0) { S.bao = 0; S.ev.push({ e: 'baotan' }); }
  if (S.nham && (S.nham.t -= dt) <= 0) { const i = S.nham.i, p = PADS[i], K = TAI.nham; S.nham = null; S.ev.push({ e: 'phun', pad: i }); const h = S.heroes.find(o => o.pad === i && o.act !== 'leap' && !(o.act === 'skill' && o.run)); if (h) { h.stun = K.stun; h.act = null; h.run = null; S.ev.push({ e: 'burned', h: h.id }); } for (const f of S.foes) if (dist(f, p) < K.r + to(f) && live(f)) hurt(S, f, K.dmg * MAP.hp, null, 'skill'); }
  if ((S.tai -= dt) > 0) return;
  if (MAP.v === 2) { if (!S.sap) { S.sap = 1; S.tai = TAI.bao.bao; S.ev.push({ e: 'saobao' }); } else { S.sap = 0; S.tai = TAI.bao.cach; S.bao = TAI.bao.dai; S.ev.push({ e: 'bao' }); } }
  else { const L = S.heroes.length ? S.heroes.map(h => h.pad) : PADS.map((_, i) => i), i = L[Math.floor(rand(S) * L.length)]; S.nham = { i, t: TAI.nham.bao }; S.tai = TAI.nham.cach; S.ev.push({ e: 'nham', pad: i }); }
}
// rồng: bay vào, đáp xuống, đi, nhắm phun lửa vào bệ có tướng. Tướng kịp nhảy đi thì thoát
export const FIRE = { lock: 2.0, from: 2.75, to: 4.6, T: 6.2, range: 8.5, cd: 7, stun: 2.6 }, NEM = { lock: 1.3, from: 1.75, to: 2.4, T: 2.9, range: 7.5, cd: 7, stun: 2 };
// Trùm đi bộ. nhieu: số bệ nhắm một lúc, vung: choáng mọi bệ quanh chân, hut: phần máu hồi khi trói trúng, goi: gọi thêm quân
export const DAP = { lock: 0, from: 1.35, to: 1.8, T: 3, range: 5.2, vung: 5.2, cd: 8, stun: 2.4 }, RE = { lock: 1.2, from: 1.8, to: 2.5, T: 3, range: 8, cd: 8, stun: 3.4, hut: .05 }, CHEM = { lock: 1.1, from: 1.5, to: 2.2, T: 2.8, range: 8, cd: 7.5, stun: 2, goi: ['orc', 3] }, BUA = { lock: 1.2, from: 1.7, to: 2.4, T: 3.1, range: 8.5, cd: 7.5, stun: 2.6, nhieu: 2 };
export const FR = { rong: FIRE, bang: { ...FIRE, stun: 3.6 }, chua: NEM, golem: DAP, moc: RE, tuky: CHEM, quy: BUA };
function dragon(S, f, dt) {
  const D = FOE[f.k], K = FR[f.k]; f.v = 0;
  if (f.st === 'fly') { f.s += 3.1 * dt; if (f.s > 9) { f.st = 'land'; f.a = 0; S.ev.push({ e: 'rland', id: f.id }); } }
  else if (f.st === 'land') { f.s += 1.5 * Math.max(0, 1 - f.a / 1.7) * dt; if (f.a >= 5.8) { f.st = 'walk'; f.cd = 1.5; } }
  else if (f.st === 'fire') {
    if (f.a < K.lock) for (const q of f.ng) { const h = find(S, q.h); if (h) q.p = h.pad; } if (f.ng.length && !K.vung) f.aim = f.ng[0].p;
    if (f.a > K.from && f.a < K.to) { if (!f.ng.length) { if (!f.done) { f.done = 1; gate(S, D.hit, f.id); } } else if (f.a > K.from + .3) for (const q of f.ng) { if (q.x) continue; const v = S.heroes.find(o => o.pad === q.p && o.act !== 'leap'); if (v) { q.x = 1; v.stun = K.stun; v.act = null; v.run = null; S.ev.push({ e: 'burned', h: v.id }); if (K.hut) { const d = Math.round(Math.min(f.max - f.hp, f.max * K.hut)); f.hp += d; S.ev.push({ e: 'hut', id: f.id, h: v.id, d }); } } }
      if (K.goi && !f.goi) { f.goi = 1; const [k, n] = K.goi; for (let i = 0; i < n; i++) sinh(S, k, f.ln, Math.max(s0(f.ln || 0) + 1.2, f.s - .7 - i * .75)); S.ev.push({ e: 'goi', id: f.id, n }); } }
    if (f.a >= K.T) { f.st = 'walk'; f.cd = K.cd; } }
  else { const end = f.s >= GATE - (D.bay ? 3.2 : 1.6); if (!end) { f.v = f.ice > 0 ? .5 : !D.bay && S.zones.some(z => z.k === 'wall' && same(f, z) && f.s <= z.s && f.s > z.s - .9) ? 0 : 1; f.s += D.v * f.v * dt; }
    if (f.cd > 0) return; const p0 = at(f.s, f.ln), L = []; for (const h of S.heroes) { const p = PADS[h.pad], d = dist(f, p); if (d < K.range && (K.vung || (p.x - f.x) * p0.dx + (p.z - f.z) * p0.dz > -.5)) L.push({ d, h: h.id, p: h.pad }); } if (!end && !L.length) return;
    L.sort((a, b) => a.d - b.d); f.ng = end ? [] : K.vung ? PADS.map((p, i) => ({ p: i, d: dist(f, p) })).filter(q => q.d < K.vung) : L.slice(0, K.nhieu || 1); f.st = 'fire'; f.a = 0; f.done = f.goi = 0; f.aim = end ? -1 : L[0].p; f.who = end ? null : L[0].h; S.ev.push({ e: 'rfire', id: f.id, aim: f.aim, h: f.who, n: f.ng.length }); }
}
function sinh(S, k, ln, s) { const D = FOE[k], p = at(s, ln), f = { id: S.id++, k, ln, hp: D.hp * MAP.hp * (1 + .11 * (S.wave - 1) * !D.boss), s, off: D.boss ? 0 : ((S.id * 37) % 11 / 10 - .5) * 1.5, slow: 0, hold: 0, ice: 0, toxic: 0, chill: 0, st: D.bay ? 'fly' : 'walk', a: 0, cd: D.boss ? 3 : D.heal ? 2.5 : .4, x: p.x, z: p.z, dx: p.dx, dz: p.dz }; f.max = f.hp; S.foes.push(f); S.ev.push({ e: 'spawn', id: f.id, k }); return f; }
// thưởng ngọc: qua ải lần đầu, thêm mỗi sao mới, chơi lại vẫn có chút ít
export const thuong = (i, sao, cu) => sao ? (cu ? 40 : 250 + i * 40) + 70 * Math.max(0, sao - cu) : 0;
export const saoCong = g => g >= 16 ? 3 : g >= 8 ? 2 : 1;
