// Mã sao lưu: GT1, sáu chữ kiểm tra, rồi tiến trình đã nén. Toàn chữ, số, gạch nối nên gửi qua tin nhắn không bị hỏng
const DAU = 'GT1', kiem = b => { let h = 0x811c9dc5; for (const x of b) h = Math.imul(h ^ x, 16777619) >>> 0; return h.toString(36).padStart(7, '0').slice(-6); };
const chay = async (b, S) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(S)).arrayBuffer());
export async function taoMa(x) { const b = await chay(new TextEncoder().encode(JSON.stringify({ ...x, luc: Date.now() })), new CompressionStream('deflate-raw')); let s = ''; for (const c of b) s += String.fromCharCode(c); return DAU + kiem(b) + btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
// đọc mã, chấp nhận mã dính thêm chữ hoặc bị xuống dòng. Sai thì báo lỗi bằng câu người chơi hiểu được
export async function docMa(t) { t = String(t || '').trim(); if (!t) throw Error('Chưa có mã'); if (!t.includes(DAU)) throw Error('Đây không phải mã sao lưu. Mã đúng bắt đầu bằng GT1');
  for (const s of [t, t.replace(/\s+/g, '')]) { const m = s.match(/GT1([\da-z]{6})([\w-]+)/); if (!m) continue; try { const b = Uint8Array.from(atob(m[2].replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)); if (kiem(b) !== m[1]) continue; const x = JSON.parse(new TextDecoder().decode(await chay(b, new DecompressionStream('deflate-raw')))); if (x && x.st && typeof x.st.own === 'object') return x; } catch { } }
  throw Error('Mã bị thiếu hoặc bị sửa. Hãy sao chép lại cả đoạn mã rồi dán lại'); }
