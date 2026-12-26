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
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true }); canvas.addEventListener('webglcontextrestored', () => { this.init(); for (const k in this.src) if (k !== '$light') this.upload(k); this.lost = false })
    this.init()
  }
  init() {
    const g = this.g, sh = (t, s) => { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); return x }, p = g.createProgram()
    g.attachShader(p, sh(g.VERTEX_SHADER, VS)); g.attachShader(p, sh(g.FRAGMENT_SHADER, FS)); g.linkProgram(p); g.useProgram(p); this.view = g.getUniformLocation(p, 'v')
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, this.buf.byteLength, g.DYNAMIC_DRAW)
    const ix = new Uint16Array(MAX * 6); for (let i = 0; i < MAX; i++) ix.set([0, 1, 2, 0, 2, 3].map(v => v + i * 4), i * 6); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ELEMENT_ARRAY_BUFFER, ix, g.STATIC_DRAW)
    ;[['p', 2, g.FLOAT, false, 0], ['t', 2, g.FLOAT, false, 8], ['c', 4, g.UNSIGNED_BYTE, true, 16]].forEach(([n, s, t, z, off]) => { const l = g.getAttribLocation(p, n); g.enableVertexAttribArray(l); g.vertexAttribPointer(l, s, t, z, 20, off) })
    g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); this.tex = {}; this.fbo = null
  }
  add(k, src, repeat) { this.src[k] = { src, repeat, w: src.width, h: src.height }; this.upload(k) }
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
  camera(W, H, z, ox, oy, flip = 1) { this.flush(); this.g.uniform4f(this.view, 2 * z / W, -2 * z / H * flip, 2 * ox / W - 1, (1 - 2 * oy / H) * flip) }
  begin() { const g = this.g; this.draws = 0; g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, this.cv.width, this.cv.height); g.clearColor(0.02, 0.02, 0.03, 1); g.clear(g.COLOR_BUFFER_BIT); this.cur = null }
  // Vẽ bản đồ sáng cỡ nhỏ rồi nhân lên toàn cảnh
  lights(W, H, amb, draw) {
    const g = this.g, w = Math.ceil(W / 5), h = Math.ceil(H / 5); this.flush()
    if (!this.fbo || this.fw !== w || this.fh !== h) { if (this.fbo) { g.deleteFramebuffer(this.fbo); g.deleteTexture(this.tex.$light) } const t = this.tex.$light = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, w, h, 0, g.RGBA, g.UNSIGNED_BYTE, null); for (const [a, b] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, a, b); this.fbo = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, this.fbo); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0); this.fw = w; this.fh = h; this.lsrc = { w: 1, h: 1 } }
    g.bindFramebuffer(g.FRAMEBUFFER, this.fbo); g.viewport(0, 0, w, h); g.clearColor(amb[0] / 255, amb[1] / 255, amb[2] / 255, 1); g.clear(g.COLOR_BUFFER_BIT); this.cur = null; this.camera(W, H, 1, 0, 0, -1); draw(); this.flush()
    g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, this.cv.width, this.cv.height); this.camera(W, H, 1, 0, 0); this.src.$light ??= { w: 1, h: 1 }; g.blendFunc(g.DST_COLOR, g.ZERO); this.quad('$light', 0, 0, 1, 1, 0, 0, W, H, [255, 255, 255], 1, 0); this.flush(); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA)
  }
}
