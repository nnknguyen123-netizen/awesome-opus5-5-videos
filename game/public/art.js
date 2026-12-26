// Toàn bộ hình vẽ của game, vẽ bằng Canvas nên không cần tải ảnh nào.
const TAU = Math.PI * 2
export const COL = ['#4f7fd6', '#3f9a4d', '#e08a2c', '#e76f8f', '#8a62c9']
const LINE = '#2b2130'
const el = (g, x, y, a, b, f, r = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, TAU); g.fillStyle = f; g.fill() }
const poly = (g, pts, f, s) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fillStyle = f; g.fill(); if (s) { g.strokeStyle = s; g.stroke() } }
const box = (g, x, y, w, h, r, f, s) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = f; g.fill(); if (s) { g.strokeStyle = s; g.stroke() } }
const line = (g, a, b, c, d, col, w) => { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.strokeStyle = col; g.lineWidth = w; g.stroke() }

function weapon(g, role, swing) {
  g.lineWidth = 2; g.strokeStyle = LINE
  if (role === 0) { g.rotate(-1.1 * swing); box(g, 12, -3, 26, 6, 2, '#dfe6ee', LINE); box(g, 9, -7, 4, 14, 2, '#a8712f', LINE) }
  if (role === 1) { g.beginPath(); g.arc(8, 0, 15, -1.2, 1.2); g.strokeStyle = '#7b4a22'; g.lineWidth = 4; g.stroke(); line(g, 13, -14, 13 - swing * 8, 0, '#fff', 1); line(g, 13 - swing * 8, 0, 13, 14, '#fff', 1) }
  if (role === 2) { g.rotate(-1.3 * swing); line(g, 6, 0, 26, 0, '#8a5a2b', 5); box(g, 21, -10, 10, 20, 2, '#9aa3ad', LINE) }
  if (role === 3) { line(g, 6, 0, 26, 0, '#8a5a2b', 4); el(g, 29, 0, 6 + swing * 3, 6 + swing * 3, '#8ff0c4') }
  if (role === 4) { g.rotate(-1.2 * swing); poly(g, [[12, -4], [28, 0], [12, 4]], '#e9eef4', LINE); box(g, 7, -3, 6, 6, 1, '#6b4a2a') }
}
export function hero(g, x, y, role, o = {}) {
  const { aim = 0, walk = 0, swing = 0, down = 0, s = 1, shield = 0 } = o, left = Math.cos(aim) < 0
  g.save(); g.translate(x, y); g.scale(s, s); g.lineJoin = g.lineCap = 'round'
  el(g, 0, 13, 15, 6, 'rgba(20,10,30,.28)')
  if (down) { g.translate(0, 6); g.rotate(1.45); g.globalAlpha *= 0.85 }
  const bob = Math.abs(Math.sin(walk)) * 3; g.translate(0, -bob)
  if (shield) { g.beginPath(); g.arc(0, -4, 27, 0, TAU); g.fillStyle = 'rgba(120,180,255,.25)'; g.fill(); g.strokeStyle = '#a9d0ff'; g.lineWidth = 2; g.stroke() }
  const leg = Math.sin(walk) * 4; box(g, -9, 6 + leg * .5 + bob, 7, 8, 3, '#4a3440'); box(g, 2, 6 - leg * .5 + bob, 7, 8, 3, '#4a3440')
  if (!down && Math.sin(aim) < -0.3) { g.save(); g.rotate(aim); weapon(g, role, swing); g.restore() }
  g.lineWidth = 2
  box(g, -12, -8, 24, 19, 8, COL[role], LINE); box(g, -12, 3, 24, 4, 0, 'rgba(0,0,0,.22)')
  g.save(); if (left) g.scale(-1, 1)
  g.beginPath(); g.arc(0, -15, 12, 0, TAU); g.fillStyle = '#ffd9b0'; g.fill(); g.strokeStyle = LINE; g.stroke()
  if (down) { line(g, 1, -17, 5, -13, LINE, 1.6); line(g, 5, -17, 1, -13, LINE, 1.6) } else { el(g, 2, -14, 1.7, 2.6, LINE); el(g, 8, -14, 1.7, 2.6, LINE); el(g, -1, -9.5, 2.4, 1.5, '#ff9d8a') }
  g.lineWidth = 2; g.strokeStyle = LINE
  if (role === 0) { g.beginPath(); g.arc(0, -17, 13, Math.PI, 0); g.closePath(); g.fillStyle = '#b9c6d6'; g.fill(); g.stroke(); box(g, -2, -36, 4, 9, 2, '#e34b4b', LINE) }
  if (role === 1) poly(g, [[-14, -14], [-10, -29], [4, -30], [15, -19], [2, -21]], '#2f7a3d', LINE)
  if (role === 2) { g.beginPath(); g.arc(0, -19, 12, Math.PI, 0); g.closePath(); g.fillStyle = '#ffc93c'; g.fill(); g.stroke(); box(g, -13, -21, 29, 4, 2, '#ffc93c', LINE) }
  if (role === 3) { poly(g, [[-19, -18], [0, -35], [19, -18]], '#f3dfa4', LINE); line(g, -9, -20, 0, -33, '#cdb36c', 1); line(g, 9, -20, 0, -33, '#cdb36c', 1) }
  if (role === 4) { box(g, -13, -24, 26, 6, 3, '#e34b4b', LINE); poly(g, [[-12, -23], [-25, -26 + Math.sin(walk) * 3], [-22, -17]], '#e34b4b', LINE) }
  g.restore()
  if (!down && Math.sin(aim) >= -0.3) { g.save(); g.translate(0, 0); g.rotate(aim); weapon(g, role, swing); g.restore() }
  g.restore()
}

