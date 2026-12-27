/* Cảnh 3D: địa hình, ánh sáng, camera, hiệu ứng. Đọc trạng thái từ sim.js, không bao giờ sửa nó. */
(function () {
  'use strict';
  const T = window.THREE, G = window.Sim, M = window.Models, PI = Math.PI;
  const calm = matchMedia('(prefers-reduced-motion:reduce)');
  const wx = x => x - (G.W - 1) / 2, wz = y => y - (G.H - 1) / 2;   // ô -> toạ độ thế giới
  let R, scene, cam, sun, over, o2, cw = 0, ch = 0, time = 0, shake = 0, water, castle, portal, pads, ringSel, ghost = null, ghostK = '', dust, glow;
  const box = { l: 0, t: 0, r: 0, b: 0 }, towers = new Map(), foes = new Map(), shots = new Map(); let fx = [], texts = [];
  const orbit = { az: 0, el: .93, zoom: 1, tx: 0, tz: 0, home: 0 };
  const smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const noise = (x, z) => Math.sin(x * .55 + z * .2) * Math.cos(z * .48 - x * .17) + .45 * Math.sin(x * 1.3 + 2) * Math.sin(z * 1.15 + 1);
  const river = x => 7.6 + Math.sin(x * .28) * .8;
  function height(x, z) {
    const d = Math.hypot(Math.max(0, Math.abs(x) - 7.8), Math.max(0, Math.abs(z) - 5.8)), k = smooth(.2, 7, d);
    let h = k * (1.1 + noise(x, z) * 1.1) + smooth(9, 24, d) * 3.2; if (z > 5) h *= .35;
    const r = Math.abs(z - river(x)); return h * smooth(.9, 3, r) - (1 - smooth(.5, 1.6, r)) * .75;
  }

  // ---------- mặt đất ----------
  function groundTex() {
    const n = 2048, S = 48, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), u = n / S, r = M.rand;
    g.fillStyle = '#79a845'; g.fillRect(0, 0, n, n);
    const cols = ['#8dbb50', '#6a9a3c', '#9cc65a', '#5f8f38', '#88b04a'];
    for (let i = 0; i < 5200; i++) { g.globalAlpha = .1 + r() * .16; g.fillStyle = cols[Math.floor(r() * 5)]; g.beginPath(); g.ellipse(r() * n, r() * n, 6 + r() * 46, 5 + r() * 26, r() * 3, 0, 7); g.fill(); }
    g.setTransform(u, 0, 0, u, n / 2, n / 2); g.lineCap = g.lineJoin = 'round';
    // bờ sông
    for (const [w, col, a] of [[3.6, '#b9a56a', .35], [2.9, '#cbb57c', .8]]) { g.globalAlpha = a; g.lineWidth = w; g.strokeStyle = col; g.beginPath(); for (let x = -24; x <= 24; x += .5) g.lineTo(x, river(x)); g.stroke(); }
    const path = (w, col, a) => { g.globalAlpha = a; g.lineWidth = w; g.strokeStyle = col; g.beginPath(); G.WAY.forEach(p => g.lineTo(wx(p[0]), wz(p[1]))); g.stroke(); };
    path(1.12, '#4f7a30', .5); path(.96, '#7a5a37', 1); path(.84, '#a98254', 1); path(.5, '#bd9663', .6);
    for (let d = 0; d < G.LEN; d += .035) { const p = G.posAt(d), s = r() > .5 ? 1 : -1, e = .36 + r() * .16, x = wx(p.x) + (p.dy ? s * e : 0), z = wz(p.y) + (p.dx ? s * e : 0); g.globalAlpha = .5; g.fillStyle = r() > .5 ? '#79a845' : '#8a673f'; g.beginPath(); g.arc(x, z, .03 + r() * .07, 0, 7); g.fill(); }
    // ô xây: viền mờ để dễ ngắm
    g.globalAlpha = .13; g.strokeStyle = '#25410f'; g.lineWidth = .03; for (let x = 0; x < G.W; x++) for (let y = 0; y < G.H; y++) if (!G.ROAD.has(x + ',' + y) && !G.BLOCK.has(x + ',' + y)) { g.beginPath(); g.roundRect(wx(x) - .45, wz(y) - .45, .9, .9, .12); g.stroke(); }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
  }
  function inst(geo, list, mat) {
    const m = new T.InstancedMesh(geo, mat || M.mats.base, list.length), o = new T.Object3D(), c = new T.Color();
    list.forEach((q, i) => { o.position.set(q.x, q.y, q.z); o.rotation.set(q.rx || 0, q.r || 0, 0); o.scale.setScalar(q.s || 1); if (q.sy) o.scale.y *= q.sy; o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.set(q.c || '#ffffff')); });
    m.receiveShadow = true; m.castShadow = true; return m;
  }
  function land() {
    const r = M.rand, g = new T.PlaneGeometry(48, 48, 120, 120); g.rotateX(-PI / 2); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i))); g.computeVertexNormals();
    const m = new T.Mesh(g, new T.MeshStandardMaterial({ map: groundTex(), roughness: .95 })); m.receiveShadow = true; scene.add(m);
    water = new T.Mesh(new T.PlaneGeometry(48, 7, 90, 10).rotateX(-PI / 2), new T.MeshStandardMaterial({ color: '#3fa7c9', roughness: .12, metalness: .15, transparent: true, opacity: .86, flatShading: true })); water.position.set(0, -.3, 7.6); water.receiveShadow = true; scene.add(water);

    const pine = [], oak = [], rock = [], cob = [], tuft = [], flw = [];
    for (let i = 0; i < 1500; i++) {
      const x = (r() - .5) * 44, z = (r() - .5) * 44, out = Math.max(Math.abs(x) - 8.3, Math.abs(z) - 6.2); if (out < 0 || Math.abs(z - river(x)) < 1.9) continue;
      const thin = z > 5.5 || x < -8 ? .12 : .62; if (r() > thin || noise(x * .8, z * .8) < -.25) continue;
      if ([...pine, ...oak].some(q => (q.x - x) ** 2 + (q.z - z) ** 2 < .75)) continue;
      (r() < .68 ? pine : oak).push({ x, z, y: height(x, z) - .05, s: .85 + r() * .75, r: r() * 6, c: ['#ffffff', '#e8ffe0', '#fff2cf', '#d9f0dc'][Math.floor(r() * 4)] });
    }
    for (const [x, y, k] of G.PROPS) (k === 'tree' ? (r() < .5 ? pine : oak) : rock).push({ x: wx(x), z: wz(y), y: 0, s: k === 'tree' ? .82 : 1.15, r: r() * 6 });
    for (let i = 0; i < 90; i++) { const x = (r() - .5) * 34, z = i < 45 ? river(x) + (r() > .5 ? 1 : -1) * (1.1 + r() * .5) : (r() - .5) * 34; if (Math.abs(x) < 8 && Math.abs(z) < 5.9) continue; rock.push({ x, z, y: height(x, z), s: .5 + r() * 1.2, r: r() * 6 }); }
    for (let d = 0; d < G.LEN - .4; d += .062) { const q = G.posAt(d), a = (r() - .5) * .74, e = (r() - .5) * .1; cob.push({ x: wx(q.x) + (q.dy ? a : e), z: wz(q.y) + (q.dx ? a : e), y: .012, s: .65 + r() * .6, r: r() * 6, c: ['#cbb490', '#b89f7a', '#d9c6a4', '#a68f6e'][Math.floor(r() * 4)] }); }
    for (let i = 0; i < 2600; i++) { const x = (r() - .5) * 26, z = (r() - .5) * 20, cx = Math.round(x + 7), cy = Math.round(z + 5), inb = cx >= 0 && cy >= 0 && cx < G.W && cy < G.H; if (inb && (G.ROAD.has(cx + ',' + cy) || (cx > 10 && cy < 3)) || Math.abs(z - river(x)) < 1.4) continue; if (inb && r() > .45) continue; (r() < .85 ? tuft : flw).push({ x, z, y: height(x, z) - .01, s: .7 + r() * .8, r: r() * 6, c: 0 }); }
    tuft.forEach(q => q.c = ['#7fb23f', '#98c952', '#699b36'][Math.floor(r() * 3)]); flw.forEach(q => q.c = ['#ffffff', '#ffd84f', '#ff8fa8', '#b79bff'][Math.floor(r() * 4)]);
    scene.add(inst(M.deco.pine(), pine), inst(M.deco.oak(), oak), inst(M.deco.rock(), rock)); const a = inst(M.deco.cobble(), cob), b = inst(M.deco.tuft(), tuft), c = inst(M.deco.flower(), flw); a.castShadow = b.castShadow = c.castShadow = false; scene.add(a, b, c);
    // núi xa
    const mt = M.P(.1); for (let i = 0; i < 22; i++) { const a = PI + i / 21 * PI * 1.0 + (r() - .5) * .1, R0 = 25 + r() * 7, h = 2.5 + r() * 4.5, w = 3 + r() * 2.5, x = Math.cos(a) * R0, z = Math.sin(a) * R0; mt.cone(w, h, 7, '#6f7f96', x, h / 2 + 2, z, 0, r() * 3).cone(w * .4, h * .4, 7, '#f4f7fb', x, h * .8 + 2.05, z, 0, r() * 3); }
    const mm = M.mesh(mt.geo(), 'base', false); scene.add(mm);
  }

  // ---------- hạt: chấm sáng và mảnh vụn ----------
  function initFx() {
    const n = 700, g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('c', new T.BufferAttribute(new Float32Array(n * 4), 4)); g.setAttribute('s', new T.BufferAttribute(new Float32Array(n), 1));
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { k: { value: 1 } }, vertexShader: 'attribute vec4 c;attribute float s;uniform float k;varying vec4 v;void main(){v=c;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=s*k/-p.z;}', fragmentShader: 'varying vec4 v;void main(){float r=length(gl_PointCoord-.5)*2.;float a=pow(max(0.,1.-r),2.2);gl_FragColor=vec4(v.rgb*a*v.a,1.);}' });
    const pts = new T.Points(g, m); pts.frustumCulled = false; scene.add(pts); glow = { pts, g, m, n, list: [], stat: [] };
    const d = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), new T.MeshStandardMaterial({ flatShading: true, roughness: 1 }), 260); d.frustumCulled = false; d.setColorAt(0, new T.Color('#fff')); scene.add(d); dust = { m: d, list: [] };
  }
  const rv = a => (Math.random() - .5) * 2 * a;
  function spark(x, y, z, n, col, v, size, life, up) { if (calm.matches) n = Math.ceil(n / 3); const c = new T.Color(col); for (let i = 0; i < n && glow.list.length < 560; i++) glow.list.push({ x, y, z, vx: rv(v), vy: Math.random() * v + (up || 0), vz: rv(v), c, s: size * (.6 + Math.random() * .8), T: life * (.6 + Math.random() * .6), a: 0, g: 3 }); }
  function bits(x, y, z, n, col, v, size, life, grav) { if (calm.matches) n = Math.ceil(n / 3); const c = new T.Color(col); for (let i = 0; i < n && dust.list.length < 255; i++) dust.list.push({ x, y, z, vx: rv(v), vy: Math.random() * v * 1.2 + .4, vz: rv(v), c, s: size * (.5 + Math.random()), T: life * (.6 + Math.random() * .6), a: 0, g: grav == null ? 7 : grav }); }
  function stepFx(dt) {
    const P = glow.g.attributes.position.array, C = glow.g.attributes.c.array, Z = glow.g.attributes.s.array; let i = 0;
    const put = (x, y, z, c, a, s) => { if (i >= glow.n) return; P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z; C[i * 4] = c.r; C[i * 4 + 1] = c.g; C[i * 4 + 2] = c.b; C[i * 4 + 3] = a; Z[i++] = s; };
    for (const q of glow.stat) put(q.x, q.y, q.z, q.c, q.a * (1 + Math.sin(time * 3 + q.x * 5) * .12), q.s); glow.stat.length = 0;
    for (const q of glow.list) { q.a += dt; q.vy -= q.g * dt; q.x += q.vx * dt; q.y = Math.max(.03, q.y + q.vy * dt); q.z += q.vz * dt; const k = 1 - q.a / q.T; if (k > 0) put(q.x, q.y, q.z, q.c, k, q.s * (.4 + k * .6)); }
    glow.list = glow.list.filter(q => q.a < q.T); glow.g.setDrawRange(0, i); for (const k of ['position', 'c', 's']) glow.g.attributes[k].needsUpdate = true;
    const o = new T.Object3D(); let j = 0;
    for (const q of dust.list) { q.a += dt; q.vy -= q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.y < .04) { q.y = .04; q.vx *= .7; q.vz *= .7; } const k = 1 - q.a / q.T; if (k <= 0) continue; o.position.set(q.x, q.y, q.z); o.rotation.set(q.a * 5 + q.s * 90, q.a * 4, 0); o.scale.setScalar(q.s * Math.sqrt(k)); o.updateMatrix(); dust.m.setMatrixAt(j, o.matrix); dust.m.setColorAt(j++, q.c); }
    dust.list = dust.list.filter(q => q.a < q.T); dust.m.count = j; dust.m.instanceMatrix.needsUpdate = true; dust.m.instanceColor.needsUpdate = true;
    for (const f of fx) { f.a += dt; const k = Math.min(1, f.a / f.T); f.f(k); if (k >= 1) { scene.remove(f.o); f.o.traverse(q => { if (q.isMesh) { if (q.geometry !== UNIT) q.geometry.dispose(); q.material.dispose(); } }); } }
    fx = fx.filter(f => f.a < f.T);
  }
  const UNIT = new T.RingGeometry(.86, 1, 48).rotateX(-PI / 2);
  const addMat = c => new T.MeshBasicMaterial({ color: c, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, toneMapped: false });
  function wave(x, y, r, c, life) { const o = new T.Mesh(UNIT, addMat(c)); o.position.set(wx(x), .09, wz(y)); scene.add(o); fx.push({ o, a: 0, T: life, f: k => { o.scale.setScalar(.1 + r * (1 - (1 - k) ** 2)); o.material.opacity = 1 - k; } }); }
  function ball(x, y, z, r, c, life) { const o = new T.Mesh(new T.IcosahedronGeometry(1, 2), addMat(c)); o.position.set(x, y, z); scene.add(o); fx.push({ o, a: 0, T: life, f: k => { o.scale.setScalar(r * (.3 + .7 * Math.sqrt(k))); o.material.opacity = (1 - k) ** 1.5; } }); }
  function bolt(a, b) {
    const g = new T.Group(), m1 = addMat('#a860ff'), m2 = addMat('#ffffff'); let p = a.clone(); const n = 5;
    for (let i = 1; i <= n; i++) { const q = a.clone().lerp(b, i / n); if (i < n) q.add(new T.Vector3(rv(.16), rv(.16), rv(.16))); const L = p.distanceTo(q); for (const [r, m] of [[.05, m1], [.018, m2]]) { const c = new T.Mesh(new T.CylinderGeometry(r, r, L, 5), m); c.position.copy(p).lerp(q, .5); c.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), q.clone().sub(p).normalize()); g.add(c); } p = q; }
    scene.add(g); fx.push({ o: g, a: 0, T: .24, f: k => { m1.opacity = 1 - k; m2.opacity = 1 - k * k; } });
  }
  const say = (x, h, y, s, c, big) => { if (texts.length < 40) texts.push({ p: new T.Vector3(wx(x), h, wz(y)), s, c, a: 0, big }); };
  const TINT = { yt: '#6fb43f', xuong: '#f1ead6', orc: '#5c9152', doi: '#6d4890', thay: '#5b3f86', rong: '#c4301f' };
  function add(e, S) {
    const X = wx(e.x), Z = wz(e.y);
    if (e.e === 'boom') { ball(X, .2, Z, e.r * .85, '#ff9a3c', .3); wave(e.x, e.y, e.r, '#ffb45e', .35); spark(X, .2, Z, 14, '#ff8a2a', 2.6, 46, .5, 1); bits(X, .15, Z, 7, '#7a6248', 2, .07, .6); bits(X, .3, Z, 4, '#8f8a84', .7, .17, .7, -.6); shake = Math.max(shake, .05); }
    if (e.e === 'frost') { wave(e.x, e.y, e.r, '#6fd4ff', .55); spark(X, .5, Z, 7, '#9fe4ff', 1.8, 26, .7, .3); }
    if (e.e === 'roar') { wave(e.x, e.y, 2.6, '#ff6a3a', .7); spark(X, 1.3, Z, 26, '#ff7a1f', 2.4, 60, .8, .6); shake = Math.max(shake, .16); say(e.x, 2.3, e.y, 'Gràoooo!', '#ffd9b0', 1); }
    if (e.e === 'zap') { const t = S.towers.find(q => q.x === e.pts[0][0] && q.y === e.pts[0][1]), top = t && towers.get(t.id) ? towers.get(t.id).g.top : 1.4; const v = e.pts.map((p, i) => new T.Vector3(wx(p[0]), i ? (p[2] ? 1.45 : .4) : top, wz(p[1]))); for (let i = 1; i < v.length; i++) { bolt(v[i - 1], v[i]); spark(v[i].x, v[i].y, v[i].z, 4, '#c58bff', 1.6, 30, .3); } }
    if (e.e === 'die') { const h = e.k === 'doi' ? 1.4 : .4, b = e.k === 'rong'; bits(X, h, Z, b ? 46 : 8, TINT[e.k], b ? 3.2 : 1.7, b ? .16 : .075, b ? 1.4 : .6); spark(X, h, Z, b ? 40 : 5, '#ffd36a', b ? 3 : 1.2, 30, .6, .6); if (b) { ball(X, .8, Z, 2.4, '#ff8a3c', .6); shake = .3; } say(e.x, h + .5, e.y, '+' + e.gold, '#ffe07a'); }
    if (e.e === 'build' || e.e === 'up') { bits(X, .1, Z, 9, '#b7a88c', 1.4, .09, .5); wave(e.x, e.y, .9, e.e === 'up' ? '#ffd24a' : '#ffffff', .45); if (e.e === 'up') spark(X, .9, Z, 18, '#ffd24a', 1.6, 34, .8, .8); }
    if (e.e === 'sell') { bits(X, .4, Z, 14, '#a9a59c', 1.6, .1, .6); say(e.x, .9, e.y, '+' + e.v, '#ffe07a'); }
    if (e.e === 'leak') { shake = Math.max(shake, .14); say(G.GOAL.x, 2.4, G.GOAL.y, '−' + e.n, '#ff8d78', 1); spark(wx(G.GOAL.x), .7, wz(G.GOAL.y), 14, '#ff5a3a', 2, 40, .5, .6); }
    if (e.e === 'power') { wave(7, 5, 13, '#c4f1ff', 1.1); for (const f of S.foes) spark(wx(f.x), .5, wz(f.y), 6, '#c4f1ff', 1.6, 34, .7, .4); for (let i = 0; i < 90; i++) if (glow.list.length < 560) glow.list.push({ x: rv(8), y: 3 + Math.random() * 3, z: rv(6), vx: rv(.6), vy: -1.6, vz: rv(.6), c: new T.Color('#dff6ff'), s: 26, T: 2.4, a: 0, g: 0 }); }
  }

  // ---------- đồng bộ tháp, quái, đạn ----------
  function sync(S, dt, live) {
    const seen = new Set();
    for (const t of S.towers) {
      seen.add(t.id); let v = towers.get(t.id);
      if (!v || v.key !== t.k + t.l) { if (v) scene.remove(v.g); const g = M.tower(t.k, t.l); g.position.set(wx(t.x), 0, wz(t.y)); g.userData.cell = [t.x, t.y]; scene.add(g); v = { g, key: t.k + t.l, born: 0, yaw: v ? v.yaw : PI / 2 - t.ang }; towers.set(t.id, v); }
      v.born = Math.min(1, v.born + dt * 4); const b = v.born, s = b < 1 ? 1 + Math.sin(b * PI) * .22 - (1 - b) * .5 : 1; v.g.scale.set(2 - s > 1.2 ? 1.2 : 2 - s, s, 2 - s > 1.2 ? 1.2 : 2 - s); if (b >= 1) v.g.scale.setScalar(1);
      if (v.g.head) { let d = PI / 2 - t.ang - v.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); v.yaw += d * Math.min(1, dt * 14); v.g.head.rotation.y = v.yaw; }
      if (v.g.tube) { v.g.tube.position.z = -t.fire * .55; if (t.fire > .24 && !v.f) { v.f = true; const a = v.yaw, x = v.g.position.x + Math.sin(a) * .55, z = v.g.position.z + Math.cos(a) * .55; spark(x, v.g.top + .1, z, 9, '#ffb14a', 1.2, 54, .22); bits(x, v.g.top + .1, z, 4, '#c9c4bb', .5, .13, .6, -.8); } if (t.fire < .2) v.f = false; }
      if (v.g.spin) { v.g.spin.rotation.y += dt * (t.stun > 0 ? .2 : 1.2 + t.fire * 26); v.g.spin.children[0].scale.setScalar(1 + t.fire * .9); const c = v.gc || (v.gc = new T.Color(v.g.glow[0])); glow.stat.push({ x: v.g.position.x, y: v.g.top, z: v.g.position.z, c, a: t.stun > 0 ? .15 : .5 + t.fire * 2, s: v.g.glow[1] * 105 }); }
      if (t.stun > 0) for (let i = 0; i < 3; i++) { const a = time * 5 + i * 2.1; glow.stat.push({ x: v.g.position.x + Math.sin(a) * .3, y: v.g.top + .5, z: v.g.position.z + Math.cos(a) * .3, c: new T.Color('#ffd24a'), a: 1, s: 34 }); }
    }
    for (const [id, v] of towers) if (!seen.has(id)) { scene.remove(v.g); towers.delete(id); }

    seen.clear();
    for (const f of S.foes) {
      seen.add(f.id); let v = foes.get(f.id); const F = G.FOES[f.k];
      if (!v) { v = M.foe(f.k); v.yaw = Math.atan2(f.dx, f.dy); v.ph = f.id * 1.7; v.scale.setScalar(.01); scene.add(v); foes.set(f.id, v); }
      const off = f.k === 'rong' || F.fly ? 0 : Math.sin(f.id * 2.4) * .16; // đi lệch hàng cho tự nhiên
      v.position.set(wx(f.x) + off * Math.abs(f.dy), F.fly ? 1.4 + Math.sin(time * 3 + f.id) * .1 : 0, wz(f.y) + off * Math.abs(f.dx));
      let d = Math.atan2(f.dx, f.dy) - v.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); v.yaw += d * Math.min(1, dt * 8); v.rotation.y = v.yaw;
      const full = f.k === 'rong' ? 1.2 : 1.38, sc = Math.min(full, v.scale.x + dt * 4); v.scale.setScalar(sc);
      if (f.ice <= 0 && live) v.ph += dt * (F.roar ? 5 : F.speed * 7.5) * (1 - f.slow * .7);
      const w = Math.sin(v.ph), i = v.in1; if (i.legs) i.legs.forEach((l, n) => { l.rotation.x = w * (F.roar ? .45 : .75) * (n === 0 || n === 3 ? 1 : -1); });
      if (i.arms) i.arms.forEach((l, n) => { l.rotation.x = (n ? w : -w) * .5 - .15; }); if (i.wings) i.wings.forEach((l, n) => { l.rotation.z = (n ? 1 : -1) * (F.fly ? Math.sin(v.ph * 2.2) * .7 : .25 + Math.sin(v.ph * .6) * .28); });
      i.position.y = F.fly ? 0 : i.float ? .06 + Math.sin(time * 3 + f.id) * .04 : Math.abs(Math.cos(v.ph)) * (F.roar ? .05 : .045); i.rotation.z = i.legs && !F.roar ? w * .06 : 0;
      const st = f.hit > .05 ? 'hit' : f.ice > 0 ? 'ice' : f.slow > 0 ? 'cold' : ''; if (st !== v.st) { v.st = st; for (const [o, m] of v.parts) o.material = st === 'hit' ? variant(m, 'hit') : st === 'ice' ? M.mats.ice : st === 'cold' && m !== M.mats.glow ? variant(m, 'cold') : m; }
    }
    for (const [id, v] of foes) if (!seen.has(id)) { scene.remove(v); foes.delete(id); }

    seen.clear();
    for (const s of S.shots) {
      seen.add(s.id); let v = shots.get(s.id); if (!v) { v = M.mesh(M.memo('shot' + s.k, M.shot[s.k])); scene.add(v); shots.set(s.id, v); v.h0 = s.k === 'cung' ? 1.05 : .8; }
      let y; if (s.k === 'phao') y = v.h0 * (1 - s.age / s.T) + Math.sin(s.age / s.T * PI) * 1.3; else { const f = S.foes.find(q => q.id === s.to), h1 = f && G.FOES[f.k].fly ? 1.4 : .4, k = Math.min(1, Math.hypot(s.tx - s.x, s.ty - s.y) / Math.max(.3, s.d0)); y = h1 + (v.h0 - h1) * k + Math.sin(k * PI) * .15; v.lookAt(wx(s.tx), h1, wz(s.ty)); }
      v.position.set(wx(s.x), y, wz(s.y)); if (s.k === 'phao' && live) glow.stat.push({ x: v.position.x, y, z: v.position.z, c: ORANGE, a: .5, s: 50 });
    }
    for (const [id, v] of shots) if (!seen.has(id)) { scene.remove(v); shots.delete(id); }
  }
  const ORANGE = new T.Color('#ff8a2a'), alt = new Map();
  function variant(m, k) {
    if (m === M.mats.glow) return m; const id = m.uuid + k; if (alt.has(id)) return alt.get(id); const c = m.clone();
    if (k === 'cold') c.color.set('#8fc9ff'); else { c.emissive.set('#ffb08a'); c.emissiveIntensity = .55; } alt.set(id, c); return c;
  }

  // ---------- camera ----------
  function place(free, menu) {
    const w = Math.max(80, free.w), h = Math.max(80, free.h); cam.aspect = w / h;
    let az, el, d, tx, ty, tz;
    if (menu) { az = .42 + (calm.matches ? 0 : Math.sin(time * .12) * .22); el = .2; d = w / h < 1 ? 16 : 13; tx = 4.3; ty = 1.9; tz = -2.4; }
    else { az = orbit.home + orbit.az; el = orbit.el; const o = off(az); tx = o[0] + orbit.tx; ty = 0; tz = o[1] + orbit.tz; d = fit(az, el) * orbit.zoom; }
    const put = D => { cam.position.set(tx + D * Math.sin(az) * Math.cos(el), ty + D * Math.sin(el), tz + D * Math.cos(az) * Math.cos(el)); cam.lookAt(tx, ty, tz); };
    put(d); if (shake > 0 && !calm.matches) { cam.position.x += rv(shake); cam.position.y += rv(shake); }
    cam.setViewOffset(w, h, -free.x, -free.y, cw, ch); cam.updateMatrixWorld();
  }
  // ngắm lệch về phía sau một chút để lâu đài cao không ép bàn chơi nhỏ lại
  const off = az => [-Math.sin(az) * .9, -Math.cos(az) * .9];
  let fitKey = '', fitD = 16;
  function fit(az, el) {
    const k = [cam.aspect.toFixed(3), az.toFixed(2), el.toFixed(2)].join(); if (k === fitKey) return fitD; fitKey = k;
    const pts = [[-7.9, 0, 5.4], [7.7, 0, 5.4], [-7.6, .3, -5.4], [7.8, 2.6, -5.4], [6, 3.9, -4.6], [-7.4, 1.6, 3]], v = new T.Vector3(); cam.clearViewOffset(); cam.updateProjectionMatrix();
    for (fitD = 9; fitD < 46; fitD += .3) { const o = off(az); cam.position.set(o[0] + fitD * Math.sin(az) * Math.cos(el), fitD * Math.sin(el), o[1] + fitD * Math.cos(az) * Math.cos(el)); cam.lookAt(o[0], 0, o[1]); cam.updateMatrixWorld(); if (pts.every(p => { v.set(...p).project(cam); return Math.abs(v.x) < .99 && Math.abs(v.y) < .99; })) break; }
    return fitD;
  }
  const ray = new T.Raycaster(), floor = new T.Plane(new T.Vector3(0, 1, 0), 0);
  function aim(x, y) { ray.setFromCamera(new T.Vector2(x / cw * 2 - 1, 1 - y / ch * 2), cam); }
  function ground(x, y) { aim(x, y); return ray.ray.intersectPlane(floor, new T.Vector3()); }
  function pick(x, y, tall) {
    aim(x, y); if (tall) { const h = ray.intersectObjects([...towers.values()].map(v => v.g), true)[0]; if (h) { let o = h.object; while (!o.userData.cell) o = o.parent; return { x: o.userData.cell[0], y: o.userData.cell[1] }; } }
    const p = ground(x, y); if (!p) return null; const c = { x: Math.round(p.x + 7), y: Math.round(p.z + 5) }; return c.x >= 0 && c.y >= 0 && c.x < G.W && c.y < G.H ? c : null;
  }
  function turn(dx, dy) { orbit.az = orbit.az - dx * .006; orbit.el = Math.min(1.35, Math.max(.45, orbit.el + dy * .005)); }
  function zoom(k, x, y) { const a = x == null ? null : ground(x, y), z = orbit.zoom; orbit.zoom = Math.min(1.25, Math.max(.35, z * k)); const q = 1 - orbit.zoom / z; if (a) { orbit.tx += (a.x - orbit.tx) * q; orbit.tz += (a.z - orbit.tz) * q; } if (orbit.zoom >= 1) orbit.tx = orbit.tz = 0; orbit.tx = Math.max(-7, Math.min(7, orbit.tx)); orbit.tz = Math.max(-5, Math.min(5, orbit.tz)); }
  function home() { Object.assign(orbit, { az: 0, el: orbit.home ? 1.08 : .93, zoom: 1, tx: 0, tz: 0 }); }

  // ---------- khởi tạo và khung hình ----------
  function init(cv, ov) {
    R = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.12;
    over = ov; o2 = ov.getContext('2d'); scene = new T.Scene(); cam = new T.PerspectiveCamera(32, 1, .5, 90);
    const sky = document.createElement('canvas'); sky.width = 4; sky.height = 256; const s = sky.getContext('2d'), g = s.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#4f93d8'); g.addColorStop(.55, '#a9d3ee'); g.addColorStop(1, '#ffe9c4'); s.fillStyle = g; s.fillRect(0, 0, 4, 256); const st = new T.CanvasTexture(sky); st.colorSpace = T.SRGBColorSpace; scene.background = st; scene.fog = new T.Fog('#cfe3ea', 26, 62);
    scene.add(new T.HemisphereLight('#cfe6ff', '#7d8a4a', 1.35)); sun = new T.DirectionalLight('#ffe3b0', 3.1); sun.position.set(-9, 15, 8); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 12, bottom: -12, near: 2, far: 40 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; scene.add(sun);
    land(); initFx();
    castle = M.castle(); castle.position.set(wx(13), 0, wz(.75)); castle.scale.setScalar(.88); scene.add(castle);
    portal = M.portal(); portal.position.set(wx(0) - .35, 0, wz(8)); portal.rotation.y = 1.15; scene.add(portal);
    const free = []; for (let x = 0; x < G.W; x++) for (let y = 0; y < G.H; y++) free.push([x, y]);
    pads = new T.InstancedMesh(new T.PlaneGeometry(.86, .86).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: '#fff7c9', transparent: true, opacity: .34, depthWrite: false }), free.length); pads.frustumCulled = false; scene.add(pads);
    ringSel = new T.Group(); ringSel.disc = new T.Mesh(new T.CircleGeometry(1, 64).rotateX(-PI / 2), new T.MeshBasicMaterial({ transparent: true, opacity: .17, depthWrite: false })); ringSel.edge = new T.Mesh(new T.RingGeometry(.975, 1, 72).rotateX(-PI / 2), new T.MeshBasicMaterial({ transparent: true, opacity: .95, depthWrite: false })); ringSel.add(ringSel.disc, ringSel.edge); ringSel.position.y = .07; scene.add(ringSel);
    ringSel.sq = new T.Mesh(new T.RingGeometry(.58, .66, 4, 1, PI / 4).rotateX(-PI / 2), new T.MeshBasicMaterial({ transparent: true, depthWrite: false })); ringSel.sq.position.y = .08; scene.add(ringSel.sq);
  }
  let ratio = Math.min(2, devicePixelRatio || 1), slow = 0;
  function size(w, h) { cw = w; ch = h; R.setPixelRatio(ratio); R.setSize(w, h, false); const d = Math.min(2, devicePixelRatio || 1); over.width = w * d; over.height = h * d; glow.m.uniforms.k.value = h * ratio / 620 * 6; }
  // máy yếu: giảm dần độ nét, sau cùng mới tắt bóng
  function pace(ms) { slow = slow * .97 + (ms > 30 ? 1 : 0) * .03; if (slow > .75) { slow = 0; if (ratio > .8) { ratio = Math.max(.75, ratio * .75); size(cw, ch); } else if (R.shadowMap.enabled) { R.shadowMap.enabled = false; sun.castShadow = false; } } }

  function draw(S, ui, dt, o) {
    if (o.w !== cw || o.h !== ch) size(o.w, o.h);
    const portrait = o.free.w / o.free.h < .95, h = portrait ? -PI / 2 : 0; if (h !== orbit.home) { orbit.home = h; home(); }
    time += dt; if (shake > 0) shake = Math.max(0, shake - dt * .5); place(o.free, o.menu);
    sync(S, dt, !o.paused);
    portal.disc.material.uniforms.t.value = time; glow.stat.push({ x: portal.position.x + .1, y: .85, z: portal.position.z, c: MAG, a: .4, s: 330 });
    castle.flags.forEach((f, n) => { const p = f.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(time * 5 + p.getX(i) * 9 + n) * .07 * p.getX(i) * 2.4); p.needsUpdate = true; });
    const wp = water.geometry.attributes.position; for (let i = 0; i < wp.count; i++) { const x = wp.getX(i), z = wp.getZ(i); wp.setY(i, Math.sin(x * 1.7 + time * 1.4) * .035 + Math.sin(z * 2.3 + x * .7 - time * 1.1) * .035); } wp.needsUpdate = true;

    const sel = S.towers.find(t => t.id === ui.sel), cell = ui.cell; let n = 0;
    if (ui.pick) { const m = new T.Matrix4(); for (let x = 0; x < G.W; x++) for (let y = 0; y < G.H; y++) if (G.canBuild(S, x, y)) pads.setMatrixAt(n++, m.makeTranslation(wx(x), .035, wz(y))); pads.instanceMatrix.needsUpdate = true; } pads.count = n; pads.visible = n > 0;
    const ok = cell && G.canBuild(S, cell.x, cell.y), at = sel || (cell && ui.pick ? cell : null); ringSel.visible = !!at;
    if (at) { ringSel.position.set(wx(at.x), .07, wz(at.y)); const r = sel ? G.stats(sel).range : G.TOWERS[ui.pick].lv[0].range; ringSel.scale.set(r, 1, r); const c = sel || ok ? '#fff3b8' : '#ff5a44'; ringSel.disc.material.color.set(c); ringSel.edge.material.color.set(c); }
    ringSel.sq.visible = !!cell && !sel; if (cell) { ringSel.sq.position.set(wx(cell.x), .08, wz(cell.y)); ringSel.sq.material.color.set(ok ? '#ffffff' : '#ff5a44'); }
    const gk = ui.pick && ok ? ui.pick : ''; if (gk !== ghostK) { if (ghost) scene.remove(ghost); ghost = null; ghostK = gk; if (gk) { ghost = M.tower(gk, 0); ghost.traverse(q => { if (q.isMesh) { q.material = M.mats.ghost; q.castShadow = false; } }); scene.add(ghost); } } if (ghost) ghost.position.set(wx(cell.x), 0, wz(cell.y));

    stepFx(dt); R.render(scene, cam); hud(S, dt, o.menu);
  }
  const MAG = new T.Color('#c23cff'), v3 = new T.Vector3();
  const scr = p => { v3.copy(p).project(cam); return [(v3.x + 1) / 2 * cw, (1 - v3.y) / 2 * ch]; };
  function hud(S, dt, menu) {
    const d = over.width / cw; o2.setTransform(d, 0, 0, d, 0, 0); o2.clearRect(0, 0, cw, ch); if (menu) { texts = []; return; }
    const u = Math.max(.55, Math.min(1.5, ch / (cam.position.length() * 46)));
    for (const f of S.foes) { if (f.hp >= f.max) continue; const v = foes.get(f.id); if (!v) continue; const b = f.k === 'rong', [x, y] = scr(v3.set(v.position.x, v.position.y + ({ yt: 1.15, xuong: 1, orc: 1.55, doi: .6, thay: 1.75, rong: 2.25 })[f.k], v.position.z)), w = (b ? 74 : f.k === 'orc' ? 36 : 28) * u, h = (b ? 8 : 5) * u, k = Math.max(0, f.hp / f.max); o2.fillStyle = '#1c120c'; o2.beginPath(); o2.roundRect(x - w / 2 - 1.5, y - 1.5, w + 3, h + 3, 3); o2.fill(); o2.fillStyle = k > .5 ? '#7ddc4a' : k > .25 ? '#ffc53d' : '#ff5a3c'; o2.fillRect(x - w / 2, y, w * k, h); }
    o2.textAlign = 'center'; o2.lineJoin = 'round';
    for (const t of texts) { t.a += dt; const k = t.a / (t.big ? 1.3 : .9), [x, y] = scr(t.p); if (k >= 1) continue; o2.globalAlpha = 1 - k ** 3; o2.font = `800 ${(t.big ? 30 : 17) * Math.max(.8, u)}px "Alegreya Sans",sans-serif`; o2.lineWidth = 4; o2.strokeStyle = '#1c120c'; o2.strokeText(t.s, x, y - k * 34); o2.fillStyle = t.c; o2.fillText(t.s, x, y - k * 34); } o2.globalAlpha = 1; texts = texts.filter(t => t.a < (t.big ? 1.3 : .9));
  }
  // ảnh tháp cho nút mua, chụp từ chính mô hình trong game
  function icon(k) {
    const s = new T.Scene(), c = new T.PerspectiveCamera(26, 1, .1, 20), l = new T.DirectionalLight('#ffe9c4', 3.4), g = M.tower(k, k === 'phao' ? 1 : 0); s.add(new T.HemisphereLight('#dfeeff', '#8a7a55', 1.7), l, g); l.position.set(-2, 4, 3); if (g.head) g.head.rotation.y = .7; g.rotation.y = .3; if (g.tube) g.head.rotation.y = 1;
    const top = g.top + (k === 'cung' ? .45 : .4); c.position.set(1.6, top * .5 + 1.7, 3.6); c.lookAt(0, top * .47, 0); c.zoom = 1.5 / Math.max(1.15, top); c.updateProjectionMatrix();
    R.setPixelRatio(1); R.setSize(160, 160, false); R.setClearColor(0, 0); R.render(s, c); const o = document.createElement('canvas'); o.width = o.height = 160; o.getContext('2d').drawImage(R.domElement, 0, 0); cw = 0; return o;
  }
  function reset() { fx.forEach(f => f.a = f.T); texts = []; glow.list = []; dust.list = []; for (const m of [towers, foes, shots]) { for (const v of m.values()) scene.remove(v.g || v); m.clear(); } home(); }
  window.View = { init, icon, draw, add, pick, turn, zoom, home, reset, pace, orbit, info: () => ({ calls: R.info.render.calls, tris: R.info.render.triangles, ratio }) };
})();
