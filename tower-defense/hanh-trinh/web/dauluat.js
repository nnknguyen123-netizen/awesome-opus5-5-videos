// Luật Đấu Trường theo lượt, 4 đấu 4. Chỉ dùng số nguyên và không có may rủi nên hai máy tính cùng một nước đi luôn ra cùng kết quả
// Chỗ đứng trong đội: 0 trước trái, 1 trước phải, 2 sau trái, 3 sau phải. Số hiệu người trong trận: phe * 4 + chỗ đứng
import { HET, HE } from './duyen.js';
export { HE };
// gan: đánh gần, chỉ với tới hàng trước khi hàng trước còn người. gia: năng lượng của chiêu. nham: chiêu chọn mục tiêu kiểu gì
export const TUONG = {
  ignar: { ten: 'Ignar', vai: 'Đấu sĩ', the: 12, tuyet: 'Hỏa Long Thiêu Thành', mau: 950, cong: 109, nhanh: 94, giap: 10, gan: 1, gia: 4, nham: 'dich', chieu: 'Long Hỏa Trảm', ta: 'Chém một địch và người đứng ngay sau lưng, cả hai cháy 2 lượt. Với được cả hàng sau.' },
  yselda: { ten: 'Yselda', vai: 'Khống chế', the: 10, tuyet: 'Vĩnh Hằng Băng Giá', mau: 890, cong: 118, nhanh: 102, giap: 0, gia: 3, nham: 'dich', chieu: 'Kỷ Băng Hà', ta: 'Đóng băng một địch, mất lượt kế tiếp. Ai đánh vào khối băng thì đau hơn 50% nhưng băng vỡ. Vừa mất lượt xong thì kháng khống chế trong 2 lượt.' },
  volkar: { ten: 'Volkar', vai: 'Pháp sư', the: 10, tuyet: 'Lôi Thần Phán Quyết', mau: 830, cong: 122, nhanh: 103, giap: 0, gia: 5, nham: 'het', chieu: 'Thiên Lôi Giáng Thế', ta: 'Sét đánh cả đội địch và đẩy lùi lượt của họ một chút.' },
  seraphine: { ten: 'Seraphine', vai: 'Hồi máu', the: 10, tuyet: 'Thánh Quang Cứu Thế', mau: 860, cong: 84, nhanh: 98, giap: 5, gia: 4, nham: 'doi', chieu: 'Đôi Cánh Thánh Quang', ta: 'Hồi 165 máu cho cả đội, xóa cháy, độc, băng, vỡ giáp và bẫy.' },
  vesna: { ten: 'Vesna', vai: 'Sát thủ', the: 10, tuyet: 'Vạn Ảnh Đoạt Mệnh', mau: 830, cong: 121, nhanh: 110, giap: 8, gan: 1, gia: 4, nham: 'dich', chieu: 'Ảnh Vũ', ta: 'Hiện ra sau lưng bất kỳ ai chém 3 nhát. Địch còn dưới 20% máu thì bị hạ luôn. Hạ được người thì được 2 năng lượng.' },
  roland: { ten: 'Roland', vai: 'Đỡ đòn', the: 16, tuyet: 'Thành Đồng Bất Hoại', mau: 1180, cong: 98, nhanh: 90, giap: 24, gan: 1, gia: 3, nham: 'doi', chieu: 'Tường Khiên', ta: 'Dựng khiên cho cả đội, mỗi người đỡ được 130 sát thương, tan sau 2 lượt.' },
  torvald: { ten: 'Torvald', vai: 'Phá giáp', the: 14, tuyet: 'Cuồng Phong Diệt Giáp', mau: 1000, cong: 100, nhanh: 91, giap: 11, gan: 1, gia: 4, nham: 'hang', chieu: 'Lốc Xoáy Rìu', ta: 'Xoay rìu chém cả hàng trước của địch, làm vỡ giáp: nhận thêm 25% sát thương trong 2 lượt.' },
  lyra: { ten: 'Lyra', vai: 'Hỗ trợ', the: 10, tuyet: 'Khải Hoàn Ca', mau: 880, cong: 96, nhanh: 104, giap: 5, gia: 3, nham: 'ban', chieu: 'Khúc Ca Cổ Vũ', ta: 'Chọn một đồng đội: được đi thêm một lượt ngay lập tức và đánh đau hơn 40% trong lượt đó.' },
  finn: { ten: 'Finn', vai: 'Tiếp sức', the: 12, tuyet: 'Xích Long Thương', mau: 980, cong: 106, nhanh: 100, giap: 14, gan: 1, gia: 2, nham: 'truoc', chieu: 'Nhất Thương', ta: 'Đâm một địch với tới được, xuyên qua khiên, giáp và thế thủ. Đánh thường được 3 năng lượng thay vì 2.' },
  raiden: { ten: 'Raiden', vai: 'Kết liễu', the: 10, tuyet: 'Vạn Lôi Phân Thân', mau: 950, cong: 126, nhanh: 107, giap: 8, gan: 1, gia: 4, nham: 'truoc', chieu: 'Lôi Ảnh Trảm', ta: 'Lướt tới chém một địch với tới được. Hạ gục được thì đi thêm một lượt ngay.' },
  gideon: { ten: 'Gideon', vai: 'Bắn trả', the: 14, tuyet: 'Pháo Đài Thép', mau: 1060, cong: 99, nhanh: 92, giap: 16, gan: 1, gia: 3, nham: 'dich', chieu: 'Tháp Nỏ', manh: 'Mạnh hơn 30%, tháp có 5 phát', ta: 'Dựng tháp nỏ bắn ngay một địch. Tháp giữ 3 phát, mỗi lần địch đánh trúng đội mình thì tháp bắn trả một phát.' },
  borin: { ten: 'Borin', vai: 'Phá thế', the: 12, tuyet: 'Địa Chấn Liên Hoàn', mau: 960, cong: 117, nhanh: 96, giap: 10, gia: 4, nham: 'dich', chieu: 'Thùng Thuốc Nổ', ta: 'Ném thùng thuốc nổ vào một địch, người đứng cạnh cùng hàng cũng dính. Làm hao thế gấp đôi.' },
  freya: { ten: 'Freya', vai: 'Truy kích', the: 10, tuyet: 'Sói Chúa Đông Giá', mau: 950, cong: 116, nhanh: 97, giap: 8, gia: 3, nham: 'dich', chieu: 'Sói Tuyết', manh: 'Mạnh hơn 30%, sói cắn theo 5 lần', ta: 'Gọi sói cắn một địch. Sói ở lại 3 lần cắn, mỗi khi đồng đội đánh thường thì sói lao vào cắn theo.' },
  tobin: { ten: 'Tobin', vai: 'Đặt bẫy', the: 10, tuyet: 'Hàm Sói Sấm Sét', mau: 980, cong: 130, nhanh: 106, giap: 5, gia: 3, nham: 'dich', chieu: 'Bẫy Gai Sắt', ta: 'Bắn một địch rồi đặt bẫy dưới chân. Tới lượt, người đó đánh hoặc tung chiêu thì sập bẫy, mất nhiều máu. Chịu Thủ một lượt thì gỡ được.' },
  elara: { ten: 'Elara', vai: 'Xạ thủ', the: 10, tuyet: 'Thần Tiễn Rừng Thiêng', mau: 880, cong: 118, nhanh: 105, giap: 0, xa: 1, gia: 4, nham: 'sau', chieu: 'Mưa Tên', ta: 'Mưa tên trút xuống cả hàng sau của địch. Mọi đòn của Elara vào hàng sau không bị hàng trước che bớt.' },
  mira: { ten: 'Mira', vai: 'Độc', the: 10, tuyet: 'Đại Dịch Phỉ Thúy', mau: 930, cong: 112, nhanh: 102, giap: 3, gia: 3, nham: 'het', chieu: 'Bình Độc', ta: 'Độc lan cả đội địch trong 3 lượt, mỗi lượt mất 5% máu. Đang trúng độc thì hồi máu chỉ còn một nửa.' },
  morwen: { ten: 'Morwen', vai: 'Hút máu', the: 10, tuyet: 'Cốt Long Diệt Thế', mau: 850, cong: 114, nhanh: 99, giap: 0, gia: 4, nham: 'dich', chieu: 'Vong Linh Trỗi Dậy', ta: 'Gọi lính xương vây chém một địch, rồi chuyển số máu vừa lấy cho đồng đội yếu máu nhất.' },
  kaelis: { ten: 'Kaelis', vai: 'Làm chậm', the: 10, tuyet: 'Ngưng Đọng Thời Gian', mau: 890, cong: 110, nhanh: 104, giap: 0, gia: 4, nham: 'dich', chieu: 'Quay Ngược Thời Gian', ta: 'Kéo lùi thời gian của một địch: bị lùi hơn nửa lượt và đội họ mất 2 năng lượng.' },
  pyrra: { ten: 'Pyrra', vai: 'Hồi sinh', the: 10, tuyet: 'Niết Bàn Hỏa Phượng', mau: 780, cong: 98, nhanh: 92, giap: 0, gia: 5, nham: 'het', chieu: 'Lửa Phượng', ta: 'Phượng hoàng thiêu cả đội địch, cháy 1 lượt, rồi hồi 110 máu cho đồng đội yếu nhất. Khi Pyrra còn đứng, đồng đội đầu tiên gục sẽ sống lại với 20% máu, mỗi trận một lần.' },
  zaira: { ten: 'Zaira', vai: 'Cướp lượt', the: 10, tuyet: 'Thiên Kiếp Đoạt Thời', mau: 880, cong: 116, nhanh: 106, giap: 0, gia: 3, nham: 'dich', chieu: 'Cướp Nhịp Sấm', ta: 'Phóng thương sét vào một địch, cướp gần nửa lượt của người đó trao cho đồng đội đang phải chờ lâu nhất.' },
  malrik: { ten: 'Malrik', vai: 'Khóa chiêu', the: 10, tuyet: 'Huyết Nguyệt Giáng Lâm', mau: 950, cong: 117, nhanh: 102, giap: 6, gia: 3, nham: 'dich', chieu: 'Huyết Ấn', ta: 'Hút máu một địch, hồi cho mình một nửa. Người đó bị khóa chiêu và tuyệt kỹ tới hết lượt kế tiếp.' },
  halvar: { ten: 'Halvar', vai: 'Khiêu khích', the: 16, tuyet: 'Thành Trì Vĩnh Cửu', mau: 1200, cong: 96, nhanh: 93, giap: 20, gan: 1, gia: 3, nham: 'doi', chieu: 'Khiêu Khích', manh: 'Khiên dày hơn 30% và khiêu khích lâu gấp đôi', ta: 'Đập khiên thách đấu, được 190 khiên. Tới hết lượt sau của Halvar, đòn đánh thường và chiêu đánh một người của địch đều phải nhắm vào Halvar.' }
};
export const IDS = Object.keys(TUONG), heCua = id => HET[id];
const KHAC = { lua: 'rung', rung: 'set', set: 'bang', bang: 'lua' }; // hệ này thắng hệ kia
export const khac = (a, b) => KHAC[a] === b || a === 'sang' && b === 'dem' || a === 'dem' && b === 'sang' ? 1 : KHAC[b] === a ? -1 : 0;
export const NL = { dau: 2, sau: 2, toi: 10, danh: 2, thu: 2 }, GIAY = 30, NO = 100, MANH = 130, HUA = 8, THEO = 60, BAY = 175, CUOP = 420, NIET = 20, LUI = 600, KHANG = 2, NONG = 28, HETL = 120, BO = 3;
const VONG = 100000, tron = Math.floor, song = u => u.mau > 0;
export function tao(d0, d1) {
  const U = [...d0.map((id, i) => [id, 0, i]), ...d1.map((id, i) => [id, 1, i])].map(([id, p, o], so) => { const D = TUONG[id]; return { so, id, p, o, mau: D.mau, max: D.mau, cho: tron(VONG / D.nhanh), chay: 0, bang: 0, vo: 0, cong: 0, khien: 0, kl: 0, thu: 0, giu: 0, the: D.the, pha: 0, no: 0, tiep: 0, doc: 0, bay: 0, quan: 0, keu: 0, cam: 0, lui: 0, khang: 0 }; });
  const S = { U, nl: [NL.dau, NL.dau], luot: 0, ai: -1, cuoi: 1, thang: -1, bo: [0, 0], hua: [0, 0], niet: [0, 0], ly: '' }; S.dau = []; sang(S, S.dau); S.nl[1 - S.U[S.ai].p] = NL.sau; return S;
}
export const chep = S => ({ ...S, U: S.U.map(u => ({ ...u })), nl: [...S.nl], bo: [...S.bo], hua: [...S.hua], niet: [...S.niet], dau: null });
const doi = (S, p) => S.U.filter(u => u.p === p && song(u)), truoc = (S, p) => S.U.some(u => u.p === p && u.o < 2 && song(u));
export const nongLen = S => Math.max(0, S.luot - NONG) * 5; // trận kéo dài thì ai đánh cũng đau dần lên
// sát thương nếu u đánh v với hệ số pt phần trăm, chưa tính khiên. x: xuyên giáp và thế thủ
export function tinhDon(S, u, v, pt, x) {
  const D = TUONG[u.id], E = TUONG[v.id], k = khac(HET[u.id], HET[v.id]); let d = D.cong * pt;
  d = tron(d * (k > 0 ? 125 : k < 0 ? 85 : 100) / 100); if (!x) d = tron(d * (100 - E.giap) / 100); if (u.cong) d = tron(d * 140 / 100); if (v.vo) d = tron(d * 125 / 100); if (v.bang) d = tron(d * 150 / 100); if (v.pha) d = tron(d * 130 / 100); if (v.thu && !x) d = tron(d / 2);
  if (!D.gan && !D.xa && v.o > 1 && truoc(S, v.p)) d = tron(d * 75 / 100); d = tron(d * (100 + nongLen(S)) / 100); return Math.max(1, tron(d / 100));
}
const themNo = (u, n) => { if (song(u)) u.no = Math.min(NO, u.no + n); };
const giet = (S, E, v) => { v.mau = 0; Object.assign(v, { chay: 0, bang: 0, vo: 0, cong: 0, khien: 0, kl: 0, thu: 0, giu: 0, pha: 0, no: 0, tiep: 0, doc: 0, bay: 0, quan: 0, keu: 0, cam: 0, khang: 0 }); E.push({ e: 'guc', so: v.so });
  // Niết Bàn của Pyrra: đồng đội đầu tiên gục khi Pyrra còn đứng thì sống lại, mỗi trận một lần
  const P = !S.niet[v.p] && S.U.find(w => w.id === 'pyrra' && w.p === v.p && w !== v && song(w)); if (P) { S.niet[v.p] = 1; v.mau = tron(v.max * NIET / 100); v.the = TUONG[v.id].the; E.push({ e: 'niet', so: v.so, tu: P.so, mau: v.mau }); } };
