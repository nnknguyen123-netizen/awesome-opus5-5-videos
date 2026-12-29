// node dung/goi.mjs <thư mục ra> [thư mục web] : chép trang web sang thư mục mới, gộp tệp mô hình và ảnh bề mặt của tướng, trùm vào các gói .glb
// để bản trên mạng có ít tệp hơn. Hình ảnh giữ nguyên từng byte
import fs from 'node:fs'; const RA = process.argv[2], W = process.argv[3] ? process.argv[3].replace(/\/*$/, '/') : new URL('../web/', import.meta.url).pathname; const { HERO, FOE } = await import('../web/luat.js');
const L = fs.readdirSync(W).filter(f => fs.statSync(W + f).isFile()), ten = [...Object.keys(HERO), 'xuong', 'soi', 'thapno', 'chua', 'golem', 'moc', 'tuky', 'quy'], nhom = {};
const cho = f => { if (/^(q-|mat-|phep-|rig-)/.test(f) || /\.(js|html|glb)$/.test(f)) return; if (/^ig-/.test(f)) return 'ignar'; const v = f.match(/^(v5?)_([a-z]+)-/); if (v) { const x = v[2] === 'khien' ? 'roland' : v[2]; return ten.includes(x) ? x + (v[1] === 'v5' && HERO[x] ? '3' : '') : null; } const m = f.match(/^(?:linh-)?([a-z]+?)([35]?)(-[a-z]+)?\.(json|bin|jpg|webp)$/); return m && ten.includes(m[1]) ? m[1] + (HERO[m[1]] ? m[2] : '') : null; };
for (const f of L) { const g = cho(f); if (g) (nhom[g] ??= []).push(f); }
fs.mkdirSync(RA, { recursive: true }); if (fs.readdirSync(RA).length) throw Error('thư mục ra phải trống'); const MUC = {}, trong = new Set();
// mỗi gói là một tệp GLB chuẩn: ảnh khai trong images kèm kiểu, tệp lưới khai trong extras
const KIEU = { jpg: 'image/jpeg', webp: 'image/webp' }, dem = (b, c) => Buffer.concat([b, Buffer.alloc((4 - b.length % 4) % 4, c)]), khuc = (b, k) => { const h = Buffer.alloc(8); h.writeUInt32LE(b.length, 0); h.writeUInt32LE(k, 4); return Buffer.concat([h, b]); };
for (const g in nhom) {
  let o = 0; const B = [], V = [], anh = [], tep = [], cho = [];
  for (const f of nhom[g]) { const b = fs.readFileSync(W + f), k = KIEU[f.split('.').pop()]; (k ? anh : tep).push(k ? { name: f, mimeType: k, bufferView: V.length } : { name: f, bufferView: V.length }); V.push({ buffer: 0, byteOffset: o, byteLength: b.length }); cho.push([f, o, b.length]); const d = dem(b, 0); B.push(d); o += d.length; trong.add(f); }
  const J = dem(Buffer.from(JSON.stringify({ asset: { version: '2.0' }, ...(KIEU.webp && anh.some(a => a.mimeType === KIEU.webp) ? { extensionsUsed: ['EXT_texture_webp'] } : {}), buffers: [{ byteLength: o }], bufferViews: V, images: anh, extras: { tep } })), 32), dau = Buffer.alloc(12), ten = `goi-${g}.glb`;
  dau.write('glTF', 0); dau.writeUInt32LE(2, 4); dau.writeUInt32LE(28 + J.length + o, 8); for (const [f, a, n] of cho) MUC[f] = [ten, 28 + J.length + a, n]; fs.writeFileSync(`${RA}/${ten}`, Buffer.concat([dau, khuc(J, 0x4e4f534a), khuc(Buffer.concat(B), 0x4e4942)]));
}
for (const f of L) if (!trong.has(f)) fs.copyFileSync(W + f, `${RA}/${f}`);
for (const d of fs.readdirSync(W)) if (fs.statSync(W + d).isDirectory()) fs.cpSync(W + d, `${RA}/${d}`, { recursive: true });
const s = fs.readFileSync(W + 'goi.js', 'utf8'), t = s.replace('export const MUC = {};', 'export const MUC = ' + JSON.stringify(MUC) + ';'); if (s === t) throw Error('goi.js đổi rồi'); fs.writeFileSync(RA + '/goi.js', t);
console.log(L.length, 'tệp thành', fs.readdirSync(RA).length);
