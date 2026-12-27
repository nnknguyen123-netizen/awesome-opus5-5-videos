// Rồng: dáng tính bằng code (đáp, gầm, phun lửa, gục), đi theo đường và ngoái về phía bệ tướng khi phun lửa
import { T, S } from './canh.js';
import { clamp, ss, rv, flashL, emit, dust, Q as FXQ } from './hieuung.js';
import { at, PADS, LEN, FIRE as FR } from './luat.js';
// KIỂU: cỡ, màu ngả, lửa. phi là phi long nhỏ, luôn bay
const KIEU = { rong: { sc: .53, tint: 0, c: ['#ffd070', '#ff7a18', '#d03008'], l: '#ff7a20' }, bang: { sc: .5, tint: 1, tc: [1.5, 2.5, 3.6], c: ['#f0fbff', '#8ad4ff', '#3a8af0'], l: '#6ac0ff' }, phi: { sc: .235, tint: .62, tc: [2.6, 1.7, .8], c: ['#ffd070', '#ff7a18', '#d03008'], l: '#ff7a20' } };
export async function loadRong(get, ten = 'rong') { const [meta, bin] = await Promise.all([get(ten + '.json', 'json'), get(ten + '.bin', 'arrayBuffer')]); const D = { meta, bin, g: null }; return loai => tao(D, loai); }
function tao(DL, loai) {
const { meta, bin } = DL, KI = KIEU[loai], SC = KI.sc, PHI = loai === 'phi';
const I = meta.info, at = (k, C) => new C(bin, I[k][0], I[k][1]), g = DL.g || new T.BufferGeometry(), V = (x, y, z) => new T.Vector3(x, y, z), Q = () => new T.Quaternion(), eul = (x, y, z) => Q().setFromEuler(new T.Euler(x, y, z, 'YXZ'));
if (!DL.g) { DL.g = g; g.setAttribute('position', new T.BufferAttribute(at('p', Float32Array), 3)); g.setAttribute('normal', new T.BufferAttribute(at('n', Int8Array), 3, true)); g.setAttribute('kc', new T.BufferAttribute(at('c', Uint8Array), 4, true)); g.setAttribute('km', new T.BufferAttribute(at('m', Uint8Array), 1, true)); g.setAttribute('skinIndex', new T.BufferAttribute(at('i', Uint8Array), 4)); g.setAttribute('skinWeight', new T.BufferAttribute(at('w', Uint8Array), 4, true)); g.setIndex(new T.BufferAttribute(at('f', Uint32Array), 1)); g.addGroup(0, meta.solid, 0); g.addGroup(meta.solid, I.f[1] - meta.solid, 1); }
const flash = { value: 0 }, heat = { value: 0 }, tint = { value: KI.tint }, tc = { value: new T.Vector3(...(KI.tc || [1, 1, 1])) };
// vảy sinh trong shader theo toạ độ gốc, nên phóng to vẫn nét và không trôi khi cử động
const NOISE = `uniform float flash,heat,tint;uniform vec3 tc;varying vec4 vK;varying float vM;varying vec3 vP;
vec3 h3(vec3 p){p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6)));return fract(sin(p)*43758.5453);}
vec2 cell(vec3 p){vec3 n=floor(p),f=fract(p);float a=9.,b=9.;for(int i=-1;i<2;i++)for(int j=-1;j<2;j++)for(int k=-1;k<2;k++){vec3 g=vec3(i,j,k),r=g+h3(n+g)*.75-f;float d=dot(r,r);if(d<a){b=a;a=d;}else if(d<b)b=d;}return sqrt(vec2(a,b));}
float sh(vec3 p){vec2 c=cell(p);return smoothstep(.02,.32,c.y-c.x)*(1.-.45*c.x);}\n`;
const ngaMau = 'diffuseColor.rgb=mix(diffuseColor.rgb,dot(diffuseColor.rgb,vec3(.5,.3,.2))*tc,tint);';
function skin(o, membrane) { const m = new T.MeshStandardMaterial({ envMapIntensity: .75, ...o }); m.onBeforeCompile = s => { s.uniforms.flash = flash; s.uniforms.heat = heat; s.uniforms.tint = tint; s.uniforms.tc = tc;
  s.vertexShader = 'attribute vec4 kc;attribute float km;varying vec4 vK;varying float vM;varying vec3 vP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvK=kc;vM=km;vP=position;');
  s.fragmentShader = NOISE + s.fragmentShader
    .replace('#include <color_fragment>', membrane ? 'diffuseColor.rgb=vK.rgb*vK.rgb;' + ngaMau : 'float hd=smoothstep(2.6,3.4,vP.z);float sc=mix(sh(vP*5.),sh(vP*8.5),hd);float sv=vM*sc+(1.-vM)*.8;diffuseColor.rgb=vK.rgb*vK.rgb*(.42+.78*sv);float th=heat*smoothstep(-.2,1.,vP.z)*(1.-smoothstep(3.6,4.4,vP.z))*(1.-vM)*(1.-smoothstep(.75,1.,abs(vP.x)))*(1.-smoothstep(-.05,.2,vP.y-3.2-.7*clamp(vP.z-.8,0.,.95)-1.12*max(0.,vP.z-1.75)));' + ngaMau + 'diffuseColor.rgb*=1.-.8*min(1.,th);')
    .replace('#include <roughnessmap_fragment>', membrane ? 'float roughnessFactor=vK.a;' : 'float roughnessFactor=clamp(vK.a+.3*(1.-sv),.08,1.);')
    .replace('#include <normal_fragment_maps>', membrane ? '' : 'vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);float hx=dFdx(sv),hy=dFdy(sv);vec3 r1=cross(py,normal),r2=cross(normal,px);float dt=dot(px,r1);normal=normalize(abs(dt)*normal-clamp(sign(dt)*.055,-1.,1.)*(hx*r1+hy*r2));')
    .replace('#include <emissivemap_fragment>', (membrane ? 'totalEmissiveRadiance+=diffuseColor.rgb*vec3(.34,.15,.07)*(1.+heat*.9);' : 'vec2 cr=cell(vP*vec3(5.,2.6,3.4));float pl=smoothstep(.05,.3,cr.y-cr.x);totalEmissiveRadiance+=mix(vec3(.25,.02,0.),vec3(1.05,.2,.012),pl*(.55+.45*th))*th*(.3+.7*pl);') + 'totalEmissiveRadiance+=vec3(1.,.3,.15)*flash*.22;' + (KI.tint === 1 ? 'totalEmissiveRadiance=totalEmissiveRadiance.bgr;' : '')); }; m.customProgramCacheKey = () => 'rong' + (membrane ? 1 : 0) + (KI.tint === 1); return m; }
