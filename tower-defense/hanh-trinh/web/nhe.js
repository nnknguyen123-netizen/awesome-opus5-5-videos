// Giữ game chạy mượt: mức chi tiết theo cỡ trên màn hình, bóng cảnh tĩnh vẽ một lần, gộp khối, tự chỉnh theo máy
import * as T from './three.module.js'; import { mergeGeometries } from './BufferGeometryUtils.js';
// ---------- mức chi tiết ----------
const p = new T.Vector3(), CO = [330, 0]; // từ 330 điểm ảnh trở lên vẽ đủ chi tiết
// nối các mức vào cuối danh sách tam giác, L là [[vị trí, số chỉ mục], ...] của các mức nhẹ
export function noiMuc(bin, f, L = []) { const A = [f, ...L].map(q => new Uint32Array(bin, q[0], q[1])), a = new Uint32Array(A.reduce((s, x) => s + x.length, 0)), muc = []; let o = 0; for (const x of A) { a.set(x, o); muc.push([o, x.length]); o += x.length; } return { chi: new T.BufferAttribute(a, 1), muc }; }
export function ganMuc(o, cao = 2) { const g = o.geometry, M = g.userData.muc; if (!M) return; g.setDrawRange(...M[0]); const cuoi = M.length - 1; let lv = 0;
  o.onBeforeRender = (R, S, cam) => { p.setFromMatrixPosition(o.matrixWorld); const s = o.matrixWorld.elements[5] || 1; p.y += cao * s / 2; p.applyMatrix4(cam.matrixWorldInverse); const d = -p.z, t = Math.tan(cam.fov * Math.PI / 360) / cam.zoom, r = cao * s * 1.4;
    // đứng ngoài khung hình thì khỏi vẽ
    if (d + r < cam.near || Math.abs(p.x) > (d + r) * t * cam.aspect + r || Math.abs(p.y) > (d + r) * t + r) { lv = cuoi; g.setDrawRange(0, 0); return; }
    lv = R.getDrawingBufferSize(co).y * cao * s / (2 * t * Math.max(.1, d)) > CO[0] ? 0 : Math.min(1, cuoi); g.setDrawRange(...M[lv]); };
  o.onBeforeShadow = () => g.setDrawRange(...M[Math.min(lv + 1, cuoi)]); }
const co = new T.Vector2();
// ---------- gộp các khối đứng yên cùng chất liệu ----------
export function gop(G, L) { const N = new Map(); for (const o of L) { o.updateMatrix(); const k = o.material.uuid + o.castShadow + o.receiveShadow; (N.get(k) || N.set(k, []).get(k)).push(o); }
  const ra = []; for (const A of N.values()) { const m = new T.Mesh(mergeGeometries(A.map(o => { let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); for (const k in g.attributes) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); g.clearGroups(); return g.applyMatrix4(o.matrix); })), A[0].material); m.castShadow = A[0].castShadow; m.receiveShadow = A[0].receiveShadow; for (const o of A) { o.removeFromParent(); o.geometry.dispose(); } G.add(m); ra.push(m); } return ra; }