// chống khóa liên tục. Ai vừa mất lượt thì kháng khống chế hết KHANG lượt kế tiếp, vừa hết khóa chiêu thì kháng một lượt. Từ lượt này tới lượt sau bị lùi tổng cộng không quá LUI, đã đóng băng thì không cộng thêm phần lùi
const day = (v, n) => { n = v.khang || v.bang ? 0 : Math.min(n, LUI - v.lui); v.lui += n; v.cho += n; return n; };
const can = (E, v) => v.khang ? (E.push({ e: 'dinh', so: v.so, k: 'khang' }), false) : true;
const dong = (E, v) => { if (!can(E, v)) return; v.bang = 1; v.cho = Math.max(0, v.cho - v.lui); v.lui = 0; E.push({ e: 'dinh', so: v.so, k: 'bang' }); };
const matLuot = (E, u) => { u.bang = 0; giam(u); u.khang = KHANG; E.push({ e: 'mat', so: u.so, khang: KHANG }); };
function trung(S, E, u, v, pt, o = {}) { if (!song(v)) return; let d = o.d || tinhDon(S, u, v, pt, o.xuyen); const goc = d, k = khac(HET[u.id], HET[v.id]), vb = v.bang; if (vb) { v.bang = 0; } let ch = 0; if (v.khien && !o.xuyen) { ch = Math.min(v.khien, d); v.khien -= ch; d -= ch; if (!v.khien) v.kl = 0; }
  v.mau = Math.max(0, v.mau - d); const kl = o.ket && v.mau > 0 && v.mau * 100 < v.max * o.ket; if (kl) v.mau = 0; E.push({ e: 'trung', so: v.so, tu: u.so, d, goc, ch, khac: k, vb, kl, mau: v.mau, khien: v.khien, i: o.i || 0 }); if (!v.mau) { giet(S, E, v); if (!o.tn) themNo(u, 15); return; } themNo(v, tron(d * 70 / v.max));
  // phá thế: đánh trúng thì hao thế, khắc hệ hao gấp đôi, sét đánh cả đội chỉ hao một nửa. Cạn thì choáng: lùi lượt và chịu đau hơn tới lượt kế tiếp
  if (!v.pha && !o.i) { v.the = Math.max(0, v.the - Math.max(1, (k > 0 ? 4 : k < 0 ? 1 : 2) >> (o.nua ? 1 : 0) << (o.vang ? 1 : 0))); const n = E.at(-1); n.the = v.the; if (!v.the) { v.pha = 1; day(v, 300); E.push({ e: 'pha', so: v.so }); } } }
