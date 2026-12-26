// Nạp ảnh đã render sẵn (xem tools/) và vẽ: nhân vật, cảnh, ánh sáng, hiệu ứng, biểu tượng
export const PY = 0.743 // máy quay nhìn xiên 48 độ nên trục dọc của mặt đất ngắn lại
export const COL = ['#5aa9ff', '#6be07a', '#ff8a3a', '#ffd879', '#b96bff']
export const FRAMES = 13
const V = '?v=2', IMG = {}; let META = null
export async function load(progress) {
  const names = ['props', 'ground0', 'ground1', ...[0, 1, 2, 3, 4].flatMap(i => ['hero' + i, 'mon' + i])]; let n = 0
  META = await (await fetch('img/sprites.json' + V)).json()
  await Promise.all(names.map(async k => { const i = new Image(); i.src = `img/${k}.webp${V}`; await i.decode(); IMG[k] = i; progress(++n / names.length) }))
  prepare()
}
const cv = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c }
const TAU = Math.PI * 2, glowC = {}
export function glow(col) { // chấm sáng mềm, nhớ lại theo màu
  if (glowC[col]) return glowC[col]
  const c = cv(128), g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, `rgba(${col},1)`); q.addColorStop(0.25, `rgba(${col},.55)`); q.addColorStop(0.55, `rgba(${col},.17)`); q.addColorStop(1, `rgba(${col},0)`); g.fillStyle = q; g.fillRect(0, 0, 128, 128); return glowC[col] = c
}
export const puff = (g, col, x, y, r, ry = r) => g.drawImage(glow(col), x - r, y - ry, r * 2, ry * 2)
let plaza, shade, splat = [], patG = null
function prepare() {
  const rnd = (n => () => (n = (n * 16807) % 2147483647) / 2147483647)(4242)
  plaza = cv(640); let g = plaza.getContext('2d'); g.fillStyle = g.createPattern(IMG.ground1, 'repeat'); g.fillRect(0, 0, 640, 640)
  const m = cv(640), h = m.getContext('2d'); for (let i = 0; i < 150; i++) { const a = rnd() * TAU, r = Math.sqrt(rnd()) * 205; puff(h, '0,0,0', 320 + Math.cos(a) * r, 320 + Math.sin(a) * r, 60 + rnd() * 55) } g.globalCompositeOperation = 'destination-in'; g.drawImage(m, 0, 0)
  shade = cv(96); g = shade.getContext('2d'); for (let i = 0; i < 80; i++) { g.globalAlpha = 0.5; puff(g, i % 4 ? '6,5,10' : '60,20,14', rnd() * 96, rnd() * 96, 5 + rnd() * 13) }
  for (let k = 0; k < 4; k++) { const c = cv(128), q = c.getContext('2d'); for (let i = 0; i < 46; i++) { const a = rnd() * TAU, d = rnd() ** 2 * 54, r = (1 - d / 60) * 13 * rnd() + 1.5; q.fillStyle = `rgba(${60 + rnd() * 50 | 0},${4 + rnd() * 8 | 0},6,.75)`; q.beginPath(); q.ellipse(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, r * 1.4, r, a, 0, TAU); q.fill() } splat.push(c) }
}
export const splatter = (g, k, x, y, r, a) => { g.globalAlpha = a; g.drawImage(splat[k], x - r, y * PY - r * PY, r * 2, r * 2 * PY); g.globalAlpha = 1 }

