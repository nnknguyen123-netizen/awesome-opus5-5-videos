// Những thứ tác động lên tướng ngoài sao và cấp: hệ và thời tiết, kết duyên, trang bị. Ở đây chỉ có số liệu, tác dụng nằm trong luat.js
// Hệ của tướng, dùng cho thời tiết
export const HE = { lua: 'Lửa', bang: 'Băng', set: 'Sét', sang: 'Ánh sáng', dem: 'Bóng tối', rung: 'Rừng', thep: 'Thép' };
export const HET = { ignar: 'lua', borin: 'lua', yselda: 'bang', volkar: 'set', seraphine: 'sang', roland: 'sang', vesna: 'dem', elara: 'rung', mira: 'rung', tobin: 'rung', finn: 'thep', torvald: 'thep', morwen: 'dem', kaelis: 'sang', raiden: 'set', freya: 'bang', gideon: 'thep', lyra: 'rung', pyrra: 'lua', halvar: 'bang', zaira: 'set', malrik: 'dem' };
// Thời tiết kéo dài trọn một đợt, báo trước từ lúc nghỉ. manh: hệ được lợi, yeu: hệ bị thiệt
export const TROIS = {
  nang: { ten: 'Nắng gắt', manh: ['lua', 'sang'], yeu: ['bang'], mau: '#ffb03a' },
  mua: { ten: 'Mưa giông', manh: ['set', 'bang'], yeu: ['lua'], mau: '#7ab8ff' },
  suong: { ten: 'Sương mù', manh: ['rung', 'dem'], yeu: ['set'], mau: '#8fe0c8' },
  trang: { ten: 'Trăng tròn', manh: ['thep', 'dem'], yeu: ['sang'], mau: '#c8b4ff' }
};
export const LOI = { dmg: .25, nhip: .1 }, THIET = -.15;
// hai kiểu thời tiết của từng ải, thay nhau ở các đợt chẵn. Ải 1 để trời yên cho người mới
export const TROIAI = [null, ['nang', 'mua'], ['trang', 'nang'], ['suong', 'mua'], ['mua', 'suong'], ['suong', 'trang'], ['nang', 'suong'], ['trang', 'suong'], ['nang', 'trang'], ['mua', 'trang'], ['trang', 'nang'], ['mua', 'nang']];
export const troiAi = (i, d) => d % 2 ? null : TROIAI[i]?.[(d / 2 - 1) % 2] || null;
export const ketTroi = (k, id) => !k ? 0 : TROIS[k].manh.includes(HET[id]) ? 1 : TROIS[k].yeu.includes(HET[id]) ? -1 : 0;