const mats = [skin({}), skin({ side: T.DoubleSide }, true)];
const N = {}, bones = meta.bones.map((b, i) => { const o = new T.Bone(), p = V(...b.p); o.name = b.name; o.position.copy(p); if (b.parent >= 0) o.position.sub(V(...meta.bones[b.parent].p)); N[b.name] = { o, rest: p, par: b.parent >= 0 ? meta.bones[b.parent].name : null, q: Q(), p: p.clone() }; return o; }); meta.bones.forEach((b, i) => b.parent >= 0 && bones[b.parent].add(bones[i]));
const body = new T.SkinnedMesh(g, mats); body.add(bones[0]); body.updateMatrixWorld(true); body.bind(new T.Skeleton(bones)); body.castShadow = body.receiveShadow = true; body.frustumCulled = false; const rong = new T.Group(); rong.add(body); rong.scale.setScalar(SC); rong.visible = false; S.add(rong); let cho = false, by = 0;
// đặt góc xoay theo hệ của thân rồng, tự đổi sang góc cục bộ và tính luôn vị trí khớp
function setW(n, q) { const b = N[n], a = b.par && N[b.par]; if (a) { b.o.quaternion.copy(a.q).invert().multiply(q); b.p.copy(b.o.position).applyQuaternion(a.q).add(a.p); } else { b.o.quaternion.copy(q); b.p.copy(b.o.position); } b.q.copy(q); }
const setL = (n, q) => setW(n, N[N[n].par].q.clone().multiply(q));
const basis = (d, pole) => { const y = d.clone().normalize(), x = pole.clone().cross(y).normalize(), z = x.clone().cross(y); return Q().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z)); };
function limb(k, s, foot, pitch, out) { // hai khớp: hông-gối-cổ chân
  const A = N[k + 'a' + s], Bn = N[k + 'b' + s], C = N[k + 'c' + s], par = N[A.par], a = A.o.position.clone().applyQuaternion(par.q).add(par.p), L1 = A.rest.distanceTo(Bn.rest), L2 = Bn.rest.distanceTo(C.rest);
  const d = foot.clone().sub(a), L = Math.min(L1 + L2 - .02, Math.max(.5, d.length())); d.normalize(); const rd = C.rest.clone().sub(A.rest).normalize(), rk = Bn.rest.clone().sub(A.rest), rp = rk.clone().addScaledVector(rd, -rk.dot(rd)).normalize(), pole = rp.clone().applyQuaternion(par.q); pole.x += out * Math.sign(A.rest.x); pole.addScaledVector(d, -pole.dot(d)).normalize();
  const c = (L1 * L1 + L * L - L2 * L2) / (2 * L1 * L), h = L1 * Math.sqrt(Math.max(0, 1 - c * c)), kn = a.clone().addScaledVector(d, L1 * c).addScaledVector(pole, h), an = a.clone().addScaledVector(d, L);
  setW(k + 'a' + s, basis(kn.clone().sub(a), pole).multiply(basis(rk, rp).invert())); setW(k + 'b' + s, basis(an.sub(kn), pole).multiply(basis(C.rest.clone().sub(Bn.rest), rp).invert())); setW(k + 'c' + s, eul(pitch, 0, 0)); }