export function ground(g, size, x0, y0, x1, y1) { // tọa độ thế giới, tự ép theo phối cảnh
  g.save(); g.scale(1, PY); g.fillStyle = '#050508'; g.fillRect(x0, y0, x1 - x0, y1 - y0)
  const a = Math.max(0, x0), b = Math.max(0, y0), c = Math.min(size, x1), d = Math.min(size, y1)
  if (c > a && d > b) {
    patG ??= g.createPattern(IMG.ground0, 'repeat'); patG.setTransform(new DOMMatrix().scale(0.62)); g.fillStyle = patG; g.fillRect(a, b, c - a, d - b)
    g.drawImage(shade, 0, 0, size, size)
    for (const [ex, ey, w, h, gx, gy] of [[0, 0, 130, size, 1, 0], [size - 130, 0, 130, size, -1, 0], [0, 0, size, 130, 0, 1], [0, size - 130, size, 130, 0, -1]]) { const X = gx < 0 ? size : 0, Y = gy < 0 ? size : 0, q = g.createLinearGradient(X, Y, X + gx * 130, Y + gy * 130); q.addColorStop(0, '#050508'); q.addColorStop(1, 'rgba(5,5,8,0)'); g.fillStyle = q; g.fillRect(ex, ey, w, h) }
  }
  g.restore()
}
export const stones = (g, x, y, r) => g.drawImage(plaza, x - r, (y - r) * PY, r * 2, r * 2 * PY)
export function pond(g, n, t) {
  const y = n.y * PY, r = n.r; g.fillStyle = 'rgba(10,8,8,.55)'; el(g, n.x, y, r + 11, (r + 11) * PY); g.fillStyle = '#2b2a24'; el(g, n.x, y, r + 5, (r + 5) * PY)
  const q = g.createRadialGradient(n.x - r * 0.2, y - r * 0.3, r * 0.1, n.x, y, r); q.addColorStop(0, '#3d5a57'); q.addColorStop(0.55, '#1c3033'); q.addColorStop(1, '#0c1518'); g.fillStyle = q; el(g, n.x, y + 2, r, r * PY)
  g.strokeStyle = 'rgba(170,205,200,.16)'; g.lineWidth = 1.3; for (let i = 0; i < 3; i++) { const k = (t * 0.17 + i / 3 + n.x) % 1; g.globalAlpha = 1 - k; g.beginPath(); g.ellipse(n.x + Math.sin(i * 4 + n.y) * r * 0.3, y + Math.cos(i * 3) * r * 0.2, k * r * 0.5, k * r * 0.5 * PY, 0, 0, TAU); g.stroke() } g.globalAlpha = 1
}
const el = (g, x, y, a, b) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, TAU); g.fill() }
export const shadow = (g, x, y, r, a = 0.75) => { g.globalAlpha = a; puff(g, '0,0,0', x, y * PY, r * 1.5, r * 1.5 * PY); g.globalAlpha = 1 }

function put(g, img, f, s, x, y, k = 1, ky = k) { g.drawImage(img, f[0], f[1], f[2], f[3], x - f[4] * s * k, y - f[5] * s * ky, f[2] * s * k, f[3] * s * ky) }
// Khung hình: 0 đứng, 1-8 đi, 9-12 đánh
export function unit(g, name, x, y, aim, frame, o = {}) {
  const M = META[name], d = ((Math.round(aim / TAU * M.D) % M.D) + M.D) % M.D, f = o.down ? M.fr[M.D * FRAMES] : M.fr[d * FRAMES + frame], yy = y * PY - (o.z || 0)
  if (o.alpha !== undefined) g.globalAlpha = o.alpha
  put(g, IMG[name], f, M.s, x, yy, 1, o.ky || 1)
  if (o.flash > 0) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(1, o.flash); put(g, IMG[name], f, M.s, x, yy); g.globalCompositeOperation = 'source-over' }
  g.globalAlpha = 1
}
export const prop = (g, k, x, y, s = 1, z = 0) => put(g, IMG.props, META.props.fr[k], META.props.s, x, y * PY - z, s)

