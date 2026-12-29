// Ải cần sở trường gì và chọn đội hợp ải. Trang chỉ dùng phần khắc chế, phần chọn đội để máy cân độ khó dùng
import { AI } from './ban.js'; import { HERO, FOE } from './luat.js'; import { troiAi, ketTroi, duyenCua, DUYEN } from './duyen.js';
// sức nặng của từng tướng khi chỉ có 4 suất và vàng ít, đo bằng máy đánh thử
const SUC = { ignar: -0.4, morwen: 0.3, volkar: 0.3, seraphine: 0.4, kaelis: 0.8, yselda: 0.9, vesna: -0.4, raiden: 1.3, torvald: -0.8, borin: 0.1, freya: -0.6, elara: -0.3, roland: 0, gideon: 0, finn: -0.3, mira: 0.2, tobin: 0.8, lyra: -0.5, pyrra: 0, zaira: 0, malrik: 0, halvar: 0 };
const BAC = ['SSS', 'SS', 'S', 'A', 'B', 'C'];
export const quaiAi = i => [...new Set(AI[i].dot.flat().map(d => d[0]))];
// tỉ lệ máu của từng loại quái trong ải, quái càng nhiều máu thì càng phải lo
export const phanQuai = i => { const M = {}; let a = 0; for (const [k, n] of AI[i].dot.flat()) { const h = FOE[k].hp * n * (FOE[k].con ? 1.6 : 1); M[k] = (M[k] || 0) + h; a += h; } for (const k in M) M[k] /= a; return M; };
export const canAi = i => { const Q = quaiAi(i), c = []; if (Q.some(k => FOE[k].air || FOE[k].bay)) c.push('bay'); if (Q.includes('khien')) c.push('giap'); if (AI[i].boss) c.push('boss'); c.push('dam'); if (Q.includes('an')) c.push('soi'); if (Q.includes('soi')) c.push('giu'); return c; };
// tướng này đánh hợp quái của ải tới đâu, 1 là không bị cản gì
export const hopQuai = (id, i) => { const D = HERO[id], M = phanQuai(i); let s = 0; for (const k in M) { const F = FOE[k], can = D.phep ? F.khang || 0 : (F.giap || 0) * (1 - (D.pha || 0)); s += M[k] * (1 - can) * (F.air && !D.air ? .1 : 1) * (F.boss ? D.vsBoss || 1 : 1) * (F.air ? D.vsAir || 1 : 1); } return s; };
export function doiHop(i, own, IDS = Object.keys(HERO), rung = () => 0) {
  const t = [], Q = quaiAi(i), can = canAi(i), troi = AI[i].dot.map((_, d) => troiAi(i, d + 1)).filter(Boolean), co = g => t.filter(x => HERO[x].gioi.includes(g)).length;
  const diem = id => { const D = HERO[id], T = [...t, id]; return SUC[id] * 1.6 + hopQuai(id, i) * 7 + (5 - BAC.indexOf(D.rank)) * .5 + own[id] * .55 + can.reduce((s, g, k) => s + (D.gioi.includes(g) ? (co(g) ? .35 : 2.4 - k * .2) : 0), 0) + troi.reduce((s, k) => s + ketTroi(k, id) * .35, 0) + duyenCua(T).filter(k => DUYEN[k].ai.includes(id)).length * 1.3 + (D.splash || D.chain ? .8 : 0) + Q.reduce((s, k) => s + (!triDuoc(k, t) && tri(k, id) ? (FOE[k].boss ? 2.6 : 1.3) : 0), 0) + rung(); };
  const L = IDS.filter(id => own[id]); while (t.length < 4 && t.length < L.length) t.push(L.filter(id => !t.includes(id)).map(id => [diem(id), id]).sort((a, b) => b[0] - a[0])[0][1]); return t;
}
// tướng này có trị được con quái đó không. Trả về null nếu con đó ai đánh cũng được
export const tri = (k, id) => { const F = FOE[k], D = HERO[id], g = x => D.gioi.includes(x); return F.boss ? (F.bay ? D.air : g('boss') || !!D.vsBoss) : F.an ? g('soi') : F.air ? !!D.air : F.con ? g('dam') || !!D.splash || !!D.chain : F.giap >= .5 ? !!D.phep || D.pha >= .4 || g('giap') : F.khang ? !D.phep : k === 'soi' ? g('dam') || g('giu') || !!D.splash || !!D.chain : k === 'tuong' ? g('boss') || g('giu') : true; };
export const triDuoc = (k, T) => T.some(id => tri(k, id));
