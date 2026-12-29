import * as L from './web/luat.js'; import { make, cham } from './nguoimay.mjs'; import { doiHop } from './web/xepdoi.js';
// Cân độ khó. node can.mjs <phần> <số phần> <thuong|am> <số lượt mỗi ải> [ải, cách nhau dấu phẩy] [hp=ải:số,...]
// Mỗi lượt bốc ngẫu nhiên 10 tướng đang có, rồi cho ba kiểu người chơi thử: bua là đội chọn bừa, khong là đội hợp ải mà xếp bệ bừa, dung là đội hợp ải và xếp đúng chỗ
const [pt, np, kieu, nd] = [+process.argv[2], +process.argv[3], process.argv[4], +process.argv[5] || 12], A = Object.keys(L.HERO), am = kieu === 'am', BO = Object.fromEntries((process.argv[7] || '').replace('hp=', '').split(',').filter(Boolean).map(x => x.split(':').map(Number)));
const CC = { C: [1, 2, 3, 3, 4, 4, 4, 5, 5, 5, 5, 5], B: [1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4, 4], A: [1, 1, 1, 1, 2, 2, 2, 3, 3, 3, 3, 3], S: [1, 1, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2], SS: Array(12).fill(1), SSS: Array(12).fill(1) };
const ds = process.argv[6] ? process.argv[6].split(',').map(x => x - 1) : [...Array(12).keys()], o = {}; let n = 0;
for (const i of ds) for (let j = 0; j < nd; j++) { if (n++ % np !== pt) continue; let q = 101 + i * 977 + j * 7919; const r = () => (q = q * 16807 % 2147483647) / 2147483647; r(); r();
  const sao = id => am ? 4 : CC[L.HERO[id].rank][i], kho = ['finn', 'mira', 'tobin', 'elara', ...A.filter(x => !'finn mira tobin elara'.includes(x)).map(x => [r(), x]).sort((a, b) => a[0] - b[0]).slice(0, am ? 10 : Math.min(8, 3 + i)).map(x => x[1])], own = Object.fromEntries(kho.map(id => [id, sao(id)]));
  const bua = [...kho].map(x => [r(), x]).sort((a, b) => a[0] - b[0]).slice(0, 4).map(x => x[1]), dung = doiHop(i, own, kho);
  for (const [k, t, be] of [['bua', bua, 0], ['khong', dung, 1], ['dung', dung, 0]]) { L.setMap(i, am ? 1 : 0); if (BO[i + 1]) L.MAP.hp = BO[i + 1]; const S = L.create(t, own), P = L.PADS.map((_, x) => [r(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]), b = cham(make(L, be ? { be: P } : {}), .7 + j % 9 * .1); while (!S.over && S.t < 900) { b(S); L.step(S, 1 / 30); S.ev = []; } ((o[i + 1] ??= {})[k] ??= []).push(S.over > 0 ? S.gate : -S.wave); } }
console.log(JSON.stringify(o));