let ph = .13, t = 0, pace = 0, fireOn = 0, mode = 'fly', seq = null, dead = 0, jolt = 0, jv = 0, prev = {}, wph = 0, yaw0 = 0, aim = null, foe = null;
const CYC = 1.75, DUTY = .66, STR = 2.3, SPD = STR / (DUTY * CYC), mix = (a, b, k) => a + (b - a) * k;
// Bộ thông số dáng: độ cao, độ ngửa thân, cổ, đầu, hàm, cánh, đuôi, chân trước/sau chạm đất, lửa trong ngực
const GROUND = { y: 0, pit: 0, n1: .2, n2: .3, n3: .3, hd: .12, jaw: .06, wa: .12, fo: .78, fa: 0, tr: 0, pf: 1, pb: 1, cru: 0, gl: 0, vx: 1, sp: 0, rl: 0 };
const AIR = { ...GROUND, y: 5.2, pit: -.1, n1: .7, n2: .82, n3: .75, hd: .14, wa: -.42, fo: 0, fa: .62, tr: .1, pf: 0, pb: 0, cru: 1, vx: 3.4 };
// cổ, đầu, đuôi nhận nhịp trễ hơn thân nên trông có sức nặng
const LAG = { n1: .03, n2: .08, n3: .13, hd: .17, tr: .1, wa: .02 };
const LAND = [[.55, { y: 5, pit: -.92, n1: .3, n2: .62, n3: .85, hd: .42, fa: .72, wa: -.3, cru: 0, vx: .9 }], [1.35, { y: 2.3, pit: -.98, fa: .8, vx: .45, tr: -.25, pb: 0 }], [1.72, { y: .15, pit: -.72, pb: 1, fa: .1, wa: .45, vx: 0 }], [2.0, { y: -.95, pit: .1, pf: 1, fa: 0, wa: .5, n1: .7, n2: .95, n3: .95, hd: .5, tr: .7 }],
  [2.35, { y: -1.0, pit: .06, wa: -.72, n1: .62, n2: .7, n3: .6, hd: .2, jaw: .15, tr: .35 }], [2.7, { y: -.75, wa: -.8, jaw: .8, n1: .5, n2: .5, n3: .45, hd: .02, gl: .45 }], [3.35, { y: .05, pit: -.13, wa: -.12, n1: -.2, n2: -.32, n3: -.15, hd: -.72, jaw: .82, tr: -.1 }], [4.1, { y: .08, pit: -.15, wa: .1, n1: -.3, n2: -.42, n3: -.3, hd: -.8, jaw: .74, gl: .4, fo: .05 }], [4.75, { y: -.1, pit: 0, n1: .3, n2: .45, n3: .5, hd: .2, jaw: .14, gl: 0, fo: .3 }], [5.6, { ...GROUND, vx: 0 }]];