export function flames(g, x, y, t, life, s = 1) { // lửa: nhiều đốm sáng cộng dồn, đổi màu từ vàng sang đỏ khi bay lên
  g.save(); g.globalCompositeOperation = 'lighter'; const yy = y * PY
  g.globalAlpha = 0.5; puff(g, '255,96,22', x, yy - 10 * s, 95 * s * (0.6 + life * 0.5), 70 * s * (0.6 + life * 0.5))
  for (let i = 0; i < 34; i++) { const k = (t * (0.75 + (i % 5) * 0.13) + i * 0.381) % 1, w = (1 - k) * 21 * s, h = (0.45 + life * 0.75) * 92 * s; g.globalAlpha = (1 - k) * 0.55; puff(g, k < 0.25 ? '255,214,120' : k < 0.55 ? '255,132,34' : '216,48,14', x + Math.sin(i * 2.4) * w + Math.sin(t * 6 + k * 7 + i) * 5 * s * k, yy - 5 * s - k * h, (19 * (1 - k) + 4) * s * (0.6 + life * 0.5)) }
  for (let i = 0; i < 12; i++) { const k = (t * 0.31 + i * 0.27) % 1; g.globalAlpha = (1 - k) * life; puff(g, '255,150,60', x + Math.sin(i * 5 + t * 1.3 + k * 4) * (14 + k * 42) * s, yy - 20 * s - k * 170 * s, 3.4 * s) }
  g.restore()
}
export function crescent(g, x, y, r, a, k, col, w = 1.15) { // vệt chém
  g.save(); g.translate(x, y * PY - 20); g.scale(1, PY); g.globalCompositeOperation = 'lighter'; g.rotate(a - w + k * w * 0.9)
  for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(0, 0, r - i * 7, 0, w * 1.5); g.arc(-r * 0.12, -r * 0.05, r * 0.78 - i * 5, w * 1.45, 0.12, true); g.closePath(); g.globalAlpha = (1 - k) * [0.32, 0.3, 0.35][i]; g.fillStyle = i === 2 ? '#fff' : col; g.fill() }
  g.restore()
}
export function ring(g, x, y, r, col, a, w = 4) { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = a; g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.ellipse(x, y * PY, r, r * PY, 0, 0, TAU); g.stroke(); g.globalAlpha = a * 0.35; g.lineWidth = w * 3.5; g.stroke(); g.restore() }
export function sigil(g, x, y, r, t, col, a) { // vòng phép có hoa văn
  g.save(); g.translate(x, y * PY); g.scale(1, PY); g.rotate(t * 0.5); g.globalCompositeOperation = 'lighter'; g.strokeStyle = col; g.globalAlpha = a; g.lineWidth = 2.5; for (const k of [1, 0.9, 0.5]) { g.beginPath(); g.arc(0, 0, r * k, 0, TAU); g.stroke() } for (let j = 0; j < 2; j++) { g.beginPath(); for (let i = 0; i <= 4; i++) { const q = i * TAU / 4 + j * TAU / 8; g[i ? 'lineTo' : 'moveTo'](Math.cos(q) * r * 0.9, Math.sin(q) * r * 0.9) } g.stroke() } for (let i = 0; i < 16; i++) { const q = i * TAU / 16; g.beginPath(); g.moveTo(Math.cos(q) * r * 0.92, Math.sin(q) * r * 0.92); g.lineTo(Math.cos(q) * r, Math.sin(q) * r); g.stroke() } g.restore()
}
export function bolt(g, x, y, k, seed) { g.save(); g.globalCompositeOperation = 'lighter'; const yy = y * PY; for (const [w, c] of [[11, 'rgba(255,200,90,.3)'], [4, 'rgba(255,230,150,.8)'], [1.6, '#fff']]) { g.globalAlpha = 1 - k; g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(x + Math.sin(seed) * 40, yy - 420); for (let i = 1; i < 9; i++) g.lineTo(x + Math.sin(seed * 7 + i * 12.9) * 26 * (1 - i / 9), yy - 420 + i * 47); g.lineTo(x, yy); g.stroke() } puff(g, '255,220,130', x, yy, 60, 40); g.restore() }

