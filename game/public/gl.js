// Bộ vẽ WebGL: gom mọi hình chữ nhật cùng ảnh vào một lệnh vẽ, card đồ họa lo phần nặng
const MAX = 4096
const VS = 'attribute vec2 p;attribute vec2 t;attribute vec4 c;uniform vec4 v;varying vec2 u;varying vec4 k;void main(){u=t;k=c;gl_Position=vec4(p*v.xy+v.zw,0.,1.);}'
const FS = 'precision mediump float;varying highp vec2 u;varying vec4 k;uniform sampler2D s;void main(){gl_FragColor=texture2D(s,u)*k;}'
export class GL {
  constructor(canvas) {
    this.cv = canvas; const o = { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' }
    this.g = canvas.getContext('webgl', { ...o, failIfMajorPerformanceCaveat: true }); this.slow = !this.g; this.g ||= canvas.getContext('webgl', o); // slow: máy không có tăng tốc phần cứng
    if (!this.g) throw Error('no webgl')
    this.src = {}; this.tex = {}; this.alpha = 1; this.n = 0; this.cur = null; this.draws = 0; this.lost = false
    this.buf = new ArrayBuffer(MAX * 80); this.f = new Float32Array(this.buf); this.u = new Uint32Array(this.buf)
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true }); canvas.addEventListener('webglcontextrestored', () => { this.init(); for (const k in this.src) if (this.src[k].src) this.upload(k); this.lost = false; this.onback?.() })
    this.init()
  }
  init() {
    const g = this.g, sh = (t, s) => { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); return x }, p = g.createProgram()
    g.attachShader(p, sh(g.VERTEX_SHADER, VS)); g.attachShader(p, sh(g.FRAGMENT_SHADER, FS)); g.linkProgram(p); g.useProgram(p); this.view = g.getUniformLocation(p, 'v')
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, this.buf.byteLength, g.DYNAMIC_DRAW)
    const ix = new Uint16Array(MAX * 6); for (let i = 0; i < MAX; i++) ix.set([0, 1, 2, 0, 2, 3].map(v => v + i * 4), i * 6); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ELEMENT_ARRAY_BUFFER, ix, g.STATIC_DRAW)
    ;[['p', 2, g.FLOAT, false, 0], ['t', 2, g.FLOAT, false, 8], ['c', 4, g.UNSIGNED_BYTE, true, 16]].forEach(([n, s, t, z, off]) => { const l = g.getAttribLocation(p, n); g.enableVertexAttribArray(l); g.vertexAttribPointer(l, s, t, z, 20, off) })
    g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); this.tex = {}
  }
  add(k, src, repeat) { this.src[k] = { src, repeat, w: src.width, h: src.height }; this.upload(k); if (src instanceof ImageBitmap) { this.src[k].src = null; src.close() } }
  upload(k) {
    const g = this.g, s = this.src[k], t = this.tex[k] = g.createTexture(), w = s.repeat ? g.REPEAT : g.CLAMP_TO_EDGE; g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, s.src)
    for (const [a, b] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, w], [g.TEXTURE_WRAP_T, w]]) g.texParameteri(g.TEXTURE_2D, a, b); this.cur = null
  }
  patch(k, x, y, src) { this.flush(); this.g.bindTexture(this.g.TEXTURE_2D, this.tex[k]); this.g.texSubImage2D(this.g.TEXTURE_2D, 0, x, y, this.g.RGBA, this.g.UNSIGNED_BYTE, src); this.cur = null }
  flush() { if (!this.n) return; const g = this.g; g.bufferSubData(g.ARRAY_BUFFER, 0, this.f.subarray(0, this.n * 20)); g.drawElements(g.TRIANGLES, this.n * 6, g.UNSIGNED_SHORT, 0); this.n = 0; this.draws++ }
  use(k) { if (this.cur !== k) { this.flush(); this.cur = k; this.g.bindTexture(this.g.TEXTURE_2D, this.tex[k]); const s = this.src[k]; this.iw = 1 / s.w; this.ih = 1 / s.h } if (this.n >= MAX) this.flush() }
  // c: [r,g,b] 0-255. add: 1 là cộng sáng, 0 là vẽ thường
  color(c, a, add) { a = Math.max(0, Math.min(1, a * this.alpha)); return ((add ? 0 : a * 255) << 24 | (c[2] * a) << 16 | (c[1] * a) << 8 | (c[0] * a)) >>> 0 }
  vtx(i, x, y, u, v, c) { const f = this.f; f[i] = x; f[i + 1] = y; f[i + 2] = u; f[i + 3] = v; this.u[i + 4] = c }
  quad(k, sx, sy, sw, sh, x, y, w, h, c, a, add) {
    this.use(k); const i = this.n++ * 20, q = this.color(c, a, add), u0 = sx * this.iw, v0 = sy * this.ih, u1 = (sx + sw) * this.iw, v1 = (sy + sh) * this.ih
    this.vtx(i, x, y, u0, v0, q); this.vtx(i + 5, x + w, y, u1, v0, q); this.vtx(i + 10, x + w, y + h, u1, v1, q); this.vtx(i + 15, x, y + h, u0, v1, q)
  }
  // Xoay quanh tâm rồi mới ép dọc, để hình nằm đúng trên mặt đất nghiêng
  spin(k, sx, sy, sw, sh, x, y, hw, hh, ang, sq, c, a, add) {
    this.use(k); const i = this.n++ * 20, q = this.color(c, a, add), u0 = sx * this.iw, v0 = sy * this.ih, u1 = (sx + sw) * this.iw, v1 = (sy + sh) * this.ih, C = Math.cos(ang), S = Math.sin(ang), ax = C * hw, ay = S * hw * sq, bx = -S * hh, by = C * hh * sq
    this.vtx(i, x - ax - bx, y - ay - by, u0, v0, q); this.vtx(i + 5, x + ax - bx, y + ay - by, u1, v0, q); this.vtx(i + 10, x + ax + bx, y + ay + by, u1, v1, q); this.vtx(i + 15, x - ax + bx, y - ay + by, u0, v1, q)
  }
  camera(W, H, z, ox, oy) { this.flush(); this.g.uniform4f(this.view, 2 * z / W, -2 * z / H, 2 * ox / W - 1, 1 - 2 * oy / H) }
  begin() { const g = this.g; this.draws = 0; g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, this.cv.width, this.cv.height); g.clearColor(0.02, 0.02, 0.03, 1); g.clear(g.COLOR_BUFFER_BIT); this.cur = null }
  // Ánh sáng tính sẵn trên một lưới thưa rồi tô thẳng vào đỉnh hình, nên không cần lớp phủ toàn màn hình
  grid(x0, y0, x1, y1, step, amb, lights, dim, cx, cy, hw, hh) {
    const w = Math.ceil((x1 - x0) / step) + 2, h = Math.ceil((y1 - y0) / step) + 2, n = w * h * 3; if (!this.lm || this.lm.length < n) this.lm = new Float32Array(n)
    const m = this.lm; this.gx = x0; this.gy = y0; this.gs = 1 / step; this.gw = w; this.gh = h
    for (let i = 0; i < n; i += 3) { m[i] = amb[0]; m[i + 1] = amb[1]; m[i + 2] = amb[2] }
    for (const [x, y, r, c, a] of lights) {
      const k = a * dim, i0 = Math.max(0, Math.ceil((x - r - x0) / step)), i1 = Math.min(w - 1, Math.floor((x + r - x0) / step)), j0 = Math.max(0, Math.ceil((y - r - y0) / step)), j1 = Math.min(h - 1, Math.floor((y + r - y0) / step)), ir = 1 / (r * r)
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const dx = x0 + i * step - x, dy = y0 + j * step - y, q = (dx * dx + dy * dy) * ir; if (q >= 1) continue; const d = Math.sqrt(q), f = (1 - d) * (1 - d) * (1 + 0.35 * (1 - d)) / 1.35 * k, o = (j * w + i) * 3; m[o] += c[0] * f; m[o + 1] += c[1] * f; m[o + 2] += c[2] * f }
    }
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const d = Math.hypot((x0 + i * step - cx) / hw, (y0 + j * step - cy) / hh), v = (1 - Math.max(0, Math.min(1, (d - 0.55) / 0.95)) * 0.85) / 255, o = (j * w + i) * 3; m[o] = Math.min(1, m[o] * v); m[o + 1] = Math.min(1, m[o + 1] * v); m[o + 2] = Math.min(1, m[o + 2] * v) }
  }
  lit(x, y, c, a, k = 1) { // màu c dưới ánh sáng tại điểm (x, y) trên mặt đất
    const m = this.lm; if (!m) return this.color(c, a, 0)
    const u = Math.max(0, Math.min(this.gw - 1.001, (x - this.gx) * this.gs)), v = Math.max(0, Math.min(this.gh - 1.001, (y - this.gy) * this.gs)), i = u | 0, j = v | 0, fu = u - i, fv = v - j, o = (j * this.gw + i) * 3, q = o + this.gw * 3, A = (1 - fu) * (1 - fv), B = fu * (1 - fv), C = (1 - fu) * fv, D = fu * fv
    a = Math.max(0, Math.min(1, a * this.alpha)); k *= a
    return (a * 255 << 24 | c[2] * k * (m[o + 2] * A + m[o + 5] * B + m[q + 2] * C + m[q + 5] * D) << 16 | c[1] * k * (m[o + 1] * A + m[o + 4] * B + m[q + 1] * C + m[q + 4] * D) << 8 | c[0] * k * (m[o] * A + m[o + 3] * B + m[q] * C + m[q + 3] * D)) >>> 0
  }
  // Hình đứng: cạnh trái và phải lấy ánh sáng ở chân. lean đẩy phần trên sang ngang
  stand(k, sx, sy, sw, sh, x, y, w, h, gy, lean, c, a) {
    this.use(k); const i = this.n++ * 20, u0 = sx * this.iw, v0 = sy * this.ih, u1 = (sx + sw) * this.iw, v1 = (sy + sh) * this.ih, p = this.lit(x, gy, c, a), q = this.lit(x + w, gy, c, a)
    this.vtx(i, x + lean, y, u0, v0, p); this.vtx(i + 5, x + w + lean, y, u1, v0, q); this.vtx(i + 10, x + w, y + h, u1, v1, q); this.vtx(i + 15, x, y + h, u0, v1, p)
  }
  // Mảng nằm trên mặt đất, chia nhỏ để ánh sáng loang mượt. x y w h theo tọa độ mặt đất, sq là độ ép dọc
  floor(k, sx, sy, sw, sh, x, y, w, h, nx, ny, sq, c, a, shade) {
    const cx = [], W1 = nx + 1; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const X = x + w * i / nx, Y = y + h * j / ny; cx.push(this.lit(X, Y, c, a, shade ? shade(X, Y) : 1)) }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      this.use(k); const o = this.n++ * 20, X = x + w * i / nx, Y = (y + h * j / ny) * sq, X1 = x + w * (i + 1) / nx, Y1 = (y + h * (j + 1) / ny) * sq, u0 = (sx + sw * i / nx) * this.iw, u1 = (sx + sw * (i + 1) / nx) * this.iw, v0 = (sy + sh * j / ny) * this.ih, v1 = (sy + sh * (j + 1) / ny) * this.ih, q = j * W1 + i
      this.vtx(o, X, Y, u0, v0, cx[q]); this.vtx(o + 5, X1, Y, u1, v0, cx[q + 1]); this.vtx(o + 10, X1, Y1, u1, v1, cx[q + W1 + 1]); this.vtx(o + 15, X, Y1, u0, v1, cx[q + W1])
    }
  }
}
