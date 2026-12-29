// Mở tệp mô hình đã nén bằng dung/nen.mjs. Tệp nén mở đầu bằng NEN1, mở ra đúng bố cục cũ nên chỗ đọc không phải đổi gì. Tệp thường thì trả lại nguyên
// Cách nén: mỗi cột số chỉ ghi phần lệch so với đỉnh trước, tách riêng byte thấp byte cao rồi mới nén, nhỏ hơn nhiều so với nén thẳng
export const DAU = 0x314e454e, BO = { f: [Float32Array, 2], h: [Uint16Array, 2], b: [Uint8Array, 1], i: [Uint32Array, 3], r: [Uint8Array, 1] }; // kiểu số, số byte ghi mỗi số
export async function mo(B) { if (B.byteLength < 12) return B; const [d, nd, tong] = new Uint32Array(B, 0, 3); if (d !== DAU) return B; const J = JSON.parse(new TextDecoder().decode(new Uint8Array(B, 12, nd)));
  const S = new Uint8Array(await new Response(new Blob([new Uint8Array(B, 12 + nd)]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()), ra = new ArrayBuffer(tong); let p = 0;
  for (const [k, o, n, c, s, ...lo] of J) { const [K, w] = BO[k], A = new K(ra, o, n), h = n / c; if (k === 'r') { A.set(S.subarray(p, p + n)); p += n; continue; }
    for (let j = 0; j < c; j++) { let v = 0; const p1 = p + h, p2 = p1 + h; if (k === 'b') for (let i = 0, q = j; i < h; i++, q += c) { const z = S[p + i]; v += (z >> 1) ^ -(z & 1); A[q] = v; } else if (w === 2) for (let i = 0, q = j; i < h; i++, q += c) { const z = S[p + i] | S[p1 + i] << 8; v = v + ((z >> 1) ^ -(z & 1)) & 65535; A[q] = k === 'f' ? v * s + lo[j] : v; } else for (let i = 0, q = j; i < h; i++, q += c) { const z = S[p + i] | S[p1 + i] << 8 | S[p2 + i] << 16; v += (z >> 1) ^ -(z & 1); A[q] = v; } p += h * w; } }
  return ra; }
export const taiMo = async u => { const r = await fetch(u); if (!r.ok) throw Error(u); return mo(await r.arrayBuffer()); };
