// Bộ dụng cụ dựng hình: vật liệu, nhiễu, các mảnh giáp và khung xương
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
export { T }
let seed = 7
export const reseed = s => { seed = s }
export const R = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const h3 = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647 / 3 | 0); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296 }
const sm = t => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t
export function noise(x, y, z = 0) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = sm(x - X), v = sm(y - Y), w = sm(z - Z)
  const c = (a, b, d) => h3(X + a, Y + b, Z + d)
  return mix(mix(mix(c(0, 0, 0), c(1, 0, 0), u), mix(c(0, 1, 0), c(1, 1, 0), u), v), mix(mix(c(0, 0, 1), c(1, 0, 1), u), mix(c(0, 1, 1), c(1, 1, 1), u), v), w)
}
export const fbm = (x, y, z = 0, o = 4) => { let s = 0, a = 0.5, n = 0; for (let i = 0; i < o; i++) { s += a * noise(x, y, z); n += a; a /= 2; x *= 2.03; y *= 2.03; z *= 2.03 } return s / n }

function tex(f, rep = 1, n = 256) {
  const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), d = g.createImageData(n, n)
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = Math.max(0, Math.min(255, f(x, y) * 255)), i = (y * n + x) * 4; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255 }
  g.putImageData(d, 0, 0); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep, rep); return t
}
const worn = tex((x, y) => 0.35 + fbm(x / 22, y / 22) * 0.45 + (noise(x / 2, y / 40) > 0.83 ? 0.25 : 0) + noise(x / 3, y / 3) * 0.12)
const cloth = tex((x, y) => 0.4 + ((x >> 1) + (y >> 1)) % 2 * 0.18 + fbm(x / 26, y / 26) * 0.4, 2)
const hide = tex((x, y) => { const v = fbm(x / 9, y / 9, 3); return Math.abs(v - 0.5) * 2.2 + noise(x / 3, y / 3) * 0.2 }, 1)
const std = o => new T.MeshStandardMaterial({ side: T.DoubleSide, ...o })
export const metal = (c, rough = 0.42, b = 1) => std({ color: c, metalness: 0.92, roughness: rough + 0.2, roughnessMap: worn, bumpMap: worn, bumpScale: 1.6 * b, envMapIntensity: 1.15 })
export const leather = c => std({ color: c, metalness: 0.05, roughness: 0.72, bumpMap: hide, bumpScale: 2 })
export const fabric = c => std({ color: c, metalness: 0, roughness: 0.95, bumpMap: cloth, bumpScale: 2 })
const stain = (() => { // da loang lổ, tím tái và dính máu
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), d = g.createImageData(256, 256)
  for (let i = 0; i < 65536; i++) { const x = i % 256, y = i >> 8, v = 0.55 + fbm(x / 18, y / 18) * 0.6, b = Math.max(0, Math.min(1, (fbm(x / 30 + 40, y / 14 + 9) - 0.56) * 9)), k = [v, v * 0.96, v * 0.93]; d.data[i * 4] = 255 * Math.min(1, k[0] * (1 - b) + b * 0.42); d.data[i * 4 + 1] = 255 * Math.min(1, k[1] * (1 - b) + b * 0.03); d.data[i * 4 + 2] = 255 * Math.min(1, k[2] * (1 - b) + b * 0.03); d.data[i * 4 + 3] = 255 }
  g.putImageData(d, 0, 0); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; return t
})()
export const flesh = c => std({ color: c, map: stain, metalness: 0.05, roughness: 0.5, bumpMap: hide, bumpScale: 1.7 })
export const bone = c => std({ color: c || '#b9a987', metalness: 0, roughness: 0.7, bumpMap: worn, bumpScale: 2 })
export const glow = (c, k = 3) => { const m = new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(0.7 + k * 0.12), side: T.DoubleSide, toneMapped: false }); m.userData.glow = true; return m }

