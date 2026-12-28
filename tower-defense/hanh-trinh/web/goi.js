// Đọc tệp của tướng: bản trên mạng gộp nhiều tệp nhỏ vào vài gói lớn (dung/goi.mjs), bản trong kho mã để tệp rời.
// MUC: tên tệp → [gói, chỗ bắt đầu, độ dài]. Để trống thì tải từng tệp như thường
import { T } from './canh.js';
export const MUC = {};
const kho = {}, TL = new T.TextureLoader(), LOAI = { jpg: 'image/jpeg', webp: 'image/webp', png: 'image/png' };
// giữ gói trong bộ nhớ nửa phút cho các tệp cùng gói, sau đó bỏ đi cho nhẹ máy
const goi = g => kho[g] ??= fetch(g).then(r => { if (!r.ok) throw Error(g); return r.arrayBuffer(); }).then(b => (setTimeout(() => delete kho[g], 3e4), b), e => { delete kho[g]; throw e; });
const tep = async u => { const [g, a, n] = MUC[u]; return (await goi(g)).slice(a, a + n); };
export const get = async (u, k) => { if (MUC[u]) { const b = await tep(u); return k === 'json' ? JSON.parse(new TextDecoder().decode(b)) : b; } const r = await fetch(u); if (!r.ok) throw Error(u); return r[k](); };
export async function anh(u) { if (!MUC[u]) return TL.loadAsync(u); const t = new T.Texture(await createImageBitmap(new Blob([await tep(u)], { type: LOAI[u.split('.').pop()] }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })); t.needsUpdate = true; return t; }