function xet(S, E) { const a = doi(S, 0).length, b = doi(S, 1).length; if (a && b) return; S.thang = a ? 0 : b ? 1 : S.U[S.ai]?.p ?? 0; S.ly = 'ha'; E.push({ e: 'het', thang: S.thang }); }
// chọn người đi tiếp: ai chờ ít nhất thì đi, bằng nhau thì nhường phe vừa không đi, rồi tới chỗ đứng nhỏ hơn
const keTiep = S => { let b = null; for (const u of S.U) if (song(u) && (!b || u.cho < b.cho || u.cho === b.cho && (u.p !== b.p ? u.p !== S.cuoi : u.o < b.o))) b = u; return b; };
function sang(S, E) {
  for (let g = 0; g < 40 && S.thang < 0; g++) {
    if (S.luot >= HETL) { const t = p => doi(S, p).reduce((a, u) => a + tron(u.mau * 1000 / u.max), 0); S.thang = t(0) >= t(1) ? 0 : 1; S.ly = 'gio'; E.push({ e: 'het', thang: S.thang }); return; }
    const u = keTiep(S), c = u.cho; for (const v of S.U) if (song(v)) v.cho -= c; u.cho = u.giu || tron(VONG / TUONG[u.id].nhanh); u.giu = u.lui = 0; S.ai = u.so; S.cuoi = u.p; S.luot++; u.thu = 0; if (u.pha) { u.pha = 0; u.the = TUONG[u.id].the; E.push({ e: 'lay', so: u.so }); } const tiep = u.tiep; u.tiep = 0;
    if (u.chay && !tiep) { const d = Math.min(u.mau, tron(u.max * 6 / 100)); u.chay--; u.mau -= d; E.push({ e: 'chay', so: u.so, d, mau: u.mau }); if (!u.mau) { giet(S, E, u); xet(S, E); continue; } }
    if (u.doc && !tiep) { const d = Math.min(u.mau, tron(u.max * 5 / 100)); u.doc--; u.mau -= d; E.push({ e: 'doc', so: u.so, d, mau: u.mau }); if (!u.mau) { giet(S, E, u); xet(S, E); continue; } }
    if (u.bang) { matLuot(E, u); continue; }
    E.push({ e: 'luot', so: u.so }); return;
  }
}
const giam = u => { if (u.vo) u.vo--; if (u.keu) u.keu--; if (u.khang) u.khang--; if (u.cam && !--u.cam) u.khang = Math.max(u.khang, 1); if (u.kl && !--u.kl) u.khien = 0; };
// những mục tiêu hợp lệ. a: d đánh thường, c chiêu, t thủ
// ai đang khiêu khích đội kia. Bị đóng băng hoặc phá thế thì hết kéo được
export const keuCua = (S, p) => doi(S, p).find(v => v.keu && !v.bang && !v.pha);
const voiToi = (S, u) => doi(S, 1 - u.p).filter(v => !TUONG[u.id].gan || v.o < 2 || !truoc(S, 1 - u.p)).map(v => v.so);
export function mucTieu(S, a, u = S.U[S.ai]) { const D = TUONG[u.id], K = a === 'n' ? 0 : keuCua(S, 1 - u.p); if (a === 't') return [u.so]; if (K && (a === 'd' || a === 'c' && (D.nham === 'dich' || D.nham === 'truoc'))) return a === 'c' && (S.nl[u.p] < D.gia || u.cam) ? [] : [K.so]; if (a !== 'd' && u.cam) return []; if (a === 'd') return voiToi(S, u); if (a === 'n' ? u.no < NO || u.bang || u.pha || !song(u) : S.nl[u.p] < D.gia) return [];
  return D.nham === 'ban' ? doi(S, u.p).filter(v => v !== u).map(v => v.so) : D.nham === 'doi' ? [u.so] : D.nham === 'dich' ? doi(S, 1 - u.p).map(v => v.so) : D.nham === 'truoc' ? voiToi(S, u) : [doi(S, 1 - u.p)[0].so]; }
