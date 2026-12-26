import { T, add } from './kit.js'
import * as H from './heroes.js'
import * as Mo from './monsters.js'
import { wing, FLAP } from './wings.js'
export const PITCH = 48 * Math.PI / 180
const gl = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap; gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.25; gl.setClearColor(0, 0)
const envScene = new T.Scene(); envScene.background = new T.Color('#0d0f14')
const panel = (c, k, w, h, p) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(...p); m.lookAt(0, 0, 0); envScene.add(m) }
panel('#ffd9ae', 9, 4, 3, [-4, 5, 4]); panel('#7fa6ff', 7, 5, 2.5, [5, 3, -4]); panel('#8fa0c0', 1.6, 9, 9, [0, 8, 0]); panel('#5a3520', 1.2, 10, 10, [0, -5, 0]); panel('#c9d2e6', 1.5, 5, 3, [1, 2.2, 7]); panel('#ffe9cf', 4, 1.2, 4, [-3, 1.5, 6]); panel('#ffffff', 5, 0.7, 5, [6, 2, 4]); panel('#ffb070', 4, 1, 4, [-6, 1, -2])
const env = new T.PMREMGenerator(gl).fromScene(envScene, 0.03).texture
export function scene(rim = 1) {
  const s = new T.Scene(); s.environment = env; s.environmentIntensity = 0.95
  const key = new T.DirectionalLight('#ffe2bd', 3.6); key.position.set(-3, 5.5, 3.2); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -2.2, right: 2.2, top: 2.6, bottom: -2.2, near: 0.5, far: 14 }); key.shadow.bias = -0.0008; key.shadow.normalBias = 0.012; key.shadow.radius = 3
  const r = new T.DirectionalLight('#86aaff', 4.2 * rim); r.position.set(3.5, 3, -4.5); const r2 = new T.DirectionalLight('#ff9a5a', 1.6 * rim); r2.position.set(-4, 1.5, -3)
  s.add(key, r, r2, new T.HemisphereLight('#8d9ab8', '#2a1c14', 0.8)); return s
}
export const MAKE = { hero0: () => H.knight(), hero1: () => H.archer(), hero2: () => H.smith(), hero3: () => H.priest(), hero4: () => H.assassin(), hero5: () => H.mage(), ...Object.fromEntries([H.knight, H.archer, H.smith, H.priest, H.assassin, H.mage].flatMap((f, i) => [['hero' + i + 'b', () => f(1)], ['hero' + i + 'c', () => f(2)]])), mon0: Mo.ghoul, mon1: Mo.hound, mon2: Mo.warlock, mon3: Mo.demon, mon4: Mo.brute }
export function cam(w, h, pitch = PITCH, ty = 0) { const c = new T.OrthographicCamera(-w / 2, w / 2, h / 2, -h / 2, 0.1, 40); c.position.set(0, ty + Math.sin(pitch) * 12, Math.cos(pitch) * 12); c.lookAt(0, ty, 0); return c }
const black = new T.MeshBasicMaterial({ color: 0, side: T.DoubleSide })
export function shot(s, c, W, Hh, ss = 2, bloom = 5) { gl.setSize(W * ss, Hh * ss, false); gl.render(s, c); const o = document.createElement('canvas'); o.width = W; o.height = Hh; const g = o.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.filter = 'contrast(1.12) saturate(1.12)'; g.drawImage(gl.domElement, 0, 0, W, Hh)
  // Quầng sáng: chụp riêng các phần phát sáng, làm nhòe rồi cộng lên
  const old = []; let any = false; s.traverse(m => { if (m.isMesh) { if (m.material.userData.glow) any = true; else { old.push([m, m.material]); m.material = black } } })
  if (any && bloom) { gl.shadowMap.autoUpdate = false; gl.render(s, c); gl.shadowMap.autoUpdate = true; g.globalCompositeOperation = 'lighter'; for (const [b, a] of [[bloom * 0.35, 0.7], [bloom, 0.75], [bloom * 2.4, 0.6]]) { g.filter = `blur(${b}px)`; g.globalAlpha = a; g.drawImage(gl.domElement, 0, 0, W, Hh) } }
  old.forEach(([m, x]) => { m.material = x }); g.globalAlpha = 1; g.filter = 'none'; g.globalCompositeOperation = 'source-over'; return o }
