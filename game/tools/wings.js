// Sáu bộ cánh thưởng khi hạ trùm. Mỗi bên cánh render riêng để vẽ được trước hoặc sau lưng nhân vật
import { T, reseed, metal, leather, flesh, bone, fabric, glow, add, grp, ball, cone, horn, plate } from './kit.js'
const V2 = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)
const at = (pts, t) => { const c = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))); return c.getPointAt(t).toArray() }
// Lông vũ: phiến dài hơi cong, đầu nhọn, chĩa xuống theo trục -y
const quill = (l, w) => plate([[0, 0.02], [w * 0.8, -l * 0.25], [w, -l * 0.62], [w * 0.35, -l * 0.94], [0, -l], [-w * 0.5, -l * 0.86], [-w * 0.8, -l * 0.5], [-w * 0.5, -l * 0.12]], 0.01, 0.006)
function feathers(g, s, arm, M, o) { // ba lớp lông xếp như ngói: lớp dài nằm sau, lớp ngắn phủ trước
  for (const [n, l0, l1, w, z, m] of o.rows) for (let i = 0; i < n; i++) { const t = i / (n - 1), p = at(arm, 0.08 + t * 0.92), l = l0 + (l1 - l0) * Math.sin(t * 1.75), a = (o.a0 + (o.a1 - o.a0) * t ** 1.3) * s, f = grp(g, [p[0], p[1], p[2] + z - i * 0.004], [0.1, 0, a]); add(f, quill(l, w), m); if (o.tip && l > 0.4) add(f, plate([[0, -l * 0.55], [w * 0.35, -l * 0.8], [0, -l * 1.02], [-w * 0.3, -l * 0.78]], 0.022, 0.004), o.tip) }
}
function web(g, arm, tips, mat, s, sag = 0.16) { // màng da căng giữa các ngón, mép dưới võng
  const root = [0, -0.34 * 1, -0.02], ends = [...tips, root], hub = at(arm, 0.62)
  for (let i = 0; i < ends.length - 1; i++) { const a = ends[i], b = ends[i + 1], n = 10, m = 7, pos = [], uv = [], ix = []
    for (let j = 0; j <= m; j++) for (let k = 0; k <= n; k++) { const u = k / n, v = j / m, e = V2(a, b, u), q = V2(i === ends.length - 2 ? V2(hub, [0, 0.05, 0], u) : hub, e, v * (1 - sag * Math.sin(u * Math.PI) * 1.6)); q[2] -= Math.sin(u * Math.PI) * v * 0.06; pos.push(...q); uv.push(u, v) }
    for (let j = 0; j < m; j++) for (let k = 0; k < n; k++) { const q = j * (n + 1) + k; ix.push(q, q + 1, q + n + 1, q + 1, q + n + 2, q + n + 1) }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setIndex(ix); geo.computeVertexNormals(); add(g, geo, mat) }
}
const BUILD = [
  (g, s, X) => { const arm = X([[0, 0, 0], [0.3, 0.3, -0.05], [0.72, 0.42, -0.1], [1.12, 0.22, -0.14]]), M = metal('#4a3630', 0.6), D = metal('#271c1a', 0.7), hot = glow('#ff6a1a', 3) // tro tàn
    feathers(g, s, arm, M, { a0: 0.05, a1: 1.25, tip: hot, rows: [[11, 0.62, 0.98, 0.075, -0.03, D], [9, 0.36, 0.55, 0.07, 0.0, M], [7, 0.18, 0.28, 0.06, 0.025, D]] }); add(g, horn(arm, 0.05, 0.018, 24), D); for (let i = 1; i < 6; i++) add(g, ball(0.024), hot, at(arm, i / 6).map((v, k) => v + (k === 2 ? 0.05 : 0))) },
  (g, s, X) => { const arm = X([[0, 0, 0], [0.26, 0.36, -0.04], [0.62, 0.56, -0.1], [0.95, 0.42, -0.16]]), B = bone('#d2bd94'), F = flesh('#8a1f1c'), hot = glow('#ff2418', 2.4) // xương máu
    add(g, horn(arm, 0.062, 0.026, 26, 0.18), B); for (let i = 0; i < 7; i++) { const t = 0.12 + i * 0.145, p = at(arm, t), l = 0.42 + Math.sin(t * 2.6) * 0.52, e = [p[0] + s * (0.05 + t * 0.42), p[1] - l, p[2] - 0.04]; add(g, horn([p, [p[0] + s * (0.16 + t * 0.14), p[1] - l * 0.45, p[2] - 0.1], e], 0.036, 0.004, 16, 0.12), B); if (i < 6) { const q = at(arm, t + 0.145); for (let k = 0; k < 3; k++) { const h = l * (0.16 + k * 0.17); add(g, horn([[p[0] + s * h * 0.25, p[1] - h, p[2] - 0.03], [(p[0] + q[0]) / 2 + s * h * 0.25, (p[1] + q[1]) / 2 - h - 0.09, p[2] - 0.05], [q[0] + s * h * 0.27, q[1] - h, q[2] - 0.03]], 0.024, 0.016, 8), F) } } add(g, ball(0.032), i % 2 ? hot : F, p) }
    for (const t of [0.35, 0.68, 0.98]) { const p = at(arm, t); add(g, horn([p, [p[0] + s * 0.03, p[1] + 0.13, p[2]], [p[0] + s * 0.12, p[1] + 0.22, p[2] + 0.03]], 0.04, 0.003, 10), B) } },
  (g, s, X) => { const arm = X([[0, 0, 0], [0.26, 0.3, -0.04], [0.6, 0.52, -0.08], [0.74, 0.55, -0.1]]), H = leather('#3a2c30'), W = flesh('#6b2f38'), B = bone('#cbb68e'); W.side = T.DoubleSide // sói đêm: cánh dơi có lông gáy
    const tips = X([[1.28, 0.3, -0.16], [1.12, -0.24, -0.14], [0.72, -0.56, -0.1], [0.34, -0.62, -0.06]]); web(g, arm, tips, W, s); add(g, horn(arm, 0.056, 0.03, 20), H); const hub = at(arm, 0.96); for (const e of tips) { add(g, horn([hub, V2(hub, e, 0.5).map((v, k) => v + (k === 1 ? 0.05 : 0)), e], 0.03, 0.006, 16), H); add(g, horn([e, [e[0] + s * 0.03, e[1] - 0.05, e[2]], [e[0] + s * 0.03, e[1] - 0.12, e[2] + 0.02]], 0.018, 0.002, 6), B) }
    add(g, horn([hub, [hub[0], hub[1] + 0.12, hub[2]], [hub[0] - s * 0.08, hub[1] + 0.22, hub[2] + 0.04]], 0.036, 0.003, 10), B); for (let i = 0; i < 16; i++) { const p = at(arm, i / 16); add(g, cone(0.03, 0.17, 5), leather(i % 3 ? '#4a3a38' : '#6a5648'), [p[0], p[1] + 0.045, p[2] + 0.02], [0.2, 0, s * (-0.5 - i * 0.03)]) } },
  (g, s, X) => { const cr = glow('#a85cff', 1.6), hi = glow('#e6c8ff', 2.4), D = metal('#3b2a55', 0.25), hub = X([[0.1, 0.1, -0.05]])[0]; add(g, ball(0.05), hi, hub) // pha lê bay lơ lửng
    for (let i = 0; i < 8; i++) { const t = i / 7, a = 1.0 - t * 2.35, r = 0.38 + Math.sin(t * 2.7) * 0.14, l = 0.82 - Math.abs(t - 0.32) * 0.62, m = X([[Math.cos(a) * (r + l * 0.42), Math.sin(a) * (r + l * 0.42) + 0.12, -0.08 - t * 0.04]])[0], c = grp(g, m, [0, 0, s * (a - Math.PI / 2)]); add(c, new T.OctahedronGeometry(1), D, [0, 0, 0], [0, 0.5, 0], [0.078, l * 0.52, 0.045]); add(c, new T.OctahedronGeometry(1), cr, [0, l * 0.08, 0.012], [0, 0.5, 0], [0.05, l * 0.36, 0.046]); add(c, new T.OctahedronGeometry(1), hi, [0, l * 0.2, 0.03], [0, 0.3, 0], [0.018, l * 0.2, 0.03]) }
    for (let i = 0; i < 5; i++) { const a = 0.9 - i * 0.5; add(g, new T.OctahedronGeometry(0.034), hi, X([[Math.cos(a) * 0.3, Math.sin(a) * 0.3 + 0.12, 0.01]])[0]) } },
  (g, s, X) => { const arm = X([[0, 0, 0], [0.24, 0.42, -0.04], [0.62, 0.74, -0.08], [1.05, 0.72, -0.12]]), W = fabric('#f4efe2'), W2 = fabric('#d8cdb4'), G = metal('#d9a441', 0.25), hot = glow('#ffd36a', 2.2) // cánh thánh
    feathers(g, s, arm, W, { a0: 0, a1: 0.95, tip: null, rows: [[13, 0.7, 1.22, 0.075, -0.03, W], [11, 0.42, 0.68, 0.07, 0.0, W2], [9, 0.2, 0.34, 0.06, 0.028, W]] }); add(g, horn(arm, 0.048, 0.02, 24), G); for (let i = 0; i < 7; i++) add(g, ball(0.026), hot, at(arm, 0.08 + i * 0.15).map((v, k) => v + (k === 2 ? 0.05 : 0))) },
  (g, s, X) => { const arm = X([[0, 0, 0], [0.24, 0.42, -0.04], [0.62, 0.78, -0.08], [0.8, 0.84, -0.1]]), H = metal('#251a2e', 0.4), W = flesh('#3b1350'), hot = glow('#c03cff', 2.6), G = metal('#c08a2e', 0.3); W.side = T.DoubleSide // ma vương
    const tips = X([[1.5, 0.62, -0.2], [1.42, 0.02, -0.18], [1.05, -0.48, -0.14], [0.6, -0.76, -0.1], [0.28, -0.72, -0.06]]); web(g, arm, tips, W, s, 0.2); add(g, horn(arm, 0.07, 0.04, 22, 0.1), H); const hub = at(arm, 0.97); for (const e of tips) { add(g, horn([hub, V2(hub, e, 0.5).map((v, k) => v + (k === 1 ? 0.07 : 0)), e], 0.036, 0.008, 18, 0.14), H); const m = V2(hub, e, 0.5); add(g, horn([V2(hub, e, 0.1).map((v, k) => v + (k === 2 ? 0.03 : k === 1 ? 0.03 : 0)), [m[0], m[1] + 0.07, m[2] + 0.034], V2(hub, e, 0.9).map((v, k) => v + (k === 2 ? 0.02 : 0))], 0.011, 0.004, 14), hot); add(g, horn([e, [e[0] + s * 0.05, e[1] - 0.05, e[2]], [e[0] + s * 0.04, e[1] - 0.16, e[2] + 0.03]], 0.026, 0.002, 8), G) }
    for (const [t, h] of [[0.4, 0.24], [0.7, 0.3], [0.97, 0.4]]) { const p = at(arm, t); add(g, horn([p, [p[0] - s * 0.01, p[1] + h * 0.6, p[2]], [p[0] - s * 0.13, p[1] + h, p[2] + 0.05]], 0.046, 0.003, 12, 0.1), t > 0.9 ? G : H) } }
]
export const WINGS = BUILD.length, FLAP = 7
// s: 1 hoặc -1 là bên nào, k từ 0 (vươn cao) tới 1 (quạt xuống)
export function wing(kind, s) {
  reseed(11 + kind); const root = new T.Group(), hold = grp(root, [s * 0.09, 1.33, -0.24]), g = grp(hold); BUILD[kind](g, s, pts => pts.map(([x, y, z]) => [x * s, y, z])); g.scale.setScalar([0.86, 1, 1, 1, 0.84, 0.94][kind])
  return { root, pose: k => { hold.rotation.set(-0.12 - k * 0.12, s * (0.62 - k * 0.34), s * (0.2 - k * 0.52)) } }
}
