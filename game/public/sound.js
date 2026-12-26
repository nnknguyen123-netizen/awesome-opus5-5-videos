// Tiếng vũ khí, chiêu, giọng người và quái dựng sẵn trong snd/fx.mp3 (tools/sounds.py). Tiếng nhỏ lẻ và nhạc nền tổng hợp ngay trong trình duyệt.
// Có tiếng vang hang động, trái phải và xa gần theo vị trí, nhạc nền đổi theo lúc nghỉ, lúc đánh và lúc gặp trùm.
let ac = null, out, sfx, mus, verb, noise, live = 0, muted = false, tune = true, ear = [0, 0, 700], last = {}
const rnd = (a, b) => a + Math.random() * (b - a)
export const on = () => ac && ac.state === 'running' && !muted
export function wake() {
  try {
    if (ac) return void ac.resume()
    ac = new AudioContext(); const n = ac.sampleRate; noise = ac.createBuffer(1, n * 2, n); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    out = ac.createDynamicsCompressor(); out.threshold.value = -16; out.ratio.value = 5; out.attack.value = 0.004; out.release.value = 0.18; const vol = ac.createGain(), lim = ac.createWaveShaper(), Q = new Float32Array(2049); vol.gain.value = 0.62
    for (let i = 0; i < 2049; i++) { const v = i / 1024 - 1, a = Math.abs(v); Q[i] = Math.sign(v) * (a < 0.6 ? a : 0.6 + 0.35 * Math.tanh((a - 0.6) / 0.35)) } // chặn đỉnh êm, lúc đông không rè
    lim.curve = Q; out.connect(vol).connect(lim).connect(ac.destination)
    sfx = ac.createGain(); sfx.connect(out); mus = ac.createGain(); mus.gain.value = tune ? 0.56 : 0; mus.connect(out)
    const imp = ac.createBuffer(2, n * 1.7, n); for (let c = 0; c < 2; c++) { const q = imp.getChannelData(c); let lp = 0; for (let i = 0; i < q.length; i++) { const t = i / q.length; lp += (Math.random() * 2 - 1 - lp) * (0.5 - t * 0.42); q[i] = lp * (1 - t) ** 3.2 } }
    verb = ac.createConvolver(); verb.buffer = imp; const wet = ac.createGain(); wet.gain.value = 0.55; verb.connect(wet).connect(out); mus.connect(verb); hush(); bed(); load(); setInterval(beat, 120)
  } catch { ac = null }
}
const hush = () => { if (sfx) { sfx.gain.value = muted ? 0 : 1; mus.gain.value = muted || !tune ? 0 : 0.56; if (loops) loops.gain.value = muted ? 0 : 1 } }
export const mute = v => { muted = v; hush() }
export const music = v => { tune = v; hush() }
export const listen = (x, y, r) => { ear = [x, y, r] }

// ---------- Hai lớp cơ bản: tiếng ồn lọc và dao động ----------
function env(g, t, v, a, d) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d) }
const done = s => { live++; s.onended = () => { live--; s.disconnect() } }
function N(o, t, d, f0, f1, v, type = 'lowpass', q = 0.8, a = 0.002) { const s = ac.createBufferSource(), l = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; l.type = type; l.Q.value = q; l.frequency.setValueAtTime(f0, t); l.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + a + d); env(g, t, v, a, d); s.connect(l).connect(g).connect(o); s.start(t, Math.random() * 1.5); s.stop(t + a + d + 0.02); done(s) }
function O(o, t, d, f0, f1, v, type = 'sine', a = 0.002, det = 0) { const s = ac.createOscillator(), g = ac.createGain(); s.type = type; s.detune.value = det; s.frequency.setValueAtTime(Math.max(20, f0), t); s.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + a + d); env(g, t, v, a, d); s.connect(g).connect(o); s.start(t); s.stop(t + a + d + 0.02); done(s) }
let crush = null
function growl(o, t, d, f0, f1, v, rate = 28) { // tiếng gầm: sóng cưa rung nhanh qua bộ lọc cổ họng và méo tiếng
  crush ??= Float32Array.from({ length: 257 }, (_, i) => Math.tanh((i / 128 - 1) * 4)); const s = ac.createOscillator(), s2 = ac.createOscillator(), m = ac.createOscillator(), mg = ac.createGain(), sh = ac.createWaveShaper(), b = ac.createBiquadFilter(), g = ac.createGain()
  s.type = s2.type = 'sawtooth'; for (const [q, k] of [[s, 1], [s2, 1.51]]) { q.frequency.setValueAtTime(f0 * k, t); q.frequency.linearRampToValueAtTime(f0 * k * 1.25, t + d * 0.25); q.frequency.exponentialRampToValueAtTime(f1 * k, t + d) } m.type = 'square'; m.frequency.value = rate; mg.gain.value = f0 * 0.4; m.connect(mg); mg.connect(s.frequency)
  sh.curve = crush; b.type = 'bandpass'; b.Q.value = 1.1; b.frequency.setValueAtTime(f0 * 5, t); b.frequency.linearRampToValueAtTime(f0 * 9, t + d * 0.3); b.frequency.exponentialRampToValueAtTime(f0 * 3, t + d); env(g, t, v, d * 0.16, d * 0.84); s.connect(sh); s2.connect(sh); sh.connect(b).connect(g).connect(o); N(o, t, d * 0.9, f0 * 14, f0 * 5, v * 0.35, 'bandpass', 1, d * 0.1); for (const q of [s, s2, m]) { q.start(t); q.stop(t + d + 0.03) } done(s)
}
const chord = (o, t, fs, d, v, type = 'triangle', gap = 0.06) => fs.forEach((f, i) => { O(o, t + i * gap, d, f, f, v, type, 0.006); O(o, t + i * gap, d * 0.6, f * 2.01, f * 2, v * 0.3, 'sine', 0.004) })