export const chon = (S, a, u = S.U[S.ai]) => a === 'd' || (a === 'c' || a === 'n') && ['dich', 'truoc', 'ban'].includes(TUONG[u.id].nham); // có phải chọn mục tiêu không
export const hopLe = (S, m) => S.thang < 0 && m.a === 'n' ? S.thang < 0 && !!S.U[m.so] && mucTieu(S, 'n', S.U[m.so]).includes(m.t) : S.thang < 0 && 'dct'.includes(m.a) && m.a.length === 1 && mucTieu(S, m.a).includes(m.t);
export const nuoc = S => S.thang >= 0 ? [] : [...'dct'].flatMap(a => mucTieu(S, a).map(t => ({ a, t }))).concat(tuyetKy(S, S.U[S.ai].p));
// tuyệt kỹ (a: n, so: ai tung) của một bên. Đầy nộ là tung được, kể cả đang lượt của địch
export const tuyetKy = (S, p) => S.thang >= 0 ? [] : doi(S, p).flatMap(u => mucTieu(S, 'n', u).map(t => ({ a: 'n', so: u.so, t })));
// ai bị ảnh hưởng và mất bao nhiêu máu, để hiện trước khi đánh
const cot = (S, v) => S.U.filter(w => w.p === v.p && song(w) && w.o >= v.o && w.o % 2 === v.o % 2), hang = (S, p) => { const h = truoc(S, p) ? 0 : 1; return doi(S, p).filter(v => (v.o > 1 ? 1 : 0) === h); };
export function vung(S, a, t, u = S.U[S.ai]) { const v = S.U[t]; if (a === 'd') return [[v, 100]]; if (a === 't') return []; if (a === 'n') return vung(S, 'c', t, u).map(([w, pt, x]) => [w, tron(pt * MANH / 100), x]); switch (u.id) { case 'ignar': return cot(S, v).map(w => [w, w === v ? 120 : 85]); case 'yselda': return [[v, 72]]; case 'volkar': return doi(S, 1 - u.p).map(w => [w, 84]); case 'vesna': return [[v, 165]]; case 'torvald': return hang(S, 1 - u.p).map(w => [w, 115]);
  case 'finn': return [[v, 125, 1]]; case 'raiden': return [[v, 165]]; case 'gideon': return [[v, 75]]; case 'freya': return [[v, 95]]; case 'tobin': return [[v, 90]]; case 'mira': return doi(S, 1 - u.p).map(w => [w, 38]); case 'morwen': return [[v, 118]]; case 'kaelis': return [[v, 114]]; case 'pyrra': return doi(S, 1 - u.p).map(w => [w, 23]); case 'zaira': return [[v, 100]]; case 'malrik': return [[v, 135]];
  case 'borin': return doi(S, v.p).filter(w => w === v || w.o >> 1 === v.o >> 1).sort((a, b) => (b === v) - (a === v)).map(w => [w, w === v ? 135 : 85]); case 'elara': { const L = doi(S, 1 - u.p).filter(w => w.o > 1); return (L.length ? L : doi(S, 1 - u.p)).map(w => [w, 130]); } } return []; }
