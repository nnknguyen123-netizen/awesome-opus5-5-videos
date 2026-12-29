// Âm thanh: nhạc nền, tiếng thời tiết, tiếng đánh nhau, tiếng quái, tiếng chiêu.
// Tiếng nằm trong ba dải am-danh, am-quai, am-chieu (chỗ bắt đầu ghi ở amds.js), làm bằng dung/amthanh. Thiếu tệp hoặc chưa tải xong thì dùng tiếng tự tổng hợp
import { DAI } from './amds.js';
const KEY = 'td-am-v1', kep = (x, a, b) => Math.min(b, Math.max(a, x)), chon = L => L[Math.random() * L.length | 0];
const M = { on: true, nhac: .7, tieng: .9, troi: .6 }; try { const x = JSON.parse(localStorage.getItem(KEY)); if (x) { M.on = x.on !== false; for (const k of ['nhac', 'tieng', 'troi']) if (x[k] >= 0 && x[k] <= 1) M[k] = +x[k]; } } catch { }
let C = null, out, ra2, nz, on = M.on, tam = false, kenh = {}, lnhac, giam, dang = 0, an = false; const kho = {}, tai = {}, lan = {}, VIT = {}; for (const f in DAI) for (const k in DAI[f]) VIT[k] = f;
const NEN = { ban: 73.8462, tran: 60.9524, gap: 51.8919, trum: 61.5385, dau: 115.2 }, DU = .15, TROIL = 16; // độ dài vòng lặp, hai đầu tệp có phần dư nên mối nối không nghe thấy
const luu = () => { try { localStorage.setItem(KEY, JSON.stringify(M)); } catch { } };
const doi = (p, v, T = .4) => { if (!C) return; const t = C.currentTime; p.cancelScheduledValues(t); p.setTargetAtTime(v, t, T / 3); };
const muc = () => { if (!C) return; doi(out.gain, on && !tam ? 1.1 : 0, .06); doi(kenh.nhac.gain, M.nhac ** 1.6 * .85, .1); doi(kenh.tieng.gain, M.tieng ** 1.6, .1); doi(kenh.troi.gain, M.troi ** 1.6 * .9, .1); };
// tải và giải mã, mỗi tệp một lần, lỗi thì lần sau thử lại
const nap = f => kho[f] ? Promise.resolve(kho[f]) : tai[f] ??= (async () => { for (let i = 0; i < 80 && Snd.nhuong?.(); i++) await new Promise(r => setTimeout(r, 250)); const r = await fetch(f + '.mp3'); if (!r.ok) throw Error(f); const b = await C.decodeAudioData(await r.arrayBuffer()); if (DAI[f.slice(3)]) { const d = b.getChannelData(0), n = Math.min(d.length, b.sampleRate * .3 | 0); let k = 0; while (k < n && Math.abs(d[k]) < .25) k++; b.lech = k < n ? k / b.sampleRate - .1 : 0; } return kho[f] = b; })().catch(e => { delete tai[f]; throw e; });
// ---------- phát một tiếng trong dải ----------
// g to nhỏ, r cao độ, x vị trí ngang trên bản đồ, d trễ bao nhiêu giây, gap khoảng cách tối thiểu giữa hai lần, uu tiếng quan trọng thì không bao giờ bị bỏ
const dem = {}; function phat(k, { g = 1, r = 1, le = .05, x = 0, d = 0, gap = .05, uu = 0, nhom = k } = {}) {
  dem[k] = (dem[k] || 0) + 1; if (!C || !on || tam || an || C.state !== 'running') return false; const f = VIT[k], b = kho['am-' + f]; if (!b) return false; const t = C.currentTime + d;
  if (t - (lan[nhom] ?? -9) < gap) return true; if (!uu && dang > 22) return true; lan[nhom] = t; const [a, n] = DAI[f][k], s = C.createBufferSource(), v = C.createGain(); s.buffer = b; s.playbackRate.value = r * (1 + (Math.random() * 2 - 1) * le); v.gain.value = g * (uu ? 1 : .9 + Math.random() * .2); s.connect(v);
  if (x && C.createStereoPanner) { const p = C.createStereoPanner(); p.pan.value = kep(x / 16, -.7, .7); v.connect(p); p.connect(kenh.tieng); } else v.connect(kenh.tieng); dang++; s.onended = () => { dang--; v.disconnect(); }; s.start(t, Math.max(0, a + b.lech), n); return true;
}
const nhuong = (v, T) => { if (!C || !on) return; const t = C.currentTime, p = giam.gain; p.cancelScheduledValues(t); p.setTargetAtTime(v, t, .05); p.setTargetAtTime(1, t + T, .5); }; // nhạc nhỏ lại cho tiếng lớn nổi lên
// ---------- vòng lặp: nhạc và thời tiết ----------
const vong = { nhac: null, nen: null, troi: null };
function lap(cho, ten, T, g, vao, r = 1) { // đổi vòng đang phát ở một chỗ, chồng mờ sang vòng mới
  const cu = vong[cho]; if (cu?.ten === ten) { if (cu.v && Math.abs(cu.g - g) > .01) { cu.g = g; doi(cu.v.gain, g, 1.2); } return; }
  if (cu?.v) { doi(cu.v.gain, 0, vao); cu.s.stop(C.currentTime + vao * 2.2); } const moi = vong[cho] = { ten, g }; if (!ten) return;
  nap(ten).then(b => { if (vong[cho] !== moi) return; const s = C.createBufferSource(), v = C.createGain(); s.buffer = b; s.loop = true; s.loopStart = DU; s.loopEnd = DU + T; s.playbackRate.value = r; v.gain.value = 0; s.connect(v); v.connect(cho === 'nhac' ? lnhac : kenh.troi); s.start(0, DU + (cho === 'nhac' ? 0 : Math.random() * T)); moi.s = s; moi.v = v; doi(v.gain, moi.g, vao); if (cho === 'nhac') for (const k in NEN) if ('nhac-' + k !== ten && k !== 'trum') { delete kho['nhac-' + k]; delete tai['nhac-' + k]; } }, () => { if (vong[cho] === moi) setTimeout(() => { if (vong[cho] === moi) vong[cho] = null; }, 5000); });
}
// tình hình game báo bốn lần mỗi giây: v vùng đất, troi thời tiết, bao bão tuyết, danh đang có quái, trum đang có trùm, nghi tạm dừng, tran đang trong trận, xong 1 thắng, -1 thua
let cuoi = 0, xongCu = 0, setT = 0, hetT = 0;
function tinh(s) {
  if (!C || !on || C.state !== 'running') return; const t = C.currentTime; if (t - cuoi < .24) return; cuoi = t;
  if (s.xong) { if (!xongCu) { xongCu = 1; for (const k in vong) lap(k, null, 0, 0, .5); nap(s.xong > 0 ? 'nhac-thang' : 'nhac-thua').then(b => { if (!xongCu) return; const q = C.createBufferSource(); q.buffer = b; q.connect(kenh.nhac); q.start(); }, () => { }); hetT = t + (s.xong > 0 ? 4.6 : 6.2); } if (t < hetT) return; }
  else xongCu = 0;
  const k = !s.tran || s.xong ? 'ban' : s.trum ? 'trum' : s.v > 1 ? 'gap' : 'tran', nhe = s.tran && !s.xong && !s.danh && !s.trum;
  lap('nhac', 'nhac-' + k, NEN[k], s.nghi ? .35 : nhe ? .62 : 1, k === 'trum' ? .5 : 1.4); doi(lnhac.frequency, s.nghi ? 500 : nhe ? 1500 : 16000, 1.2);
  const co = s.tran && !s.xong && !s.nghi; lap('nen', co ? 'am-t-' + ['rung', 'den', 'tuyet', 'lua'][s.v] : null, TROIL, s.bao ? 1.8 : s.troi ? .45 : .7, 2);
  const w = co && { mua: 'mua', suong: 'suong', trang: 'dem', nang: 'den' }[s.troi]; lap('troi', co && s.bao ? 'am-t-gio' : w ? 'am-t-' + w : null, TROIL, co && s.bao ? 1.4 : .75, 2, s.troi === 'nang' && !s.bao ? 1.4 : 1);
  if (w && s.troi === 'mua' && t > setT) { if (t - setT < 20) phat('chimloi', { g: .3 + Math.random() * .25, r: .75, le: .15, x: Math.random() * 20 - 10 || 1, uu: 1 }); setT = t + 6 + Math.random() * 9; }
}
// trang Đấu Trường: ở sảnh nghe nhạc bản đồ, từ lúc cấm chọn tới hết trận nghe bản sử thi riêng. dau: đang cấm chọn hoặc đánh, nghi: đang tải hoặc mở bảng, xong: 1 thắng, -1 thua
function tinhDau(s) {
  if (!C || !on || C.state !== 'running') return; const t = C.currentTime; if (t - cuoi < .24) return; cuoi = t;
  if (s.xong) { if (!xongCu) { xongCu = 1; for (const k in vong) lap(k, null, 0, 0, .5); nap(s.xong > 0 ? 'nhac-thang' : 'nhac-thua').then(b => { if (!xongCu) return; const q = C.createBufferSource(); q.buffer = b; q.connect(kenh.nhac); q.start(); }, () => { }); hetT = t + (s.xong > 0 ? 5 : 6.4); } if (t < hetT) return; } else xongCu = 0;
  const d = s.dau && !s.xong; lap('nhac', d ? 'nhac-dau' : 'nhac-ban', d ? NEN.dau : NEN.ban, d ? 1 : .55, d ? .5 : 1.4); doi(lnhac.frequency, d && s.nghi ? 1400 : 16000, 1);
}
// khán giả reo: k to nhỏ, T kéo dài mấy giây
function reo(k = .5, T = 2.2) { k *= .4; if (!C || !on || tam || an || C.state !== 'running') return; const t = C.currentTime; if (t - (lan.reo ?? -9) < .5) return; lan.reo = t; nap('am-t-reo').then(b => { const s = C.createBufferSource(), v = C.createGain(), q = C.currentTime; s.buffer = b; s.playbackRate.value = .94 + Math.random() * .12; v.gain.setValueAtTime(0, q); v.gain.linearRampToValueAtTime(k, q + .22); v.gain.setValueAtTime(k, q + T * .5); v.gain.linearRampToValueAtTime(0, q + T); s.connect(v); v.connect(kenh.tieng); s.start(q, Math.random() * Math.max(0, b.duration - T - .1), T + .1); s.onended = () => v.disconnect(); }, () => { }); }
// ---------- tiếng theo sự kiện trận ----------
const RA = { ignar: 'riu', morwen: 'toi', volkar: 'set', seraphine: 'sang', kaelis: 'gio', yselda: 'bangt', vesna: 'vut', raiden: 'vut', torvald: 'riu', borin: 'sung', freya: 'riu', elara: 'cung', roland: 'vut', gideon: 'no', finn: 'vut', mira: 'vut', tobin: 'no', lyra: 'dan', pyrra: 'luat', zaira: 'set', malrik: 'toi', halvar: 'riu' }, SO = { kiem: 4, giap: 3, thit: 3, da: 3, vut: 3, riu: 2, cung: 2, no: 2, sung: 2, set: 2, bangt: 2, luat: 2, toi: 2, sang: 2, gio: 2, dan: 3, binh: 2, cong: 3 };
const CHAM = { ignar: ['kiem', 'luat'], vesna: ['kiem'], raiden: ['kiem', 'set'], torvald: ['kiem', 'thit'], freya: ['kiem', 'bangt'], roland: ['kiem', 'giap'], finn: ['kiem', 'thit'], gideon: ['no', 'thit'], elara: ['thit'], tobin: ['thit'], mira: ['binh'], yselda: ['bangt'], morwen: ['toi'], volkar: ['set'], borin: ['luat'], seraphine: ['sang'], kaelis: ['gio'], lyra: ['sang'], pyrra: ['luat'], zaira: ['set'], malrik: ['toi'], halvar: ['kiem', 'bangt'] }, THEP = { ignar: 1, vesna: 1, raiden: 1, torvald: 1, freya: 1, roland: 1, finn: 1, elara: 1, tobin: 1, gideon: 1, halvar: 1 };
const GIONG = { orc: 1, soi: 1.45, khien: .9, phap: 1.12, tach: .82, an: 1.2, tuong: .74, chua: .6, moc: .5, tuky: .7, quy: .55 }, so = k => k + (Math.random() * SO[k] | 0);
const HAI = { crack: 'ignar-2', vonglinh: 'morwen-2', strike: 'volkar-2', bless: 'seraphine-2', lui: 'kaelis-2', freeze: 'yselda-2', thaw: 'yselda-3', stab: 'vesna-2', loisap: 'raiden-3', luot: 'raiden-2', slam: 'torvald-3', boom: 'borin-2', boomcon: 'borin-3', can: 'freya-2', hu: 'freya-3', thantien: 'elara-3', wall: 'roland-2', gam: 'roland-3', dungthap: 'gideon-2', pierce: 'finn-2', nodoc: 'mira-2', snap: 'tobin-2', ca: 'lyra-2', phuong: 'pyrra-2', hoisinh: 'pyrra-3', cuop: 'zaira-2', trang: 'malrik-2', trangroi: 'malrik-3', khieu: 'halvar-2' };
const MOT = { deploy: ['goituong'], up: ['cap', .8], som: ['xu'], duyen: ['duyen'], leap: ['nhay', .8], land: ['dap'], chan: ['khien', .8], burned: ['choang'], phachieu: ['pha'], tuluc: ['tuluc'], gamthet: ['dapdat'], lo: ['an-lo', .7], vong: ['phepn'], phun: ['nham'], hut: ['phap-h'], goi: ['tuky-r', .7], dien: ['ho'], cuong: ['ho', .8], lao: ['phunlua', .7], cotlong: ['phunlua', .8], thapban: ['no0', .7], thaptan: ['binh0', .5], xacno: ['borin-3', .7], tuva: ['phepn', .7], nham: ['tuluc', .4], clear: ['cap', .6], huthon: ['phepn', .6] };
function nghe(e, { G, foe, vt, after }) { // vt(tướng) trả về vị trí ngang, after(giây trong trận, việc)
  if (!C || !on || tam) return; const f = e.id != null && typeof e.id === 'number' ? foe(e.id) : null, x = f ? f.x : e.x ?? (e.h ? vt(e.h) : 0), K = f?.k;
  switch (e.e) {
    case 'wave': phat('tuva', { g: .9, uu: 1, le: 0 }); return nhuong(.55, 1.4);
    case 'skill': { const h = G.heroes.find(o => o.id === e.h); phat(e.h, { uu: 1, le: .02, x }); if (h?.star >= 5) phat('tt', { g: .6, uu: 1, le: 0 }); nhuong(.6, 1.5); if (e.h === 'mira') after((h?.K?.at ?? .62) + (h?.K?.fly ?? .8), () => phat('mira-2', { uu: 1, x: f ? f.x : x })); return; }
    case 'shot': return phat(so(RA[e.h]), { g: e.h === 'borin' ? .6 : .5, x, gap: .06, nhom: 'ra-' + RA[e.h] });
    case 'hurt': {
      if (!f) return; if (e.src === 'skill') { if (e.h === 'torvald') phat('torvald-2', { x, gap: .22 }); else if (e.h === 'elara') phat('elara-2', { x, gap: .19 }); }
      else if (e.src === 'hit') { const b = K === 'golem' || K === 'moc' || K === 'tach' ? 'da' : THEP[e.h] && (K === 'khien' || K === 'tuky' || K === 'quy') ? 'giap' : chon(CHAM[e.h] || ['thit']); phat(so(b), { g: THEP[e.h] ? .62 : .42, x, gap: .07, nhom: 'cham-' + b }); if (THEP[e.h] && b === 'kiem') phat(so('thit'), { g: .35, x, gap: .1, nhom: 'cham-thit' }); }
      if (f.hp > 0 && GIONG[K] && e.src !== 'dot' && e.src !== 'dich' && Math.random() < (e.src === 'skill' ? .5 : .22)) phat('orc-d' + (Math.random() * 2 | 0), { g: .55, r: GIONG[K], le: .1, x, gap: .4, nhom: 'keu' }); return;
    }
    case 'spawn': { const B = e.k in TR; phat(e.k + '-r', { g: B ? 1 : e.k === 'orc' ? .55 : .7, le: B ? .02 : .1, x, uu: B, gap: B ? .1 : 2.6 }); if (B) nhuong(.3, 2.6); return; }
    case 'die': { const B = e.k in TR; phat(e.k === 'orc' && Math.random() < .5 ? 'orc-c2' : e.k + '-c', { g: B ? 1 : .65, le: B ? .02 : .1, x, uu: B, gap: .12 }); if (B) nhuong(.3, 3); else phat('xu', { g: .3, gap: .3, le: .08 }); return; }
    case 'heal': return phat('phap-h', { g: .6, x, gap: 1.2 });
    case 'gate': return phat(so('cong'), { g: .8, x: 11, gap: .12, nhom: 'cong' });
    case 'loilong': return after(.4, () => { phat('volkar-3', { uu: 1, x }); nhuong(.5, 1.6); });
    case 'rfire': { const B = K === 'rong' || K === 'bang', T = e.T; phat('ho', { x, r: B ? .75 : .85, g: .8 }); return after(T, () => foe(e.id)?.hp > 0 && (phat(K === 'rong' ? 'phunlua' : K === 'bang' ? 'phunbang' : 'dapdat', { uu: 1, x }), K === 'quy' && phat('nham', { g: .7, x }), nhuong(.5, 1.5))); }
    case 'win': return; case 'lose': return phat('congvo', { uu: 1, le: 0 });
  }
  if (e.e === 'tan' && e.no) phat('borin-3', { g: .5, x });
  const h2 = e.e === 'khieutan' ? e.vo && 'halvar-3' : HAI[e.e]; if (h2) { phat(h2, { uu: 1, x, gap: e.e === 'boomcon' ? .05 : .08, g: e.e === 'nodoc' ? .6 : e.e === 'can' ? .8 : 1, le: .05 }); if (/boom$|crack|loisap|thaw|slam/.test(e.e)) nhuong(.6, .9); if (e.e === 'boom') nhuong(.4, 1.4); return; }
  const m = MOT[e.e]; if (m) phat(m[0], { g: m[1] ?? 1, uu: 1, x, gap: .12 });
}
const TR = { chua: 1, golem: 1, moc: 1, tuky: 1, quy: 1, bang: 1, rong: 1 };
export const Snd = {
  nhuong: null, // hàm báo hình đang tải, tiếng chờ cho hình tải trước
  M, phat, nghe, tinh, tinhDau, reo, get dang() { return { C, kho: Object.keys(kho), vong, soTieng: dang, dem, thieu: Object.keys(dem).filter(k => !VIT[k]), out: ra2 }; },
  start() {
    if (C) { if (C.state !== 'running' && !an) C.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; try { C = new A({ sampleRate: 32000 }); } catch { C = new A(); }
    out = C.createGain(); out.gain.value = 0; const k = C.createDynamicsCompressor(); k.threshold.value = -12; k.ratio.value = 6; k.attack.value = .003; k.release.value = .18; out.connect(k); const h = C.createGain(), w = C.createWaveShaper(), W = new Float32Array(2049); h.gain.value = .62; for (let i = 0; i < 2049; i++) { const v = (i / 1024 - 1), a = Math.abs(v); W[i] = Math.sign(v) * (a < .6 ? a : .6 + .35 * Math.tanh((a - .6) / .35)); } w.curve = W; k.connect(h); h.connect(w); w.connect(C.destination); ra2 = w; // nén rồi uốn đỉnh để nhiều tiếng dồn lại không vỡ
    for (const n of ['nhac', 'tieng', 'troi']) (kenh[n] = C.createGain()).connect(n === 'nhac' ? (giam = C.createGain()) : out); giam.connect(out); lnhac = C.createBiquadFilter(); lnhac.type = 'lowpass'; lnhac.frequency.value = 16000; lnhac.connect(kenh.nhac); muc();
    nz = C.createBuffer(1, C.sampleRate * 2, C.sampleRate); const d = nz.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; if (C.state !== 'running') C.resume(); if (on) this.tai();
  },
  tai() { (async () => { for (const f of ['am-danh', 'am-chieu', 'am-quai']) await nap(f).catch(() => { }); })(); }, // tải nối đuôi cho nhẹ mạng
  mute(m) { on = M.on = !m; luu(); muc(); if (on && C) this.tai(); }, get on() { return on; }, nin(m) { tam = m; muc(); }, // nin: tắt tạm khi máy đánh bù, không ghi nhớ
  chinh(k, v) { M[k] = kep(v, 0, 1); luu(); muc(); }, ngu(m) { an = m; if (C) m ? C.suspend() : C.resume(); },
  noise(T, f0, f1, v, q = 1, type = 'bandpass', d = 0) { if (!C || !on || tam) return; const t = C.currentTime + d, s = C.createBufferSource(), f = C.createBiquadFilter(), g = C.createGain(); s.buffer = nz; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + T); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v * .55, t + T * .12); g.gain.exponentialRampToValueAtTime(.0008, t + T); s.connect(f); f.connect(g); g.connect(kenh.tieng); s.start(t, Math.random()); s.stop(t + T); },
  tone(T, f0, f1, v, type = 'sine', d = 0) { if (!C || !on || tam) return; const t = C.currentTime + d, o = C.createOscillator(), g = C.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + T); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v * .55, t + .012); g.gain.exponentialRampToValueAtTime(.0008, t + T); o.connect(g); g.connect(kenh.tieng); o.start(t); o.stop(t + T); },
  roar() { phat('rong-r', { uu: 1 }) || (this.tone(1.9, 128, 57, .5, 'sawtooth'), this.noise(1.9, 700, 240, .6, .5)); }, up() { phat('cap', { uu: 1, g: .8 }) || [523, 659, 784, 1046].forEach((f, i) => this.tone(.35, f, f, .22, 'triangle', i * .07)); }, skill() { phat('phepn', { uu: 1 }) || this.tone(1.1, 90, 30, 1); }, nut() { phat('nut', { g: .8, uu: 1 }); }, win() { phat('duyen', { uu: 1 }) || [392, 523, 659, 784, 1046].forEach((f, i) => this.tone(.7, f, f, .25, 'triangle', i * .13)); }
};