const cut = (s, a) => s.filter(k => k[0] > a).map(k => [k[0] - a, k[1]]);
const ROAR = cut(LAND, 2.0);
const FIRE = [[.6, { y: -.7, pit: .12, n1: .85, n2: 1.12, n3: 1.2, hd: .85, fo: .5, wa: .2, gl: .3, vx: 0, tr: .1 }], [1.35, { y: -.12, pit: -.95, pf: 0, n1: -.35, n2: -.25, n3: .3, hd: .72, wa: -.5, fo: 0, gl: 1, tr: -.25 }], [2.05, { y: .05, pit: -1.1, n1: -.62, n2: -.5, n3: .25, hd: .8, wa: .02, gl: 1.45, jaw: .05 }], [2.4, { y: .1, pit: -1.0, wa: .42, n1: -.7, n2: -.5, n3: .1, hd: .4, pf: 0 }],
  [2.72, { y: -1.25, pit: .14, pf: 1, n1: .85, n2: 1.0, n3: .95, hd: .3, jaw: .9, wa: -.5, tr: 1.0, gl: 1.5 }], [3.1, { y: -1.1, tr: 1.25, wa: -.62, hd: .16, jaw: .85 }], [4.7, { y: -1.0, tr: .85, wa: -.5, n1: .82, n2: .95, n3: .9, hd: .2, jaw: .8, gl: 1.1 }], [5.1, { jaw: .2, gl: .4 }], [6.0, { ...GROUND, vx: 0 }]];