export const add = (p, geo, mat, pos = [0, 0, 0], rot = [0, 0, 0], sc) => {
  const m = geo.isObject3D ? geo : new T.Mesh(geo, mat); m.position.set(...pos); m.rotation.set(...rot)
  if (sc) typeof sc === 'number' ? m.scale.setScalar(sc) : m.scale.set(...sc)
  m.castShadow = m.receiveShadow = !(mat && mat.isMeshBasicMaterial); p.add(m); return m
}
export const grp = (p, pos = [0, 0, 0], rot = [0, 0, 0]) => { const g = new T.Group(); g.position.set(...pos); g.rotation.set(...rot); p?.add(g); return g }
export const box = (w, h, d, r = 0.02) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1))
export const cyl = (a, b, h, n = 18, open = false) => new T.CylinderGeometry(a, b, h, n, 1, open)
export const ball = (r, n = 20) => new T.SphereGeometry(r, n, Math.round(n * 0.7))
export const cone = (r, h, n = 10) => new T.ConeGeometry(r, h, n)
export const torus = (r, t, a = Math.PI * 2) => new T.TorusGeometry(r, t, 8, 30, a)
export const lathe = (pts, n = 28) => new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), n)
export const dome = (r, part = 0.5, n = 24) => new T.SphereGeometry(r, n, 12, 0, Math.PI * 2, 0, Math.PI * part)
export const lumpy = (geo, amp, f = 4, s = 0) => { const p = geo.attributes.position, v = new T.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const l = v.length() || 1, k = 1 + (fbm(v.x * f + 9 + s, v.y * f + 5, v.z * f + 3) - 0.5) * 2 * amp / l; p.setXYZ(i, v.x * k, v.y * k, v.z * k) } geo.computeVertexNormals(); return geo }
export const muscle = (a, b, l, amp = 0.02, s = 0) => { const n = [], k = 9; for (let i = 0; i <= k; i++) { const t = i / k; n.push([i === 0 || i === k ? 0.001 : mix(a, b, t) * (0.72 + 0.45 * Math.sin(Math.PI * Math.min(1, t * 1.15 + 0.1))), 0.055 - (l + 0.09) * t]) } return lumpy(lathe(n, 14), amp, 9, s) }
// Sừng, đuôi, vuốt: ống thon dần chạy theo đường cong
export const horn = (pts, r, tip = 0.004, n = 22, ring = 0) => {
  const c = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), g = new T.TubeGeometry(c, n, 1, 9, false), p = g.attributes.position, v = new T.Vector3(), q = new T.Vector3()
  for (let i = 0; i <= n; i++) { c.getPointAt(i / n, q); const rr = mix(r, tip, i / n) * (1 + ring * (i % 2)); for (let j = 0; j <= 9; j++) { const k = i * 10 + j; v.fromBufferAttribute(p, k).sub(q).multiplyScalar(rr).add(q); p.setXYZ(k, v.x, v.y, v.z) } }
  g.computeVertexNormals(); return g
}
export const plate = (pts, d = 0.03, b = 0.012) => { const s = new T.Shape(); pts.forEach((p, i) => i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])); s.closePath(); const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 2, curveSegments: 6 }); g.translate(0, 0, -d / 2); return g }
// Áo choàng rách: tấm vải có nếp gấp, mép dưới tả tơi
export function cape(w0, w1, h, o = {}) {
  const { fold = 0.05, curve = 0.18, rag = 0.16, out = 0.25, s = 0, nx = 34, ny = 18 } = o, pos = [], uv = [], idx = []
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const u = i / nx, v = j / ny, w = mix(w0, w1, v), a = (u - 0.5), hh = h * (1 - rag * (0.5 + 0.5 * Math.sin(i * 2.4 + s)) * fbm(i * 0.9 + s, 2) * 2)
    pos.push(a * w, -v * hh, -out * v * v - 0.05 + a * a * curve * 4 * (1 - v * 0.4) + Math.sin(u * 19 + s) * fold * v + Math.sin(u * 7 + v * 3 + s) * fold * v); uv.push(u * 2, v * 2)
    if (i < nx && j < ny) { const k = j * (nx + 1) + i; idx.push(k, k + nx + 1, k + 1, k + 1, k + nx + 1, k + nx + 2) }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); g.userData.cloth = { base: Float32Array.from(pos), v: Float32Array.from({ length: pos.length / 3 }, (_, i) => Math.floor(i / (nx + 1)) / ny), out }; return g
}
export const skirt = (r0, r1, h, o = {}) => { const { rag = 0.2, fold = 0.03, s = 0, n = 48, gap = 0 } = o, pos = [], uv = [], idx = [], m = 10; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const v = j / m, a = gap + (i / n) * (Math.PI * 2 - gap * 2), r = mix(r0, r1, v) + Math.sin(a * 11 + s) * fold * v, hh = h * (1 - rag * (0.5 + 0.5 * Math.sin(i * 1.9 + s))); pos.push(Math.sin(a) * r, -v * hh, Math.cos(a) * r * 0.85); uv.push(i / n * 4, v); if (i < n && j < m) { const k = j * (n + 1) + i; idx.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2) } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); g.userData.cloth = { base: Float32Array.from(pos), v: Float32Array.from({ length: pos.length / 3 }, (_, i) => Math.floor(i / (n + 1)) / m), skirt: 1 }; return g }