// Kết duyên: đủ người đứng trong trận thì những người đó được thêm sức. Khóa trong `x` là chỉ số được cộng
export const DUYEN = {
  tanbinh: { ten: 'Bộ Ba Tân Binh', ai: ['finn', 'mira', 'tobin'], x: { dmg: .1 }, ta: 'đánh đau hơn 10%' },
  thuocno: { ten: 'Lửa Gặp Thuốc Nổ', ai: ['ignar', 'borin'], x: { chieu: .22 }, ta: 'chiêu mạnh hơn 22%' },
  banghoa: { ten: 'Băng Hỏa Song Sát', ai: ['ignar', 'yselda'], x: { nhip: .14 }, ta: 'đánh nhanh hơn 14%' },
  hairong: { ten: 'Huyết Thệ Rồng', ai: ['volkar', 'finn'], x: { chieu: .22 }, ta: 'chiêu mạnh hơn 22%' },
  baysam: { ten: 'Bẫy Sấm', ai: ['volkar', 'tobin'], x: { hoi: .16 }, ta: 'chiêu hồi nhanh hơn 16%' },
  thanhkhien: { ten: 'Lời Thề Thánh', ai: ['seraphine', 'roland'], x: { khien: 1 }, ta: 'đầu mỗi đợt cổng được che 1 đòn' },
  sangtoi: { ten: 'Sáng Và Tối', ai: ['seraphine', 'vesna'], x: { hoi: .18 }, ta: 'chiêu hồi nhanh hơn 18%' },
  sandem: { ten: 'Cuộc Săn Đêm', ai: ['vesna', 'tobin'], x: { trum: .25 }, ta: 'đánh trùm đau hơn 25%' },
  runggia: { ten: 'Con Của Rừng', ai: ['elara', 'mira'], x: { tam: .12, dmg: .08 }, ta: 'tầm xa hơn 12%, đánh đau hơn 8%' },
  tenbang: { ten: 'Mũi Tên Mùa Đông', ai: ['elara', 'yselda'], x: { lanh: .7 }, ta: 'đòn thường làm quái chậm thêm 0,7 giây' },
  huynhde: { ten: 'Huynh Đệ Chiến Hào', ai: ['torvald', 'roland'], x: { vung: .5, dmg: .1 }, ta: 'choáng ngắn đi một nửa, đánh đau hơn 10%' },
  ruouriu: { ten: 'Rượu Và Rìu', ai: ['torvald', 'borin'], x: { nhip: .15 }, ta: 'đánh nhanh hơn 15%' },
  coihon: { ten: 'Khế Ước Bóng Đêm', ai: ['morwen', 'vesna'], x: { hon: .12 }, ta: 'quái bị hai người hạ để lại bóng ma, đâm sang con bên cạnh' },
  dongho: { ten: 'Ánh Sáng Vĩnh Hằng', ai: ['kaelis', 'seraphine'], x: { hoi: .18 }, ta: 'chiêu hồi nhanh hơn 18%' },
  songloi: { ten: 'Song Lôi', ai: ['raiden', 'volkar'], x: { lan: .35 }, ta: 'đòn thường bắn thêm sét sang hai con gần đó' },
  muadong: { ten: 'Chị Em Mùa Đông', ai: ['freya', 'yselda'], x: { lanh: .8 }, ta: 'đòn thường làm quái chậm thêm 0,8 giây' },
  xuong: { ten: 'Xưởng Thuốc Súng', ai: ['gideon', 'borin'], x: { dan: .5, chieu: .15 }, ta: 'tháp nỏ bắn đạn nổ, chiêu mạnh hơn 15%' },
  dancung: { ten: 'Khúc Hát Đại Ngàn', ai: ['lyra', 'elara'], x: { tam: .12, nhip: .08 }, ta: 'tầm xa hơn 12%, đánh nhanh hơn 8%' },
  phuongrong: { ten: 'Rồng Phượng Tranh Uy', ai: ['ignar', 'pyrra'], x: { dot: .12 }, ta: 'đòn thường đốt cháy quái' },
  songkhien: { ten: 'Hai Bức Tường', ai: ['halvar', 'roland'], x: { khien: 1, vung: .4 }, ta: 'đầu mỗi đợt cổng được che 1 đòn, choáng ngắn đi 40%' },
  mebao: { ten: 'Cha Con Bão Tố', ai: ['zaira', 'volkar'], x: { hoi: .16 }, ta: 'chiêu hồi nhanh hơn 16%' },
  huyetthe: { ten: 'Huyết Thệ Âm Giới', ai: ['malrik', 'morwen'], x: { chieu: .2 }, ta: 'chiêu mạnh hơn 20%' }
};
export const duyenCua = L => Object.keys(DUYEN).filter(k => DUYEN[k].ai.every(id => L.includes(id)));

