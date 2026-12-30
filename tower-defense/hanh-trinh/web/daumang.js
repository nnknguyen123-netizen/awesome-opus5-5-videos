// Phòng đấu qua mạng: một tài liệu Firestore cho mỗi phòng, chỉ ghi các nước đi, mỗi máy tự tính lại cả trận bằng cùng một bộ luật
import { CAUHINH } from './daucauhinh.js';
export const BAN = 9, BAN_CAM = 10, thu = ['localhost', '127.0.0.1'].includes(location.hostname) && new URLSearchParams(location.search).has('gialap'), sanSang = !!CAUHINH || thu;
let F, db, au, uid; const PH = ma => F.doc(db, 'phong', ma), CHU = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const toi = () => uid, chuan = s => (s || '').toUpperCase().replace(/[^A-Z2-9]/g, '').slice(0, 6);
// thư viện chỉ tải khi thật sự cần nối mạng
let noiP; export const noi = () => noiP ??= (async () => {
  F = await import('./fb.js'); const app = F.initializeApp(thu ? { apiKey: 'thu', projectId: 'demo-dau', appId: '1' } : CAUHINH); au = F.initializeAuth(app, { persistence: [F.indexedDBLocalPersistence, F.browserLocalPersistence, F.inMemoryPersistence] }); db = F.initializeFirestore(app, { experimentalAutoDetectLongPolling: true });
  if (thu) { F.connectAuthEmulator(au, 'http://127.0.0.1:9099', { disableWarnings: true }); F.connectFirestoreEmulator(db, '127.0.0.1', 8080); } await au.authStateReady(); if (!au.currentUser) await F.signInAnonymously(au); uid = au.currentUser.uid; })().catch(e => { noiP = null; throw e; });
// phòng cấm chọn mang số bản riêng để máy còn bản cũ tự báo phải tải lại
export async function taoPhong(ten, doi, v = BAN) { await noi(); for (let i = 0; i < 4; i++) { const q = crypto.getRandomValues(new Uint8Array(6)), ma = [...q].map(x => CHU[x % CHU.length]).join(''); try { await F.setDoc(PH(ma), { v, a: uid, b: '', na: ten, nb: '', van: 0, ta: doi, tb: [], di: [], cu: [], t: F.serverTimestamp() }); return ma; } catch (e) { if (e.code !== 'permission-denied' || i === 3) throw e; } } }
export async function xem(ma) { await noi(); const d = await F.getDoc(PH(ma)); return d.exists() ? d.data() : null; }
const sua = (ma, o) => F.updateDoc(PH(ma), { ...o, t: F.serverTimestamp() });
export const vao = (ma, ten, doi) => sua(ma, { b: uid, nb: ten, tb: doi });
export const gui = (ma, di, m) => sua(ma, { di: [...di, m] });
export const vanMoi = (ma, d, p, doi) => sua(ma, { van: d.van + 1, cu: d.di, di: [], ta: p ? [] : doi, tb: p ? doi : [] });
export const xong = (ma, p, doi) => sua(ma, { [p ? 'tb' : 'ta']: doi });
// chỉ báo những gì máy chủ đã nhận, bỏ qua bản chép tạm trên máy. mat(true) khi đang mất nối
export const nghe = (ma, f, mat, loi) => F.onSnapshot(PH(ma), { includeMetadataChanges: true }, d => { mat(d.metadata.fromCache); if (!d.metadata.hasPendingWrites && !d.metadata.fromCache && d.exists()) f(d.data()); }, loi);
// một nước trên đường truyền: bên đi, việc, mục tiêu, dấu ! khi hết giờ hoặc n kèm số hiệu người tung tuyệt kỹ (ghi dưới dạng chiêu c nên luật phòng cũ vẫn nhận), rồi dấu vân tay thế trận sau nước đó
export const goi = (p, m, dau) => 'ab'[p] + (m.a === 'n' ? 'c' : m.a) + m.t + (m.a === 'n' ? 'n' + m.so : m.x ? '!' : '') + '.' + dau.toString(36);
export const mo = s => { const q = /^([ab])([dctx])([0-7])(!|n[0-7])?\.([0-9a-z]+)$/.exec(s); return q && { p: q[1] === 'a' ? 0 : 1, m: q[4]?.[0] === 'n' ? { a: q[2] === 'c' ? 'n' : '?', so: +q[4][1], t: +q[3] } : { a: q[2], t: +q[3], ...(q[4] && { x: 1 }) }, dau: parseInt(q[5], 36) }; };