export function monster(g, x, y, ty, t, id, face = 0) {
  g.save(); g.translate(x, y); g.lineWidth = 2; g.strokeStyle = LINE; g.lineJoin = 'round'
  const p = Math.sin(t * 6 + id)
  if (ty === 0) {
    el(g, 0, 11, 16, 5, 'rgba(20,10,30,.3)')
    g.beginPath(); g.ellipse(0, -p * 2, 16 - p * 1.5, 14 + p * 2, 0, 0, TAU); g.fillStyle = '#6a4bb0'; g.fill(); g.stroke()
    el(g, -5, -8, 4, 2.5, 'rgba(255,255,255,.35)', -.5); el(g, -5, -1, 3, 4, '#fff36b'); el(g, 6, -1, 3, 4, '#fff36b'); el(g, -4, 0, 1.3, 2, LINE); el(g, 7, 0, 1.3, 2, LINE)
  } else if (ty === 1) {
    if (Math.cos(face) < 0) g.scale(-1, 1)
    el(g, 0, 12, 19, 5, 'rgba(20,10,30,.3)')
    const l = Math.sin(t * 14 + id) * 5
    for (const [a, b] of [[-11, l], [-6, -l], [7, l], [11, -l]]) line(g, a, 3, a + b, 12, '#39313f', 5)
    poly(g, [[-15, -4], [-29, -12 + p * 3], [-17, 4]], '#574c61', LINE)
    g.lineWidth = 2; g.strokeStyle = LINE; g.beginPath(); g.ellipse(-1, -1, 18, 9, 0, 0, TAU); g.fillStyle = '#574c61'; g.fill(); g.stroke()
    poly(g, [[8, -16], [12, -24], [17, -16], [30, -7], [18, 0], [8, -2]], '#6b5e76', LINE); el(g, 17, -11, 2.2, 2.2, '#ff5a4d')
  } else if (ty === 2) {
    el(g, 0, 14, 15, 5, 'rgba(20,10,30,.3)')
    box(g, -13, -16, 26, 30, 11, '#b8442f', LINE); poly(g, [[-11, -12], [-16, -26], [-4, -16]], '#ffd27a', LINE); poly(g, [[11, -12], [16, -26], [4, -16]], '#ffd27a', LINE)
    el(g, -5, -6, 3, 3, '#fff'); el(g, 5, -6, 3, 3, '#fff'); el(g, -5, -6, 1.4, 1.4, LINE); el(g, 5, -6, 1.4, 1.4, LINE); el(g, 0, 4, 6, 4 + p, '#ffb13d'); el(g, 0, 4, 3, 2 + p * .6, '#fff2b0')
  } else {
    el(g, 0, 40, 48, 14, 'rgba(20,10,30,.4)')
    for (const s of [-1, 1]) { g.save(); g.scale(s, 1); poly(g, [[18, -30], [34, -70 + p * 2], [40, -34]], '#d9c7a8', LINE); g.beginPath(); g.ellipse(47, 6 + p * 5, 13, 18, 0, 0, TAU); g.fillStyle = '#3d3340'; g.fill(); g.stroke(); g.restore() }
    box(g, -40, -42, 80, 82, 30, '#4a3e4d', LINE)
    g.lineWidth = 4; g.strokeStyle = '#ff7a2e'; g.beginPath(); g.moveTo(-26, 30); g.lineTo(-14, 12); g.lineTo(-20, 0); g.moveTo(22, 34); g.lineTo(14, 18); g.lineTo(26, 6); g.stroke()
    poly(g, [[-26, -22], [-6, -13], [-24, -8]], '#ffcf4a'); poly(g, [[26, -22], [6, -13], [24, -8]], '#ffcf4a')
    poly(g, [[-20, 6], [20, 6], [12, 20 + p * 2], [4, 12], [-4, 21 + p * 2], [-12, 12]], '#ff7a2e')
    poly(g, [[-22, -41], [-14, -58], [-6, -44], [0, -62], [6, -44], [14, -58], [22, -41]], '#ffc93c', LINE)
  }
  g.restore()
}

