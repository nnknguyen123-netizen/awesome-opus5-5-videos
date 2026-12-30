// Đo việc bị khóa đứng im trong Đấu Trường. node khoa-tran.mjs [đường dẫn dauluat.js] : đội khống chế dồn hết vào một người, đếm số lượt người đó bị mất và quãng chờ dài nhất
import { pathToFileURL } from 'node:url'; const D = await import(process.argv[2] ? pathToFileURL(process.argv[2]) : './web/dauluat.js');
for (const doi of [['roland', 'halvar', 'yselda', 'kaelis'], ['roland', 'halvar', 'yselda', 'zaira'], ['roland', 'finn', 'yselda', 'lyra'], ['roland', 'finn', 'zaira', 'kaelis'], ['roland', 'finn', 'malrik', 'yselda']]) {
  const S = D.tao(['roland', 'ignar', 'volkar', 'elara'], doi), t = 2; let di = 0, mat = 0, cam = 0, cho = 0, max = 0, L = S.luot; S.U.forEach(u => u.mau = u.max = 9e5); let n = 0;
  while (n++ < 400) { const A = S.U[S.ai]; let m; if (S.ai === t) { di++; cam += !!A.cam; max = Math.max(max, S.luot - L); L = S.luot; }
    if (A.p) { const c = D.mucTieu(S, 'c'); m = ['yselda', 'kaelis', 'zaira', 'malrik'].includes(A.id) && c.includes(t) ? { a: 'c', t } : A.id === 'lyra' && c.includes(6) ? { a: 'c', t: 6 } : { a: 't', t: A.so }; } else m = { a: 't', t: A.so };
    if (S.luot > 100) break; S.nl[0] = 2; const E = D.di(S, m); mat += E.filter(e => e.e === 'mat' && e.so === t).length; }
  console.log(doi.slice(2).join(' + ').padEnd(18), `được đi ${di} lần, mất lượt ${mat} lần, bị khóa chiêu ${cam} lần, chờ lâu nhất ${Math.max(max, S.luot - L)} lượt của cả sân (bình thường khoảng 8)`); }
