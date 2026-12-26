// Nạp ảnh đã render sẵn (xem tools/) và vẽ: nhân vật, cảnh, ánh sáng, hiệu ứng, biểu tượng
import { GL } from './gl.js'
export const PY = 0.743 // máy quay nhìn xiên 48 độ nên trục dọc của mặt đất ngắn lại
export const COL = ['#5aa9ff', '#6be07a', '#ff8a3a', '#ffd879', '#b96bff', '#46dcd6']
const V = '?v=8', TAU = Math.PI * 2, WHITE = [255, 255, 255], BLACK = [0, 0, 0]
let META = null
export let R = null
const cv = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c }
const cols = {}
const rgb = c => cols[c] ??= c[0] === '#' ? (c.length === 4 ? [...c.slice(1)].map(x => parseInt(x + x, 16)) : [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16))) : c.split(',').map(Number)
// Ảnh nhân vật chỉ nạp vừa đủ nét so với màn hình, đỡ tốn bộ nhớ card đồ họa gấp nhiều lần
let fine = 1
export const sharp = k => { fine = Math.max(0.45, Math.min(1, k)) }
async function sheet(k) { // giải nén ngoài luồng chính để không khựng hình
  const b = await (await fetch(`img/${k}.webp${V}`)).blob(), o = { premultiplyAlpha: 'premultiply', colorSpaceConversion: 'none' }
  const i = await createImageBitmap(b, o).catch(async () => { const i = new Image(); i.src = URL.createObjectURL(b); await i.decode(); return i }), w = i.width, h = i.height
  let s = i; if (fine < 0.95) try { s = await createImageBitmap(i, { ...o, resizeWidth: Math.round(w * fine), resizeHeight: Math.round(h * fine), resizeQuality: 'medium' }); i.close?.() } catch { s = i }
  await R.stream(k, s, w, h)
}
const asked = {}; let chain = Promise.resolve()
export const has = k => !!R?.tex[k]
export const want = k => asked[k] ??= chain = chain.then(() => sheet(k)).catch(() => { delete asked[k] }) // tải lần lượt từng nhân vật khi cần
export async function load(canvas, progress, need) {
  R = new GL(canvas); R.onback = () => { for (const k in asked) { delete asked[k]; want(k) } }; need(R.slow)
  const names = ['props', 'ground0', 'ground1', 'mon0', 'mon1']; let n = 0
  META = await (await fetch('img/sprites.json' + V)).json()
  await Promise.all(names.map(async k => { if (k[0] === 'm') { await want(k); if (!has(k)) throw Error(k) } else { const i = new Image(); i.src = `img/${k}.webp${V}`; await i.decode(); if (k === 'ground1') prepare(i); else R.add(k, i, k === 'ground0') } progress(++n / names.length) }))
  document.fonts?.ready.then(() => { words = null })
}
// Tấm hiệu ứng: đốm sáng, đĩa, vòng, vòng phép, vệt chém, máu, ao. Vẽ một lần, sau đó chỉ tô màu
let shades = null
const FX = { glow: [0, 0, 128, 128], disc: [130, 0, 128, 128], px: [262, 4, 4, 4], ring: [0, 130, 256, 256], sigil: [260, 130, 384, 384], arc: [0, 390, 256, 256], s0: [650, 0, 128, 128], s1: [780, 0, 128, 128], s2: [650, 130, 128, 128], s3: [780, 130, 128, 128], pond: [650, 262, 256, 256], plaza: [0, 780, 640, 640], crack: [650, 780, 256, 256], beam: [912, 780, 64, 256], star: [650, 1040, 128, 128], hex: [780, 1040, 128, 128], shard: [912, 1040, 32, 128], shield: [650, 1172, 90, 90], hammer: [742, 1172, 90, 90], cross: [834, 1172, 90, 90], hood: [926, 1172, 90, 90], crit: [650, 1424, 90, 90], skull: [742, 1424, 90, 90], line: [62, 0, 4, 128], smoke: [650, 1266, 128, 128], wind: [780, 1266, 150, 150] }
function prepare(stone) {
  const rnd = (n => () => (n = (n * 16807) % 2147483647) / 2147483647)(4242), sheet = cv(1024, 1516), G = sheet.getContext('2d'), put = (k, f) => { const [x, y, w, h] = FX[k], c = cv(w, h); f(c.getContext('2d'), w / 2); G.drawImage(c, x, y) }
  const soft = (g, x, y, r, c) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${c},1)`); q.addColorStop(0.25, `rgba(${c},.55)`); q.addColorStop(0.55, `rgba(${c},.17)`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2) }
  put('glow', g => soft(g, 64, 64, 64, '255,255,255')); put('disc', g => { g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 64, 62, 0, TAU); g.fill() }); G.fillStyle = '#fff'; G.fillRect(258, 0, 12, 12)
  put('ring', g => { g.strokeStyle = '#fff'; for (const [w, a] of [[14, 0.12], [8, 0.25], [3.5, 1]]) { g.globalAlpha = a; g.lineWidth = w; g.beginPath(); g.arc(128, 128, 118, 0, TAU); g.stroke() } })
  put('sigil', (g, m) => { g.strokeStyle = '#fff'; g.lineWidth = 4; const r = m - 4; for (const k of [1, 0.9, 0.5]) { g.beginPath(); g.arc(m, m, r * k, 0, TAU); g.stroke() } for (let j = 0; j < 2; j++) { g.beginPath(); for (let i = 0; i <= 4; i++) { const q = i * TAU / 4 + j * TAU / 8; g.lineTo(m + Math.cos(q) * r * 0.9, m + Math.sin(q) * r * 0.9) } g.stroke() } for (let i = 0; i < 16; i++) { const q = i * TAU / 16; g.beginPath(); g.moveTo(m + Math.cos(q) * r * 0.92, m + Math.sin(q) * r * 0.92); g.lineTo(m + Math.cos(q) * r, m + Math.sin(q) * r); g.stroke() } })
  put('arc', g => { g.translate(128, 128); g.fillStyle = '#fff'; const w = 1.15; for (let i = 0; i < 4; i++) { g.globalAlpha = 0.3; g.beginPath(); g.arc(0, 0, 124 - i * 7, -w, w * 0.6); g.arc(-15, -6, 97 - i * 4, w * 0.55, -w + 0.12, true); g.closePath(); g.fill() } })
  for (let k = 0; k < 4; k++) put('s' + k, q => { for (let i = 0; i < 46; i++) { const a = rnd() * TAU, d = rnd() ** 2 * 54, r = (1 - d / 60) * 13 * rnd() + 1.5; q.fillStyle = `rgba(${60 + rnd() * 50 | 0},${4 + rnd() * 8 | 0},6,.75)`; q.beginPath(); q.ellipse(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, r * 1.4, r, a, 0, TAU); q.fill() } })
  put('pond', g => { for (const [r, c] of [[126, 'rgba(10,8,8,.5)'], [119, '#2b2a24']]) { g.fillStyle = c; g.beginPath(); g.arc(128, 128, r, 0, TAU); g.fill() } const q = g.createRadialGradient(108, 98, 10, 128, 128, 112); q.addColorStop(0, '#3d5a57'); q.addColorStop(0.55, '#1c3033'); q.addColorStop(1, '#0c1518'); g.fillStyle = q; g.beginPath(); g.arc(128, 131, 110, 0, TAU); g.fill() })
  put('plaza', g => { g.fillStyle = g.createPattern(stone, 'repeat'); g.fillRect(0, 0, 640, 640); const m = cv(640), h = m.getContext('2d'); for (let i = 0; i < 150; i++) { const a = rnd() * TAU, r = Math.sqrt(rnd()) * 205; soft(h, 320 + Math.cos(a) * r, 320 + Math.sin(a) * r, 60 + rnd() * 55, '0,0,0') } g.globalCompositeOperation = 'destination-in'; g.drawImage(m, 0, 0) })
  { const g = cv(256).getContext('2d', { willReadFrequently: true }); g.globalAlpha = 0.5; for (let i = 0; i < 80; i++) soft(g, rnd() * 256, rnd() * 256, 13 + rnd() * 34, i % 4 ? '6,5,10' : '60,20,14'); g.globalAlpha = 1; for (const [gx, gy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = gx < 0 ? 256 : 0, Y = gy < 0 ? 256 : 0, q = g.createLinearGradient(X, Y, X + gx * 14, Y + gy * 14); q.addColorStop(0, '#050508'); q.addColorStop(1, 'rgba(5,5,8,0)'); g.fillStyle = q; g.fillRect(0, 0, 256, 256) } const d = g.getImageData(0, 0, 256, 256).data; shades = Float32Array.from({ length: 65536 }, (_, i) => 1 - d[i * 4 + 3] / 255 * 0.93) }
  // Vết nứt, cột sáng, tia lóe, mảnh khiên, mảnh băng, khói, gió xoáy và dấu hiệu của chiêu
  put('crack', g => { g.translate(128, 128); g.strokeStyle = '#fff'; g.lineCap = 'round'; const go = (x, y, a, l, w) => { for (let i = 0; i < l; i++) { const s = 9 + rnd() * 10; a += (rnd() - 0.5) * 0.9; const X = x + Math.cos(a) * s, Y = y + Math.sin(a) * s; if (Math.hypot(X, Y) > 122) return; g.lineWidth = Math.max(1, w * (1 - i / l)); g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke(); x = X; y = Y; if (rnd() < 0.3 && w > 2) go(x, y, a + (rnd() < 0.5 ? 1 : -1) * (0.5 + rnd() * 0.5), l - i - 1, w * 0.55) } }; for (let i = 0; i < 9; i++) go(0, 0, i * TAU / 9 + rnd() * 0.4, 9, 5.5) })
  put('beam', g => { const q = g.createLinearGradient(0, 0, 64, 0); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(0.5, '#fff'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 256); g.globalCompositeOperation = 'destination-in'; const v = g.createLinearGradient(0, 0, 0, 256); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(0.7, '#000'); v.addColorStop(0.93, '#000'); v.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = v; g.fillRect(0, 0, 64, 256) })
  put('star', g => { soft(g, 64, 64, 34, '255,255,255'); g.fillStyle = '#fff'; for (let i = 0; i < 8; i++) { const a = i * TAU / 8, l = i % 2 ? 32 : 62, w = i % 2 ? 3 : 5; g.beginPath(); g.moveTo(64 + Math.cos(a) * l, 64 + Math.sin(a) * l); g.lineTo(64 - Math.sin(a) * w, 64 + Math.cos(a) * w); g.lineTo(64 + Math.sin(a) * w, 64 - Math.cos(a) * w); g.fill() } })
  put('hex', g => { g.strokeStyle = g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 6; i++) g.lineTo(64 + Math.cos(i * TAU / 6) * 56, 64 + Math.sin(i * TAU / 6) * 56); g.closePath(); g.globalAlpha = 0.22; g.fill(); g.globalAlpha = 0.3; g.lineWidth = 12; g.stroke(); g.globalAlpha = 1; g.lineWidth = 4; g.stroke() })
  put('shard', g => { g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.moveTo(16, 1); g.lineTo(30, 88); g.lineTo(16, 127); g.lineTo(2, 88); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(16, 1); g.lineTo(16, 127); g.lineTo(6, 88); g.fill() })
  for (const k of ['shield', 'hammer', 'cross', 'hood', 'crit', 'skull']) put(k, g => { g.scale(90 / 64, 90 / 64); const p = new Path2D(P[k]); g.strokeStyle = g.fillStyle = '#fff'; g.lineJoin = 'round'; g.globalAlpha = 0.3; g.fill(p, 'evenodd'); g.lineWidth = 7; g.stroke(p); g.globalAlpha = 1; g.lineWidth = 2.6; g.stroke(p) })
  put('smoke', g => { for (let i = 0; i < 16; i++) { const a = rnd() * TAU, d = rnd() * 34, r = 14 + rnd() * 14; g.globalAlpha = 0.45; soft(g, 64 + Math.cos(a) * d, 64 + Math.sin(a) * d, r * 1.25, '255,255,255') } })
  put('wind', g => { g.translate(75, 75); g.strokeStyle = '#fff'; g.lineCap = 'round'; for (let i = 0; i < 26; i++) { const r = 34 + rnd() * 38, a = rnd() * TAU; for (let j = 0; j < 8; j++) { g.globalAlpha = (j + 1) / 14; g.lineWidth = 0.6 + j * 0.28; g.beginPath(); g.arc(0, 0, r, a + j * 0.1, a + j * 0.1 + 0.11); g.stroke() } } })
  R.add('fx', sheet)
}
const fx = (k, x, y, w, h, c, a, add) => { const f = FX[k]; R.quad('fx', f[0], f[1], f[2], f[3], x, y, w, h, c, a, add) }
const fxr = (k, x, y, r, ang, c, a, add) => { const f = FX[k]; R.spin('fx', f[0], f[1], f[2], f[3], x, y, r, r, ang, PY, c, a, add) }
export const crack = (x, y, r, rot, a, col, glow) => { fxr('crack', x, y * PY, r, rot, BLACK, a * 0.6, 0); if (glow > 0) { fxr('crack', x, y * PY, r * 0.96, rot, rgb(col), glow * 0.75, 1); fx('glow', x - r, (y - r) * PY, r * 2, r * 2 * PY, rgb(col), glow * 0.3, 1) } }
export const beam = (x, y, w, h, col, a) => fx('beam', x - w / 2, y * PY - h, w, h * 1.05, rgb(col), a, 1)
export const flare = (x, y, r, ang, col, a) => { const f = FX.star; R.spin('fx', f[0], f[1], f[2], f[3], x, y, r, r, ang, 1, rgb(col), a, 1) }
export const plate = (x, y, w, h, col, a) => fx('hex', x - w / 2, y - h / 2, w, h, rgb(col), a, 1)
export const shard = (x, y, len, w, ang, col, a = 1, add = 1) => { const f = FX.shard; R.spin('fx', f[0], f[1], f[2], f[3], x, y, w, len, ang + Math.PI / 2, 1, rgb(col), a, add) } // ang là hướng mũi nhọn
export const smoke = (x, y, r, ang, col, a) => { const f = FX.smoke; R.spin('fx', f[0], f[1], f[2], f[3], x, y, r, r, ang, 1, rgb(col), a, 0) }
export const wind = (x, y, r, ang, col, a, up = 0) => { const f = FX.wind; R.spin('fx', f[0], f[1], f[2], f[3], x, y * PY - up, r, r, ang, PY * 0.75, rgb(col), a, 1) }
export const emblem = (k, x, y, r, col, a) => fx(k, x - r, y - r, r * 2, r * 2, rgb(col), a, 1)
export const alpha = a => { R.alpha = a }
export const puff = (col, x, y, r, ry = r, a = 1) => fx('glow', x - r, y - ry, r * 2, ry * 2, rgb(col), a, 1) // đốm sáng cộng dồn
export const disc = (col, x, y, r, ry, a) => fx('disc', x - r, y - ry, r * 2, ry * 2, rgb(col), a, 0)
export const rect = (col, x, y, w, h, a = 1) => fx('px', x, y, w, h, rgb(col), a, 0)
// Tia sáng mép mềm, dùng cho tia lớn và đuôi lửa
export function soft(x0, y0, x1, y1, w, col, a = 1) { const f = FX.line, dx = x1 - x0, dy = y1 - y0; R.spin('fx', f[0], f[1], f[2], f[3], (x0 + x1) / 2, (y0 + y1) / 2, Math.hypot(dx, dy) / 2, w, Math.atan2(dy, dx), 1, rgb(col), a, 1) }
export function streak(x0, y0, x1, y1, w, col, a = 1, add = 0) { const f = FX.px, dx = x1 - x0, dy = y1 - y0; R.spin('fx', f[0], f[1], f[2], f[3], (x0 + x1) / 2, (y0 + y1) / 2, Math.hypot(dx, dy) / 2, w / 2, Math.atan2(dy, dx), 1, rgb(col), a, add) }
const flat = (k, x, y, w, h, n, a) => { const f = FX[k]; R.floor('fx', f[0], f[1], f[2], f[3], x, y, w, h, n, n, PY, WHITE, a) }
export const splatter = (k, x, y, r, a) => flat('s' + k, x - r, y - r, r * 2, r * 2, 1, a)
export function ground(size, x0, y0, x1, y1) {
  const a = Math.max(0, x0), b = Math.max(0, y0), c = Math.min(size, x1), d = Math.min(size, y1), k = 1 / 0.62, m = 256 / size
  R.solid(true); if (c > a && d > b) R.floor('ground0', a * k, b * k, (c - a) * k, (d - b) * k, a, b, c - a, d - b, Math.ceil((c - a) / 46), Math.ceil((d - b) / 46), PY, WHITE, 1, (x, y) => { const u = Math.min(254, Math.max(0, x * m - 0.5)), v = Math.min(254, Math.max(0, y * m - 0.5)), i = u | 0, j = v | 0, p = u - i, q = v - j, o = j * 256 + i; return (shades[o] * (1 - p) + shades[o + 1] * p) * (1 - q) + (shades[o + 256] * (1 - p) + shades[o + 257] * p) * q }); R.solid(false)
}
export const stones = (x, y, r) => flat('plaza', x - r, y - r, r * 2, r * 2, 11, 1)
export function pond(n, t) { const r = n.r * 1.16, y = n.y * PY; flat('pond', n.x - r, n.y - r, r * 2, r * 2, 5, 1); for (let i = 0; i < 2; i++) { const k = (t * 0.17 + i / 2 + n.x) % 1; fxr('ring', n.x + Math.sin(i * 4 + n.y) * n.r * 0.3, y, k * n.r * 0.55, 0, [120, 150, 145], (1 - k) * 0.12, 1) } }
export const shadow = (x, y, r, a = 0.75) => fx('glow', x - r * 1.5, (y - r * 1.5) * PY, r * 3, r * 3 * PY, BLACK, a, 0)

// ---------- Nhân vật ----------
const TIME = { h: [0.26, 0.34, 0.41, 0.48, 0.56, 0.68, 0.81, 0.93], m: [0.1, 0.24, 0.36, 0.44, 0.5, 0.6, 0.76, 0.92] }
// Động tác và tiến độ thành hai khung kề nhau cùng tỉ lệ pha, để chuyển động mượt hơn số khung có thật
export function clip(name, act, u) {
  const M = META[name], w = M.walk, loop = (b, n) => { const f = ((u % 1) + 1) % 1 * n, i = f | 0; return [b + i, b + (i + 1) % n, f - i] }
  if (act === 'idle') return loop(0, 4)
  if (act === 'walk') return loop(4, w)
  if (act === 'hurt') return [M.F - 1, M.F - 1, 0]
  const T = TIME[name[0]], b = 4 + w + (act === 'ratk' ? 8 : 0); let i = 0; while (i < 7 && T[i + 1] <= u) i++
  return [b + i, b + Math.min(7, i + 1), i === 7 ? 0 : Math.max(0, (u - T[i]) / (T[i + 1] - T[i]))]
}
// o: z độ cao, alpha, lean nghiêng người, sc cỡ, sq bẹp dọc, dx dy xô lệch, flash, tint
export function unit(name, x, y, aim, f, o = {}) {
  const M = META[name], a = o.alpha ?? 1, sc = M.s * (o.sc || 1); if (!has(name)) return void puff('200,190,170', x, y * PY - 26, 16, 30, 0.35)
  x += o.dx || 0; const yy = (y + (o.dy || 0)) * PY - (o.z || 0), d = ((Math.round(aim / TAU * M.D) % M.D) + M.D) % M.D, sq = o.sq || 1, c = o.tint ? rgb(o.tint) : WHITE
  const one = (i, al, add) => { if (al <= 0.01) return; const f = M.fr[i], kx = sc * (2 - sq), ky = sc * sq; R.stand(name, f, x - f[4] * kx, yy - f[5] * ky, kx, ky, y, (o.lean || 0) * f[5] / 60, add ? WHITE : c, al, add) }
  if (o.down) return one(M.D * M.F, a)
  if (o.die !== undefined) { const q = ((Math.floor(aim / TAU * 4) % 4) + 4) % 4, u = Math.max(0, Math.min(4.999, o.die * 6 - 1)), i = u | 0, b = M.D * M.F + q * 6; one(b + i, a * Math.min(1, 2 - 2 * (u - i))); return one(b + i + 1, a * Math.min(1, 2 * (u - i))) }
  const b = d * M.F, k = f[2]; one(b + f[0], a * Math.min(1, 3 - 4 * k)); if (f[1] !== f[0]) one(b + f[1], a * Math.min(1, 4 * k - 1)); // chỉ chồng hai khung ở quãng giữa, còn lại vẽ một hình cho nhẹ
  if (o.flash > 0) one(b + (k < 0.5 ? f[0] : f[1]), Math.min(1, o.flash) * a, 1)
}
// Cánh vẽ theo từng bên: front chọn bên nằm trước hay sau thân. u: nhịp vỗ, 0 là vươn cao, 1 là quạt xuống
export function wings(k, x, y, aim, u, front, o = {}) {
  const nm = 'wing' + k, M = META[nm]; if (!has(nm)) return
  x += o.dx || 0; const yy = (y + (o.dy || 0)) * PY - (o.z || 0), d = ((Math.round(aim / TAU * M.D) % M.D) + M.D) % M.D, i = Math.max(0, Math.min(M.F - 1, Math.round(u * (M.F - 1))))
  for (const n of [0, 1]) { const s = n ? -1 : 1; if ((-Math.sin(aim) * 0.35 - s * Math.cos(aim) * 0.6 > 0.02) !== front) continue; const f = M.fr[(n * M.D + d) * M.F + i]; R.stand(nm, f, x - f[4] * M.s, yy - f[5] * M.s, M.s, M.s, y, (o.lean || 0) * f[5] / 60, WHITE, o.alpha ?? 1, 0); if (o.shine > 0.02) R.stand(nm, f, x - f[4] * M.s, yy - f[5] * M.s, M.s, M.s, y, (o.lean || 0) * f[5] / 60, WHITE, o.shine * (o.alpha ?? 1), 1) } // lớp sáng cộng thêm theo bậc
}
export const prop = (k, x, y, s = 1, z = 0) => { const f = META.props.fr[k], q = META.props.s * s; R.stand('props', f, x - f[4] * q, y * PY - z - f[5] * q, q, q, y, 0, WHITE, 1) }

const HOT = [[255, 214, 120], [255, 132, 34], [216, 48, 14]]
export function flames(x, y, t, life, s = 1, n = 30) { // lửa: nhiều đốm sáng cộng dồn, đổi màu từ vàng sang đỏ khi bay lên
  const yy = y * PY, g = (c, X, Y, r, a) => fx('glow', X - r, Y - r, r * 2, r * 2, c, a, 1); g([255, 96, 22], x, yy - 10 * s, 85 * s * (0.6 + life * 0.5), 0.5)
  for (let i = 0; i < n; i++) { const k = (t * (0.75 + (i % 5) * 0.13) + i * 0.381) % 1, w = (1 - k) * 21 * s, h = (0.45 + life * 0.75) * 92 * s; g(HOT[k < 0.25 ? 0 : k < 0.55 ? 1 : 2], x + Math.sin(i * 2.4) * w + Math.sin(t * 6 + k * 7 + i) * 5 * s * k, yy - 5 * s - k * h, (19 * (1 - k) + 4) * s * (0.6 + life * 0.5), (1 - k) * 0.6) }
  if (n > 20) for (let i = 0; i < 12; i++) { const k = (t * 0.31 + i * 0.27) % 1; g([255, 150, 60], x + Math.sin(i * 5 + t * 1.3 + k * 4) * (14 + k * 42) * s, yy - 20 * s - k * 170 * s, 3.4 * s, (1 - k) * life) }
}
export const crescent = (x, y, r, a, k, col) => { fxr('arc', x, y * PY - 20, r * 1.03, a + k * 0.9, rgb(col), (1 - k) * 0.8, 1); fxr('arc', x, y * PY - 20, r * 0.92, a + k * 0.9, WHITE, (1 - k) * 0.45, 1) }
export const ring = (x, y, r, col, a) => fxr('ring', x, y * PY, r * 1.085, 0, rgb(col), a, 1)
export const sigil = (x, y, r, t, col, a) => fxr('sigil', x, y * PY, r, t * 0.5, rgb(col), a, 1)
export function bolt(x, y, k, seed) { const yy = y * PY; for (const [w, c] of [[11, '120,90,40'], [4, '255,230,150'], [1.6, '#fff']]) { let px = x + Math.sin(seed) * 40, py = yy - 420; for (let i = 1; i < 10; i++) { const nx = i > 8 ? x : x + Math.sin(seed * 7 + i * 12.9) * 26 * (1 - i / 9), ny = i > 8 ? yy : yy - 420 + i * 47; streak(px, py, nx, ny, w, c, 1 - k, 1); px = nx; py = ny } } puff('255,220,130', x, yy, 60, 40, 1 - k) }

// Chữ: mỗi chuỗi chỉ vẽ một lần vào tấm ảnh chung, các khung sau dùng lại
let words = null, wx = 0, wy = 0, wh = 0
export function label(s, x, y, size, col = '#e9dfc8') {
  if (!words) { words = new Map(); wx = wy = wh = 0; R.add('txt', cv(1024)) }
  const px = size > 16 ? 44 : 30, key = px + s; let w = words.get(key)
  if (!w) {
    const c = cv(4), m = c.getContext('2d'), font = `800 ${px}px "Alegreya Sans",sans-serif`; m.font = font; const cw = Math.min(1000, Math.ceil(m.measureText(s).width) + 14), ch = Math.ceil(px * 1.35)
    if (wx + cw > 1024) { wx = 0; wy += wh; wh = 0 } if (wy + ch > 1024) { words = null; return label(s, x, y, size, col) }
    c.width = cw; c.height = ch; m.font = font; m.lineWidth = px * 0.24; m.lineJoin = 'round'; m.strokeStyle = 'rgba(8,5,8,.92)'; m.strokeText(s, 7, px); m.fillStyle = '#fff'; m.fillText(s, 7, px); R.patch('txt', wx, wy, c); w = [wx, wy, cw, ch]; words.set(key, w); wx += cw; wh = Math.max(wh, ch)
  }
  const k = size / px; R.quad('txt', w[0], w[1], w[2], w[3], x - w[2] * k / 2, y - px * k, w[2] * k, w[3] * k, rgb(col), 1, 0)
}
export const lighting = (x0, y0, x1, y1, amb, list, dim) => R.grid(x0, y0, x1, y1, 46, amb, list.map(l => [l[0], l[1], l[2], rgb(l[3]), l[4]]), dim, (x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2)

// ---------- Biểu tượng kỹ năng ----------
const P = {
  axe: 'M30 6 H35 V58 H30 Z M35 12 C50 10 57 20 56 34 C49 27 42 27 35 30 Z M30 12 C15 10 8 20 9 34 C16 27 23 27 30 30 Z', spear: 'M32 5 L40 20 L32 27 L24 20 Z M32 27 V59 M22 32 H42', arc: 'M10 46 C10 20 30 8 55 11 C38 16 24 28 22 52 Z M30 54 C32 38 42 28 56 26', fanshot: 'M8 32 L54 10 M8 32 L58 24 M8 32 L58 40 M8 32 L54 54 M50 7 L54 10 L52 15 M50 57 L54 54 L52 49', orb: 'M32 14 A18 18 0 1 0 32.1 14 M26 24 L34 30 L28 34 L38 42 M8 18 L15 22 M56 18 L49 22 M8 50 L15 45 M56 50 L49 45', star: 'M32 5 L38 26 L59 32 L38 38 L32 59 L26 38 L5 32 L26 26 Z M32 27 A5 5 0 1 0 32.1 27', scythe: 'M44 8 L22 58 M44 8 C26 4 12 12 6 28 C18 20 30 20 40 18', flask: 'M25 6 H39 V20 L52 46 C55 54 50 58 44 58 H20 C14 58 9 54 12 46 L25 20 Z M17 40 H47', coin: 'M32 8 A24 24 0 1 0 32.1 8 M32 18 L42 32 L32 46 L22 32 Z', up: 'M32 6 L56 32 H42 V58 H22 V32 H8 Z', cart: 'M8 14 L32 6 L56 14 V26 H8 Z M12 26 V56 H52 V26 M24 56 V38 H40 V56',
  bounce: 'M20 12 L36 18 V30 C36 40 28 46 20 50 C12 46 4 40 4 30 V18 Z M40 14 L58 22 M42 30 L60 32 M40 46 L56 42', hook: 'M8 10 L20 22 M14 8 A6 6 0 1 0 14.1 8 M20 22 A6 6 0 1 0 26 28 M30 32 V44 C30 60 54 60 54 42 M54 42 L47 48 M54 42 L60 49 M26 28 L30 34', leap: 'M8 52 C12 16 36 8 48 34 M48 34 L36 30 M48 34 L52 21 M34 56 H60 M38 48 L34 40 M56 48 L60 40', vault: 'M54 52 C50 20 30 14 16 32 M16 32 L17 18 M16 32 L30 31 M44 56 H60 M8 54 H22', snare: 'M8 44 L14 28 L20 42 L26 26 L32 42 L38 26 L44 42 L50 28 L56 44 M6 52 H58 M32 6 V20 M25 10 L39 16 M39 10 L25 16', snipe: 'M32 12 A20 20 0 1 0 32.1 12 M32 4 V22 M32 42 V60 M4 32 H22 M42 32 H60 M32 29 A3 3 0 1 0 32.1 29', rescue: 'M27 26 H37 V34 H45 V43 H37 V52 H27 V43 H19 V34 H27 Z M8 30 C10 10 54 10 56 30 M56 30 L48 25 M56 30 L60 20', wave: 'M8 12 C24 22 24 42 8 52 M22 8 C42 20 42 44 22 56 M38 8 C60 20 60 44 38 56', drain: 'M32 16 C40 26 44 31 44 38 C44 45 39 49 32 49 C25 49 20 45 20 38 C20 31 24 26 32 16 Z M6 10 L18 22 M58 10 L46 22 M8 56 L18 48 M56 56 L46 48', bones: 'M16 12 A5 5 0 1 0 10 20 L42 52 A5 5 0 1 0 52 46 L20 14 M48 12 A5 5 0 1 1 54 20 L44 30 M30 44 L22 52 A5 5 0 1 1 12 46 L20 36', decoy: 'M24 8 A8 8 0 1 0 24.1 8 M10 56 V40 C10 24 38 24 38 40 V56 Z M44 12 A7 7 0 0 1 44 26 M46 32 C54 34 56 40 56 56 H46', fireball: 'M22 24 A18 18 0 1 0 40 42 M22 24 C30 14 44 8 58 6 C54 16 56 28 40 42 M30 34 C38 26 44 20 50 14', meteor: 'M24 30 A15 15 0 1 0 24.1 30 M34 28 L56 6 M40 38 L58 20 M26 22 L40 8 M18 42 L22 46 M28 48 L30 50', gust: 'M6 22 H42 C54 22 52 8 42 12 M6 33 H54 C62 33 60 46 50 43 M6 44 H34 C44 44 42 58 32 54', tornado: 'M8 10 H56 M14 20 H52 M20 30 H46 M26 40 H42 M30 50 H38 M34 58 H36', storm: 'M16 34 C4 34 6 18 18 20 C20 6 42 6 44 18 C58 16 60 34 48 34 Z M34 36 L24 48 H34 L28 60', tentacle: 'M12 58 C6 38 24 36 18 20 C16 12 8 14 8 20 M30 58 C26 40 42 34 34 18 C30 8 22 12 24 18 M48 58 C46 44 60 40 54 26 C50 18 42 22 46 28', hole: 'M32 22 A10 10 0 1 0 32.1 22 M32 6 C52 6 60 26 56 38 M58 44 C48 62 24 60 14 50 M8 42 C2 24 14 10 24 8', ray: 'M6 32 L22 22 V42 Z M26 26 H58 M26 32 H62 M26 38 H58 M52 14 L46 20 M52 50 L46 44', well: 'M12 30 H52 L48 54 H16 Z M12 30 C12 22 52 22 52 30 M18 26 V10 H46 V26 M32 10 V22', shrine: 'M32 6 L52 24 H12 Z M18 24 V50 M46 24 V50 M10 56 H54 V50 H10 Z M32 32 L37 40 L32 47 L27 40 Z', gate: 'M12 58 V28 C12 4 52 4 52 28 V58 M20 58 V30 C20 14 44 14 44 30 V58 M32 28 L38 38 L32 48 L26 38 Z', mortar: 'M20 44 L40 14 L52 22 L34 50 Z M14 44 A8 8 0 1 0 22 52 M40 52 A7 7 0 1 0 47 52 M44 8 L48 4 M56 14 L61 12',
  shield: 'M32 8 L54 16 V32 C54 46 44 54 32 59 C20 54 10 46 10 32 V16 Z M32 17 V49 M19 30 H45', thorn: 'M32 14 L36 27 L50 18 L41 32 L56 38 L40 40 L44 55 L32 44 L20 55 L24 40 L8 38 L23 32 L14 18 L28 27 Z', quake: 'M8 40 L22 36 L28 46 L36 34 L42 44 L56 38 M32 6 V28 M22 20 L32 31 L42 20 M14 52 L22 48 M50 52 L42 49', whirl: 'M32 32 C32 22 46 22 46 34 C46 50 18 50 18 30 C18 10 54 8 57 32 M32 32 C26 32 26 40 32 40', sword: 'M50 8 L54 12 L28 40 L22 34 Z M16 36 L28 48 M20 44 L9 55', heart: 'M32 55 C8 38 8 14 22 14 C28 14 32 20 32 24 C32 20 36 14 42 14 C56 14 56 38 32 55 Z', drop: 'M32 7 C44 24 50 32 50 41 C50 52 42 57 32 57 C22 57 14 52 14 41 C14 32 20 24 32 7 Z M24 42 C24 48 28 50 32 50', arrow: 'M10 54 L50 14 M36 11 L53 11 L53 28 M10 54 L10 43 M10 54 L21 54', frost: 'M32 7 V57 M10 20 L54 44 M54 20 L10 44 M25 11 L32 18 L39 11 M25 53 L32 46 L39 53 M11 29 L20 26 L18 16 M53 35 L44 38 L46 48', rain: 'M16 8 L22 34 M17 28 L23 36 L26 27 M32 14 L36 46 M31 39 L36 48 L41 39 M46 8 L50 32 M45 26 L50 35 L55 26 M10 54 H54', crit: 'M6 32 C16 16 48 16 58 32 C48 48 16 48 6 32 Z M32 24 A8 8 0 1 0 32.1 24 M32 6 V14 M32 50 V58', hammer: 'M14 12 H44 V28 H14 Z M44 16 L54 20 L44 24 M29 28 V57', wall: 'M8 18 H56 V54 H8 Z M8 30 H56 M8 42 H56 M24 18 V30 M42 18 V30 M16 30 V42 M34 30 V42 M50 30 V42 M24 42 V54 M42 42 V54 M8 18 V10 H18 V18 M27 18 V10 H37 V18 M46 18 V10 H56 V18', bomb: 'M28 22 A18 18 0 1 0 28.1 22 M36 24 L42 16 M42 16 C46 8 54 12 52 18 M50 8 L54 4 M56 14 L61 13', flame: 'M32 6 C38 20 52 26 50 42 C48 54 40 58 32 58 C22 58 14 52 14 40 C14 32 20 28 22 20 C27 24 28 28 28 32 C34 26 34 16 32 6 Z M32 56 C26 52 26 46 32 38 C38 46 38 52 32 56 Z', sun: 'M32 21 A11 11 0 1 0 32.1 21 M32 5 V14 M32 50 V59 M5 32 H14 M50 32 H59 M13 13 L19 19 M45 45 L51 51 M51 13 L45 19 M19 45 L13 51', bolt: 'M38 5 L14 36 H30 L24 59 L50 26 H34 Z', boot: 'M20 8 H36 V34 L54 44 V54 H18 Z M4 20 H14 M2 32 H14 M6 44 H14', dagger: 'M32 5 L39 16 L37 40 H27 L25 16 Z M18 40 H46 M32 40 V57', poison: 'M32 9 C42 22 47 28 47 37 C47 46 40 51 32 51 C24 51 17 46 17 37 C17 28 22 22 32 9 Z M27 34 L27 38 M37 34 L37 38 M10 57 H54', hood: 'M10 57 C10 24 18 7 32 7 C46 7 54 24 54 57 L42 49 C46 28 40 21 32 21 C24 21 18 28 22 49 Z M27 35 L30 37 M37 35 L34 37', skull: 'M32 8 C16 8 10 20 12 32 C13 38 18 40 20 42 V53 H44 V42 C46 40 51 38 52 32 C54 20 48 8 32 8 Z M20 28 A5 5 0 1 0 28 28 A5 5 0 1 0 20 28 M36 28 A5 5 0 1 0 44 28 A5 5 0 1 0 36 28 M28 53 V46 M36 53 V46 M32 36 V40', bag: 'M24 14 H40 L37 22 C52 30 56 58 32 58 C8 58 12 30 27 22 Z M24 14 L20 7 M40 14 L44 7 M32 32 L38 40 L32 48 L26 40 Z', clock: 'M32 8 A24 24 0 1 0 32.1 8 M32 18 V33 L42 40', cross: 'M27 8 H37 V24 H52 V34 H37 V57 H27 V34 H12 V24 H27 Z', tower: 'M20 56 L23 26 H41 L44 56 Z M17 26 V12 H24 V17 H29 V12 H35 V17 H40 V12 H47 V26 Z M29 56 V44 H35 V56', ghost: 'M14 56 V28 C14 2 50 2 50 28 V56 L42 49 L36 56 L28 49 L22 56 Z M26 26 V31 M38 26 V31'
}
const ST = { arm: 'shield', qdur: 'shield', thorn: 'thorn', undying: 'skull', stun: 'quake', hp: 'heart', quake: 'quake', dmg: 'sword', leech: 'drop', rush: 'skull', aspd: 'arrow', pierce: 'arrow', crit: 'crit', multi: 'arrow', chill: 'frost', rng: 'crit', shatter: 'frost', qn: 'arrow', shrap: 'fanshot', bhp: 'wall', bcost: 'hammer', cdr: 'clock', fort: 'tower', bomb: 'bomb', cluster: 'bomb', ttl: 'flame', last: 'bomb', aura: 'sun', heal: 'cross', ward: 'shield', wide: 'wave', qwide: 'sun', echo: 'star', hoard: 'orb', blood: 'drop', rt: 'clock', lend: 'clock', bolts: 'bolt', shock: 'bolt', spd: 'boot', gath: 'bag', ghost: 'ghost', poison: 'poison', sure: 'crit', hide: 'hood', exec: 'skull' }
export const nodeIcon = (role, i, st, arm) => st.e ? arm.skills[1].icon : st.r ? arm.skills[2].icon : role === 4 && st.aspd ? 'dagger' : ST[Object.keys(st)[0]]
export const svg = (k, col) => `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="${P[k]}" fill="${col}" fill-opacity=".28" stroke="${col}" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round" fill-rule="evenodd"/></svg>`