const TAKE = [[.5, { y: -1.0, pit: .1, wa: .5, fo: 0, n1: .5, n2: .5, n3: .5, hd: .1, vx: 0, fa: 0 }], [.8, { y: .5, pit: -.55, pf: 0, wa: -.95, tr: -.35, n1: .1, n2: .3, pb: 1 }], [1.1, { y: 2.1, pb: 0, wa: -.4, fa: .85, pit: -.7, vx: .8 }], [2.0, { y: 4.2, pit: -.45, fa: .85, vx: 2 }], [3.0, { ...AIR }]];
const DIE = [[.38, { pit: -.42, n1: -.45, n2: -.6, n3: -.4, hd: -.6, jaw: .85, wa: .3, fo: .15, vx: 0, fa: 0, tr: .3 }], [1.0, { y: -1.72, pit: .05, pf: 1, pb: 1, cru: 0, n1: .8, n2: .95, n3: 1.0, hd: .3, jaw: .4, wa: -.75, fo: .3, sp: 1, rl: .16, gl: 0 }], [1.5, { n1: .95, n2: 1.1, n3: 1.12, hd: .16, jaw: .22, wa: -.98, fo: .42, tr: -.2 }]];
let P = { ...AIR, y: 8 };
function play(keys, name, end, ev = []) { const tr = {}; for (const k in P) { const a = [[0, P[k]]]; let v = P[k]; for (const [tt, o] of keys) if (k in o) a.push([tt, o[k]]); tr[k] = a; } seq = { tr, name, t: 0, T: keys[keys.length - 1][0] + .2, end, ev: ev.slice() }; }
// nội suy Hermite đơn điệu: qua đúng dáng chính, không giật ở mốc
function sample(a, u) { let i = 0; while (i < a.length - 1 && a[i + 1][0] <= u) i++; if (i >= a.length - 1) return a[a.length - 1][1]; const [t0, v0] = a[i], [t1, v1] = a[i + 1], h = t1 - t0, d = (v1 - v0) / h, sl = j => { if (j <= 0 || j >= a.length - 1) return 0; const p = (a[j][1] - a[j - 1][1]) / (a[j][0] - a[j - 1][0]), n = (a[j + 1][1] - a[j][1]) / (a[j + 1][0] - a[j][0]); return p * n <= 0 ? 0 : 2 * p * n / (p + n); }, m0 = sl(i), m1 = sl(i + 1), s = clamp((u - t0) / h, 0, 1), s2 = s * s, s3 = s2 * s; return (2 * s3 - 3 * s2 + 1) * v0 + (s3 - 2 * s2 + s) * h * m0 + (3 * s2 - 2 * s3) * v1 + (s3 - s2) * h * m1; }
const sp = (n, k, c) => ({ p: Array(n).fill(0), v: Array(n).fill(0), k, c }), spring = (s, i, to, dt) => { s.v[i] += ((to - s.p[i]) * s.k - s.v[i] * s.c) * dt; return s.p[i] += s.v[i] * dt; };
const wing = [sp(2, 150, 17), sp(2, 90, 12)], tailP = sp(6, 60, 6.5), tailY = sp(6, 45, 5.5);
function pose(dt) {
  const w = ph * Math.PI * 2, wk = pace * Math.min(P.pf, P.pb) * (1 - P.sp), br = Math.sin(t * 1.9) * (dead > 1 ? 0 : 1), air = 1 - Math.max(P.pf, P.pb), roar = ss(.4, .8, P.jaw) * (dead ? .3 : 1), tr = roar * Math.sin(t * 43) * .014;
  const cyc = wph % 1, down = cyc < .44, fl = down ? Math.cos(cyc / .44 * Math.PI) : -Math.cos((cyc - .44) / .56 * Math.PI), upK = down ? 0 : Math.sin((cyc - .44) / .56 * Math.PI) * Math.min(1, P.fa * 1.5);
  const h = N.hips; h.o.position.copy(h.rest); h.o.position.y += P.y + Math.sin(w * 2 + .6) * .07 * wk + .03 * br - (down ? -1 : 1) * Math.sin((down ? cyc / .44 : (cyc - .44) / .56) * Math.PI) * .22 * P.fa * air; h.o.position.x += Math.sin(w) * .07 * wk; h.o.position.z += -.35 * ss(.3, 1, -P.pit) * P.pb;
  const roll = Math.sin(w) * .045 * wk + jolt * .12 + P.rl, yaw = Math.sin(w + .4) * .07 * wk, pt = P.pit;
  setW('hips', eul(pt * .72, yaw, roll)); setW('spine', eul(pt * .9 + .012 * br, 0, roll * .4)); setW('chest', eul(pt * 1.05 - .05 * P.gl * P.pf, -yaw, -Math.sin(w) * .05 * wk + roll * .3 + jolt * .1));
  const sy = Math.sin(w - .8) * .09 * wk + Math.sin(t * .7) * .1 * (dead ? 0 : 1) + jolt * .35 + (fireOn ? Math.sin(t * 1.9) * .24 : 0), nod = Math.sin(w * 2 - .5) * .045 * wk, die = P.sp;
  for (let i = 0; i < 3; i++) setW('neck' + (i + 1), eul(P['n' + (i + 1)] + nod * (i + 1) * .5 + tr * (i + 1), sy * (i + 1) * .42 + .28 * die * i, sy * .2));
  setW('head', eul(P.hd - nod * 1.5 + tr * 3, sy * 1.1 + .5 * die, jolt * .2 + .25 * die)); setL('jaw', eul(P.jaw * .85 + .03 * br + .16 * Math.abs(jolt) + tr * 2, 0, 0));
  // đuôi: từng đốt là lò xo bám theo đốt trước, thân nhấc nhanh thì đuôi quất theo
  let tp = pt * .55 * (1 - P.tr * .3), ty = 0; for (let i = 0; i < 6; i++) { tp += P.tr * (i < 1 ? .42 : .34) - (.03 * wk) + (i > 2 ? -.06 * air : 0); ty += Math.sin(w - .7 - i * .5) * .05 * wk + Math.sin(t * 1.2 - i * .75) * (.05 + .035 * i) * (1 - die) + .09 * die; const p = spring(tailP, i, tp, dt), y = spring(tailY, i, ty + jolt * .05 * i, dt); tp = mix(tp, p, .55); setW('tail' + (i + 1), eul(p, y + yaw, 0)); }
  // cánh: vai dẫn, khuỷu và ngón đi trễ, lúc nâng thì khép bớt như chim
  const arm = P.wa + P.fa * fl + .03 * Math.sin(w * 2) * wk * P.fo + .02 * br, F = clamp(P.fo + upK * .3, 0, 1);
  [['l', 1], ['r', -1]].forEach(([s, m], j) => { const a = arm + (die ? (m > 0 ? -.1 : .06) * die : 0) + tr * 2, a2 = spring(wing[0], j, a, dt), a3 = spring(wing[1], j, a2, dt), e = clamp((a2 - a) * .9, -.8, .8), f = clamp((a3 - a2) * 1.05, -.8, .8);
    setL('Wa' + s, eul(0, m * (F * .5 + P.fa * .16 * (down ? 1 : -1) * Math.sin((down ? cyc / .44 : (cyc - .44) / .56) * Math.PI)), m * (a + F * .3))); setL('Wb' + s, eul(0, m * F * .62, m * (e - F * .5)));
    for (let i = 0; i < 3; i++) setL('W' + i + s, eul(0, m * F * [1.45, .95, .4][i], m * (f * (1 - i * .15) - F * [.3, .22, .1][i]))); });
  const lands = []; for (const [k, s, off] of [['H', 'l', 0], ['F', 'l', .25], ['H', 'r', .5], ['F', 'r', .75]]) { const u = (ph + off) % 1, r = N[k + 'c' + s].rest.clone(), st = u < DUTY, q = st ? u / DUTY : (u - DUTY) / (1 - DUTY), e = q * q * (3 - 2 * q), m = Math.sign(r.x), pl = k === 'F' ? P.pf : P.pb, up = ss(.0, .35, pace);
    const z = st ? STR / 2 - STR * q : -STR / 2 + STR * e, y = (st ? ss(.8, 1, q) * .22 : Math.sin(q * Math.PI) * .62 + .22 * (1 - ss(0, .3, q))) * up, pitch = (st ? ss(.8, 1, q) * .45 : mix(.45, -.12, ss(0, .75, q)) * (1 - ss(.85, 1, q))) * up;
    r.z += z * (1 - die); r.y += y - .12 * die; r.x += m * (.55 * die + .12 * ss(.4, 1.1, -P.y)); r.z += (k === 'F' ? .75 : .35) * die;
    if (pl < 1) { const par = N[N[k + 'a' + s].par], j = N[k + 'a' + s].o.position.clone().applyQuaternion(par.q).add(par.p), sw = Math.sin(t * 2.3 + (k === 'F' ? 0 : 1.6) + m * .7) * .12, hang = k === 'F' ? V(m * .12, -1.25 + sw * .5, .75 + sw) : V(m * .16, -2.05, -.35 + sw), trail = k === 'F' ? V(m * .1, -1.0, -.55) : V(m * .1, -.95, -2.05); j.add(hang.lerp(trail, P.cru)); r.lerp(j, 1 - ss(0, 1, pl)); }
    limb(k, s, r, mix(mix(.75, 1.5, P.cru), pitch, ss(0, 1, pl)), .15 + 1.4 * die); if (prev[k + s] === false && st && wk > .8) lands.push(k + s); prev[k + s] = st; }
  body.updateMatrixWorld(true); for (const n of lands) { dust(N[n[0] + 'c' + n[1]].o.getWorldPosition(V()).setY(.05), 4, .4); FXQ.shake = Math.max(FXQ.shake, .05); }
}

