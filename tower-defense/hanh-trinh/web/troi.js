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
// Không khí riêng của từng vùng, lúc nào cũng có: lá bay, tuyết rơi, tro và tàn lửa. Mỗi lớp là một lần vẽ, vị trí tính hết trong card đồ họa
// n: số mảnh, co: cỡ, roi: tốc độ rơi (âm là bay lên), gio: gió thổi ngang, lac: đong đưa, xoay: lật nhanh chậm, dang: 0 lá, 1 bông tuyết, 2 tro, 3 tàn lửa, mau: ba màu
const LOP = [
  [{ n: 190, co: .42, roi: .06, gio: .05, lac: .9, xoay: 1.6, dang: 0, mau: ['#ffc23a', '#c8d84a', '#f07a34'] }],
  [{ n: 230, co: .44, roi: .075, gio: .035, lac: 1.1, xoay: 1.4, dang: 0, mau: ['#f0a838', '#9ade5a', '#e86a30'] }],
  [{ n: 1300, co: .25, roi: .11, gio: .035, lac: .5, xoay: .7, dang: 1, mau: ['#ffffff', '#cfe2ff', '#ffffff'] }],
  [{ n: 320, co: .34, roi: .05, gio: .03, lac: .8, xoay: 1.2, dang: 2, mau: ['#b8b0b0', '#6a6266', '#dcd4d0'] }, { n: 460, co: .17, roi: -.1, gio: .045, lac: .8, xoay: 0, dang: 3, mau: ['#ff7a20', '#ffb040', '#ff4a10'] }],
  [{ n: 300, co: .15, roi: -.08, gio: .03, lac: .8, xoay: 0, dang: 3, mau: ['#ff8a30', '#ffc060', '#ff5a18'] }, { n: 110, co: .26, roi: .05, gio: .025, lac: 1, xoay: 1.5, dang: 0, mau: ['#e8485a', '#ffb0a0', '#f0c060'] }]
];
function lop(o) {
  const n = Math.round(o.n * (N < 1 ? .6 : 1) * (calm ? .4 : 1)), g = new T.InstancedBufferGeometry(), a = new Float32Array(n * 3), b = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) { a[i] = Math.random(); b[i] = Math.random(); }
  g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('a', new T.InstancedBufferAttribute(a, 3)); g.setAttribute('b', new T.InstancedBufferAttribute(b, 3)); g.instanceCount = n;
  const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: o.dang === 3 ? T.AdditiveBlending : T.NormalBlending, defines: { DANG: o.dang },
    uniforms: { t: { value: 0 }, w: { value: 0 }, m: { value: 0 }, sang: { value: 1 }, co: { value: o.co }, k: { value: new T.Vector4(o.gio, o.roi, o.lac, o.xoay) }, c: { value: o.mau.map(x => new T.Color(x)) } },
    vertexShader: `uniform float t,w,m,co;uniform vec4 k;uniform vec3 c[3];attribute vec3 a,b;varying vec2 u;varying vec3 mau;varying float o,r;
    void main(){float q=.6+b.x*.8;vec3 p=fract(a+vec3(t*k.x*q+w*(.7+b.x*.5),-t*k.y*q-w*.25*sign(k.y),t*.006*q+w*.1));
    o=smoothstep(0.,.07,p.x)*smoothstep(1.,.93,p.x)*smoothstep(0.,.1,p.y)*smoothstep(1.,.85,p.y);
    vec3 P=vec3((p.x-.5)*42.,p.y*8.5+.1,(p.z-.5)*27.-1.);float f=t*(.7+b.y)+b.z*40.;P.x+=sin(f)*k.z*.6;P.z+=cos(f*.8)*k.z*.4;P.y+=sin(f*2.)*k.z*.18;
    float s=co*(.55+b.y*b.y*1.1),e=t*k.w*(.6+b.x)+b.z*30.;u=position.xy;r=b.z;mau=b.x<.45?c[0]:b.x<.75?c[1]:c[2];vec4 v;
    #if DANG==1||DANG==3
    v=viewMatrix*vec4(P,1.);vec2 d=position.xy*s;
    #if DANG==3
    d.y*=1.9;float g=sin(f)*.5;d=mat2(cos(g),sin(g),-sin(g),cos(g))*d;s=1.;o*=(.45+.55*sin(t*(5.+b.x*6.)+b.z*90.))*(1.+m*1.6)*(1.-p.y*.6);
    #else
    d=mat2(cos(e),sin(e),-sin(e),cos(e))*d;
    #endif
    v.xy+=d;
    #else
    vec3 l=vec3(position.x*s*.55,position.y*s,position.x*position.x*s*.28);float C=cos(e),D=sin(e);l=vec3(l.x*C-l.z*D,l.y,l.x*D+l.z*C);C=cos(e*.7+1.);D=sin(e*.7+1.);l=vec3(l.x,l.y*C-l.z*D,l.y*D+l.z*C);C=cos(b.z*6.3);D=sin(b.z*6.3);l=vec3(l.x*C-l.z*D,l.y,l.x*D+l.z*C);mau*=.72+.42*abs(cos(e*.7+1.));v=viewMatrix*vec4(P+l,1.);
    #endif
    gl_Position=projectionMatrix*v;}`,
    fragmentShader: `uniform float sang;varying vec2 u;varying vec3 mau;varying float o,r;void main(){float A;vec3 M=mau*sang;
    #if DANG==0
    float y=u.y*.5+.5,b=sin(y*3.1416)*(1.-y*.35)*.95;A=smoothstep(b,b-.16,abs(u.x))*step(.02,b);M*=1.-.35*smoothstep(.1,.0,abs(u.x))-.12*step(.5,fract((u.y+abs(u.x)*.7)*4.));
    #elif DANG==1
    float d=length(u),g=atan(u.y,u.x),h=abs(cos(g*3.));A=r<.4?smoothstep(1.,.15,d)*(.35+.65*pow(h,5.))+smoothstep(.35,.0,d):smoothstep(.75,.1,d);A*=.92;
    #elif DANG==2
    float g=atan(u.y,u.x);A=smoothstep(1.,.8,length(u)/(.62+.2*sin(g*3.+r*20.)+.14*sin(g*7.+r*50.)))*.85;
    #else
    float d=length(u);A=smoothstep(1.,.0,d);M=mix(mau,vec3(1.,.82,.45),smoothstep(.35,.0,d));A*=A*1.9;
    #endif
    gl_FragColor=vec4(M,A*o);if(gl_FragColor.a<.01)discard;
    #include <colorspace_fragment>
    }` }));
  m.frustumCulled = false; m.renderOrder = 5; m.userData.n = n; return m;
}
export function taoTroi(S) {
  let KK = [], nhe = 1, wg = 0; const lai = () => { for (const m of KK) m.geometry.instanceCount = m.userData.n * nhe | 0; };
  const mua = new T.LineSegments(nhieu(900 * N | 0, 2), mat('void main(){vec3 p=fract(position+vec3(t*.09,-t*(1.5+q.y*.5),t*.02));vec3 P=vec3((p.x-.5)*40.,p.y*13.,(p.z-.5)*28.-1.);P+=q.x*vec3(-.07,.75,0.);o=w*(.25+.35*q.y)*(1.-q.x*.7);gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}', 'void main(){gl_FragColor=vec4(c,o);}'));
  const tron = 'void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,0.,d);gl_FragColor=vec4(c,a*a*o);}', diem = (n, cd, cao, bo) => new T.Points(nhieu(n, 1), mat(`void main(){vec3 p=fract(position+t*vec3(.012,${bo},.006)*(.5+q.y));p+=.02*vec3(sin(t*.8+q.y*90.),sin(t*.6+q.y*50.),0.);vec3 P=vec3((p.x-.5)*36.,p.y*${cao}+.3,(p.z-.5)*24.-1.);o=w*(.4+.6*sin(t*(1.+q.y)+q.y*99.));vec4 m=viewMatrix*vec4(P,1.);gl_Position=projectionMatrix*m;gl_PointSize=${cd}*(.5+q.y)*h/-m.z;}`, tron, { blending: T.AdditiveBlending }));
  const bui = diem(140 * N | 0, '.2', '6.', '.02'), dom = diem(150 * N | 0, '.32', '3.5', '.012');
  const may = new T.Points(nhieu(26, 1), mat('void main(){vec3 p=fract(position+vec3(t*.013*(.6+q.y),0.,0.));vec3 P=vec3((p.x-.5)*44.,.5+p.y*1.4,(p.z-.5)*24.-1.);o=w*.2*smoothstep(0.,.12,p.x)*smoothstep(1.,.88,p.x);vec4 m=viewMatrix*vec4(P,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(7.*(.7+q.y*.6)*h/-m.z,900.);}', tron, { depthTest: false }));
  const O = { nang: bui, mua, suong: may, trang: dom }, W = {}; for (const [k, c] of [['nang', '#ffdf90'], ['mua', '#cfe2ff'], ['suong', '#d4ece4'], ['trang', '#c8b8ff']]) { const m = O[k]; m.material.uniforms.c.value.set(c); m.frustumCulled = false; m.visible = false; m.renderOrder = 6; S.add(m); W[k] = 0; }
  let chop = 0, hen = 3;
  // k là thời tiết đang có, D giữ đèn và sương của cảnh, trả về độ sáng cả khung
  return { xoa() { for (const k in W) W[k] = 0; }, nhe(k) { nhe = k; lai(); }, vung(v) { for (const m of KK) { S.remove(m); m.geometry.dispose(); m.material.dispose(); } KK = LOP[v].map(lop); lai(); S.add(...KK); },
    // bao: 0 tới 1 là bão tuyết, m: đất sắp phun lửa. Bão thổi lớp tuyết đi nhanh hơn, tàn lửa rực hơn khi đất nứt
    gio(dt, now, bao, m) { wg += dt * bao * .42; for (const l of KK) { const u = l.material.uniforms; u.t.value = now; u.w.value = wg; u.m.value += (m - u.m.value) * Math.min(1, dt * 2); } }, lam(k, dt, now, h, D) {
    let phoi = 1; if (k === 'mua' && !calm && dt) { if ((hen -= dt) < 0) { hen = 5 + Math.random() * 7; chop = 1; } } chop *= Math.exp(-dt * 7);
    for (const j in W) { const w = W[j] += ((j === k ? 1 : 0) - W[j]) * Math.min(1, dt * 1.6); O[j].visible = w > .02; if (w < .004) { W[j] = 0; continue; } const Q = K[j], u = O[j].material.uniforms; u.t.value = now; u.w.value = w; u.h.value = h; D.sun.color.lerp(c0.set(Q.nang[0]), w * .75); D.sun.intensity *= 1 + (Q.nang[1] - 1) * w; D.hemi.color.lerp(c0.set(Q.tan[0]), w * .75); D.hemi.intensity *= 1 + (Q.tan[1] - 1) * w; D.fog.color.lerp(c0.set(Q.suong[0]), w * Q.suong[1]); D.nen.copy(D.fog.color); D.fog.near -= Q.gan[0] * w; D.fog.far -= Q.gan[1] * w; phoi *= 1 + (Q.phoi - 1) * w; }
    if (chop > .01) { D.hemi.intensity += chop * 1.6 * W.mua; } for (const l of KK) l.material.uniforms.sang.value = 1 - .38 * W.mua - .45 * W.trang; return phoi;
  } };
}