const yeuNhat = (S, p) => doi(S, p).sort((a, b) => a.mau * b.max - b.mau * a.max || a.o - b.o);
// hồi máu, đang trúng độc thì chỉ được một nửa
const hoi = (E, w, n, giai) => { const d = Math.min(w.max - w.mau, w.doc ? tron(n / 2) : n); w.mau += d; if (giai) w.chay = w.bang = w.vo = w.doc = w.bay = w.cam = 0; E.push({ e: 'hoi', so: w.so, d, mau: w.mau, ...(giai && { giai }) }); };
export const xemTruoc = (S, a, t, u = S.U[S.ai]) => vung(S, a, t, u).map(([v, pt, x]) => ({ so: v.so, d: tinhDon(S, u, v, pt, x), x }));
// đi một nước, đổi thẳng vào S và trả về các sự kiện để dựng hình. m.x: hết giờ nên máy đi thay
export function di(S, m) {
  const E = [], A = S.U[S.ai]; if (m.a === 'x') { S.thang = m.t ? 0 : 1; S.ly = 'xin'; E.push({ e: 'het', thang: S.thang }); return E; } if (!hopLe(S, m)) return null; const N = m.a === 'n', u = N ? S.U[m.so] : A;
  if (!N) { S.bo[u.p] = m.x ? S.bo[u.p] + 1 : 0; if (S.bo[u.p] >= BO) { S.thang = 1 - u.p; S.ly = 'bo'; E.push({ e: 'het', thang: S.thang }); return E; } }
  const D = TUONG[u.id], v = S.U[m.t], nl = n => { const c = S.nl[u.p]; S.nl[u.p] = Math.max(0, Math.min(NL.toi, c + n)); }, h = n => N ? tron(n * MANH / 100) : n, o = N ? { tn: 1 } : {}; let ngay = null, cg = u.cong; E.push({ e: 'di', so: u.so, a: m.a, t: m.t, x: m.x ? 1 : 0, chen: N && u !== A ? 1 : 0 });
  if (N) u.no = 0; else themNo(u, m.a === 'd' ? 25 : 20);
  if (m.a === 't') { u.thu = 1; nl(NL.thu); E.push({ e: 'thu', so: u.so }); }
  else if (m.a === 'd') { nl(u.id === 'finn' ? 3 : NL.danh); trung(S, E, u, v, 100); }
  else { if (!N) nl(-D.gia); const V = vung(S, m.a, m.t, u); switch (u.id) {
    case 'ignar': for (const [w, pt] of V) { trung(S, E, u, w, pt, o); if (song(w)) { w.chay = 2; E.push({ e: 'dinh', so: w.so, k: 'chay' }); } } break;
    case 'yselda': trung(S, E, u, v, V[0][1], o); if (song(v)) dong(E, v); break;
    case 'volkar': for (const [w, pt, d] of V.map(([w, pt]) => [w, pt, tinhDon(S, u, w, pt)])) { trung(S, E, u, w, pt, { ...o, nua: 1, d }); if (song(w)) { day(w, 120); E.push({ e: 'dinh', so: w.so, k: 'lui' }); } } break;
    case 'seraphine': for (const w of doi(S, u.p)) hoi(E, w, h(165), 1); break;
    case 'vesna': for (let i = 0; i < 3; i++) trung(S, E, u, v, h(55), { ...o, i, ket: i === 2 ? 20 : 0 }); if (!song(v)) nl(2); break;
    case 'roland': for (const w of doi(S, u.p)) { w.khien = h(130); w.kl = 2; E.push({ e: 'khien', so: w.so, d: w.khien }); } break;
    case 'torvald': for (const [w, pt] of V) { trung(S, E, u, w, pt, o); if (song(w)) { w.vo = 2; E.push({ e: 'dinh', so: w.so, k: 'vo' }); } } break;
    case 'lyra': v.cong = 1; if (N) nl(2); ngay = v; E.push({ e: 'dinh', so: v.so, k: 'cong' }); break;
    case 'finn': trung(S, E, u, v, V[0][1], { ...o, xuyen: 1 }); break;
    case 'raiden': trung(S, E, u, v, V[0][1], o); if (!song(v) && doi(S, v.p).length) ngay = u; break;
    case 'gideon': case 'freya': u.quan = N ? 5 : 3; E.push({ e: 'goi', so: u.so, n: u.quan }); trung(S, E, u, v, V[0][1], o); break;
    case 'tobin': trung(S, E, u, v, V[0][1], o); if (song(v)) { v.bay = u.so + 1; E.push({ e: 'dinh', so: v.so, k: 'bay', tu: u.so }); } break;
    case 'borin': for (const [w, pt] of V) trung(S, E, u, w, pt, { ...o, vang: 1 }); break;
    case 'elara': for (const [w, pt, d] of V.map(([w, pt]) => [w, pt, tinhDon(S, u, w, pt)])) trung(S, E, u, w, pt, { ...o, d }); break;
    case 'mira': for (const [w, pt, d] of V.map(([w, pt]) => [w, pt, tinhDon(S, u, w, pt)])) { trung(S, E, u, w, pt, { ...o, nua: 1, d }); if (song(w)) { w.doc = 3; E.push({ e: 'dinh', so: w.so, k: 'doc' }); } } break;
    case 'morwen': { const m0 = v.mau; trung(S, E, u, v, V[0][1], o); hoi(E, yeuNhat(S, u.p)[0], m0 - v.mau); } break;
    case 'pyrra': { for (const [w, pt, d] of V.map(([w, pt]) => [w, pt, tinhDon(S, u, w, pt)])) { trung(S, E, u, w, pt, { ...o, nua: 1, d }); if (song(w)) { w.chay = Math.max(w.chay, N ? 2 : 1); E.push({ e: 'dinh', so: w.so, k: 'chay' }); } } hoi(E, yeuNhat(S, u.p)[0], h(110)); } break;
    case 'zaira': trung(S, E, u, v, V[0][1], o); if (song(v) && can(E, v)) { day(v, h(CUOP)); E.push({ e: 'dinh', so: v.so, k: 'lui', n: 2 }); } { const w = doi(S, u.p).filter(w => w !== u && w !== A).sort((a, b) => b.cho - a.cho || a.o - b.o)[0]; if (w) { w.cho = Math.max(0, w.cho - h(CUOP)); E.push({ e: 'dinh', so: w.so, k: 'nhanh' }); } } break;
    case 'malrik': { const m0 = v.mau; trung(S, E, u, v, V[0][1], o); hoi(E, u, tron((m0 - v.mau) / 2)); if (song(v) && can(E, v)) { v.cam = 1; E.push({ e: 'dinh', so: v.so, k: 'cam' }); } } break;
    case 'halvar': u.khien = h(190); u.kl = u.keu = 2; E.push({ e: 'khien', so: u.so, d: u.khien }, { e: 'dinh', so: u.so, k: 'keu' }); break;
    case 'kaelis': trung(S, E, u, v, V[0][1], o); if (song(v) && can(E, v)) { day(v, 600); E.push({ e: 'dinh', so: v.so, k: 'lui', n: 1 }); } S.nl[1 - u.p] = Math.max(0, S.nl[1 - u.p] - 2); } }
  if (cg) u.cong = 0; const gap = () => doi(S, 1 - u.p).length > 0 && song(u);
  // bẫy của Tobin: đánh hoặc tung chiêu thì sập, chịu thủ thì gỡ
  if (!N && u.bay) { const T = S.U[u.bay - 1]; if (m.a === 't') { u.bay = 0; E.push({ e: 'go', so: u.so }); } else if (gap()) { u.bay = 0; E.push({ e: 'sap', so: T.so, t: u.so }); trung(S, E, T, u, BAY, { tn: 1 }); } }
  // sói của Freya cắn theo khi đồng đội đánh thường, tháp của Gideon bắn trả khi đội mình bị đánh trúng
  if (m.a === 'd' && song(v)) { const w = doi(S, u.p).find(w => w !== u && w.id === 'freya' && w.quan && !w.bang && !w.pha); if (w) { w.quan--; E.push({ e: 'soi', so: w.so, t: v.so, n: w.quan }); trung(S, E, w, v, THEO, { tn: 1 }); } }
  if (m.a !== 't' && gap() && E.some(e => e.e === 'trung' && S.U[e.so].p !== u.p)) { const w = doi(S, 1 - u.p).find(w => w.id === 'gideon' && w.quan && !w.bang && !w.pha); if (w) { w.quan--; E.push({ e: 'thap', so: w.so, t: u.so, n: w.quan }); trung(S, E, w, u, THEO, { tn: 1 }); } }
  // đòn hùa: địch vừa bị phá thế thì đồng đội đánh đau nhất lao vào chém thêm, mỗi đội cách tám lượt mới được một lần
  const P = E.filter(e => e.e === 'pha').map(e => S.U[e.so]).filter(w => song(w) && w.p !== u.p)[0]; if (P && S.luot >= S.hua[u.p]) { let b = null, bd = 0; for (const w of doi(S, u.p)) if (w !== u && !w.bang && !w.pha) { const d = tinhDon(S, w, P, 70); if (d > bd) { b = w; bd = d; } } if (b) { S.hua[u.p] = S.luot + HUA; E.push({ e: 'hua', so: b.so, t: P.so }); trung(S, E, b, P, 70); } }
  if (!N) giam(u); E.push({ e: 'nl', nl: [...S.nl], no: S.U.map(w => w.no) }); xet(S, E); if (S.thang >= 0) return E;
  if (ngay && !song(ngay)) ngay = null; if (!N) { if (ngay) { ngay.giu = Math.max(1, ngay.cho); for (const w of S.U) w.cho = w === ngay ? 0 : w.cho + 1; } sang(S, E); return E; }
  // tuyệt kỹ không tốn lượt: người đang tới lượt đi tiếp, trừ khi vừa bị hạ, đóng băng hoặc phá thế
  if (ngay) { ngay.giu = Math.max(1, ngay.cho); if (ngay === A) { for (const w of S.U) w.cho = w === A ? 0 : w.cho + 1; } else { A.giu = Math.max(1, A.cho); A.tiep = 1; for (const w of S.U) w.cho = w === ngay ? 0 : w === A ? 1 : w.cho + 2; sang(S, E); return E; } }
  if (!song(A)) sang(S, E); else if (A.bang || A.pha) { matLuot(E, A); sang(S, E); } else E.push({ e: 'luot', so: A.so }); return E;
}
// thứ tự n lượt sắp tới nếu không ai làm gì đặc biệt, kể cả lượt đang đi
export function sapToi(S, n = 8) { if (S.thang >= 0) return []; const Q = { ...S, U: S.U.map(u => ({ ...u })) }, L = [S.ai]; while (L.length < n) { const u = keTiep(Q), c = u.cho; for (const v of Q.U) if (song(v)) v.cho -= c; u.cho = u.giu || tron(VONG / TUONG[u.id].nhanh); u.giu = 0; Q.cuoi = u.p; if (u.bang) { u.bang = 0; continue; } L.push(u.so); } return L; }
// dấu vân tay của thế trận, hai máy so với nhau từng nước
export const dau = S => { let h = 2166136261; for (const x of [S.ai, S.luot, ...S.nl, ...S.bo, ...S.U.flatMap(u => [u.mau, u.cho, u.chay, u.bang, u.vo, u.cong, u.khien, u.kl, u.thu, u.giu, u.the, u.pha, u.no, u.tiep, u.doc, u.bay, u.quan, u.keu, u.cam, u.lui, u.khang]), ...S.hua, ...S.niet]) h = Math.imul(h ^ x, 16777619) >>> 0; return h; };
export const doiHop = d => Array.isArray(d) && d.length === 4 && new Set(d).size === 4 && d.every(x => Object.hasOwn(TUONG, x));
// ---------- máy ----------
const GIA = { seraphine: 60, lyra: 50, volkar: 40, yselda: 30, vesna: 40, mira: 30, elara: 30, raiden: 40, kaelis: 30, morwen: 30, pyrra: 40, zaira: 30, malrik: 30 };
export function diem(S, p) { if (S.thang >= 0) return S.thang === p ? 1e6 : -1e6; let t = 0; for (const u of S.U) { const g = song(u) ? 320 + (GIA[u.id] || 0) + tron(u.mau * 700 / u.max) + tron(u.khien / 2) - (u.bang ? 110 : 0) - u.chay * 45 - u.vo * 40 - u.doc * 38 - (u.bay ? 110 : 0) + u.quan * 45 + (u.cong ? 45 : 0) + (u.thu ? 35 : 0) - tron(u.cho / 25) + u.no + tron(u.the * 50 / TUONG[u.id].the) - u.pha * 40 - u.cam * 80 + u.khang * 20 + u.keu * 40 + (u.id === 'pyrra' && !S.niet[u.p] ? 90 : 0) : 0; t += u.p === p ? g : -g; } return t + (S.nl[p] - S.nl[1 - p]) * 24; }
function tim(S, p, sau, al, be) { if (!sau || S.thang >= 0) return diem(S, p); const ta = S.U[S.ai].p === p; let b = ta ? -1e9 : 1e9; const L = nuoc(S).map(m => { const Q = chep(S); di(Q, m); return [Q, diem(Q, p)]; }).sort((x, y) => ta ? y[1] - x[1] : x[1] - y[1]).slice(0, 6); for (const [Q] of L) { const d = tim(Q, p, sau - 1, al, be); if (ta) { b = Math.max(b, d); al = Math.max(al, d); } else { b = Math.min(b, d); be = Math.min(be, d); } if (al >= be) break; } return b; }
// muc 0 dễ, 1 vừa, 2 khó. rnd chỉ để máy dễ hay đi lạc, nước đi được ghi lại nên không ảnh hưởng luật
export function may(S, muc = 1, rnd = Math.random) { const p = S.U[S.ai].p, L = nuoc(S).map(m => { const Q = chep(S); di(Q, m); return [m, tim(Q, p, muc === 2 ? 3 : muc === 1 ? 1 : 0, -1e9, 1e9)]; }).sort((a, b) => b[1] - a[1]); return L[muc === 0 && rnd() < .55 ? Math.min(L.length - 1, rnd() * 4 | 0) : 0][0]; }
// máy có chen tuyệt kỹ vào lượt của địch không: chỉ khi được lợi rõ
export function mayChen(S, p, muc = 1, rnd = Math.random) { if (S.thang >= 0 || !muc && rnd() < .6) return null; const g = diem(S, p); let b = null, bd = 130; for (const m of tuyetKy(S, p)) { const Q = chep(S); di(Q, m); const d = diem(Q, p) - g; if (d > bd) { b = m; bd = d; } } return b; }
export const mayChon = (rnd = Math.random) => { const lay = (L, n) => { const a = [...L], o = []; while (o.length < n) o.push(a.splice(rnd() * a.length | 0, 1)[0]); return o; }; return [...lay(IDS.filter(x => TUONG[x].gan), 2), ...lay(IDS.filter(x => !TUONG[x].gan), 2)]; };
export const tuNhien = S => { const L = mucTieu(S, 'd').map(t => [t, S.U[t].mau]).sort((a, b) => a[1] - b[1]); return { a: 'd', t: L[0][0], x: 1 }; }; // hết giờ: đánh thường người yếu máu nhất
