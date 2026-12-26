import { T, R, reseed, metal, leather, fabric, flesh, bone, glow, add, grp, box, cyl, ball, cone, torus, lathe, dome, lumpy, muscle, horn, plate, cape, skirt, rig, humanPose } from './kit.js'
const PI = Math.PI

// Bộ giáp cơ bản, mỗi vai đổi màu, độ dày và thêm phụ kiện riêng
function armour(j, M, o = {}) {
  const { bulk = 1, sh = 1, tassets = true } = o, b = bulk
  add(j.chest, lathe([[0.001, 0.36], [0.1, 0.35], [0.2 * b, 0.31], [0.27 * b, 0.2], [0.285 * b, 0.08], [0.25 * b, -0.06], [0.2 * b, -0.2]], 32), M.steel, [0, 0, 0], [0, 0, 0], [1.08, 1, 0.78])
  for (const s of [-1, 1]) { add(j.chest, lumpy(ball(0.125 * b, 18), 0.01), M.steel, [s * 0.115 * b, 0.14, 0.135 * b], [0.1, 0, 0], [1, 0.85, 0.62]); add(j.chest, horn([[s * 0.24 * b, 0.28, 0.12], [s * 0.13, 0.12, 0.235 * b], [0, -0.07, 0.25 * b]], 0.016, 0.014), M.trim) }
  add(j.chest, plate([[0, 0.07], [0.05, 0], [0, -0.09], [-0.05, 0]], 0.03), M.trim, [0, 0.1, 0.235 * b])
  add(j.chest, ball(0.026, 12), M.gem, [0, 0.1, 0.265 * b])
  add(j.chest, torus(0.115, 0.032), M.trim, [0, 0.36, 0], [PI / 2, 0, 0]); add(j.chest, cyl(0.075, 0.09, 0.16), M.dark, [0, 0.4, 0])
  for (let i = 0; i < 3; i++) add(j.spine, cyl((0.215 - i * 0.008) * b, (0.235 - i * 0.004) * b, 0.075, 28), i % 2 ? M.steel : M.dark, [0, 0.13 - i * 0.055, 0], [0, 0, 0], [1.05, 1, 0.76])
  add(j.body, cyl(0.235 * b, 0.24 * b, 0.075, 28), M.leather, [0, 0.0, 0], [0, 0, 0], [1.06, 1, 0.8]); add(j.body, box(0.12, 0.1, 0.05), M.trim, [0, 0, 0.195 * b]); add(j.body, ball(0.03, 10), M.gem, [0, 0, 0.222 * b])
  for (const s of [-1, 1]) add(j.body, box(0.075, 0.09, 0.06), M.leather, [s * 0.17, -0.03, 0.15], [0, s * 0.6, 0])
  if (tassets) for (let i = 0; i < 7; i++) { const a = -1.9 + i * 0.633; for (let k = 0; k < 3; k++) add(j.body, plate([[-0.075, 0.05], [0.075, 0.05], [0.07, -0.045], [0, -0.07], [-0.07, -0.045]], 0.018, 0.008), k === 2 ? M.trim : M.steel, [Math.sin(a) * (0.25 + k * 0.022) * b, -0.08 - k * 0.075, Math.cos(a) * (0.205 + k * 0.022) * b], [-0.25, a, 0]) }
  for (const [k, s] of [['R', -1], ['L', 1]]) {
    const S = j['sh' + k], E = j['el' + k], H = j['ha' + k], th = j['th' + k], kn = j['kn' + k], ft = j['ft' + k]
    add(S, muscle(0.085 * b, 0.075 * b, 0.33), M.dark); add(S, cyl(0.082 * b, 0.075 * b, 0.13, 18), M.steel, [0, -0.2, 0])
    for (let i = 0; i < 4 && sh; i++) { const r = (0.2 - i * 0.022) * sh; const g = add(S, dome(r, 0.46), i % 2 ? M.steel2 || M.steel : M.steel, [s * (0.02 + i * 0.03), 0.045 - i * 0.062, 0], [0, 0, -s * (0.28 + i * 0.13)], [1, 0.8, 1.02]); add(g, torus(r * 0.99, 0.011), M.trim, [0, r * 0.12, 0], [PI / 2, 0, 0]) }
    add(E, ball(0.075 * b, 14), M.steel); add(E, cone(0.035, 0.11, 8), M.trim, [0, 0, -0.09], [-PI / 2, 0, 0])
    add(E, cyl(0.085 * b, 0.058 * b, 0.24, 18), M.steel, [0, -0.17, 0]); add(E, torus(0.084 * b, 0.012), M.trim, [0, -0.06, 0], [PI / 2, 0, 0]); add(E, torus(0.063 * b, 0.012), M.trim, [0, -0.28, 0], [PI / 2, 0, 0]); add(E, plate([[-0.03, 0.09], [0.03, 0.09], [0.015, -0.1], [-0.015, -0.1]], 0.02), M.trim, [s * 0.075 * b, -0.16, 0], [0, s * PI / 2, 0])
    add(H, box(0.085, 0.1, 0.1, 0.035), M.dark, [0, -0.045, 0.0]); add(H, box(0.092, 0.05, 0.105, 0.02), M.steel, [0, -0.02, 0])
    add(th, muscle(0.115 * b, 0.09 * b, 0.48), M.dark); add(th, cyl(0.12 * b, 0.092 * b, 0.27, 18), M.steel, [0, -0.25, 0.01]); add(th, torus(0.094 * b, 0.012), M.trim, [0, -0.38, 0.01], [PI / 2, 0, 0])
    add(kn, ball(0.095 * b, 14), M.steel, [0, 0, 0.02]); add(kn, cone(0.045, 0.12, 6), M.trim, [0, 0.02, 0.12], [PI / 2, 0, 0])
    add(kn, lathe([[0.075, 0], [0.1, -0.08], [0.105, -0.17], [0.075, -0.34], [0.085, -0.42]], 18), M.steel, [0, -0.02, 0], [0, 0, 0], b); add(kn, plate([[-0.035, 0], [0.035, 0], [0.012, -0.34], [-0.012, -0.34]], 0.025), M.trim, [0, -0.05, 0.095 * b])
    add(ft, box(0.125, 0.085, 0.27, 0.035), M.steel, [0, 0, 0.055]); add(ft, cone(0.05, 0.12, 8), M.trim, [0, -0.005, 0.22], [PI / 2, 0, 0], [1, 1, 0.6])
  }
}
const sword = (M, L = 0.95, w = 0.055, edge) => { const g = new T.Group(); add(g, plate([[-w, 0], [w, 0], [w * 0.82, L * 0.82], [0, L], [-w * 0.82, L * 0.82]], 0.014, 0.014), M.blade, [0, 0.12, 0]); add(g, box(0.018, L * 0.72, 0.046, 0.005), edge || M.dark, [0, 0.12 + L * 0.38, 0]); add(g, horn([[-0.21, 0.17, 0], [-0.12, 0.1, 0], [0, 0.1, 0], [0.12, 0.1, 0], [0.21, 0.17, 0]], 0.026, 0.02), M.trim); add(g, cyl(0.02, 0.023, 0.2, 10), M.leather); add(g, ball(0.038, 12), M.trim, [0, -0.13, 0]); add(g, ball(0.024, 10), M.gem, [0, 0.11, 0.03]); return g }
const spikes = (p, M, s, n, r) => { for (let i = 0; i < n; i++) { const a = -0.8 + i * 1.6 / (n - 1); add(p, cone(0.032, 0.2 - Math.abs(a) * 0.05, 8), M.trim, [s * (0.05 + r * 0.45), 0.1 + r * 0.32, Math.sin(a) * r * 0.75], [Math.sin(a) * 0.9, 0, -s * 0.55]) } }
const hood = (p, m, inner) => { add(p, lumpy(new T.SphereGeometry(0.185, 26, 18, 0.62, PI * 2 - 1.24, 0, PI * 0.78), 0.02, 7), m, [0, 0.07, -0.02], [-0.12, PI / 2, 0], [1, 1.12, 1]); add(p, horn([[-0.12, -0.06, 0.12], [-0.115, 0.1, 0.13], [0, 0.235, 0.115], [0.115, 0.1, 0.13], [0.12, -0.06, 0.12]], 0.024, 0.024), m); add(p, ball(0.135), inner, [0, 0.06, 0]); add(p, cone(0.1, 0.2, 12), m, [0, 0.16, -0.17], [-1.9, 0, 0]); add(p, skirt(0.13, 0.27, 0.17, { rag: 0.1, fold: 0.015 }), m, [0, -0.04, -0.01]) }
const eyes = (p, m, y = 0.06, z = 0.13, d = 0.045, r = 0.017) => { for (const s of [-1, 1]) add(p, ball(r, 8), m, [s * d, y, z], [0, 0, s * 0.35], [1.7, 0.75, 0.6]) }