// ---------- bóng cảnh tĩnh ----------
// Vẽ bóng mọi vật đứng yên vào một ảnh rồi giữ lại, mỗi khung chỉ chép ảnh đó và vẽ thêm bóng tướng, quái
export function bongTinh(R, S, sun, cam) {
  let kho = null, L = [], ban = null; const u = { t: { value: null } }, g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const mo = new T.Mesh(g, new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false, side: T.DoubleSide }));
  mo.customDepthMaterial = new T.ShaderMaterial({ uniforms: u, side: T.DoubleSide, depthFunc: T.AlwaysDepth, blending: T.NoBlending, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: '#include <packing>\nuniform sampler2D t;void main(){vec4 c=texelFetch(t,ivec2(gl_FragCoord.xy),0);gl_FragColor=c;gl_FragDepth=min(1.,unpackRGBAToDepth(c));}' });
  mo.frustumCulled = false; mo.castShadow = true; mo.visible = false; mo.onBeforeRender = () => g.setDrawRange(0, 0); mo.onBeforeShadow = () => g.setDrawRange(0, 3); S.add(mo); S.children.unshift(S.children.pop());
  const tha = () => { for (const o of L) o.castShadow = true; L = []; mo.visible = false; };
  const B = { mo, get so() { return L.length; }, get anh() { return kho; }, tha, cu: () => { ban = ban || B.goc; }, goc: null,
    // gọi trước khi vẽ. Cảnh vừa đổi thì chụp lại bóng tĩnh
    lam() { if (!ban) return; const goc = ban; ban = null; tha(); const T0 = new Set(), dong = []; for (const r of goc) r.traverse(o => o.castShadow && T0.add(o)); S.traverse(o => { if (o.castShadow && o !== mo && o !== sun && !T0.has(o)) dong.push(o); }); for (const o of dong) o.castShadow = false;
      sun.shadow.map?.dispose(); sun.shadow.map = null; kho?.dispose(); R.shadowMap.needsUpdate = true; R.render(S, cam); for (const o of dong) o.castShadow = true;
      kho = sun.shadow.map; sun.shadow.map = null; if (!kho) return; u.t.value = kho.texture; L = [...T0]; for (const o of L) o.castShadow = false; mo.visible = true; R.shadowMap.needsUpdate = true; },
    dat(goc) { tha(); B.goc = ban = goc; } };
  R.domElement.addEventListener('webglcontextrestored', () => { kho = null; sun.shadow.map = null; B.cu(); }); return B;
}
// ---------- gộp hạt ----------
// Mọi hạt cùng ảnh và cùng kiểu trộn màu vẽ chung một lần, màu và sương tính y như Sprite
export function gopHat(S, TOI = 900) {
  const lo = new Map(), VS = 'attribute vec4 a,c;attribute float r;varying vec2 u;varying vec4 m;\n#include <common>\n#include <fog_pars_vertex>\nvoid main(){u=position.xy+.5;m=c;vec4 mvPosition=viewMatrix*vec4(a.xyz,1.);float A=sin(r),B=cos(r);mvPosition.xy+=mat2(B,A,-A,B)*position.xy*a.w;gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}';
  const FS = 'uniform sampler2D map;varying vec2 u;varying vec4 m;\n#include <common>\n#include <fog_pars_fragment>\nvoid main(){gl_FragColor=m*texture2D(map,u);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n#include <fog_fragment>\n}';
  const moi = (map, add) => { const g = new T.InstancedBufferGeometry(), at = (n, k) => { const b = new T.InstancedBufferAttribute(new Float32Array(TOI * k), k); b.setUsage(T.DynamicDrawUsage); g.setAttribute(n, b); return b; }; g.setAttribute('position', new T.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const L = [at('a', 4), at('c', 4), at('r', 1)]; g.instanceCount = 0;
    const m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.fog), map: { value: map } }, vertexShader: VS, fragmentShader: FS, fog: true, transparent: true, depthWrite: false, side: T.DoubleSide, blending: add ? T.AdditiveBlending : T.NormalBlending })); m.frustumCulled = false; m.renderOrder = 5; S.add(m); return { m, g, L, n: 0 }; };
  const lay = (map, add) => { let D = lo.get(map); if (!D) lo.set(map, D = []); return D[+add] ||= moi(map, add); };
  return { lay, dau() { for (const D of lo.values()) for (const l of D) if (l) l.n = 0; },
    ve(l, p, k, c, o, r) { if (l.n >= TOI) return; const i = l.n++, a = l.L[0].array, b = l.L[1].array, j = i * 4; a[j] = p.x; a[j + 1] = p.y; a[j + 2] = p.z; a[j + 3] = k; b[j] = c.r; b[j + 1] = c.g; b[j + 2] = c.b; b[j + 3] = o; l.L[2].array[i] = r; },
    xong() { for (const D of lo.values()) for (const l of D) if (l) { l.g.instanceCount = l.n; l.m.visible = l.n > 0; if (l.n) for (const b of l.L) { b.clearUpdateRanges(); b.addUpdateRange(0, l.n * b.itemSize); b.needsUpdate = true; } } } };
}
// ---------- tô màu rẻ hơn ----------
// Sửa các đoạn chung của three.js trước khi dựng vật liệu. Hình gần như y cũ, bớt khoảng một phần tư công tô màu mỗi điểm ảnh
export function toRe(C = T.ShaderChunk) { const thay = (k, a, b) => { if (!C[k].includes(a)) return console.warn('không thấy đoạn cần sửa ở ' + k); C[k] = C[k].replace(a, b); };
  // bóng đổ: dò năm điểm trước, cả năm cùng sáng hoặc cùng tối thì khỏi dò mười sáu điểm. Chỉ mép bóng mới cần dò đủ
  thay('shadowmap_pars_fragment', 'uv -= f * texelSize;', 'uv -= f * texelSize;\nfloat nam = texture2DCompare( shadowMap, uv + vec2( -dx, -dy ), shadowCoord.z ) + texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, -dy ), shadowCoord.z ) + texture2DCompare( shadowMap, uv + vec2( -dx, 2.0 * dy ), shadowCoord.z ) + texture2DCompare( shadowMap, uv + 2.0 * texelSize, shadowCoord.z ) + texture2DCompare( shadowMap, uv, shadowCoord.z );\nif ( nam < .5 ) return 0.0;\nif ( nam > 4.5 ) return 1.0;');
  // mặt quay lưng với nắng, chỗ ngoài tầm đèn dung nham thì ánh sáng bằng không, khỏi tính
  const RE = 'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );', L = C.lights_fragment_begin.split('#if ( NUM_SPOT_LIGHTS > 0 )'), i = L[1].indexOf('#if ( NUM_DIR_LIGHTS > 0 )'); let D = L[1].slice(i);
  L[0] = L[0].replace(RE, 'if ( directLight.visible ) { ' + RE + ' }'); D = D.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight );\nif ( dot( geometryNormal, directLight.direction ) > 0.0 ) {').replace(RE, RE + '\n}'); C.lights_fragment_begin = L[0] + '#if ( NUM_SPOT_LIGHTS > 0 )' + L[1].slice(0, i) + D;
  // vật nhám phản chiếu môi trường mờ như ánh sáng tỏa, dùng lại số vừa tính
  thay('lights_fragment_maps', 'radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );', '#if defined( STANDARD ) && defined( ENVMAP_TYPE_CUBE_UV )\nif ( material.roughness > .8 ) radiance += iblIrradiance * RECIPROCAL_PI; else\n#endif\nradiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );'); }