window.preview = (names, pose = ['idle', 0], size = 420, front = false) => {
  const o = document.createElement('canvas'); o.width = size * names.length; o.height = size; const g = o.getContext('2d'); g.fillStyle = '#2a2826'; g.fillRect(0, 0, o.width, size)
  names.forEach((n, i) => { const s = scene(), m = MAKE[n](); m.pose(...pose); m.j.root.rotation.y = front ? 0.35 : 0.6; if (n === 'mon3') m.j.root.scale.setScalar(0.8); s.add(m.j.root); g.drawImage(shot(s, cam(2.6, 2.6, front ? 0.12 : PITCH, 1.0), size, size), i * size, 0) }); return o.toDataURL('image/png')
}
window.ready = true

// ---------- Xuất ảnh ----------
import { PROPS, groundTile } from './props.js'
const crop = c => { const w = c.width, h = c.height, d = c.getContext('2d').getImageData(0, 0, w, h).data; let a = w, b = h, x = 0, y = 0; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (d[(j * w + i) * 4 + 3] > 22) { if (i < a) a = i; if (i > x) x = i; if (j < b) b = j; if (j > y) y = j } return [a, b, x - a + 1, y - b + 1] }
function packer(W, maxH) { const cv = document.createElement('canvas'); cv.width = W; cv.height = maxH; const g = cv.getContext('2d'); let x = 0, y = 0, row = 0; return { put(c, r) { if (x + r[2] + 2 > W) { x = 0; y += row + 2; row = 0 } g.drawImage(c, r[0], r[1], r[2], r[3], x, y, r[2], r[3]); const o = [x, y, r[2], r[3], Math.round(c.width / 2 - r[0]), Math.round(c.height / 2 - r[1])]; x += r[2] + 2; row = Math.max(row, r[3]); return o }, done(q) { const o = document.createElement('canvas'); o.width = W; o.height = y + row; if (o.height > maxH) throw Error('sheet too tall'); o.getContext('2d').drawImage(cv, 0, 0); return o.toDataURL('image/webp', q) } } }
// px: số điểm ảnh trên một đơn vị mô hình. 1 đơn vị mô hình = 42 đơn vị trong game
// Mỗi hướng: thở 4, đi, đánh 8, vừa chạy vừa đánh 8 (chỉ nhân vật), trúng đòn 1. Cuối bảng: quái ngã chết 4 hướng x 6 khung, nhân vật nằm gục 1 khung
const SIZES = { mon0: [12, 66, 4.2, 1], mon1: [12, 64, 4.6, 1.05], mon2: [8, 68, 4.6, 1], mon3: [8, 46, 9, 1.7], mon4: [8, 62, 6, 1.3] }
const HIT_T = [0.26, 0.34, 0.41, 0.48, 0.56, 0.68, 0.81, 0.93], MON_T = [0.1, 0.24, 0.36, 0.44, 0.5, 0.6, 0.76, 0.92]
window.sheet = name => {
  const hero = name[0] === 'h', [D, px, view, sc] = SIZES[name] || [12, name[5] ? 66 : 69, name[5] ? 5.6 : 4.8, 1], walk = hero ? 10 : 12, n = Math.round(view * px), s = scene(), m = MAKE[name](), P = packer(4096, 4096), fr = []; s.add(m.j.root); m.j.root.scale.setScalar(sc); m.j.root.rotation.order = 'YXZ'; const c = cam(n / px, n / px)
  const go = (a, t, d) => { m.pose(a, t); m.j.root.rotation.y = Math.PI / 2 - d / D * Math.PI * 2; const o = shot(s, c, n, n, 2, px / 26); fr.push(P.put(o, crop(o))) }
  for (let d = 0; d < D; d++) { for (let i = 0; i < 4; i++) go('idle', i / 4, d); for (let i = 0; i < walk; i++) go('walk', i / walk, d); for (const t of hero ? HIT_T : MON_T) go('attack', t, d); if (hero) for (const t of HIT_T) go('runatk', t, d); go('hurt', 0, d) }
  if (hero) go('down', 0, 3); else for (let q = 0; q < 4; q++) for (let i = 0; i < 6; i++) go('die', (i + 1) / 6, (q + 0.5) * D / 4)
  return [P.done(0.77), { D, s: 42 / px, walk, F: 4 + walk + 8 + (hero ? 8 : 0) + 1, fr }]
}
// Cánh: bên phải rồi bên trái, mỗi bên 12 hướng x 7 nhịp vỗ. Cùng gốc tọa độ với nhân vật nên chỉ việc vẽ chồng lên
window.wings = kind => {
  const D = 12, px = 66, n = Math.round(4.2 * px), P = packer(2048, 4096), fr = [], c = cam(n / px, n / px, PITCH, 0.6)
  for (const sd of [1, -1]) { const s = scene(), m = wing(kind, sd); s.add(m.root); m.root.rotation.order = 'YXZ'; for (let d = 0; d < D; d++) for (let i = 0; i < FLAP; i++) { m.pose(i / (FLAP - 1)); m.root.rotation.y = Math.PI / 2 - d / D * Math.PI * 2; const o = shot(s, c, n, n, 2, px / 26), f = P.put(o, crop(o)); f[5] += Math.round(0.6 * Math.cos(PITCH) * px); fr.push(f) } }
  return [P.done(0.77), { D, s: 42 / px, F: FLAP, fr }]
}
window.tryWing = (hero, kinds, size = 420) => { const o = document.createElement('canvas'), A = [0.5, 3.6, 1.9]; o.width = size * kinds.length; o.height = size * A.length; const g = o.getContext('2d'); g.fillStyle = '#4a4744'; g.fillRect(0, 0, o.width, o.height)
  kinds.forEach((k, i) => A.forEach((a, r) => { const s = scene(), m = MAKE[hero](); m.pose('idle', 0); s.add(m.j.root); for (const sd of [1, -1]) { const w = wing(k, sd); w.pose(r / 2); m.j.root.add(w.root) } m.j.root.rotation.y = a; g.drawImage(shot(s, cam(3.6, 3.6, PITCH, 0.9), size, size), i * size, r * size) })); return o.toDataURL('image/png') }