// Trang bị: mỗi tướng đeo một món, mỗi món chỉ một người đeo. Nhặt trùng thì món đó lên cấp, x và ta theo cấp 1, 2, 3
export const DO = {
  kiem: { ten: 'Kiếm Vua Cổ', k: 'dmg', x: [.1, .16, .22], ta: v => `Đánh đau hơn ${v * 100 | 0}%.` },
  giay: { ten: 'Giày Gió', k: 'giay', x: [2, 3, 4], ta: v => `Nhảy bệ hồi nhanh gấp đôi. Đáp xuống thì đánh nhanh trong ${v} giây.` },
  co: { ten: 'La Bàn Sao', k: 'hoi', x: [.12, .18, .25], ta: v => `Chiêu hồi nhanh hơn ${v * 100 | 0}%, vừa vào trận là dùng được chiêu ngay.` },
  nhan: { ten: 'Nhẫn Vàng', k: 'vang', x: [2, 3, 4], ta: v => `Hạ mỗi quái được thêm ${v} vàng.` },
  vuot: { ten: 'Vuốt Rồng', k: 'trum', x: [.2, .3, .42], ta: v => `Đánh trùm đau hơn ${v * 100 | 0}%.` },
  bang: { ten: 'Ngọc Băng', k: 'lanh', x: [.6, .9, 1.3], ta: v => `Đòn thường làm quái chậm lại ${so(v)} giây.` },
  than: { ten: 'Than Hồng', k: 'dot', x: [.1, .15, .2], ta: v => `Đòn thường đốt quái, mỗi nhịp cháy bằng ${v * 100 | 0}% đòn đánh.` },
  ong: { ten: 'Ống Nhòm', k: 'tam', x: [.1, .15, .2], ta: v => `Tầm đánh xa hơn ${v * 100 | 0}%.` },
  da: { ten: 'Bùa Đá', k: 'vung', x: [.5, .75, 1], ta: v => v === 1 ? 'Không bao giờ bị choáng.' : `Bị choáng ngắn hơn ${v * 100 | 0}%.` },
  liem: { ten: 'Lưỡi Hái', k: 'liem', x: [.08, .12, .16], ta: v => `Quái thường còn dưới ${v * 100 | 0}% máu thì bị hạ ngay.` },
  mui: { ten: 'Mũi Xuyên Giáp', k: 'xuyen', x: [.4, .6, .8], ta: v => `Bỏ qua ${v * 100 | 0}% giáp và kháng phép của quái.` },
  tuva: { ten: 'Tù Và', k: 'tuva', x: [2, 3, 4], ta: v => `Tung chiêu thì cả đội đánh nhanh trong ${v} giây.` }
};
const so = v => ('' + v).replace('.', ',');
export const DOS = Object.keys(DO), CAN = [1, 3, 6], MANHDO = 25; // nhặt đủ mấy lần thì lên cấp 1, 2, 3
export const capDo = n => n >= CAN[2] ? 3 : n >= CAN[1] ? 2 : n >= 1 ? 1 : 0, giaTri = (k, lv) => DO[k].x[lv - 1], taDo = (k, lv) => DO[k].ta(giaTri(k, lv));
// kho đồ: co là số lần nhặt từng món, deo là tướng nào đeo món nào, ruong là rương chưa mở, moi là ba món đang mời chọn
export const khoMoi = (ruong = 0) => ({ co: {}, deo: {}, ruong, moi: null });
export function docKho(o, ruong = 0) {
  if (!o || typeof o !== 'object') return khoMoi(ruong); const K = khoMoi(Number.isInteger(o.ruong) && o.ruong > 0 ? Math.min(999, o.ruong) : 0);
  for (const k of DOS) { const n = o.co?.[k]; if (Number.isInteger(n) && n > 0) K.co[k] = Math.min(CAN[2], n); }
  for (const id in HET) { const k = o.deo?.[id]; if (K.co[k] && !Object.values(K.deo).includes(k)) K.deo[id] = k; }
  if (K.ruong && Array.isArray(o.moi) && o.moi.length && new Set(o.moi).size === o.moi.length && o.moi.every(k => DO[k] && (K.co[k] || 0) < CAN[2])) K.moi = o.moi.slice(0, 3); return K;
}
// mở rương: mời ba món chưa đầy cấp, mọi món đều đầy thì đổi ra mảnh tướng
export function moRuong(K, rnd = Math.random) { if (!K.ruong) return null; if (K.moi) return K.moi; const L = DOS.filter(k => (K.co[k] || 0) < CAN[2]); if (!L.length) { K.ruong--; return []; } K.moi = []; while (K.moi.length < 3 && L.length) K.moi.push(L.splice(Math.floor(rnd() * L.length), 1)[0]); return K.moi; }
export function layDo(K, k) { if (!K.moi?.includes(k)) return null; const cu = capDo(K.co[k] || 0); K.co[k] = (K.co[k] || 0) + 1; K.moi = null; K.ruong--; return { k, cu, lv: capDo(K.co[k]) }; }
export function deo(K, id, k) { if (!K.co[k]) return false; if (K.deo[id] === k) { delete K.deo[id]; return true; } for (const x in K.deo) if (K.deo[x] === k) delete K.deo[x]; K.deo[id] = k; return true; }
export const mangTheo = K => Object.fromEntries(Object.entries(K.deo).map(([id, k]) => [id, { k, lv: capDo(K.co[k]) }]));
// chia đồ cho đội: mỗi tướng có vài món hợp nhất, món cấp cao xét trước, lấy cả món đang ở người ngoài đội
const HOP = { ignar: 'kiem co ong tuva', volkar: 'co kiem mui ong', seraphine: 'co tuva da ong', yselda: 'co kiem ong mui', vesna: 'vuot co kiem liem', torvald: 'co kiem giay liem', borin: 'kiem co mui than', elara: 'ong than bang kiem', roland: 'da co bang kiem', finn: 'nhan than kiem giay', mira: 'mui bang kiem co', tobin: 'vuot than bang liem', morwen: 'co kiem tuva ong', kaelis: 'co tuva ong da', raiden: 'kiem co vuot liem', freya: 'co kiem bang giay', gideon: 'co kiem mui ong', lyra: 'co tuva da ong', pyrra: 'co kiem than ong', zaira: 'co kiem ong tuva', malrik: 'co kiem mui ong', halvar: 'co kiem da ong' };
const CHUNG = { kiem: .9, co: .8, tuva: .7, ong: .6, than: .5, da: .3 }; // món ai đeo cũng có ích
export function chiaDo(K, doi) { for (const id of doi) delete K.deo[id]; const con = new Set(DOS.filter(k => K.co[k])), P = []; for (const id of doi) { const L = HOP[id].split(' '); for (const k of con) P.push([id, k, (L.includes(k) ? 5 - L.indexOf(k) : 0) + (CHUNG[k] || 0) + capDo(K.co[k]) * 1.1]); } P.sort((a, b) => b[2] - a[2]); for (const [id, k] of P) if (!K.deo[id] && con.has(k)) { con.delete(k); deo(K, id, k); } }