// ---------- Biểu tượng kỹ năng ----------
const P = {
  shield: 'M32 8 L54 16 V32 C54 46 44 54 32 59 C20 54 10 46 10 32 V16 Z M32 17 V49 M19 30 H45', thorn: 'M32 14 L36 27 L50 18 L41 32 L56 38 L40 40 L44 55 L32 44 L20 55 L24 40 L8 38 L23 32 L14 18 L28 27 Z', quake: 'M8 40 L22 36 L28 46 L36 34 L42 44 L56 38 M32 6 V28 M22 20 L32 31 L42 20 M14 52 L22 48 M50 52 L42 49', whirl: 'M32 32 C32 22 46 22 46 34 C46 50 18 50 18 30 C18 10 54 8 57 32 M32 32 C26 32 26 40 32 40', sword: 'M50 8 L54 12 L28 40 L22 34 Z M16 36 L28 48 M20 44 L9 55', heart: 'M32 55 C8 38 8 14 22 14 C28 14 32 20 32 24 C32 20 36 14 42 14 C56 14 56 38 32 55 Z', drop: 'M32 7 C44 24 50 32 50 41 C50 52 42 57 32 57 C22 57 14 52 14 41 C14 32 20 24 32 7 Z M24 42 C24 48 28 50 32 50', arrow: 'M10 54 L50 14 M36 11 L53 11 L53 28 M10 54 L10 43 M10 54 L21 54', frost: 'M32 7 V57 M10 20 L54 44 M54 20 L10 44 M25 11 L32 18 L39 11 M25 53 L32 46 L39 53 M11 29 L20 26 L18 16 M53 35 L44 38 L46 48', rain: 'M16 8 L22 34 M17 28 L23 36 L26 27 M32 14 L36 46 M31 39 L36 48 L41 39 M46 8 L50 32 M45 26 L50 35 L55 26 M10 54 H54', crit: 'M6 32 C16 16 48 16 58 32 C48 48 16 48 6 32 Z M32 24 A8 8 0 1 0 32.1 24 M32 6 V14 M32 50 V58', hammer: 'M14 12 H44 V28 H14 Z M44 16 L54 20 L44 24 M29 28 V57', wall: 'M8 18 H56 V54 H8 Z M8 30 H56 M8 42 H56 M24 18 V30 M42 18 V30 M16 30 V42 M34 30 V42 M50 30 V42 M24 42 V54 M42 42 V54 M8 18 V10 H18 V18 M27 18 V10 H37 V18 M46 18 V10 H56 V18', bomb: 'M28 22 A18 18 0 1 0 28.1 22 M36 24 L42 16 M42 16 C46 8 54 12 52 18 M50 8 L54 4 M56 14 L61 13', flame: 'M32 6 C38 20 52 26 50 42 C48 54 40 58 32 58 C22 58 14 52 14 40 C14 32 20 28 22 20 C27 24 28 28 28 32 C34 26 34 16 32 6 Z M32 56 C26 52 26 46 32 38 C38 46 38 52 32 56 Z', sun: 'M32 21 A11 11 0 1 0 32.1 21 M32 5 V14 M32 50 V59 M5 32 H14 M50 32 H59 M13 13 L19 19 M45 45 L51 51 M51 13 L45 19 M19 45 L13 51', bolt: 'M38 5 L14 36 H30 L24 59 L50 26 H34 Z', boot: 'M20 8 H36 V34 L54 44 V54 H18 Z M4 20 H14 M2 32 H14 M6 44 H14', dagger: 'M32 5 L39 16 L37 40 H27 L25 16 Z M18 40 H46 M32 40 V57', poison: 'M32 9 C42 22 47 28 47 37 C47 46 40 51 32 51 C24 51 17 46 17 37 C17 28 22 22 32 9 Z M27 34 L27 38 M37 34 L37 38 M10 57 H54', hood: 'M10 57 C10 24 18 7 32 7 C46 7 54 24 54 57 L42 49 C46 28 40 21 32 21 C24 21 18 28 22 49 Z M27 35 L30 37 M37 35 L34 37', skull: 'M32 8 C16 8 10 20 12 32 C13 38 18 40 20 42 V53 H44 V42 C46 40 51 38 52 32 C54 20 48 8 32 8 Z M20 28 A5 5 0 1 0 28 28 A5 5 0 1 0 20 28 M36 28 A5 5 0 1 0 44 28 A5 5 0 1 0 36 28 M28 53 V46 M36 53 V46 M32 36 V40', bag: 'M24 14 H40 L37 22 C52 30 56 58 32 58 C8 58 12 30 27 22 Z M24 14 L20 7 M40 14 L44 7 M32 32 L38 40 L32 48 L26 40 Z', clock: 'M32 8 A24 24 0 1 0 32.1 8 M32 18 V33 L42 40', cross: 'M27 8 H37 V24 H52 V34 H37 V57 H27 V34 H12 V24 H27 Z', tower: 'M20 56 L23 26 H41 L44 56 Z M17 26 V12 H24 V17 H29 V12 H35 V17 H40 V12 H47 V26 Z M29 56 V44 H35 V56', ghost: 'M14 56 V28 C14 2 50 2 50 28 V56 L42 49 L36 56 L28 49 L22 56 Z M26 26 V31 M38 26 V31'
}
export const SKILL_ICON = [['shield', 'quake', 'whirl'], ['arrow', 'frost', 'rain'], ['hammer', 'bomb', 'flame'], ['cross', 'sun', 'bolt'], ['boot', 'dagger', 'hood']]
const ST = { arm: 'shield', qdur: 'shield', thorn: 'thorn', undying: 'skull', stun: 'quake', hp: 'heart', quake: 'quake', dmg: 'sword', leech: 'drop', gale: 'whirl', aspd: 'arrow', pierce: 'arrow', crit: 'crit', multi: 'arrow', chill: 'frost', rng: 'crit', shatter: 'frost', qn: 'arrow', storm: 'rain', bhp: 'wall', bcost: 'hammer', cdr: 'clock', fort: 'tower', bomb: 'bomb', cluster: 'bomb', ttl: 'flame', twin: 'flame', aura: 'sun', heal: 'cross', ward: 'shield', zdur: 'sun', holy: 'flame', bolts: 'bolt', shock: 'bolt', spd: 'boot', gath: 'bag', ghost: 'ghost', poison: 'poison', volley: 'dagger', hide: 'hood', exec: 'skull' }
export const nodeIcon = (role, i, st) => st.e ? SKILL_ICON[role][1] : st.r ? SKILL_ICON[role][2] : role === 4 && st.aspd ? 'dagger' : ST[Object.keys(st)[0]]
export const svg = (k, col) => `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="${P[k]}" fill="${col}" fill-opacity=".28" stroke="${col}" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round" fill-rule="evenodd"/></svg>`