const mouth = V(0, 0, 0), dir = V(0, 0, 0), R1 = KI.c, thud = (d, n, r, s) => () => { const p = rong.localToWorld(V(0, 0, d)); dust(p.setY(.05), n, r); FXQ.shake = Math.max(FXQ.shake, s); };
const api = { grp: rong, get ranh() { return !rong.visible; }, get foe() { return foe; }, phun(a) { aim = a; fireOn = .55; }, an() { rong.visible = false; }, head: () => N.head.o.getWorldPosition(V(0, 0, 0)), roar: null,
  spawn(f) { foe = f; mode = 'fly'; seq = null; dead = 0; P = { ...AIR, y: 9 }; rong.visible = true; by = PHI ? .95 : 0; rong.position.y = by; fireOn = 0; aim = null; t = Math.random() * 9; wph = Math.random(); yaw0 = Math.atan2(f.dx || 1, f.dz || 0); },
  land() { play(LAND, 'land', () => mode = 'walk', [[1.2, thud(0, 9, 1.8, 0)], [1.7, thud(-1.4, 12, 1.2, .35)], [1.98, thud(1.4, 20, 1.6, .6)], [2.7, () => { FXQ.shake = .35; api.roar && api.roar(); }]]); },
  fire(a) { aim = a; play(FIRE, 'fire', () => { mode = 'walk'; aim = null; }, [[2.68, thud(1.6, 18, 1.5, .5)], [2.74, () => fireOn = 1.95]]); },
  hurt() { flash.value = 1; jv += rv(1) > 0 ? 2.2 : -2.2; }, die() { dead = .001; fireOn = 0; aim = null; play(DIE, 'die', null, [[.96, thud(0, 28, 2, .6)]]); },
  update(dt) { if (!rong.visible) return; t += dt; const f = foe;
    if (seq) { seq.t += dt; for (const k in P) P[k] = sample(seq.tr[k], Math.max(0, seq.t - (LAG[k] || 0))); while (seq && seq.ev[0] && seq.t >= seq.ev[0][0]) seq.ev.shift()[1](); if (seq.t >= seq.T && seq.end) { const e = seq.end; seq = null; e(); } } else { const B = mode === 'fly' ? AIR : GROUND; for (const k in P) P[k] += (B[k] - P[k]) * Math.min(1, dt * 3); }
    if (dead) { dead += dt; if (PHI) by = Math.max(0, by - dt * 1.6); rong.position.y = dead > (PHI ? 2.2 : 5) ? -(dead - (PHI ? 2.2 : 5)) * 1.1 : by; if (dead > (PHI ? 4 : 8)) rong.visible = false; }
    pace += ((!seq && mode === 'walk' && f.v ? 1 : 0) - pace) * Math.min(1, dt * 4); jv += (-70 * jolt - 7 * jv) * dt; jolt += jv * dt; flash.value = Math.max(0, flash.value - dt * 6); heat.value = P.gl * (1 + .12 * Math.sin(t * 17)); ph = (ph + dt * pace / CYC) % 1; wph += dt * mix(1.15, .85, P.cru) * (PHI ? 1.75 : 1);
    // hướng: theo đường, hoặc về phía bệ đang nhắm
    let w = Math.atan2(f.dx, f.dz); if (aim && (f.st === 'fire' || PHI)) w = Math.atan2(aim.x - f.x, aim.z - f.z); let d = w - yaw0; d = Math.atan2(Math.sin(d), Math.cos(d)); if (!dead) yaw0 += d * Math.min(1, dt * 1.9); rong.position.x = f.x; rong.position.z = f.z; rong.rotation.y = yaw0; rong.updateMatrixWorld(true); pose(Math.min(dt, 1 / 30));
    if (fireOn > 0) { fireOn = Math.max(0, fireOn - dt); N.head.o.localToWorld(mouth.set(0, -.26, .75)); const T0 = aim ? V(aim.x, .9, aim.z) : N.head.o.localToWorld(V(0, -2, 8)); dir.copy(T0).sub(mouth); const D = Math.max(PHI ? 1.2 : 3, dir.length()); dir.normalize(); if (fireOn > .15) for (let i = 0; i < (FXQ.lite < 1 ? 4 : 7); i++) { const q = Math.random(); emit(mouth.clone().addScaledVector(dir, Math.random() * .5), dir.clone().multiplyScalar(D / .62 * (.85 + Math.random() * .3)).add(V(rv(1), rv(.6), rv(1))), { T: .5 + Math.random() * .3, k: (.24 + Math.random() * .16) * (PHI ? .55 : 1), c: R1[q < .2 ? 0 : q < .62 ? 1 : 2], o: .25, gr: 6, dr: .4 }); } flashL(mouth.clone().addScaledVector(dir, D * .6), KI.l, PHI ? 8 : 26, 6); } } };
return api; }