export function knight() {
  reseed(1); const j = rig({ sh: 0.39 }), M = { steel: metal('#76808f', 0.34), steel2: metal('#4d5666', 0.4), dark: metal('#22252d', 0.55), trim: metal('#b98a3d', 0.3), leather: leather('#3a2417'), blade: metal('#c9d3de', 0.18, 0.4), gem: glow('#4fa8ff', 3) }
  armour(j, M, { bulk: 1.12, sh: 1.2 }); spikes(j.shR, M, -1, 3, 0.2); spikes(j.shL, M, 1, 3, 0.2)
  const h = j.head
  add(h, lathe([[0.001, 0.27], [0.07, 0.25], [0.13, 0.17], [0.15, 0.06], [0.145, -0.06], [0.12, -0.13]], 26), M.steel, [0, 0, 0], [0, 0, 0], [1, 1, 1.1]); add(h, plate([[-0.115, 0.03], [0, 0.06], [0.115, 0.03], [0.09, -0.1], [0, -0.17], [-0.09, -0.1]], 0.05, 0.02), M.steel2, [0, 0, 0.13])
  add(h, box(0.2, 0.022, 0.03, 0.008), M.gem, [0, 0.055, 0.166]); add(h, box(0.02, 0.32, 0.035, 0.01), M.trim, [0, 0.07, 0.16], [-0.12, 0, 0])
  for (const s of [-1, 1]) add(h, horn([[s * 0.12, 0.13, 0], [s * 0.27, 0.2, 0.02], [s * 0.31, 0.38, 0.06]], 0.045, 0.004, 22, 0.12), bone('#8d7a5c'))
  for (let i = 0; i < 9; i++) add(h, plate([[-0.02, 0], [0.02, 0], [0, 0.16]], 0.012), M.trim, [0, 0.24 - i * i * 0.0035, 0.09 - i * 0.034], [-0.35 - i * 0.16, PI / 2, 0], 0.75)
  add(j.chest, cape(0.52, 0.95, 1.25, { out: 0.34, s: 1 }), fabric('#1c3a72'), [0, 0.33, -0.2]); add(j.body, cape(0.24, 0.3, 0.62, { out: -0.08, s: 4, curve: 0.02 }), fabric('#1c3a72'), [0, -0.04, 0.27])
  add(j.haR, sword(M, 1.05, 0.066, glow('#3f8fff', 1.4)), null, [0, -0.05, 0.03], [PI / 2 - 0.25, 0, 0])
  const sd = grp(j.elL, [0.11, -0.2, 0.05], [0, 1.25, 0]); const pt = [[-0.26, 0.36], [0, 0.44], [0.26, 0.36], [0.27, 0.02], [0.15, -0.34], [0, -0.52], [-0.15, -0.34], [-0.27, 0.02]]
  add(sd, plate(pt.map(p => [p[0] * 1.1, p[1] * 1.08]), 0.03, 0.02), M.trim, [0, 0, 0.06]); add(sd, plate(pt, 0.05, 0.02), M.steel2, [0, 0, 0.075]); add(sd, plate([[0, 0.3], [0.05, 0.08], [0.18, 0.05], [0.05, -0.02], [0, -0.38], [-0.05, -0.02], [-0.18, 0.05], [-0.05, 0.08]], 0.03, 0.01), M.trim, [0, 0, 0.125]); add(sd, ball(0.05, 14), M.gem, [0, 0.05, 0.15]); for (const [x, y] of [[-0.19, 0.29], [0.19, 0.29], [0.2, 0], [-0.2, 0], [0, -0.42]]) add(sd, ball(0.024, 8), M.trim, [x, y, 0.13])
  return { j, pose: (a, t) => humanPose(j, a, t, { style: 'slash', base: { shL: [-0.35, 0, 0.3], elL: [-0.95, 0, 0], shR: [0.1, 0, -0.32] } }) }
}
export function archer() {
  reseed(2); const j = rig({ sh: 0.34 }), M = { steel: metal('#4c5a4a', 0.5), steel2: metal('#2f3b32', 0.5), dark: leather('#1e2019'), trim: metal('#9c7a45', 0.38), leather: leather('#4a2f1b'), blade: metal('#c9d3de', 0.2), gem: glow('#6dff7e', 2.6) }
  armour(j, M, { bulk: 0.92, sh: 0.86 }); const cl = fabric('#1f4029')
  hood(j.head, cl, fabric('#0b0d0b')); eyes(j.head, M.gem); add(j.head, plate([[-0.09, 0.02], [0.09, 0.02], [0.06, -0.1], [0, -0.14], [-0.06, -0.1]], 0.03, 0.015), M.leather, [0, 0.01, 0.12])
  add(j.chest, cape(0.5, 1.0, 1.18, { out: 0.42, s: 2.5, rag: 0.28 }), cl, [0, 0.32, -0.16]); add(j.body, skirt(0.25, 0.36, 0.42, { rag: 0.35, gap: 0.5, s: 2 }), cl, [0, -0.02, 0])
  for (let i = 0; i < 9; i++) add(j.shL, horn([[0.04, 0.12, -0.12 + i * 0.03], [0.15, 0.2 - (i % 3) * 0.03, -0.17 + i * 0.045], [0.24, 0.1, -0.2 + i * 0.052]], 0.022, 0.002, 8), leather('#5b4a35'))
  const q = grp(j.chest, [-0.1, 0.08, -0.24], [0.15, 0, -0.5]); add(q, cyl(0.085, 0.065, 0.58, 14), M.leather); add(q, torus(0.086, 0.014), M.trim, [0, 0.27, 0], [PI / 2, 0, 0]); for (let i = 0; i < 7; i++) { const a = i * 0.9, x = Math.cos(a) * 0.045, z = Math.sin(a) * 0.045; add(q, cyl(0.007, 0.007, 0.3, 5), M.leather, [x, 0.36, z]); for (const r of [0, PI / 2]) add(q, plate([[-0.026, 0], [0.026, 0], [0.018, 0.12], [-0.018, 0.12]], 0.004, 0.002), fabric('#b9c9a8'), [x, 0.4, z], [0, r, 0]) }
  const bw = grp(j.haL, [0, -0.06, 0.02], [PI / 2, 0, 0]); for (const s of [-1, 1]) { add(bw, horn([[0, 0, 0], [0, s * 0.25, 0.1], [0, s * 0.55, 0.02], [0, s * 0.72, -0.12], [0, s * 0.8, -0.05]], 0.035, 0.01, 26, 0.08), metal('#6b4a2a', 0.5)); for (let i = 1; i < 4; i++) add(bw, cone(0.02, 0.1, 6), M.trim, [0, s * (0.12 + i * 0.13), 0.1 - i * i * 0.004], [PI / 2 - s * 0.4, 0, 0]); const st = horn([[0, s * 0.76, -0.1], [0, s * 0.4, -0.13], [0, 0, -0.16]], 0.007, 0.007, 6); add(bw, st, M.gem) } add(bw, box(0.05, 0.18, 0.06), M.leather)
  return { j, pose: (a, t) => humanPose(j, a, t, { style: 'bow', base: { shL: [-0.25, 0, 0.3], elL: [-0.7, 0, 0] } }) }
}
export function smith() {
  reseed(3); const j = rig({ sh: 0.42, hip: 0.92, hw: 0.17 }), M = { steel: metal('#6d5040', 0.46), steel2: metal('#3b332f', 0.5), dark: leather('#241a14'), trim: metal('#c07a2f', 0.32), leather: leather('#52301a'), blade: metal('#8d8f95', 0.35), gem: glow('#ff7a1f', 3.4) }
  armour(j, M, { bulk: 1.3, sh: 1.22, tassets: false }); const h = j.head
  add(h, lathe([[0.001, 0.22], [0.09, 0.2], [0.155, 0.1], [0.165, -0.02], [0.14, -0.14]], 22), M.steel2, [0, 0, 0], [0, 0, 0], [1, 1, 1.08]); add(h, plate([[-0.13, 0.12], [0.13, 0.12], [0.14, -0.02], [0.08, -0.17], [-0.08, -0.17], [-0.14, -0.02]], 0.05, 0.02), M.steel, [0, 0, 0.13]); add(h, box(0.2, 0.05, 0.03, 0.012), M.gem, [0, 0.05, 0.175]); for (let i = -2; i <= 2; i++) add(h, box(0.012, 0.09, 0.03, 0.004), M.steel2, [i * 0.04, 0.05, 0.19]); for (let i = 0; i < 3; i++) add(h, box(0.11 - i * 0.02, 0.012, 0.02, 0.004), M.gem, [0, -0.045 - i * 0.032, 0.178])
  add(h, torus(0.165, 0.02), M.trim, [0, 0.1, 0], [PI / 2, 0, 0]); for (const s of [-1, 1]) add(h, cyl(0.045, 0.045, 0.05, 12), M.trim, [s * 0.165, 0.03, 0], [0, 0, PI / 2])
  const bp = grp(j.chest, [0, 0.08, -0.33]); add(bp, box(0.46, 0.5, 0.24, 0.06), M.steel2); add(bp, box(0.26, 0.2, 0.05), M.gem, [0, -0.06, -0.11]); for (let i = -3; i <= 3; i++) add(bp, box(0.02, 0.22, 0.05, 0.005), M.steel, [i * 0.04, -0.06, -0.13]); for (const s of [-1, 1]) { add(bp, cyl(0.055, 0.07, 0.42, 14), M.trim, [s * 0.15, 0.38, 0], [-0.12, 0, -s * 0.12]); add(bp, cyl(0.045, 0.045, 0.02, 14), M.gem, [s * 0.176, 0.59, -0.025], [-0.12, 0, -s * 0.12]) }
  add(j.body, cape(0.4, 0.5, 0.72, { out: -0.05, s: 4, curve: 0.05, fold: 0.02, rag: 0.12 }), M.leather, [0, -0.02, 0.27]); add(j.body, skirt(0.31, 0.38, 0.3, { rag: 0.2, gap: 0.6 }), M.dark, [0, 0, 0]); for (let i = 0; i < 26; i++) { const a = i / 26 * PI * 2; add(j.chest, horn([[Math.sin(a) * 0.2, 0.33, Math.cos(a) * 0.16], [Math.sin(a) * 0.29, 0.37, Math.cos(a) * 0.24], [Math.sin(a) * 0.33, 0.27 + R() * 0.05, Math.cos(a) * 0.28]], 0.032, 0.003, 7), leather('#6b5136')) }
  const hm = grp(j.haR, [0, -0.05, 0.03], [PI / 2 - 0.3, 0, 0]); add(hm, cyl(0.026, 0.03, 1.15, 12), M.leather, [0, 0.33, 0]); add(hm, box(0.42, 0.25, 0.25, 0.04), M.steel2, [0, 0.92, 0]); for (const s of [-1, 1]) { add(hm, box(0.07, 0.31, 0.31, 0.03), M.steel, [s * 0.2, 0.92, 0]); add(hm, box(0.035, 0.2, 0.2, 0.02), M.gem, [s * 0.235, 0.92, 0]) } add(hm, box(0.1, 0.28, 0.28, 0.02), M.trim, [0, 0.92, 0]); add(hm, cone(0.05, 0.18, 8), M.trim, [0, 1.13, 0]); add(hm, ball(0.045, 10), M.trim, [0, -0.25, 0])
  return { j, pose: (a, t) => humanPose(j, a, t, { style: 'smash', wide: 0.16, stride: 0.5, base: { shR: [-0.05, 0, -0.5], elR: [-0.75, 0, 0], haR: [0.15, 0, 0.55], shL: [-0.1, 0, 0.38] } }) }
}
export function priest() {
  reseed(4); const j = rig({ sh: 0.36 }), M = { steel: metal('#c9c2b2', 0.32), steel2: metal('#8f8878', 0.4), dark: fabric('#4a2130'), trim: metal('#dcae4a', 0.24), leather: leather('#5a2f2a'), blade: metal('#e6e2d6', 0.2), gem: glow('#ffe08a', 3) }
  armour(j, M, { bulk: 0.96, sh: 1.05, tassets: false }); const cl = fabric('#cfc4ab'), red = fabric('#7a1d2b'), h = j.head
  hood(h, cl, fabric('#140c0a')); eyes(h, M.gem); add(h, plate([[-0.095, 0.02], [0.095, 0.02], [0.06, -0.12], [0, -0.16], [-0.06, -0.12]], 0.03, 0.015), M.trim, [0, 0.0, 0.125])
  add(h, torus(0.27, 0.014), M.gem, [0, 0.16, -0.14], [0.1, 0, 0]); for (let i = 0; i < 13; i++) { const a = -0.35 + i * (PI + 0.7) / 12, L = i % 2 ? 0.12 : 0.2; add(h, cone(0.02, L, 4), M.trim, [Math.cos(a) * (0.29 + L / 2), 0.16 + Math.sin(a) * (0.29 + L / 2), -0.14], [0.1, 0, a - PI / 2]) }
  add(j.body, skirt(0.25, 0.46, 0.86, { rag: 0.08, fold: 0.035, gap: 0.28, s: 1 }), cl, [0, 0.0, 0]); add(j.body, cape(0.2, 0.27, 0.8, { out: -0.13, curve: 0.02, fold: 0.012, rag: 0.05, s: 3 }), red, [0, -0.02, 0.24]); add(j.body, plate([[0, 0.12], [0.02, 0.03], [0.08, 0.02], [0.02, -0.02], [0, -0.2], [-0.02, -0.02], [-0.08, 0.02], [-0.02, 0.03]], 0.01, 0.005), M.trim, [0, -0.36, 0.335], [-0.12, 0, 0])
  add(j.chest, cape(0.5, 0.95, 1.2, { out: 0.32, s: 5, rag: 0.08 }), red, [0, 0.33, -0.18])
  const st = grp(j.haR, [0, -0.05, 0.03], [0.55, 0, 0]); add(st, cyl(0.019, 0.023, 1.75, 10), M.trim, [0, 0.12, 0]); for (let i = 0; i < 4; i++) add(st, torus(0.03, 0.012), M.steel, [0, -0.3 + i * 0.32, 0], [PI / 2, 0, 0]); const cr = grp(st, [0, 1.14, 0]); add(cr, new T.OctahedronGeometry(0.1), M.gem, [0, 0, 0], [0, 0.4, 0], [0.8, 1.5, 0.8]); for (const s of [-1, 1]) add(cr, horn([[0, -0.15, 0], [s * 0.16, -0.05, 0], [s * 0.17, 0.12, 0], [s * 0.05, 0.27, 0]], 0.026, 0.005), M.trim); add(cr, torus(0.2, 0.01), M.trim, [0, 0.02, 0])
  const bk = grp(j.haL, [0.02, -0.08, 0.05], [-0.4, 0.3, 0]); add(bk, box(0.2, 0.05, 0.26), red); add(bk, box(0.18, 0.055, 0.24, 0.005), bone('#d9cba4')); add(bk, plate([[0, 0.08], [0.05, 0], [0, -0.08], [-0.05, 0]], 0.01), M.trim, [0, 0.03, 0], [PI / 2, 0, 0])
  return { j, pose: (a, t) => humanPose(j, a, t, { style: 'cast', stride: 0.42, base: { shR: [-0.75, 0, -0.25], elR: [-0.45, 0, 0], shL: [-0.35, 0, 0.2], elL: [-1.15, 0, 0] } }) }
}
export function assassin() {
  reseed(5); const j = rig({ sh: 0.33 }), M = { steel: metal('#3a3546', 0.36), steel2: metal('#241f2e', 0.42), dark: leather('#15131a'), trim: metal('#8f7aa8', 0.3), leather: leather('#2d1f2c'), blade: metal('#b9b3cc', 0.16), gem: glow('#c05cff', 3.2) }
  armour(j, M, { bulk: 0.88, sh: 0.84 }); const cl = fabric('#2b1740'), h = j.head
  hood(h, cl, fabric('#08060b')); eyes(h, M.gem, 0.065, 0.13, 0.05, 0.019); add(h, plate([[-0.1, 0.03], [0, 0.0], [0.1, 0.03], [0.07, -0.1], [0, -0.16], [-0.07, -0.1]], 0.03, 0.015), M.steel, [0, 0.0, 0.125])
  for (const [k, s] of [['R', -1], ['L', 1]]) { for (let i = 0; i < 3; i++) add(j['sh' + k], horn([[s * 0.05, 0.08, -0.05 + i * 0.05], [s * 0.2, 0.17 + i * 0.02, -0.08 + i * 0.07], [s * (0.27 + i * 0.03), 0.3, -0.12 + i * 0.08]], 0.03, 0.003), M.trim)
    const d = grp(j['ha' + k], [0, -0.05, 0.03], [PI / 2 - 0.1, 0, 0]); add(d, plate([[-0.03, 0], [0.035, 0], [0.075, 0.2], [0.06, 0.4], [-0.03, 0.62], [0.0, 0.38], [-0.015, 0.2]], 0.012, 0.01), M.blade, [0, 0.08, 0], [0, PI / 2, 0]); add(d, horn([[0, 0.1, 0.03], [0, 0.28, 0.065], [0, 0.46, 0.045]], 0.008, 0.004), M.gem); add(d, box(0.05, 0.03, 0.17), M.trim, [0, 0.07, 0]); add(d, cyl(0.019, 0.019, 0.17, 8), M.leather); add(d, torus(0.035, 0.011), M.trim, [0, -0.11, 0], [0, PI / 2, 0]) }
  add(j.chest, cape(0.36, 0.85, 1.05, { out: 0.5, s: 7, rag: 0.42, fold: 0.07 }), cl, [0, 0.32, -0.15]); for (const s of [-1, 1]) add(j.chest, cape(0.14, 0.2, 0.95, { out: 0.62, s: 3 + s, rag: 0.3 }), fabric('#5d2a86'), [s * 0.1, 0.36, -0.13]); add(j.body, skirt(0.24, 0.34, 0.46, { rag: 0.45, gap: 0.6, s: 4 }), cl)
  for (let i = 0; i < 5; i++) add(j.chest, plate([[-0.013, 0.03], [0.013, 0.03], [0.018, -0.03], [0, -0.1], [-0.018, -0.03]], 0.008, 0.004), M.blade, [-0.14 + i * 0.07, 0.2 - i * 0.055, 0.235 - Math.abs(i - 2) * 0.012], [0, 0, 0.6])
  return { j, pose: (a, t) => humanPose(j, a, t, { style: 'dual', hunch: 0.14, stride: 0.8, base: { shR: [0.25, 0, -0.42], shL: [0.25, 0, 0.42], elR: [-0.8, 0, 0], elL: [-0.8, 0, 0] } }) }
}
