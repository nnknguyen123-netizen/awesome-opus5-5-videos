// node dung/muc.mjs <thư mục node_modules/meshoptimizer> : ghi thêm hai mức chi tiết nhẹ vào cuối tệp .bin của tướng, quái và orc
// Mức nhẹ dùng lại đúng các đỉnh cũ, chỉ thêm danh sách tam giác. Chạy lại bao nhiêu lần cũng được
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const { MeshoptSimplifier: M } = await import(pathToFileURL(path.resolve(process.argv[2], 'index.js'))); await M.ready;
const W = new URL('../web/', import.meta.url), DICH = { than: [13000, 3200], choang: [5000, 1400], orc: [6500, 1800] }, KHAC = [1500, 400];
for (const f of fs.readdirSync(W).filter(f => f.endsWith('.json'))) {
  const m = JSON.parse(fs.readFileSync(new URL(f, W))), orc = f === 'orc.json', P = orc ? [{ ten: 'orc', ...m.info }] : m.parts; if (!P?.[0]?.f) continue;
  const tb = new URL(f.replace('.json', '.bin'), W); let bin = fs.readFileSync(tb); if (bin.readUInt32LE(0) === 0x314e454e) throw Error('chạy node dung/nen.mjs mo trước, xong thì chạy lại node dung/nen.mjs'); let goc = Math.min(bin.length, ...P.flatMap(q => (q.l || []).map(l => l[0]))); bin = bin.subarray(0, goc);
  const them = [Buffer.alloc(-goc & 3)]; let off = goc + them[0].length; const ra = [], buf = bin.buffer.slice(bin.byteOffset, bin.byteOffset + goc), at = (C, k) => new C(buf, k[0], k[1]);
  P.forEach((q, i) => { const F = at(Uint32Array, q.f), V = at(Float32Array, q.p), N = at(Int8Array, q.n), n = V.length / 3, U = q.u && at(Uint16Array, q.u), A = new Float32Array(n * 5); for (let j = 0; j < n; j++) { for (let k = 0; k < 3; k++) A[j * 5 + k] = N[j * (N.length / n) + k] / 127; if (U) { A[j * 5 + 3] = U[j * 2] / 65535; A[j * 5 + 4] = U[j * 2 + 1] / 65535; } }
    const L = (DICH[q.ten] || KHAC).map((d0, c) => { const d = Math.min(d0, F.length / 3 * [.6, .25][c] | 0); let [r, e] = M.simplifyWithAttributes(F, V, 3, A, 5, c ? [.1, .1, .1, .3, .3] : [.4, .4, .4, 1, 1], null, d * 3, 1); if (r.length > d * 3.6) [r, e] = c ? M.simplifySloppy(F, V, 3, null, d * 3, 1) : [r, e]; ra.push(`${q.ten} ${F.length / 3} > ${r.length / 3} (${(e * 100).toFixed(1)}%)`); const b = Buffer.from(Uint32Array.from(r).buffer); them.push(b); const o = [off, r.length]; off += b.length; return o; });
    (orc ? m.info : m.parts[i]).l = L; });
  if (m.bytes) m.bytes = off; fs.writeFileSync(tb, Buffer.concat([bin, ...them])); fs.writeFileSync(new URL(f, W), JSON.stringify(m)); console.log(f, ra.join(', '));
}
