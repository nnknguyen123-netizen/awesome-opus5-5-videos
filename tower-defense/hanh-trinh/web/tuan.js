// Luật tuần của Tháp Vô Tận: mỗi tuần hai hệ mạnh lên, một loại quái đông hơn, và thưởng mốc nhận lại được. Tuần đổi đêm chủ nhật theo giờ máy
export const LUATT = {
  philong: { ten: 'Mùa Phi Long', he: ['lua', 'rung'], quai: 'bay' },
  baytuyet: { ten: 'Mùa Bầy Sói', he: ['bang', 'thep'], quai: 'soi' },
  samday: { ten: 'Mùa Sấm Dậy', he: ['set', 'rung'], quai: 'khien' },
  thanhquang: { ten: 'Mùa Thánh Quang', he: ['sang', 'thep'], quai: 'phap' },
  bongdem: { ten: 'Mùa Bóng Đêm', he: ['dem', 'rung'], quai: 'tuong' },
  loren: { ten: 'Mùa Lò Rèn', he: ['lua', 'thep'], quai: 'khien' },
  baotuyet: { ten: 'Mùa Bão Tuyết', he: ['bang', 'set'], quai: 'bay' }
};
// MANH: hệ của tuần đánh đau thêm bao nhiêu. DONG: thêm bao nhiêu quái so với cỡ của tầng
export const MANH = .4, DONG = { bay: .22, soi: .4, khien: .22, phap: .1, tuong: .12 }, KT = Object.keys(LUATT);
const NG = 864e5;
// số thứ tự của tuần, thứ hai là ngày đầu tuần
export const soTuan = (d = new Date()) => Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / NG + 3) / 7);
export const luatTuan = s => KT[(s % KT.length + KT.length) % KT.length];
// mấy phút nữa sang tuần mới
export const conLai = (d = new Date()) => Math.ceil((new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7 - (d.getDay() + 6) % 7) - d) / 6e4);
export const moi = () => ({ so: 0, moc: [] });
export function doc(o) { const T = moi(); if (!o || !Number.isInteger(o.so) || o.so < 0 || o.so > 1e5) return T; T.so = o.so; if (Array.isArray(o.moc)) T.moc = [...new Set(o.moc.filter(n => Number.isInteger(n) && n > 0 && n < 1000 && n % 5 === 0))]; return T; }
// sang tuần mới thì các mốc mở lại. Đồng hồ bị chỉnh lùi một tuần thì giữ nguyên, khỏi nhận hai lần
export function sangTuan(T, d = new Date()) { const s = soTuan(d); if (s === T.so || s === T.so - 1) return false; T.so = s; T.moc = []; return true; }