// ---------- Bảng tiếng. o: đầu ra, t: thời điểm, r: lệch cao độ cho đỡ lặp ----------
const T = {
  blade: (o, t, r) => { N(o, t, 0.13, 1500 * r, 5200 * r, 0.16, 'bandpass', 1.4, 0.03); O(o, t + 0.02, 0.12, 2900 * r, 2300 * r, 0.018, 'triangle') },
  heavy: (o, t, r) => { N(o, t, 0.26, 420 * r, 1700 * r, 0.34, 'bandpass', 1.1, 0.07); O(o, t + 0.03, 0.2, 130 * r, 70, 0.12) },
  thrust: (o, t, r) => { N(o, t, 0.1, 2600 * r, 900, 0.17, 'bandpass', 2, 0.015); O(o, t, 0.08, 500 * r, 240, 0.05, 'triangle') },
  bow: (o, t, r) => { O(o, t, 0.09, 260 * r, 120, 0.2, 'triangle'); O(o, t, 0.05, 880 * r, 420, 0.06, 'square'); N(o, t + 0.01, 0.14, 3200, 1400, 0.09, 'bandpass', 2) },
  xbow: (o, t, r) => { N(o, t, 0.035, 2600 * r, 900, 0.2, 'bandpass', 1.5); O(o, t, 0.05, 340 * r, 150, 0.12, 'square') },
  gun: (o, t, r) => { N(o, t, 0.07, 6000, 1200, 0.6, 'lowpass'); N(o, t, 0.4, 900 * r, 90, 0.5, 'lowpass'); O(o, t, 0.22, 170 * r, 38, 0.5); N(o, t + 0.42, 0.03, 2600, 1800, 0.05, 'bandpass', 4); N(o, t + 0.55, 0.03, 3400, 2200, 0.05, 'bandpass', 4) },
  flame: (o, t, r) => { N(o, t, 0.24, 700 * r, 320, 0.13, 'bandpass', 0.7, 0.05); N(o, t, 0.12, 2400, 1200, 0.03, 'highpass') },
  zap: (o, t, r) => { for (let i = 0; i < 4; i++) N(o, t + i * 0.028, 0.03, rnd(2500, 6500), 1800, 0.18, 'bandpass', 3); O(o, t, 0.14, 1900 * r, 140, 0.07, 'sawtooth') },
  holy: (o, t, r) => { O(o, t, 0.22, 880 * r, 1180 * r, 0.09, 'sine', 0.01); O(o, t, 0.16, 1320 * r, 1760 * r, 0.035, 'triangle', 0.01) },
  dark: (o, t, r) => { O(o, t, 0.3, 230 * r, 92, 0.13, 'sawtooth', 0.02); N(o, t, 0.3, 500, 1500, 0.08, 'bandpass', 3, 0.05) },
  star: (o, t, r) => { for (let i = 0; i < 3; i++) N(o, t + i * 0.04, 0.035, 5200 * r, 3300, 0.08, 'bandpass', 4) },
  flesh: (o, t, r) => { O(o, t, 0.09, 165 * r, 52, 0.36); N(o, t, 0.06, 1500 * r, 300, 0.24, 'lowpass'); N(o, t + 0.018, 0.1, 900 * r, 350, 0.1, 'bandpass', 2.5) },
  bone: (o, t, r) => { N(o, t, 0.03, 3300 * r, 1200, 0.22, 'bandpass', 2); O(o, t, 0.07, 420 * r, 110, 0.18, 'triangle'); N(o, t + 0.04, 0.04, 2100 * r, 900, 0.1, 'bandpass', 3) },
  metal: (o, t, r) => { for (const [f, v] of [[1, 0.07], [1.47, 0.05], [2.09, 0.04], [2.76, 0.02]]) O(o, t, 0.2, 1150 * r * f, 1120 * r * f, v, 'triangle'); N(o, t, 0.03, 6000, 2500, 0.14, 'highpass') },
  crit: (o, t, r) => { O(o, t, 0.16, 120 * r, 40, 0.5); N(o, t, 0.05, 5200, 900, 0.4, 'lowpass'); O(o, t, 0.24, 1500 * r, 1480 * r, 0.05, 'triangle') },
  die: (o, t, r) => { growl(o, t, 0.36, 150 * r, 58, 0.17, 36); N(o, t + 0.05, 0.22, 800, 180, 0.2, 'lowpass') },
  yelp: (o, t, r) => { O(o, t, 0.2, 620 * r, 210, 0.1, 'sawtooth', 0.01); growl(o, t, 0.22, 260 * r, 120, 0.1, 50) },
  groan: (o, t, r) => growl(o, t, 0.8, 88 * r, 62, 0.085, 21), snarl: (o, t, r) => growl(o, t, 0.4, 165 * r, 110, 0.09, 44),
  roar: (o, t, r) => { growl(o, t, 1.7, 62 * r, 34, 0.6, 24); growl(o, t + 0.05, 1.5, 95 * r, 48, 0.3, 31); O(o, t, 1.4, 52, 28, 0.4, 'sine', 0.12) },
  boom: (o, t, r) => { O(o, t, 0.6, 115 * r, 26, 0.75); N(o, t, 0.1, 5200, 700, 0.55, 'lowpass'); N(o, t + 0.02, 0.85, 1100 * r, 70, 0.45, 'lowpass'); for (let i = 0; i < 4; i++) N(o, t + 0.18 + i * 0.09, 0.05, rnd(900, 2600), 400, 0.07, 'bandpass', 2) },
  slam: (o, t, r) => { O(o, t, 0.45, 92 * r, 24, 0.8); N(o, t, 0.3, 700, 90, 0.5, 'lowpass'); for (let i = 0; i < 5; i++) N(o, t + 0.05 + i * 0.05, 0.05, rnd(500, 1800), 300, 0.1, 'bandpass', 3) },
  ice: (o, t, r) => { for (let i = 0; i < 6; i++) O(o, t + i * 0.022, 0.22, rnd(1900, 4200) * r, 1700, 0.035, 'triangle'); N(o, t, 0.28, 7000, 2500, 0.13, 'highpass') },
  gas: (o, t, r) => { O(o, t, 0.25, 180 * r, 42, 0.45); N(o, t, 0.4, 900, 260, 0.32, 'bandpass', 1); for (let i = 0; i < 4; i++) O(o, t + 0.05 + i * 0.06, 0.05, rnd(180, 420), 90, 0.1) },
  thunder: (o, t, r) => { N(o, t, 0.05, 8000, 2500, 0.6, 'highpass'); N(o, t + 0.01, 0.12, 3800, 700, 0.5, 'lowpass'); N(o, t + 0.05, 1.1, 480 * r, 60, 0.45, 'lowpass'); O(o, t, 0.4, 90, 30, 0.4) },
  ghost: (o, t, r) => { O(o, t, 0.6, 420 * r, 760 * r, 0.06, 'sine', 0.15); O(o, t + 0.05, 0.6, 431 * r, 640 * r, 0.05, 'triangle', 0.15); N(o, t, 0.6, 700, 1900, 0.1, 'bandpass', 5, 0.2) },
  dash: (o, t, r) => N(o, t, 0.3, 500 * r, 3300, 0.32, 'bandpass', 1.1, 0.05), warp: (o, t, r) => { O(o, t, 0.4, 160 * r, 1400, 0.12, 'sine', 0.05); O(o, t + 0.02, 0.45, 2100, 240 * r, 0.06, 'triangle'); N(o, t, 0.45, 300, 5200, 0.16, 'bandpass', 2, 0.1) },
  shout: (o, t, r) => { growl(o, t, 0.75, 125 * r, 88, 0.42, 18); O(o, t, 0.5, 80, 50, 0.3) }, ward: (o, t, r) => { chord(o, t, [392, 587, 784], 0.7, 0.08, 'sine', 0.03); N(o, t, 0.5, 2000, 6000, 0.06, 'bandpass', 2, 0.1) },
  heal: (o, t) => chord(o, t, [523, 659, 784, 1047], 0.8, 0.075, 'sine', 0.07), forge: (o, t, r) => { for (let i = 0; i < 3; i++) { T.metal(o, t + i * 0.14, r * (1 + i * 0.06)); O(o, t + i * 0.14, 0.07, 240, 90, 0.2) } },
  fuse: (o, t, r) => { N(o, t, 0.5, 3000, 5200, 0.09, 'highpass', 1, 0.05); O(o, t, 0.16, 300 * r, 620, 0.1, 'triangle') }, rain: (o, t) => { for (let i = 0; i < 8; i++) N(o, t + i * 0.05, 0.12, rnd(2200, 4800), 1300, 0.07, 'bandpass', 3) },
  chop: (o, t, r) => { O(o, t, 0.08, 330 * r, 120, 0.34, 'triangle'); N(o, t, 0.05, 2400 * r, 600, 0.3, 'lowpass'); N(o, t + 0.05, 0.12, 1500, 700, 0.06, 'bandpass', 3) }, mine: (o, t, r) => { O(o, t, 0.13, 2100 * r, 1900 * r, 0.1, 'triangle'); O(o, t, 0.1, 3300 * r, 3000 * r, 0.05, 'sine'); N(o, t, 0.05, 3000, 700, 0.26, 'lowpass') },
  coin: (o, t, r) => { O(o, t, 0.1, 1568 * r, 1560 * r, 0.06, 'square'); O(o, t + 0.06, 0.24, 2093 * r, 2090 * r, 0.06, 'square') }, chest: (o, t) => { N(o, t, 0.2, 400, 900, 0.14, 'bandpass', 5, 0.08); chord(o, t + 0.12, [784, 988, 1175, 1568], 0.5, 0.07, 'triangle', 0.05) },
  built: (o, t, r) => { for (const d of [0, 0.1]) { O(o, t + d, 0.09, 190 * r, 85, 0.32, 'triangle'); N(o, t + d, 0.05, 1700, 500, 0.22, 'lowpass') } }, grow: (o, t) => { T.forge(o, t, 1); chord(o, t + 0.3, [392, 494, 587, 784], 0.6, 0.08, 'sawtooth', 0.05) }, crash: (o, t, r) => { N(o, t, 0.4, 1500, 200, 0.45, 'lowpass'); for (let i = 0; i < 6; i++) O(o, t + i * 0.045, 0.06, rnd(160, 420) * r, 90, 0.17, 'triangle') },
  ouch: (o, t, r) => { O(o, t, 0.15, 190 * r, 70, 0.4); growl(o, t, 0.2, 190 * r, 130, 0.16, 12); N(o, t, 0.06, 2400, 500, 0.22, 'lowpass') }, fall: (o, t) => { O(o, t, 0.9, 300, 55, 0.22, 'sawtooth', 0.02); O(o, t + 0.5, 0.4, 75, 30, 0.6) }, warn: (o, t) => { O(o, t, 0.16, 660, 640, 0.07, 'square'); O(o, t + 0.2, 0.16, 660, 640, 0.07, 'square') },
  level: (o, t) => chord(o, t, [523, 659, 784, 1047, 1319], 0.9, 0.1, 'triangle', 0.085), learn: (o, t) => chord(o, t, [659, 988, 1319], 0.45, 0.085, 'triangle', 0.045), click: (o, t) => O(o, t, 0.035, 900, 500, 0.07, 'triangle'), nope: (o, t) => { O(o, t, 0.1, 190, 170, 0.11, 'square'); O(o, t + 0.11, 0.14, 150, 130, 0.11, 'square') },
  feed: (o, t) => { N(o, t, 0.7, 500, 1700, 0.3, 'bandpass', 0.8, 0.15); O(o, t, 0.5, 110, 200, 0.15, 'sine', 0.1) }, pot: (o, t) => { for (let i = 0; i < 4; i++) O(o, t + i * 0.09, 0.07, 340 + i * 60, 560 + i * 80, 0.14, 'sine') }, 
  wave: (o, t) => { for (const [f, d] of [[73, 0], [110, 0.01], [146, 0.02]]) { O(o, t + d, 1.5, f, f * 0.985, 0.16, 'sawtooth', 0.12); O(o, t + d, 1.3, f * 1.006, f * 0.98, 0.1, 'square', 0.12) } for (const d of [0, 0.26, 0.52]) { O(o, t + d, 0.4, 85, 36, 0.6); N(o, t + d, 0.08, 500, 120, 0.25) } },
  day: (o, t) => { for (const [f, d] of [[392, 0], [523, 0.22], [659, 0.44], [784, 0.7]]) for (const [k, v] of [[1, 0.13], [2.76, 0.03], [5.4, 0.012]]) O(o, t + d, 1.6 / k ** 0.5, f * k, f * k, v, 'sine', 0.004) }, win: (o, t) => { chord(o, t, [392, 523, 659, 784, 1047, 1319], 1.8, 0.12, 'sawtooth', 0.14); T.day(o, t + 0.9) }, lose: (o, t) => chord(o, t, [392, 311, 262, 196, 131], 1.6, 0.13, 'sawtooth', 0.3)
}
const WET = { boom: 0.6, thunder: 0.7, roar: 0.8, wave: 0.9, day: 0.8, slam: 0.5, gun: 0.5, ghost: 0.9, heal: 0.6, ward: 0.6, holy: 0.35, level: 0.5, chest: 0.4, warp: 0.6, shout: 0.6, win: 0.7, lose: 0.8, metal: 0.3, die: 0.2, crash: 0.35, mine: 0.3 }, GAP = { flesh: 0.045, bone: 0.06, metal: 0.07, die: 0.07, yelp: 0.09, flame: 0.09, xbow: 0.05, boom: 0.07, gas: 0.07, thunder: 0.09, ice: 0.09, coin: 0.06, built: 0.06, groan: 1.1, snarl: 0.9, crash: 0.08, warn: 0.6 }
// ---------- Kho tiếng dựng sẵn ----------
let bank = null, at0 = 0, idx = {}, busy = 0
async function load() {
  try {
    const get = f => fetch(`snd/${f}?v=13`).then(r => { if (!r.ok) throw r.status; return f.endsWith('json') ? r.json() : r.arrayBuffer() }), [i, b] = await Promise.all([get('fx.json'), get('fx.mp3')])
    const buf = await new Promise((ok, no) => ac.decodeAudioData(b, ok, no)), d = buf.getChannelData(0); let k = 0; while (k < buf.sampleRate * 0.4 && Math.abs(d[k]) < 0.3) k++ // dò tiếng tách đầu tệp
    at0 = k / buf.sampleRate; idx = i; bank = buf; camp()
  } catch (e) { console.warn('Không tải được kho tiếng, dùng tiếng tổng hợp', e) }
}
function camp() { const q = idx.campfire?.[0]; if (!q || !fireG) return; const s = ac.createBufferSource(); s.buffer = bank; s.loop = true; s.loopStart = at0 + q[0]; s.loopEnd = s.loopStart + q[1]; s.connect(fireG); s.start(0, s.loopStart) }
// Giọng và tiếng va chạm rất nhiều lúc đông quái: mỗi loại cách nhau một chút, gần hết chỗ thì bỏ tiếng nhỏ trước
const HOLD = { z_say: 1.1, d_say: 0.9, c_say: 1.6, b_say: 1.4, p_say: 1.2, a_say: 1.3, z_atk: 0.28, d_atk: 0.22, c_atk: 0.3, b_atk: 0.35, a_atk: 0.35, p_atk: 0.4, z_die: 0.16, d_die: 0.16, c_die: 0.22, b_die: 0.2, a_die: 0.18, cut: 0.05, blunt: 0.05, stick: 0.05, sizzle: 0.07, shock: 0.07, smite: 0.07, hex: 0.07, bone: 0.07, metal: 0.08, flame: 0.1, xbow: 0.06, fireboom: 0.09, slam: 0.09, thunder: 0.09, ice: 0.1, gas: 0.1, burn: 0.5, zap: 0.06 }
for (let i = 0; i < 6; i++) HOLD['hurt' + i] = 0.32
for (const i of [3, 7, 8, 9, 10]) { HOLD['boss' + i] = 1.6; HOLD['roar' + i] = 2 }
export function play(name, x, y, vol = 1) {
  if (!on()) return; const L = bank && idx[name]; if (!L) return synth(OLD[name] || name, x, y, vol)
  const t = ac.currentTime; if (t - (last[name] || 0) < (HOLD[name] ?? 0.03) || busy > (vol >= 1 ? 44 : L[0][1] > 0.5 ? 20 : 30)) return // tiếng ngắn được ưu tiên hơn tiếng dài, của mình được ưu tiên hơn của người khác
  let v = vol, pan = 0; if (x !== undefined) { const dx = x - ear[0], d = Math.hypot(dx, y - ear[1]) / ear[2]; if (d > 1.9) return; v *= 1 / (1 + d * d * 2.2); pan = Math.max(-0.8, Math.min(0.8, dx / ear[2])) }
  last[name] = t; const q = L[Math.random() * L.length | 0], s = ac.createBufferSource(), g = ac.createGain(), p = ac.createStereoPanner(), r = rnd(0.94, 1.07); s.buffer = bank; s.playbackRate.value = r; g.gain.value = v; p.pan.value = pan
  s.connect(g).connect(p).connect(sfx); busy++; s.onended = () => { busy--; s.disconnect(); g.disconnect(); p.disconnect() }; s.start(t, at0 + q[0], q[1])
}
// Chưa tải xong kho tiếng thì tạm dùng tiếng tổng hợp gần giống nhất
const OLD = { sword: 'blade', dagger: 'blade', cut: 'flesh', stick: 'bone', blunt: 'flesh', axe: 'heavy', hammer: 'heavy', scythe: 'heavy', spin: 'heavy', reap: 'heavy', musket: 'gun', cannon: 'gun', ember: 'flame', burn: 'flame', fireball: 'flame', sizzle: 'flame', fireboom: 'boom', frost: 'ice', frostbolt: 'ice', shock: 'zap', charge2: 'zap', smite: 'holy', holywave: 'holy', hex: 'dark', drain: 'dark', curse: 'ghost', vanish: 'ghost', blink: 'warp', hole: 'warp', ray: 'dark', wind: 'dash', twister: 'dash', leapup: 'dash', taunt: 'shout', shieldhit: 'metal', chain: 'metal', cagehit: 'bone', shatter: 'boom', crackrun: 'slam', meteor: 'fuse', bossdie: 'roar', bossdie10: 'roar', z_say: 'groan', b_say: 'groan', a_say: 'groan', p_say: 'groan', c_say: 'groan', d_say: 'snarl', z_die: 'die', b_die: 'die', a_die: 'die', c_die: 'die', d_die: 'yelp' }
for (let i = 0; i < 6; i++) { OLD['hurt' + i] = 'ouch'; OLD['fall' + i] = 'fall' }
for (const i of [3, 7, 8, 9, 10]) OLD['roar' + i] = 'roar'
function synth(name, x, y, vol) {
  if (!T[name] || live > 90) return
  const t = ac.currentTime; if (t - (last[name] || 0) < (GAP[name] ?? 0.03)) return
  let v = vol, pan = 0; if (x !== undefined) { const dx = x - ear[0], d = Math.hypot(dx, y - ear[1]) / ear[2]; if (d > 1.9) return; v *= 1 / (1 + d * d * 2.2); pan = Math.max(-0.8, Math.min(0.8, dx / ear[2])) }
  last[name] = t; const g = ac.createGain(), p = ac.createStereoPanner(); g.gain.value = v; p.pan.value = pan; g.connect(p).connect(sfx); if (WET[name]) { const w = ac.createGain(); w.gain.value = WET[name]; p.connect(w).connect(verb) }
  T[name](g, t + 0.001, rnd(0.92, 1.08)); setTimeout(() => { g.disconnect(); p.disconnect() }, 4200)
}

