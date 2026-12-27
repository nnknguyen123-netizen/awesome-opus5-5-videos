// chạy mọi đội 4 tướng, in tỉ lệ thắng và máu cổng trung bình theo tướng
import * as L from './web/luat.js'; import { make } from './nguoimay.mjs';
const good = make(L), A = Object.keys(L.HERO), R = {}; let w = 0, n = 0; const lose = [];
for (const [id, o] of Object.entries(JSON.parse(process.argv[2] || '{}'))) { const { sk, ...q } = o; Object.assign(L.HERO[id], q); Object.assign(L.HERO[id].sk, sk || {}); }
const gap = +(process.argv[3] || .6);
for (let a = 0; a < 12; a++) for (let b = a + 1; b < 12; b++) for (let c = b + 1; c < 12; c++) for (let d = c + 1; d < 12; d++) {
  const t = [a, b, c, d].map(i => A[i]), S = L.create(t); let nx = .4; while (!S.over && S.t < 700) { if (S.t >= nx) { nx = S.t + gap; good(S); } L.step(S, 1 / 30); S.ev = []; }
  n++; if (S.over > 0) w++; else lose.push(t.map(x => x.slice(0, 4)).join('+')); for (const h of t) { const r = R[h] ??= [0, 0, 0, 0]; r[0]++; r[1] += S.over > 0; r[2] += S.gate; r[3] += S.heroes.find(x => x.id === h)?.sum || 0; } }
console.log('thắng', w, '/', n); for (const h of A) { const r = R[h]; console.log(L.HERO[h].rank.padEnd(4), h.padEnd(10), (r[1] / r[0] * 100 | 0) + '%', (r[2] / r[0]).toFixed(1), r[3] / r[0] | 0); } if (lose.length < 60) console.log(lose.join('  '));