export function node(g, n, i) {
  g.save(); g.translate(n.x, n.y); g.lineWidth = 2; g.strokeStyle = LINE; g.lineJoin = 'round'
  if (n.ty === 0) {
    const s = 0.9 + (i % 5) * 0.07, c = ['#2f7d4f', '#3a8a4a', '#28704f'][i % 3]
    el(g, 3, 10, 24 * s, 9, 'rgba(20,10,30,.25)'); box(g, -5, -10, 10, 20, 3, '#7a4c2a', LINE)
    for (const [y, w] of [[-8, 26], [-24, 21], [-39, 15]]) poly(g, [[-w * s, y * s], [0, (y - 27) * s], [w * s, y * s]], c, LINE)
    poly(g, [[-13 * s, -41 * s], [0, -64 * s], [3, -41 * s]], 'rgba(255,255,255,.13)')
  } else if (n.ty === 1) {
    el(g, 3, 9, 23, 9, 'rgba(20,10,30,.25)'); poly(g, [[-20, 8], [-17, -9], [-4, -19], [12, -14], [20, 2], [16, 11], [-10, 13]], '#8d95a3', LINE); poly(g, [[-15, -8], [-4, -17], [6, -10], [-4, -4]], '#b9c1cc')
  } else {
    el(g, 0, 10, 19, 6, 'rgba(20,10,30,.25)')
    const open = n.hp <= 0
    if (open) box(g, -15, -20, 30, 12, 4, '#5e3a1e', LINE)
    box(g, -16, -8, 32, 18, 3, '#a4642d', LINE); if (!open) box(g, -16, -17, 32, 12, 6, '#c27a38', LINE)
    box(g, -3, -9, 6, 9, 2, open ? '#7d5a2a' : '#ffd45e', LINE)
  }
  g.restore()
}
export function pond(g, n) { el(g, n.x, n.y, n.r + 6, n.r + 4, '#c9b57e'); el(g, n.x, n.y, n.r, n.r - 2, '#3d9fb5'); el(g, n.x - n.r * .25, n.y - n.r * .3, n.r * .4, n.r * .14, 'rgba(255,255,255,.35)') }

export function building(g, k, x, y, aim = 0) {
  g.save(); g.translate(x, y); g.lineWidth = 2; g.strokeStyle = LINE; g.lineJoin = 'round'
  if (k === 0) { el(g, 0, 16, 22, 6, 'rgba(20,10,30,.25)'); for (let i = 0; i < 3; i++) poly(g, [[-20 + i * 13, 16], [-20 + i * 13, -14], [-13.5 + i * 13, -23], [-7 + i * 13, -14], [-7 + i * 13, 16]], i % 2 ? '#b07a43' : '#9c6838', LINE); box(g, -20, -4, 40, 5, 1, '#6d4524') }
  if (k === 1) {
    el(g, 0, 17, 22, 7, 'rgba(20,10,30,.3)'); poly(g, [[-15, 17], [-11, -16], [11, -16], [15, 17]], '#9aa3ad', LINE); line(g, -13, 4, 13, 4, '#6e7783', 2)
    box(g, -17, -26, 34, 12, 3, '#9c6838', LINE); poly(g, [[-20, -40], [0, -57], [20, -40]], '#d5493d', LINE); line(g, -13, -39, -13, -26, '#6d4524', 3); line(g, 13, -39, 13, -26, '#6d4524', 3)
    g.translate(0, -31); g.rotate(aim); line(g, -4, 0, 14, 0, LINE, 5)
  }
  if (k === 2) { box(g, -18, -14, 36, 32, 5, '#6d5a4a', LINE); for (let i = 0; i < 9; i++) { const a = -11 + (i % 3) * 11, b = -2 + Math.floor(i / 3) * 9; poly(g, [[a - 4, b + 3], [a, b - 9], [a + 4, b + 3]], '#dfe4ea', LINE) } }
  g.restore()
}

export function campfire(g, x, y, t, life = 1, s = 1) {
  g.save(); g.translate(x, y); g.scale(s, s); g.lineWidth = 2; g.strokeStyle = LINE; g.lineJoin = g.lineCap = 'round'
  el(g, 0, 8, 42, 20, 'rgba(20,10,30,.3)')
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; g.beginPath(); g.ellipse(Math.cos(a) * 33, 6 + Math.sin(a) * 16, 8, 6, 0, 0, TAU); g.fillStyle = i % 2 ? '#8d95a3' : '#767e8c'; g.fill(); g.stroke() }
  line(g, -20, 10, 18, 0, '#5b3820', 9); line(g, 20, 10, -18, 0, '#7a4c2a', 9)
  const h = 0.45 + life * 0.75
  for (const [w, k, c, o] of [[24, 62, '#e8432e', 0], [17, 46, '#ff8a2a', 1.7], [10, 30, '#ffd84f', 3.1], [5, 15, '#fff6cf', 4]]) {
    const q = Math.sin(t * 7 + o) * 5, hh = k * h * (1 + Math.sin(t * 11 + o * 2) * 0.07), ww = w * (.6 + life * .4)
    g.beginPath(); g.moveTo(-ww, 2); g.bezierCurveTo(-ww * 1.1, -hh * .5, -ww * .2 + q, -hh * .55, q, -hh); g.bezierCurveTo(ww * .4 + q, -hh * .55, ww * 1.1, -hh * .4, ww, 2); g.quadraticCurveTo(0, 12, -ww, 2); g.fillStyle = c; g.fill()
  }
  g.restore()
}