// Khung xương người. +z là phía trước. Tay phải nằm ở -x
export function rig(o = {}) {
  const { hip = 0.98, torso = 0.56, sh = 0.36, arm = 0.33, leg = 0.49, hw = 0.15, neck = 0.14 } = o
  const root = new T.Group(), body = grp(root, [0, hip, 0]), spine = grp(body), chest = grp(spine, [0, torso * 0.45, 0]), head = grp(chest, [0, torso * 0.55 + neck, 0])
  const j = { root, body, spine, chest, head, hip }
  for (const [k, s] of [['R', -1], ['L', 1]]) {
    j['sh' + k] = grp(chest, [s * sh, torso * 0.5, 0]); j['el' + k] = grp(j['sh' + k], [0, -arm, 0]); j['ha' + k] = grp(j['el' + k], [0, -arm, 0])
    j['th' + k] = grp(body, [s * hw, -0.02, 0]); j['kn' + k] = grp(j['th' + k], [0, -leg, 0]); j['ft' + k] = grp(j['kn' + k], [0, -leg + 0.04, 0])
  }
  return j
}
const S = Math.sin, PI = Math.PI
export const setPose = (j, p) => { for (const k in p) j[k]?.rotation.set(...p[k]) }
// ---------- Chuyển động ----------
const ease = t => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t)
const key = (t, k) => { if (t <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (t <= k[i][0]) return mix(k[i - 1][1], k[i][1], ease((t - k[i - 1][0]) / (k[i][0] - k[i - 1][0]))); return k[k.length - 1][1] }
// Vải bay: gợn sóng chạy từ vai xuống gấu. push là gió thổi ngược hướng đi, swing là vung ngang
export function wave(root, ph, amt, push = 0, swing = 0) {
  root.traverse(m => {
    const c = m.geometry?.userData.cloth; if (!c) return
    const p = m.geometry.attributes.position, b = c.base, back = c.out > 0
    for (let i = 0; i < p.count; i++) {
      const v = c.v[i], x = b[i * 3], y = b[i * 3 + 1], z = b[i * 3 + 2], w = v * v
      if (c.skirt) { const a = Math.atan2(x, z), k = 1 + Math.sin(ph * 2 + a * 2) * amt * 0.8 * v; p.setXYZ(i, x * k + swing * 0.25 * w, y, z * k - push * 0.3 * w); continue }
      const q = back ? 1 : 0.3
      p.setXYZ(i, x + (Math.sin(ph - v * 2.6 + x * 3) * amt * 0.9 + swing) * w * q, y + push * 0.45 * w * q, z - (push * w + Math.sin(ph * 2 - v * 4 + x * 5) * amt * v) * q)
    }
    p.needsUpdate = true; m.geometry.computeVertexNormals()
  })
}
const MOVE = { // k: -1 lấy đà, 1 vung hết
  slash: (p, k) => { p.spine = [0.1 + k * 0.16, -k * 0.75, k * 0.08]; p.chest = [k * 0.08, -k * 0.35, 0]; p.shR = [-1.75 + k * 0.8, -k * 0.75, -0.9 + k * 0.8]; p.elR = [-1.0 + k * 0.85, 0, 0]; p.haR = [0.35 + k * 0.55, 0, 0]; p.shL = [-0.2 + k * 0.45, 0, 0.45]; p.elL = [-0.9, 0, 0] },
  thrust: (p, k) => { p.spine = [0.1 + k * 0.2, 0.35 - k * 0.55, 0]; p.chest = [k * 0.06, -k * 0.25, 0]; p.shR = [-0.35 - k * 0.85, 0, -0.35 + k * 0.2]; p.elR = [-1.35 + k * 1.15, 0, 0]; p.haR = [0.1 + k * 0.1, 0, 0]; p.shL = [-0.95 - k * 0.25, 0, 0.1 - k * 0.2]; p.elL = [-0.75 + k * 0.35, 0, 0] },
  smash: (p, k) => { p.spine = [0.08 + k * 0.5, k * 0.1, 0]; p.chest = [k * 0.22, 0, 0]; p.shR = [-2.0 + k * 1.2, 0, 0.25]; p.shL = [-2.0 + k * 1.2, 0, -0.25]; p.elR = [-0.7 + k * 0.5, 0, 0]; p.elL = [-0.8 + k * 0.5, 0, 0] },
  bow: (p, k) => { const d = Math.max(0, -k), r = Math.max(0, k); p.spine = [-0.05 * d + 0.06 * r, 0.75, 0]; p.shL = [-1.5 + r * 0.1, 0.75, 0.1]; p.elL = [-0.08 - r * 0.12, 0, 0]; p.shR = [-1.45 + r * 0.25, -0.35 - d * 0.6 - r * 0.5, -0.5 - r * 0.25]; p.elR = [-1.7 - d * 0.55 + r * 0.7, 0, 0]; p.head = [0, -0.6, 0] },
  cast: (p, k) => { p.spine = [-0.04 + k * 0.24, -k * 0.4, 0]; p.chest = [k * 0.12, 0, 0]; p.shR = [-1.35 - k * 0.35, 0, -0.2]; p.elR = [-0.95 + k * 0.85, 0, 0]; p.shL = [-0.8 - k * 0.6, 0, 0.55 + k * 0.2]; p.elL = [-0.8 + k * 0.3, 0, 0] },
  dual: (p, k) => { p.spine = [0.28, -k * 0.65, 0]; p.chest = [0, -k * 0.3, 0]; p.shR = [-1.35 + k * 0.5, -k * 0.9, -0.7]; p.elR = [-1.0 + k * 0.75, 0, 0]; p.shL = [-1.35 - k * 0.45, -k * 0.8, 0.7]; p.elL = [-0.95 - k * 0.4, 0, 0] },
  claw: (p, k, h) => { p.spine = [h * 0.6 + 0.1 + k * 0.36, -k * 0.45, 0]; p.chest = [k * 0.15, -k * 0.2, 0]; p.shR = [-1.8 + k * 0.95, 0, -0.75 + k * 0.5]; p.shL = [-1.5 + k * 0.6, 0, 0.8 - k * 0.45]; p.elR = [-0.95 + k * 0.6, 0, 0]; p.elL = [-1.0 + k * 0.5, 0, 0]; p.head = [-0.3 - h, k * 0.2, 0] }
}
export function humanPose(j, anim, t, o = {}) {
  const { hunch = 0, base = {}, style = 'slash', wide = 0.1, stride = 0.62, limp = 0 } = o
  const rest = () => ({ body: [0, 0, 0], spine: [hunch, 0, 0], chest: [hunch * 0.4, 0, 0], head: [-hunch * 0.9, 0, 0], shR: [0.05, 0, -0.22], shL: [0.05, 0, 0.22], elR: [-0.45, 0, 0], elL: [-0.45, 0, 0], thR: [-0.08, 0, -wide], thL: [0.08, 0, wide], knR: [0.12, 0, 0], knL: [0.12, 0, 0], ftR: [0, 0, 0], ftL: [0, 0, 0], haR: [0, 0, 0], haL: [0, 0, 0], ...base })
  const p = rest(), plus = (k, x, y = 0, z = 0) => { p[k] = [p[k][0] + x, p[k][1] + y, p[k][2] + z] }
  const legs = (a, k = 1) => { // chân: chạm gót, dồn trọng tâm, đẩy mũi, co gối đưa chân tới
    for (const [c, sg, f] of [['R', -1, a], ['L', 1, a + PI]]) {
      const s = S(f), sw = Math.max(0, S(f + 1.9)), lim = c === 'L' ? 1 - limp : 1
      p['th' + c] = [(-s * stride * lim - 0.14 - sw * 0.16) * k, 0, sg * wide]; p['kn' + c] = [0.1 + (sw ** 1.4 * 1.15 * lim + Math.max(0, -S(f + 0.5)) * 0.16) * k, 0, 0]; p['ft' + c] = [(-Math.max(0, S(f + 0.3)) * 0.28 + Math.max(0, -S(f + 0.5)) * 0.35) * k, 0, 0]
    }
    const s = S(a), side = S(a + 0.5); p.body = [0.03, s * 0.17 * k, -side * 0.065 * k]; return (-0.055 + Math.abs(Math.cos(a)) * 0.075) * k - (limp ? Math.max(0, S(a)) * 0.05 : 0)
  }
  let y = 0, ph = t * PI * 2, amt = 0.03, push = 0, swing = 0, rx = 0, ry = 0, rz = 0
  if (anim === 'idle') { const b = S(ph), c = S(ph - 0.9); plus('chest', -b * 0.035); plus('spine', b * 0.02, 0, c * 0.012); plus('head', b * 0.02, c * 0.05); plus('shR', b * 0.03, 0, -b * 0.045); plus('shL', b * 0.03, 0, b * 0.045); plus('elR', -c * 0.05); plus('elL', -c * 0.05); y = -0.012 + b * 0.012; p.knR[0] += 0.05 - b * 0.03; p.knL[0] += 0.05 - b * 0.03; p.thR[0] -= 0.03 - b * 0.015; p.thL[0] -= 0.03 - b * 0.015 }
  if (anim === 'walk') {
    y = legs(ph); const s = S(ph), l = S(ph - 0.45), b = S(ph * 2 + 0.6)
    plus('spine', 0.12 + b * 0.025, -s * 0.22, S(ph + 0.5) * 0.05); plus('chest', b * 0.02, -s * 0.16); plus('head', -0.08 - b * 0.03, s * 0.2, 0)
    plus('shR', l * 0.5, 0, -0.04); plus('shL', -l * 0.5, 0, 0.04); plus('elR', -Math.max(0, -l) * 0.45 - 0.08); plus('elL', -Math.max(0, l) * 0.45 - 0.08); amt = 0.075; push = 0.3 + b * 0.05; swing = -S(ph - 0.8) * 0.08
  }
  if (anim === 'attack' || anim === 'runatk') {
    const k = key(t, [[0, -0.15], [0.3, -1], [0.36, -1.05], [0.52, 1.05], [0.64, 1.15], [1, 0.25]]), w = ease(t / 0.16) * (1 - ease((t - 0.72) / 0.28)), q = rest()
    MOVE[style](q, k, hunch); for (const n in q) p[n] = p[n].map((v, i) => mix(v, q[n][i], w))
    if (anim === 'runatk') { y = legs(ph * 0.5 + (o.phase || 0)); amt = 0.07; push = 0.28 } else { // bước dồn lên theo đòn
      const st = ease((t - 0.2) / 0.3) * (1 - ease((t - 0.74) / 0.26)); p.thR = [0.1 + st * 0.42, 0, -wide - 0.05]; p.thL = [-0.1 - st * 0.72, 0, wide + 0.05]; p.knR = [0.16 + st * 0.28, 0, 0]; p.knL = [0.16 + st * 0.6, 0, 0]; p.ftR = [st * 0.3, 0, 0]; y = -0.02 - st * 0.11; amt = 0.05
    }
    push += -k * 0.08 * w + 0.1 * w; swing = k * 0.16 * w
  }
  if (anim === 'hurt') { plus('spine', -0.3, 0.3, 0.1); plus('chest', -0.2, 0.15); plus('head', -0.35, -0.2, 0.15); plus('shR', -0.4, 0, -0.55); plus('shL', -0.5, 0, 0.6); plus('elR', -0.4); plus('elL', -0.5); p.thR = [0.35, 0, -wide - 0.1]; p.thL = [-0.4, 0, wide + 0.1]; p.knR = [0.45, 0, 0]; p.knL = [0.35, 0, 0]; y = -0.08; push = -0.25; amt = 0.08; swing = 0.15 }
  if (anim === 'die') { // khuỵu gối, gập người rồi đổ ngửa
    const a = ease(t / 0.4), b = ease((t - 0.3) / 0.6); plus('spine', -0.25 * a + 0.1 * b, 0.35 * a, 0.18 * a); plus('head', -0.45 * a + b * 0.3, 0.3 * a, 0.25 * a); p.shR = [mix(p.shR[0], -1.2, a) + b * 1.1, 0, mix(p.shR[2], -1.35, b)]; p.shL = [mix(p.shL[0], -0.9, a) + b * 0.7, 0, mix(p.shL[2], 1.2, b)]
    p.thR = [mix(-0.5 * a, -0.35, b), 0, -wide - 0.15 * b]; p.thL = [mix(-0.25 * a, -0.1, b), 0, wide + 0.2 * b]; p.knR = [mix(1.1 * a, 0.75, b), 0, 0]; p.knL = [mix(0.9 * a, 0.25, b), 0, 0]; y = -0.24 * a * (1 - b); rx = -1.5 * b; ry = 0.16 * b; rz = 0.12 * a; amt = 0.04; push = -0.2 * a
  }
  setPose(j, p); j.body.position.y = j.hip + y; j.root.rotation.x = rx; j.root.rotation.z = rz; j.root.position.y = ry
  if (anim === 'down') { j.root.rotation.x = -1.5; j.root.position.y = 0.16; j.shR.rotation.set(0, 0, -1.1); j.shL.rotation.set(0, 0, 0.8); j.thR.rotation.set(-0.3, 0, -0.2); j.knR.rotation.set(0.7, 0, 0) }
  wave(j.root, ph, amt, push, swing)
}
