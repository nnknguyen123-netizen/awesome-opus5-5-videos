// Thời tiết theo đợt: đổi màu nắng, sương và thêm hạt mưa, bụi nắng, mảng sương, đom đóm. canh.js gọi mỗi khung sau khi đặt ánh sáng gốc của vùng
import * as T from './three.module.js';
// nang: màu và độ mạnh của mặt trời, tan: ánh sáng tỏa, suong: màu sương, gan: sương kéo lại gần mấy ô, phoi: độ sáng cả khung hình
const K = {
  nang: { nang: ['#ffb347', 1.32], tan: ['#ffe0a8', 1.05], suong: ['#f4cd86', .5], gan: [4, 0], phoi: 1.07 },
  mua: { nang: ['#8fb0e0', .42], tan: ['#86a4cc', .95], suong: ['#4e6480', .85], gan: [9, 12], phoi: .9 },
  suong: { nang: ['#cfeee4', .5], tan: ['#a8d4c8', 1.12], suong: ['#a4c6bc', .92], gan: [20, 21], phoi: .97 },
  trang: { nang: ['#a898ff', .55], tan: ['#7668cc', .95], suong: ['#30285c', .85], gan: [8, 10], phoi: .9 }
};
const N = matchMedia('(pointer:coarse)').matches ? .5 : 1, calm = matchMedia('(prefers-reduced-motion:reduce)').matches, c0 = new T.Color();
const nhieu = (n, k) => { const g = new T.BufferGeometry(), p = new Float32Array(n * k * 3), q = new Float32Array(n * k * 2); for (let i = 0; i < n; i++) { const a = [Math.random(), Math.random(), Math.random()], r = Math.random(); for (let j = 0; j < k; j++) { p.set(a, (i * k + j) * 3); q.set([j, r], (i * k + j) * 2); } } g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('q', new T.BufferAttribute(q, 2)); return g; };
const mat = (vs, fs, them = {}) => new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, w: { value: 0 }, h: { value: 900 }, c: { value: new T.Color() } }, vertexShader: 'uniform float t,w,h;attribute vec2 q;varying float o;' + vs, fragmentShader: 'uniform vec3 c;varying float o;' + fs, ...them });
export function taoTroi(S) {
  const mua = new T.LineSegments(nhieu(900 * N | 0, 2), mat('void main(){vec3 p=fract(position+vec3(t*.09,-t*(1.5+q.y*.5),t*.02));vec3 P=vec3((p.x-.5)*40.,p.y*13.,(p.z-.5)*28.-1.);P+=q.x*vec3(-.07,.75,0.);o=w*(.25+.35*q.y)*(1.-q.x*.7);gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}', 'void main(){gl_FragColor=vec4(c,o);}'));
  const tron = 'void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,0.,d);gl_FragColor=vec4(c,a*a*o);}', diem = (n, cd, cao, bo) => new T.Points(nhieu(n, 1), mat(`void main(){vec3 p=fract(position+t*vec3(.012,${bo},.006)*(.5+q.y));p+=.02*vec3(sin(t*.8+q.y*90.),sin(t*.6+q.y*50.),0.);vec3 P=vec3((p.x-.5)*36.,p.y*${cao}+.3,(p.z-.5)*24.-1.);o=w*(.4+.6*sin(t*(1.+q.y)+q.y*99.));vec4 m=viewMatrix*vec4(P,1.);gl_Position=projectionMatrix*m;gl_PointSize=${cd}*(.5+q.y)*h/-m.z;}`, tron, { blending: T.AdditiveBlending }));
  const bui = diem(140 * N | 0, '.2', '6.', '.02'), dom = diem(150 * N | 0, '.32', '3.5', '.012');
  const may = new T.Points(nhieu(26, 1), mat('void main(){vec3 p=fract(position+vec3(t*.013*(.6+q.y),0.,0.));vec3 P=vec3((p.x-.5)*44.,.5+p.y*1.4,(p.z-.5)*24.-1.);o=w*.2*smoothstep(0.,.12,p.x)*smoothstep(1.,.88,p.x);vec4 m=viewMatrix*vec4(P,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(7.*(.7+q.y*.6)*h/-m.z,900.);}', tron, { depthTest: false }));
  const O = { nang: bui, mua, suong: may, trang: dom }, W = {}; for (const [k, c] of [['nang', '#ffdf90'], ['mua', '#cfe2ff'], ['suong', '#d4ece4'], ['trang', '#c8b8ff']]) { const m = O[k]; m.material.uniforms.c.value.set(c); m.frustumCulled = false; m.visible = false; m.renderOrder = 6; S.add(m); W[k] = 0; }
  let chop = 0, hen = 3;
  // k là thời tiết đang có, D giữ đèn và sương của cảnh, trả về độ sáng cả khung
  return { set() { chop = 1; }, xoa() { for (const k in W) W[k] = 0; }, lam(k, dt, now, h, D) {
    let phoi = 1; if (k === 'mua' && !calm && dt) { if ((hen -= dt) < 0) { hen = 5 + Math.random() * 7; chop = 1; } } chop *= Math.exp(-dt * 7);
    for (const j in W) { const w = W[j] += ((j === k ? 1 : 0) - W[j]) * Math.min(1, dt * 1.6); O[j].visible = w > .02; if (w < .004) { W[j] = 0; continue; } const Q = K[j], u = O[j].material.uniforms; u.t.value = now; u.w.value = w; u.h.value = h; D.sun.color.lerp(c0.set(Q.nang[0]), w * .75); D.sun.intensity *= 1 + (Q.nang[1] - 1) * w; D.hemi.color.lerp(c0.set(Q.tan[0]), w * .75); D.hemi.intensity *= 1 + (Q.tan[1] - 1) * w; D.fog.color.lerp(c0.set(Q.suong[0]), w * Q.suong[1]); D.nen.copy(D.fog.color); D.fog.near -= Q.gan[0] * w; D.fog.far -= Q.gan[1] * w; phoi *= 1 + (Q.phoi - 1) * w; }
    if (chop > .01) { D.hemi.intensity += chop * 1.6 * W.mua; } return phoi;
  } };
}
