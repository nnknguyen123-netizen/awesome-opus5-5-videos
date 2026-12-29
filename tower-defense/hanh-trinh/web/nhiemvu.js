// Nhiệm vụ hằng ngày: mỗi ngày ba việc, đổi lúc nửa đêm theo giờ máy. Không đụng giao diện, trạng thái là JSON thuần
// nhe việc nhẹ, thang việc thắng trận, kho việc khó. mo cho biết người chơi đã đủ điều kiện làm chưa
export const VIEC = {
  ha: { nhom: 'nhe', n: 150, ta: n => `Hạ ${n} quái` }, chieu: { nhom: 'nhe', n: 20, ta: n => `Tung chiêu ${n} lần` },
  som: { nhom: 'nhe', n: 5, ta: n => `Gọi quái sớm ${n} lần` }, nang: { nhom: 'nhe', n: 12, ta: n => `Nâng cấp tướng trong trận ${n} lần` },
  thang: { nhom: 'thang', n: 2, ta: n => `Thắng ${n} trận ở các ải` }, tuong: { nhom: 'thang', n: 1, ta: (n, ten) => `Thắng một ải có ${ten} ra trận` },
  sao: { nhom: 'thang', n: 1, ta: () => 'Thắng một ải đủ 3 sao' }, cong: { nhom: 'thang', n: 1, ta: () => 'Thắng một ải mà cổng không mất máu' },
  trum: { nhom: 'kho', n: 2, ta: n => `Hạ ${n} con trùm`, mo: c => c.trum }, pha: { nhom: 'kho', n: 1, ta: () => 'Phá chiêu tụ lực của trùm', mo: c => c.trum },
  tang: { nhom: 'kho', n: 6, ta: n => `Qua ${n} tầng Tháp Vô Tận`, mo: c => c.thap }, cap: { nhom: 'kho', n: 3, ta: n => `Đưa tướng lên cấp 5 trong trận ${n} lần` }
};
export const THUONG = { nhe: 70, thang: 100, kho: 130 }, DU = { manh: 15, ruong: 1 }, MOC = 7, QUA = { ngoc: 500, manh: 60 };
export const homNay = (d = new Date()) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
const ngayThat = n => new Date(Math.floor(n / 10000), Math.floor(n / 100) % 100 - 1, n % 100), hop = n => Number.isInteger(n) && n > 20200000 && n < 99991232 && homNay(ngayThat(n)) === n;
const gieo = n => () => { n = Math.imul(n ^ n >>> 15, 2246822519) + 0x6d2b79f5 | 0; let t = Math.imul(n ^ n >>> 13, 3266489917); return ((t ^ t >>> 16) >>> 0) / 4294967296; };
// ba việc của một ngày. Cùng ngày thì ra cùng việc, tránh lặp việc hôm trước nếu còn việc khác
export function boc(ngay, c, cu = []) { const r = gieo(ngay); for (let i = 0; i < 5; i++) r(); return ['nhe', 'thang', 'kho'].map(nhom => { let L = Object.keys(VIEC).filter(k => VIEC[k].nhom === nhom && (!VIEC[k].mo || VIEC[k].mo(c))); const M = L.filter(k => !cu.includes(k)); if (M.length) L = M; const k = L[r() * L.length | 0], v = { k, co: 0, nhan: 0 }; if (k === 'tuong') v.id = c.co[r() * c.co.length | 0]; return v; }); }
export const xong = v => v.co >= VIEC[v.k].n, taViec = (v, ten) => VIEC[v.k].ta(VIEC[v.k].n, v.id && ten(v.id)), choNhan = N => N.ds.filter(v => xong(v) && !v.nhan).length;
// nhận hết phần đã xong, trả về tổng thưởng
export function nhan(N) { const T = { ngoc: 0, manh: 0, ruong: 0, du: 0, qua: 0 }; for (const v of N.ds) if (xong(v) && !v.nhan) { v.nhan = 1; T.ngoc += THUONG[VIEC[v.k].nhom]; } if (N.ds.length === 3 && !N.du && N.ds.every(v => v.nhan)) { N.du = T.du = 1; T.manh += DU.manh; T.ruong += DU.ruong; if (++N.tong % MOC === 0) { T.qua = 1; T.ngoc += QUA.ngoc; T.manh += QUA.manh; } } return T; }
// sang ngày mới thì đổi việc, phần đã xong mà quên nhận thì trả luôn. Chỉnh lùi đồng hồ một hai ngày thì giữ nguyên
export function sangNgay(N, c, d = new Date()) { const h = homNay(d); if (N.ngay && h <= N.ngay && ngayThat(N.ngay) - d < 1728e5) return null; const T = nhan(N), cu = N.ds.map(v => v.k); Object.assign(N, { ngay: h, du: 0, ds: boc(h, c, cu) }); return T; }
export const moi = () => ({ ngay: 0, ds: [], du: 0, tong: 0 });
export function doc(o, coTuong) { const N = moi(); if (!o || typeof o !== 'object') return N; if (Number.isInteger(o.tong) && o.tong > 0) N.tong = Math.min(o.tong, 99999); if (!hop(o.ngay) || !Array.isArray(o.ds) || o.ds.length !== 3 || !o.ds.every(v => v && Object.hasOwn(VIEC, v.k) && (v.k !== 'tuong' || coTuong(v.id)))) return N;
  N.ngay = o.ngay; N.ds = o.ds.map(v => ({ k: v.k, co: Math.max(0, Math.min(VIEC[v.k].n, v.co | 0)), nhan: v.nhan ? 1 : 0, ...(v.k === 'tuong' ? { id: v.id } : {}) })); for (const v of N.ds) if (!xong(v)) v.nhan = 0; N.du = o.du && N.ds.every(v => v.nhan) ? 1 : 0; return N; }
// một sự kiện trong trận cộng vào việc nào. G là trận, trum(k) là quái có phải trùm không. Trả về các việc vừa xong
export function nghe(N, e, G, thapDay, trum) { const cong = v => { switch (v.k) { case 'ha': return e.e === 'die'; case 'chieu': return e.e === 'skill'; case 'som': return e.e === 'som'; case 'nang': return e.e === 'up'; case 'cap': return e.e === 'up' && e.lv === 4; case 'trum': return e.e === 'die' && trum(e.k); case 'pha': return e.e === 'phachieu'; case 'tang': return e.e === 'clear' && thapDay; case 'thang': return e.e === 'win'; case 'sao': return e.e === 'win' && e.stars === 3; case 'cong': return e.e === 'win' && G.gate >= G.max; case 'tuong': return e.e === 'win' && G.heroes.some(h => h.id === v.id); } };
  const R = []; for (const v of N.ds) if (!xong(v) && cong(v)) { v.co++; if (xong(v)) R.push(v); } return R; }
