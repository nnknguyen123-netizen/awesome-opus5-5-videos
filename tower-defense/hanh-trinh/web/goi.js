// Đọc tệp của tướng: bản trên mạng gộp nhiều tệp nhỏ vào vài gói lớn (dung/goi.mjs), bản trong kho mã để tệp rời.
// MUC: tên tệp → [gói, chỗ bắt đầu, độ dài]. Để trống thì tải từng tệp như thường
import { T } from './canh.js'; import { mo, taiMo } from './nen.js';
export const MUC = {};
const kho = {}, TL = new T.TextureLoader(), LOAI = { jpg: 'image/jpeg', webp: 'image/webp', png: 'image/png' };
// tải một tệp và báo dần đã được mấy phần
const tai = async (u, tong) => { const r = await fetch(u); if (!r.ok) throw Error(u); if (!tong) return r.arrayBuffer(); const rd = r.body.getReader(), out = new Uint8Array(tong); let n = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; out.set(value, n); n += value.length; bao[u]?.(n / tong); } return out.buffer; };
// giữ gói trong bộ nhớ nửa phút cho các tệp cùng gói, sau đó bỏ đi cho nhẹ máy
const bao = {}, dai = g => Object.values(MUC).reduce((a, [q, o, n]) => q === g ? Math.max(a, Math.ceil((o + n) / 4) * 4) : a, 0); // GLB đệm cho tròn 4 byte
const goi = g => kho[g] ??= tai(g, bao[g] && dai(g)).then(b => (setTimeout(() => delete kho[g], 3e4), b), e => { delete kho[g]; throw e; });
const tep = async u => { const [g, a, n] = MUC[u]; return (await goi(g)).slice(a, a + n); };
export const get = async (u, k) => { if (MUC[u]) { const b = await tep(u); return k === 'json' ? JSON.parse(new TextDecoder().decode(b)) : mo(b); } if (k === 'arrayBuffer') return taiMo(u); const r = await fetch(u); if (!r.ok) throw Error(u); return r[k](); };
export async function anh(u) { if (!MUC[u]) return TL.loadAsync(u); const t = new T.Texture(await createImageBitmap(new Blob([await tep(u)], { type: LOAI[u.split('.').pop()] }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })); t.needsUpdate = true; return t; }
// như get kiểu arrayBuffer, có báo tiến độ f(0..1). tong là số byte của tệp rời, tên gói nằm trong MUC thì tự biết
export const theoDoi = (u, f) => { bao[MUC[u]?.[0] || u] = f; };
export const luong = (u, tong) => (MUC[u] ? tep(u) : tai(u, tong)).then(mo);