window.icons = () => { const o = document.createElement('canvas'); o.width = 6 * 200; o.height = 300; const g = o.getContext('2d'); for (let k = 0; k < 12; k++) { const s = scene(1.1); for (const sd of [1, -1]) { const w = wing(k, sd); w.pose(0.25); s.add(w.root) } g.drawImage(shot(s, k < 6 ? cam(3, 2.25, 0.08, 1.55) : cam(3.6, 2.7, 0.08, 1.4), 200, 150, 3, 4), k % 6 * 200, k < 6 ? 0 : 150) } return o.toDataURL('image/webp', 0.85) }
window.strip = (name, a, n, dir = 1, size = 260) => { const o = document.createElement('canvas'); o.width = size * n; o.height = size; const g = o.getContext('2d'), s = scene(), m = MAKE[name](); g.fillStyle = '#4a4744'; g.fillRect(0, 0, o.width, size); s.add(m.j.root); m.j.root.rotation.order = 'YXZ'; for (let i = 0; i < n; i++) { m.pose(a, a === 'walk' || a === 'idle' ? i / n : a === 'die' ? (i + 1) / n : 0.08 + i / n * 0.88); m.j.root.rotation.y = Math.PI / 2 - dir / 8 * Math.PI * 2; g.drawImage(shot(s, cam(3, 3, PITCH, 0.9), size, size, 1), i * size, 0) } return o.toDataURL('image/png') }
window.props = () => { const P = packer(1024, 4096), out = {}, px = 84; for (const k in PROPS) { const s = scene(0.8), g = PROPS[k](); s.add(g); const n = 520, c = cam(n / px, n / px), dirs = /^(ballista|cannon)/.test(k) ? 16 : 1; for (let d = 0; d < dirs; d++) { if (dirs > 1) g.rotation.y = Math.PI / 2 - d / 16 * Math.PI * 2; const o = shot(s, c, n, n, 2, 3); out[dirs > 1 ? k + '_' + d : k] = P.put(o, crop(o)) } } return [P.done(0.88), { s: 42 / px, fr: out }] }
window.ground = (k, n) => groundTile(k, n).toDataURL('image/webp', 0.82)
window.portrait = i => { const s = scene(1.1), m = MAKE['hero' + i](); m.pose('idle', 0); m.j.root.rotation.y = i === 2 ? -0.55 : 0.45; m.j.root.scale.setScalar(i === 2 ? 0.94 : 1); s.add(m.j.root); return shot(s, cam(1.75, 2.45, 0.1, 1.08), 300, 420, 2, 6).toDataURL('image/webp', 0.88) }
window.cover = (W = 1920, Hh = 1080) => {
  const s = scene(0.7); s.background = new T.Color('#0b0d13'); s.fog = new T.FogExp2('#141a26', 0.062); s.environmentIntensity = 0.45; s.children.forEach(l => { if (l.isDirectionalLight) l.intensity *= 0.5 })
  const tex = new T.CanvasTexture(groundTile(1, 1024)); tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.repeat.set(7, 7); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8; const fl = new T.Mesh(new T.PlaneGeometry(50, 50), new T.MeshStandardMaterial({ map: tex, bumpMap: tex, bumpScale: 4, roughness: 0.75, metalness: 0.15 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; s.add(fl)
  const L = new T.PointLight('#ff7a26', 60, 18, 1.7); L.position.set(0, 1.3, 1.1); L.castShadow = true; L.shadow.mapSize.set(1024, 1024); L.shadow.bias = -0.003; s.add(L); const L2 = new T.PointLight('#ff4a18', 90, 16, 1.6); L2.position.set(0, 4.2, -7.5); s.add(L2)
  const put = (o, x, z, ry, k = 1) => { o.position.x = x; o.position.z = z; o.rotation.y = ry; o.scale.setScalar(k); s.add(o) }
  ;[['hero4', -3.0, 0.7, 0.55], ['hero1', -1.75, -0.35, 0.3], ['hero0', -0.05, -1.25, 0.05], ['hero3', 1.7, -0.35, -0.35], ['hero2', 3.05, 0.65, -0.5]].forEach(([n, x, z, r]) => { const m = MAKE[n](); m.pose('idle', 0); put(m.j.root, x, z, r, n === 'hero0' ? 1.12 : 1) })
  const b = MAKE.mon3(); b.pose('attack', 0.22); put(b.j.root, 0, -7.2, 0.12, 2.75)
  for (const [n, x, z, r] of [['mon0', -5.6, -4.5, 0.7], ['mon2', 5.4, -4.8, -0.6], ['mon4', -8, -6.5, 0.8], ['mon1', 6.9, -3.2, -1], ['mon0', 8, -6, -0.8]]) { const m = MAKE[n](); m.pose('walk', 0.3); put(m.j.root, x, z, r, 1.1) }
  put(PROPS.pit(), 0, 1.25, 0, 0.8); [[-5.6, -1.5, 1], [6, -1, 0], [-9.5, -5, 2], [9.8, -4, 1], [-4.6, -9, 0], [5.2, -10, 2]].forEach(([x, z, k], i) => put(PROPS['tree' + k](), x, z, i, 1.7))
  const c = new T.PerspectiveCamera(38, W / Hh, 0.1, 80); c.position.set(0, 1.75, 8.3); c.lookAt(0, 1.95, -1); const o = shot(s, c, W, Hh, 1.5, 14), g = o.getContext('2d')
  g.globalCompositeOperation = 'lighter'; const v = new T.Vector3(0, 0.35, 1.25).project(c), fx = (v.x + 1) / 2 * W, fy = (1 - v.y) / 2 * Hh, u = Hh / 1080, rn = (n => () => (n = (n * 16807) % 2147483647) / 2147483647)(77)
  const blob = (x, y, r, col) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, col); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2) }
  blob(fx, fy - 60 * u, 420 * u, 'rgba(255,110,30,.3)'); for (let i = 0; i < 260; i++) { const k = rn(), w = (1 - k) * 70 * u; blob(fx + (rn() - 0.5) * 2 * w + Math.sin(k * 9 + i) * 7 * u, fy + 15 * u - k * 230 * u, (34 * (1 - k) + 7) * u, `rgba(${255},${Math.round(70 + 110 * (1 - k))},${Math.round(16 + 34 * (1 - k))},.16)`) }
  for (let i = 0; i < 170; i++) { const x = fx + (rn() - 0.5) * W * 0.95 * rn(), y = fy - rn() * Hh * 0.95, r = (1 + rn() * 2.6) * u; blob(x, y, r * 5, 'rgba(255,110,30,.35)'); blob(x, y, r * 1.6, 'rgba(255,215,150,.9)') }
  g.globalCompositeOperation = 'source-over'; const q = g.createRadialGradient(W / 2, Hh * 0.55, Hh * 0.45, W / 2, Hh * 0.55, W * 0.62); q.addColorStop(0, 'rgba(4,4,8,0)'); q.addColorStop(1, 'rgba(4,4,8,.85)'); g.fillStyle = q; g.fillRect(0, 0, W, Hh); return o.toDataURL('image/webp', 0.84)
}
window.ready2 = true
