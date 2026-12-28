// Tự đánh. Bật bằng nút hoặc phím T thì máy đặt tướng, nâng cấp, né trùm, tung chiêu, gọi đợt, chọn phép thay bạn.
// Không bật mà bỏ tay lâu giữa trận thì máy tạm giữ trận, chạm một cái là trả lại. Rời trang khi đang bật thì lúc quay lại tính bù phần đã vắng.
import { make } from './nguoimay.js';
const KEY = 'td-tu-danh-v1', BO = 25, NHIP = .55, BU = 300, HAN = 9000;
export const taoTuDanh = ({ L, tran, doi, phep, hiem }) => {
  let bat = false, tam = false, vang = 0, bot = null, cua = null, hen = 0, xem = 0, khoa = null; try { bat = localStorage.getItem(KEY) === '1'; } catch { }
  const danh = () => bat || tam;
  // giữ màn hình sáng khi máy đang đánh, trình duyệt không cho thì thôi
  const sang = async () => { try { if (danh() && !khoa && !document.hidden) { khoa = await navigator.wakeLock.request('screen'); khoa.onrelease = () => khoa = null; } else if (!danh() && khoa) { await khoa.release(); khoa = null; } } catch { khoa = null; } };
  const dat = (b, t = false) => { bat = b; tam = t; vang = 0; try { localStorage.setItem(KEY, bat ? '1' : '0'); } catch { } sang(); doi(bat, tam); };
  const o = {
    get bat() { return bat; }, get tam() { return tam; }, get danh() { return danh(); }, nut() { dat(!bat); return bat; }, sang,
    // người chơi vừa chạm vào trận
    cham() { vang = 0; if (tam) { dat(false); return true; } return false; },
    // mỗi khung hình một lần, dt là giây thật
    nhip(dt) { const G = tran(); if (!G || G.over) { vang = 0; if (tam) dat(false); return; } if (!danh() && (G.wave > 0 || G.phep) && (vang += dt) > BO) dat(false, true); if (danh() && G.chon) { if ((xem += dt) > 2.6) { xem = 0; phep(o.chon(G)); } } else xem = 0; },
    // mỗi bước luật một lần
    buoc() { const G = tran(); if (!danh() || !G || G.over || G.chon || G.doi) return; if (cua !== G) { cua = G; bot = make(L); hen = 0; } if (G.t < hen) return; hen = G.t + NHIP; bot(G); },
    chon(G) { return [...G.chon].sort((a, b) => o.diem(G, b) - o.diem(G, a))[0]; }, diem: (G, k) => (hiem(k) ? 2 : 0) + (G.phep[k] ? 1 : 0),
    // chạy bù số giây đã vắng, cứ mỗi nhịp vẽ lại báo tiến độ một lần
    async bu(giay, buoc, bao) { const G = tran(), het = Math.min(BU, giay), T0 = performance.now(); let n = 0; const all = Math.round(het * 30); while (n < all && G === tran() && !G.over && !G.doi && performance.now() - T0 < HAN) { const m = performance.now(); while (n < all && performance.now() - m < 28 && !G.over && !G.doi) { if (G.chon) phep(o.chon(G)); buoc(1 / 30); n++; } bao(n / all); await new Promise(r => setTimeout(r)); } return n / 30; }
  };
  return o;
};
