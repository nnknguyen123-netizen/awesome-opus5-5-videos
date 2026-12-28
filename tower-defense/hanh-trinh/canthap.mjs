import * as L from './web/luat.js'; import { make, cham } from './nguoimay.mjs';
// Cân Tháp Vô Tận. node canthap.mjs <số lượt> <sao> [đội cách nhau dấu phẩy]. In ra tầng và số phút của từng lượt
const [n, sao, d] = [+process.argv[2] || 6, +process.argv[3] || 1, process.argv[4]], A = Object.keys(L.HERO); let q = 5 + sao; const r = () => (q = q * 16807 % 2147483647) / 2147483647, UU = ['suc', 'chimang', 'nhip', 'no', 'hoi', 'trum', 'lua', 'vong'], o = [];
for (let i = 0; i < n; i++) { let t = d?.split(','); while (!t || !t.some(x => L.HERO[x].air)) t = [...A].sort(() => r() - .5).slice(0, 4); const S = L.taoThap(t, Object.fromEntries(A.map(x => [x, sao])), 1000 + i * 77), b = cham(make(L), .9);
  while (!S.over && S.t < 9000) { if (S.chon) L.chonPhep(S, S.gate < S.max * .5 && S.chon.includes('cong') ? 'cong' : UU.find(k => S.chon.includes(k)) || S.chon[0]); if (S.doi) L.sangKhu(S); b(S); L.step(S, 1 / 30); S.ev = []; } o.push([S.wave, Math.round(S.t / 60), L.canGi(S)?.k, Object.values(S.heroes).map(h => h.lv).join(), S.gold, t.join()]); }
o.sort((a, b) => a[0] - b[0]); for (const x of o) console.log(...x);
