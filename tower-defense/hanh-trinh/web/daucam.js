// Luật cấm chọn: mỗi bên cấm một tướng, chọn xen kẽ 1 2 2 2 1, rồi xếp hàng. Không ai được chọn trùng nhau
// Qua mạng, mỗi bước cũng là một dòng trong danh sách nước của phòng, nên luật phòng ở firestore.rules không phải đổi
import { TUONG, IDS, heCua, khac } from './dauluat.js';
export const DAU = ['cam', 'cam', 'cam', 'cam'], laCam = d => d?.[0] === 'cam', SO = 12; // DAU: đội hình tạm của phòng cấm chọn. SO: số dòng của phần cấm chọn trước khi vào trận
const BUOC = [['cam', 0], ['cam', 1], ['chon', 0], ['chon', 1], ['chon', 1], ['chon', 0], ['chon', 0], ['chon', 1], ['chon', 1], ['chon', 0]];
// f: bên đi trước. cam, doi, xep xếp theo bên 0 và 1
export const tao = f => ({ f, i: 0, cam: [null, null], doi: [[], []], xep: [null, null] });
export const luot = C => C.i < BUOC.length ? { k: BUOC[C.i][0], p: BUOC[C.i][1] ^ C.f } : { k: C.xep[0] && C.xep[1] ? 'xong' : 'xep' };
// còn mấy lần chọn liền nhau của bên đang tới lượt
export const lien = C => C.i + 1 < BUOC.length && BUOC[C.i][0] === 'chon' && BUOC[C.i + 1][1] === BUOC[C.i][1] ? 2 : 1;
export const con = C => IDS.filter(id => !C.cam.includes(id) && !C.doi[0].includes(id) && !C.doi[1].includes(id));
export const hop = (C, p, v) => { const L = luot(C); return L.k === 'xep' ? !C.xep[p] && /^[0-3]{4}$/.test(v) && new Set(v).size === 4 : L.k !== 'xong' && L.p === p && (con(C).includes(v) || L.k === 'cam' && v === '-'); };
export const di = (C, p, v) => { if (!hop(C, p, v)) return false; const L = luot(C); if (L.k === 'xep') C.xep[p] = v; else { if (L.k === 'cam') C.cam[p] = v; else C.doi[p].push(v); C.i++; } return true; };
// chỗ đứng ban đầu: đánh gần lên trước
export const xepSan = d => [0, 1, 2, 3].sort((a, b) => !!TUONG[d[b]].gan - !!TUONG[d[a]].gan || a - b).join('');
export const xepDoi = (d, v) => [...v].map(i => d[i]); export const doi = C => [0, 1].map(p => xepDoi(C.doi[p], C.xep[p]));
// hết giờ: bỏ cấm, chọn người đầu bảng cho đủ hai gần hai xa, xếp theo chỗ ban đầu
const thieu = (C, p, L) => { const g = C.doi[p].filter(id => TUONG[id].gan).length, x = C.doi[p].length - g, M = L.filter(id => TUONG[id].gan ? g < 2 : x < 2); return M.length ? M : L; };
export const tuNhien = (C, p) => { const L = luot(C); return L.k === 'cam' ? '-' : L.k === 'chon' ? thieu(C, p, con(C))[0] : xepSan(C.doi[p]); };
// máy cấm và chọn. Mức càng cao càng nhìn đội kia để chọn hệ khắc, mức Dễ chọn ngẫu nhiên
const MANH = { lyra: 1.8, raiden: 2, seraphine: 2, ignar: 2, gideon: 1.5, torvald: 1.5, roland: 1, finn: 1, volkar: 1, yselda: 1, vesna: 1, freya: 1, borin: 1, morwen: 1, kaelis: 1, elara: .8, mira: .8, tobin: .8, pyrra: 1.5, zaira: 1, malrik: 1, halvar: 1.5 };
export const may = (C, p, muc, rnd = Math.random) => { const k = luot(C).k, L = con(C); if (k === 'xep') return xepSan(C.doi[p]); const N = k === 'cam' ? L : thieu(C, p, L), dich = C.doi[1 - p], ta = C.doi[p];
  const d = id => rnd() * (muc ? 5 - muc : 1) + (muc ? (MANH[id] || 0) + (k === 'cam' ? 0 : dich.reduce((s, e) => s + khac(heCua(id), heCua(e)), 0) * muc * .7 - ta.filter(e => heCua(e) === heCua(id)).length * .6) : 0); return N.map(id => [d(id), id]).sort((a, b) => b[0] - a[0])[0][1]; };
// một dòng trên đường truyền: bên đi, chữ c rồi dấu ~ và nội dung. Đi hộ khi hết giờ có dấu ! đúng dạng luật phòng cho phép. x là rời phòng
const ma = v => v === '-' || /^\d/.test(v) ? v : IDS.indexOf(v).toString(36) + '_', nghia = s => s.endsWith('_') ? IDS[parseInt(s, 36)] : s;
export const goi = (p, v, ho) => 'ab'[p] + (v === 'x' ? 'x~' : ho ? 'd0!~' + ma(v) : 'c~' + ma(v));
export const mo = s => { const q = /^([ab])(x~|d0!~|c~)([-0-9a-z_]*)$/.exec(s); return q && { p: +(q[1] === 'b'), v: q[2] === 'x~' ? 'x' : nghia(q[3]), ho: q[2] === 'd0!~' }; };
// dựng lại từ danh sách dòng. Trả về null nếu có dòng sai luật, 'roi' nếu có người rời phòng lúc đang chọn
export const doc = (f, L) => { const C = tao(f); for (const s of L.slice(0, SO)) { const q = mo(s); if (!q) return null; if (q.v === 'x') return 'roi'; if (q.ho && q.v !== tuNhien(C, q.p) || !di(C, q.p, q.v)) return null; } return C; };