// ---------- tự chỉnh theo máy ----------
// BUOC là danh sách [làm, hoàn lại], xếp từ ít thấy tới dễ thấy. Máy chậm thì làm dồn từng cách cho tới khi đủ mượt.
// Mượt suốt một lúc lâu thì thử nâng hình lên lại một mức, tụt thì hạ xuống và lần sau chờ lâu gấp đôi.
// Làm hết mà nhịp vẫn đứng im ở 30 khung thì máy đang bị khóa khung hình, trả lại hết cho đẹp. bao(mức) để nhớ cho lần sau
export function tuChinh(BUOC, { cham = 1 / 56, bao = () => {} } = {}) { let i = 0, n = 0, t = 0, t2 = 0, nghi = 0, dat = 0, bat = true, thoi = false, em = 0, cho = 24, thu = 0; const giu = [];
  const toi = k => { while (i < k) { BUOC[i][0](); giu.push(i++); } while (i > k) { giu.pop(); BUOC[--i][1](); } n = t = t2 = dat = 0; nghi = .5; };
  return { giu, get buoc() { return i; }, get bat() { return bat; }, xoa() { n = t = t2 = 0; nghi = .5; }, dat(k, tuDong) { bat = tuDong; thoi = false; em = thu = 0; cho = 24; toi(Math.min(BUOC.length, k)); },
    nhip(dt) { if (!bat || thoi || dt > .15) return; if (nghi > 0) { nghi -= dt; return; } n++; t += dt; t2 += dt * dt; if (t < 1.5) return; const tb = t / n, lech = Math.sqrt(Math.max(0, t2 / n - tb * tb)), giay = t; n = t = t2 = 0; if (thu > 0) thu -= giay;
      if (tb <= cham) { dat = 0; em += giay; if (i && em > cho) { em = 0; thu = 12; toi(i - 1); bao(i); } return; }
      em = 0; if (++dat < 2 && tb < 1 / 52) return; dat = 0; if (thu > 0) { cho = Math.min(400, cho * 2); thu = 0; }
      if (i < BUOC.length) { toi(i + 1); bao(i); } else if (Math.abs(tb * 30 - 1) < .02 && lech < .0015) { thoi = true; toi(0); bao(0); } } };
}
// dt đều hơn: máy báo giờ lệch vài phần nghìn giây mỗi khung thì chuyển động bị rung, nên chia đều rồi bù dần, tổng thời gian vẫn đúng
export function deuNhip() { let tb = 1 / 60, no = 0; return raw => { if (raw > .05) { tb = Math.min(raw, .05); no = 0; return tb; } tb += (raw - tb) * .15; no += raw - tb; const bu = no * .12; no -= bu; return Math.max(.001, tb + bu); }; }
