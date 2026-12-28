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
// ---------- tự chỉnh theo máy ----------
// BUOC là danh sách [làm, hoàn lại]. Máy chậm thì thử lần lượt, cách nào không nhanh hơn thật thì trả lại như cũ
export function tuChinh(BUOC, { cham = 1 / 50, loi = .93 } = {}) { let i = 0, n = 0, t = 0, thu = null, nghi = 0, dat = 0; const giu = [];
  return { giu, get buoc() { return i; }, get dangThu() { return !!thu; }, xoa() { n = t = 0; nghi = .6; },
    nhip(dt) { if (dt > .25) return; if (nghi > 0) { nghi -= dt; return; } n++; t += dt; if (t < 2) return; const tb = t / n; n = t = 0;
      if (thu) { if (tb > thu.tb * loi) thu.b[1](); else giu.push(thu.i); thu = null; nghi = .6; return; }
      dat = tb > cham ? dat + 1 : 0; if (dat < 1 || i >= BUOC.length) return; thu = { tb, b: BUOC[i], i }; i++; thu.b[0](); nghi = .6; } };
}
