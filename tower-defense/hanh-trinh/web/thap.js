// Tháp Vô Tận: phép tăng sức, đội hình quái từng tầng, bốn khu nối nhau. Thêm phép mới thì thêm vào đây, tác dụng nằm trong luat.js
import { AI } from './ban.js'; import { TROIS } from './duyen.js'; import { LUATT, DONG } from './tuan.js';
// max: số lần chọn được, hiem: ít gặp hơn. ta(n): lời tả khi có n lần
export const PHEP = {
  suc: { ten: 'Sức Mạnh', max: 6, ta: n => `Cả đội gây thêm ${n * 15}% sát thương.` },
  nhip: { ten: 'Song Kiếm', max: 5, ta: n => `Cả đội đánh nhanh hơn ${n * 12}%.` },
  hoi: { ten: 'Đồng Hồ Cát', max: 4, ta: n => `Chiêu hồi nhanh hơn ${n * 15}%.` },
  xa: { ten: 'Mắt Đại Bàng', max: 3, ta: n => `Tầm đánh xa hơn ${n * 10}%.` },
  vang: { ten: 'Túi Vàng', max: 3, ta: n => `Mỗi quái bị hạ rơi thêm ${n * 3} vàng.` },
  cong: { ten: 'Thợ Mộc', max: 9, ta: () => 'Cổng hồi 10 máu, sức chứa tăng 5.' },
  lua: { ten: 'Lưỡi Lửa', max: 3, ta: n => `Đòn thường đốt quái, mỗi nhịp cháy bằng ${n * 12}% đòn đánh.` },
  bang: { ten: 'Mũi Tên Băng', max: 2, ta: n => `Đòn thường làm quái chậm lại ${n === 1 ? '0,8' : '1,6'} giây.` },
  trum: { ten: 'Diệt Quỷ', max: 3, ta: n => `Đánh trùm đau hơn ${n * 30}%.` },
  khien: { ten: 'Khiên Thánh', max: 3, ta: n => `Đầu mỗi tầng, cổng được che ${n} đòn.` },
  vung: { ten: 'Tim Đá', max: 2, ta: n => `Tướng bị choáng ngắn hơn ${n === 1 ? 45 : 70}%.` },
  chimang: { ten: 'Chí Mạng', max: 4, hiem: 1, ta: n => `${n * 10}% đòn đánh gây gấp 2,2 lần sát thương.` },
  no: { ten: 'Xác Nổ', max: 3, hiem: 1, ta: n => `Quái chết phát nổ, quái đứng gần mất máu bằng ${n * 12}% máu của nó.` },
  vong: { ten: 'Vòng Lặp', max: 3, hiem: 1, ta: n => `${n * 15}% khả năng chiêu hồi lại gần như ngay lập tức.` }
};
export const MOI = 3, KHU = 10; // mấy tầng được chọn phép một lần, mấy tầng thì lên khu mới
export const TRUMK = [['chua', 'golem'], ['moc', 'golem'], ['tuky', 'bang'], ['quy', 'rong']];
export const khu = n => Math.floor((n - 1) / KHU), vungKhu = k => k % 4, quaiKhu = k => [...new Set(['orc', 'soi', 'khien', 'phap', 'bay', 'tuong', ...TRUMK[vungKhu(k)], ...(k > 3 ? ['chua'] : [])])];
const hat = (...a) => { let h = 2166136261; for (const x of a) h = Math.imul(h ^ x, 16777619) >>> 0; h = h % 2147483646 + 1; const r = () => (h = h * 16807 % 2147483647) / 2147483647; r(); r(); return r; };
// mỗi khu lấy một trong ba bản đồ của vùng đó, theo hạt giống của lượt leo
export const aiKhu = (g, k) => { const L = AI.map((a, i) => i).filter(i => AI[i].v === vungKhu(k)); return L[Math.floor(hat(g, k, 7)() * L.length)]; };
// máu quái tăng theo cấp số nhân nên sớm muộn cũng tới giới hạn của đội
export const mauTang = (n, trum) => (trum ? .55 : 1) * Math.min(1.5, 1 + .1 * (n - 1)) * 1.115 ** (n - 1);
const DE = {
  thuong: ['Quân Orc', c => [['orc', c, .9, 0, 2], ['khien', c * .25, 1.8, 3]]],
  soi: ['Bầy trinh sát', c => [['soi', c * 1.25, .65, 0, 2], ['orc', c * .3, 1.4, 3]]],
  giap: ['Tường khiên', c => [['khien', c * .75, 1, 0, 2], ['phap', 1, 1, 3]]],
  bay: ['Phi Long đầy trời', c => [['bay', c * .7, 1.1, 0], ['orc', c * .4, 1.2, 2, 2]]],
  tuong: ['Đội đầu lĩnh', c => [['tuong', c * .4, 2, 0, 2], ['soi', c * .4, .9, 3]]],
  phap: ['Đoàn thầy cúng', c => [['orc', c * .7, .9, 0, 2], ['phap', c * .22, 2, 1]]],
  hon: ['Hỗn chiến', c => [['orc', c * .4, 1, 0, 2], ['bay', c * .25, 1.8, 2], ['tuong', c * .15, 3, 3], ['soi', c * .3, 1, 5]]],
  vang: ['Kho báu, vàng gấp đôi', c => [['orc', c * .7, .8, 0, 2], ['soi', c * .4, .8, 2]]]
};
function tangGoc(g, n) {
  const k = khu(n), i = (n - 1) % KHU, c = Math.min(16, 6 + n * .4), them = (de, a) => Object.assign(a.map(([q, s, ...r]) => [q, Math.max(1, Math.round(s)), ...r]), { de, ten: DE[de]?.[0] });
  if (i === 4 || i === 9) { const b = TRUMK[vungKhu(k)][i === 9 ? 1 : 0]; return Object.assign(them('trum', [[b, 1, 1, 0], ['orc', c * .5, 2, 4, 2], ...(k ? [['khien', 2 + k, 2.4, 8]] : []), ...(k > 3 ? [['chua', 1, 1, 12]] : [])]), { trum: b }); }
  if (n < 5) return them(...[['thuong', [['orc', 5, 1.8, 0, 2]]], ['soi', [['orc', 4, 1.6, 0, 2], ['soi', 3, 1.2, 4]]], ['vang', DE.vang[1](7)], ['giap', [['khien', 3, 2, 0], ['orc', 5, 1.2, 2, 2]]]][n - 1]);
  const L = Object.keys(DE), r = hat(g, k, 3); for (let j = L.length - 1; j > 0; j--) { const q = Math.floor(r() * (j + 1)); [L[j], L[q]] = [L[q], L[j]]; } const de = L[i > 4 ? i - 1 : i]; return them(de, DE[de][1](c));
}
// khoảng nửa số tầng có thời tiết, ba tầng đầu trời yên
export const troiTang = (g, n) => { if (n < 4) return null; const r = hat(g, n, 11), L = Object.keys(TROIS); return r() < .5 ? L[Math.floor(r() * L.length)] : null; };
// luật tuần: từ tầng 6, tầng không có trùm được thêm một tốp quái của tuần
export function tang(g, n, tuan) { const W = tangGoc(g, n), q = LUATT[tuan]?.quai; if (q && n > 5 && !W.trum) W.push([q, Math.max(1, Math.round(Math.min(16, 6 + n * .4) * DONG[q])), 1.6, 6, 2]); return W; }
export const TANGS = (g, tuan) => Array.from({ length: 999 }, (_, i) => tang(g, i + 1, tuan));
// thưởng trả ngay khi qua tầng, tầng mới và mốc 5 tầng được thêm. daNhan: mốc này tuần này đã nhận chưa, chưa thì được nhận lại phần ngọc
export const thuongTang = (n, cao, daNhan = true) => { const moi = n > cao, moc = moi && n % 5 === 0, tuan = !moc && n % 5 === 0 && !daNhan; return { ngoc: 5 + Math.floor(n / 5) + (moi ? 5 : 0) + (moc || tuan ? 60 + n * 2 : 0), manh: moc ? 10 + n : 0, moi, moc, tuan }; };