// ---------- Nền: gió và lửa tí tách ----------
let loops, fireG
function bed() {
  loops = ac.createGain(); loops.gain.value = muted ? 0 : 1; loops.connect(out)
  const mk = (type, f, q, v) => { const s = ac.createBufferSource(), l = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; l.type = type; l.frequency.value = f; l.Q.value = q; g.gain.value = v; s.connect(l).connect(g).connect(loops); s.start(); return [l, g] }
  const [w, wg] = mk('bandpass', 380, 1.6, 0.035), lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = 0.09; lg.gain.value = 170; lfo.connect(lg).connect(w.frequency); lfo.start(); const l2 = ac.createOscillator(), g2 = ac.createGain(); l2.frequency.value = 0.13; g2.gain.value = 0.02; l2.connect(g2).connect(wg.gain); l2.start(); fireG = ac.createGain(); fireG.gain.value = 0; fireG.connect(loops)
}
// ---------- Nhạc: trống trận và giai điệu Rê thứ ----------
let mood = 0, heat = 0, near = 0, step = 0, nextT = 0, low = 0
// m: 0 nghỉ, 1 đang có đợt quái, 2 có trùm. h: 0-1 đông quái tới đâu. fire: 0-1 gần lửa. hurt: máu dưới 30%
export const scene = (m, h, fire, hurt) => { mood = m; heat = h; near = fire; low = hurt; if (fireG) fireG.gain.setTargetAtTime(fire * 0.75, ac.currentTime, 0.3) }
const D = 73.42, SC = [0, 2, 3, 5, 7, 8, 10, 12, 14, 15, 17, 19], hz = n => D * 2 ** (n / 12), BASS = [0, 0, -4, -4, -2, -2, 3, 2]
function beat() {
  if (!on()) { nextT = 0; return }
  const t = ac.currentTime, len = 60 / [66, 116, 138][mood] / 4; if (nextT < t) nextT = t + 0.05
  if (!bank && near > 0.05 && Math.random() < 0.5) { const g = ac.createGain(); g.gain.value = near; g.connect(sfx); N(g, t, 0.025, rnd(1500, 5000), 800, 0.16, 'bandpass', 3); setTimeout(() => g.disconnect(), 300) }
  while (nextT < t + 0.26) {
    const s = step++ % 128, q = s % 16, bar = s >> 4, b = BASS[bar], at = nextT; nextT += len; if (!tune) continue
    if (low && q % 8 === 0) { O(sfx, at, 0.12, 62, 40, 0.5); O(sfx, at + 0.17, 0.14, 55, 36, 0.35) }
    if (q === 0 && s % 32 === 0) for (const k of [0, 7, 12]) O(mus, at, len * 30, hz(b + k), hz(b + k), mood ? 0.1 : 0.12, k === 12 ? 'triangle' : 'sawtooth', len * 8, rnd(-6, 6))
    if (!mood) { if ([0, 6, 10].includes(q) && Math.random() < 0.6) { const f = hz(24 + SC[Math.random() * 9 | 0]); O(mus, at, 1.5, f, f, 0.13, 'triangle', 0.005); O(mus, at, 0.7, f * 2, f * 2, 0.035, 'sine', 0.004) } continue }
    const drum = (v, f) => { O(mus, at, 0.32, f, f * 0.42, v); N(mus, at, 0.06, 700, 180, v * 0.5) }
    if ([0, 6, 8].includes(q) || mood === 2 && [3, 11, 14].includes(q)) drum(q === 0 ? 0.75 : 0.5, 88)
    if ((q === 4 || q === 12) && (heat > 0.25 || mood === 2)) { N(mus, at, 0.14, 1700, 600, 0.26, 'bandpass', 1); drum(0.3, 165) }
    if (heat > 0.5 && q % 2 === 0) N(mus, at, 0.03, 7500, 6000, q % 4 ? 0.035 : 0.06, 'highpass')
    if (q % 2 === 0) { const f = hz(12 + b + [0, 0, 7, 0, 12, 0, 7, 3][q >> 1]); O(mus, at, len * 1.7, f, f, 0.12 + heat * 0.07, 'sawtooth', 0.005) }
    if (mood === 2 && q % 4 === 0) { const f = hz(36 + b + [0, 3, 2, 7][q >> 2]); O(mus, at, len * 3.4, f, f, 0.05, 'square', 0.02) }
    if (mood === 1 && bar % 4 === 2 && q % 4 === 2) { const f = hz(24 + b + SC[(s * 5) % 8]); O(mus, at, len * 4, f, f, 0.07, 'triangle', 0.02) }
  }
}
