/* Mô hình 3D low-poly, dựng bằng khối cơ bản rồi gộp lại thành một lưới tô màu theo đỉnh. */
(function () {
  'use strict';
  const T = window.THREE, PI = Math.PI;
  const mats = {
    base: new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .82, metalness: .04 }),
    metal: new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .38, metalness: .55 }),
    glow: new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
    ice: new T.MeshStandardMaterial({ color: 0xa9e6ff, emissive: 0x2f7fb5, emissiveIntensity: .7, flatShading: true, roughness: .2 }),
    ghost: new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, transparent: true, opacity: .6, depthWrite: false })
  };
  mats.wing = mats.base.clone(); mats.wing.side = T.DoubleSide;
  let seed = 5; const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;

  // Bộ gộp khối: mỗi mặt lệch sáng một chút để bề mặt trông như tô tay
  class Part {
    constructor(jit) { this.p = []; this.c = []; this.j = jit == null ? .09 : jit; }
    add(g, color, x, y, z, rx, ry, rz) {
      if (g.index) g = g.toNonIndexed();
      const m = new T.Matrix4().compose(new T.Vector3(x || 0, y || 0, z || 0), new T.Quaternion().setFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0)), new T.Vector3(1, 1, 1));
      g.applyMatrix4(m); const a = g.attributes.position.array, k = new T.Color(color);
      for (let i = 0; i < a.length; i += 9) { const v = 1 + (rand() - .5) * 2 * this.j; for (let q = 0; q < 9; q++) this.p.push(a[i + q]); for (let q = 0; q < 3; q++) this.c.push(k.r * v, k.g * v, k.b * v); }
      return this;
    }
    box(w, h, d, c, ...r) { return this.add(new T.BoxGeometry(w, h, d), c, ...r); }
    cyl(a, b, h, n, c, ...r) { return this.add(new T.CylinderGeometry(a, b, h, n), c, ...r); }
    cone(r0, h, n, c, ...r) { return this.add(new T.ConeGeometry(r0, h, n), c, ...r); }
    ball(sx, sy, sz, c, ...r) { const g = new T.IcosahedronGeometry(1, 1); g.scale(sx, sy, sz); return this.add(g, c, ...r); }
    gem(rr, h, c, ...r) { const g = new T.OctahedronGeometry(1, 0); g.scale(rr, h, rr); return this.add(g, c, ...r); }
    ring(R, r1, c, ...r) { return this.add(new T.TorusGeometry(R, r1, 6, 20), c, ...r); }
    tri(pts, c) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pts.flat(), 3)); return this.add(g, c); }
    geo() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.computeVertexNormals(); return g; }
  }
  const P = j => new Part(j);
  function mesh(g, m, cast) { const o = new T.Mesh(g, mats[m || 'base']); o.castShadow = cast !== false; o.receiveShadow = m !== 'glow'; return o; }
  const cache = {}; const memo = (k, f) => cache[k] || (cache[k] = f());

  const S1 = '#a9a59c', S2 = '#8a867f', S3 = '#c6c1b4', WOOD = '#8b5a33', DARK = '#5a3820', BLUE = '#2f62c9', GOLD = '#f2b632', RED = '#c93a2b', IRON = '#4b5058', SKIN = '#eab98f';

  // tường đá tròn có răng cưa
  function drum(p, r, h, y, n, teeth) {
    p.cyl(r * .92, r, h, n, S1, 0, y + h / 2, 0);
    for (let i = 0; i < n * h * 3.2; i++) { const a = rand() * PI * 2, yy = y + .08 + rand() * (h - .16), rr = r * (1 - .08 * (yy - y) / h); p.box(.13, .075, .05, rand() > .5 ? S3 : S2, Math.sin(a) * rr, yy, Math.cos(a) * rr, 0, a, 0); }
    if (teeth) { p.cyl(r * 1.12, r * .96, .1, n, S3, 0, y + h + .04, 0); for (let i = 0; i < teeth; i++) { const a = i / teeth * PI * 2; p.box(.13, .14, .1, S1, Math.sin(a) * r * 1.02, y + h + .15, Math.cos(a) * r * 1.02, 0, a, 0); } }
    return p;
  }
  const archer = memo('archer', () => ({
    body: P().cyl(.06, .1, .2, 7, '#2f7d46', 0, .1, 0).ball(.065, .07, .065, SKIN, 0, .26, 0).cone(.085, .15, 7, '#256338', 0, .33, -.015, -.25).box(.05, .16, .05, DARK, .02, .16, -.1, .3)
      .add(new T.TorusGeometry(.14, .013, 4, 10, PI), DARK, 0, .17, .1, PI / 2, 0, 0).box(.27, .008, .008, '#f7efe0', 0, .17, .1).box(.014, .014, .24, '#f7efe0', 0, .17, .14).box(.13, .035, .035, SKIN, .06, .17, .07, 0, -.8).geo()
  }));

  // ---------- tháp: trả về nhóm có .head (xoay theo mục tiêu) và .spin (xoay liên tục) ----------
  function tower(k, l) {
    const g = new T.Group(), trim = [S3, '#e3e7ec', GOLD][l];
    if (k === 'cung') {
      const h = .72 + l * .16;
      g.add(mesh(memo('cung' + l, () => {
        const p = P().cyl(.44, .48, .1, 12, S2, 0, .05, 0); drum(p, .34, h, .08, 12, 8); p.ring(.335, .028, trim, 0, h * .62, 0, PI / 2);
        p.box(.15, .24, .06, DARK, 0, .22, .335).box(.05, .16, .05, '#2a1c12', .325, .5, 0);
        if (l) { for (let i = 0; i < 4; i++) { const a = PI / 4 + i * PI / 2; p.cyl(.022, .022, .46, 5, WOOD, Math.sin(a) * .28, h + .36, Math.cos(a) * .28); } p.cone(.47, .34, 10, l === 2 ? BLUE : RED, 0, h + .74, 0).ring(.45, .02, trim, 0, h + .58, 0, PI / 2).ball(.045, .045, .045, GOLD, 0, h + .94, 0); }
        else p.cyl(.012, .012, .5, 4, WOOD, -.27, h + .35, -.1).tri([[-.27, h + .58, -.1], [-.27, h + .4, -.1], [-.55, h + .49, -.1], [-.27, h + .58, -.1], [-.55, h + .49, -.1], [-.27, h + .4, -.1]], RED);
        return p.geo();
      })));
      const head = new T.Group(); head.position.y = h + .11;
      for (const [x, z] of l === 2 ? [[0, .1], [-.14, -.08], [.14, -.08]] : [[0, 0]]) { const a = mesh(archer.body); a.position.set(x, 0, z); head.add(a); }
      g.add(head); g.head = head; g.top = h + .3;
    } else if (k === 'phao') {
      g.add(mesh(memo('phaoB' + l, () => {
        const p = P().cyl(.46, .5, .14, 8, S2, 0, .07, 0).cyl(.38, .43, .3 + l * .07, 8, S1, 0, .27, 0).cyl(.43, .4, .08, 8, trim, 0, .46 + l * .07, 0);
        for (let i = 0; i < 8; i++) { const a = i * PI / 4 + PI / 8; p.box(.09, .3, .09, S3, Math.sin(a) * .4, .25, Math.cos(a) * .4, 0, a); }
        for (const [x, y, z] of [[.34, .07, .4], [.44, .07, .3], [.4, .18, .35]]) p.ball(.075, .075, .075, IRON, x, y, z);
        return p.geo();
      })));
      const s = 1 + l * .17, head = new T.Group(); head.position.y = .56 + l * .07;
      head.add(mesh(memo('phaoC', () => P().box(.08, .22, .42, WOOD, -.19, .05, 0).box(.08, .22, .42, WOOD, .19, .05, 0).cyl(.13, .13, .06, 10, DARK, -.25, .02, .04, 0, 0, PI / 2).cyl(.13, .13, .06, 10, DARK, .25, .02, .04, 0, 0, PI / 2).geo())));
      const tube = mesh(memo('phaoT' + l, () => P(.05).cyl(.115, .165, .68, 12, '#5a606b', 0, 0, .14, PI / 2).cyl(.15, .15, .07, 12, trim, 0, 0, .46, PI / 2).cyl(.175, .175, .06, 12, trim, 0, 0, -.1, PI / 2).cyl(.085, .085, .02, 10, '#0d0d10', 0, 0, .5, PI / 2).ball(.15, .15, .12, '#5a606b', 0, 0, -.2).ball(.05, .05, .05, trim, 0, 0, -.34).geo()), 'metal');
      tube.position.y = .16; tube.rotation.x = -.22; head.add(tube); head.scale.setScalar(s); g.add(head); g.head = head; g.tube = tube; g.top = .75 + l * .1;
    } else if (k === 'bang') {
      g.add(mesh(memo('bangB' + l, () => {
        const p = P().cyl(.42, .48, .12, 8, '#7d8ba0', 0, .06, 0).cyl(.3, .38, .22, 8, '#9fb0c6', 0, .23, 0).ring(.31, .03, trim, 0, .34, 0, PI / 2);
        for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2; p.cone(.07, .24 + rand() * .12, 5, '#d8f3ff', Math.sin(a) * .37, .2, Math.cos(a) * .37, Math.cos(a) * .35, 0, -Math.sin(a) * .35); }
        return p.geo();
      })));
      const spin = new T.Group(); spin.position.y = .86 + l * .1;
      spin.add(mesh(memo('bangC' + l, () => P(.2).gem(.17 + l * .035, .44 + l * .08, '#6fd0ff').geo()), 'glow'));
      const n = 3 + l; spin.add(mesh(memo('bangS' + l, () => { const p = P(.2); for (let i = 0; i < n; i++) { const a = i / n * PI * 2; p.gem(.055, .15, '#c4f1ff', Math.sin(a) * .34, -.12, Math.cos(a) * .34); } return p.geo(); }), 'glow'));
      g.add(spin); g.spin = spin; g.top = .9 + l * .1; g.glow = ['#58c4ff', 1.3 + l * .25];
    } else {
      const h = .95 + l * .16;
      g.add(mesh(memo('phep' + l, () => {
        const p = P().cyl(.4, .47, .1, 8, S2, 0, .05, 0).cyl(.2, .34, h, 8, '#8d7fa8', 0, h / 2 + .08, 0).cyl(.32, .2, .14, 8, '#b3a4cf', 0, h + .1, 0).ring(.27, .028, trim, 0, h * .42, 0, PI / 2);
        for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; p.box(.05, .34, .05, trim, Math.sin(a) * .29, h + .28, Math.cos(a) * .29, Math.cos(a) * -.35, 0, Math.sin(a) * .35).cone(.05, .14, 5, '#5b3f9c', Math.sin(a) * .22, h + .5, Math.cos(a) * .22); }
        return p.box(.13, .22, .06, '#ffd987', 0, h * .66, .235, -.12).box(.17, .26, .04, DARK, 0, h * .66, .225, -.12).geo();
      })));
      const spin = new T.Group(); spin.position.y = h + .52;
      spin.add(mesh(memo('phepO' + l, () => P(.12).ball(.15 + l * .025, .15 + l * .025, .15 + l * .025, '#c58bff').geo()), 'glow'));
      if (l) spin.add(mesh(memo('phepR' + l, () => { const p = P().ring(.3, .02, GOLD, 0, 0, 0, 1.2, .3); if (l === 2) p.ring(.38, .02, GOLD, 0, 0, 0, 1.9, -.5); return p.geo(); }), 'metal'));
      g.add(spin); g.spin = spin; g.top = h + .52; g.glow = ['#b070ff', 1.4 + l * .3];
    }
    return g;
  }

  // ---------- quái, mặt hướng về +z ----------
  const LEG = (w, h, c, foot) => P().box(w, h, w, c, 0, -h / 2, 0).box(w * 1.15, w * .7, w * 1.8, foot, 0, -h, w * .35).geo();
  function limb(g, geo, x, y, z) { const o = mesh(geo); o.position.set(x, y, z); g.add(o); return o; }
  const EYES = (p, c, y, z, dx, r) => p.ball(r, r, r, c, -dx, y, z).ball(r, r, r, c, dx, y, z);
  const FOE = {
    yt(g) {
      g.add(mesh(memo('yt', () => { const p = P().cyl(.1, .15, .24, 7, '#8a5a30', 0, .27, 0).box(.27, .04, .25, DARK, 0, .2, 0).ball(.17, .15, .15, '#6fb43f', 0, .5, .02).cone(.055, .28, 4, '#7fc64a', -.23, .53, 0, 0, 0, 1.35).cone(.055, .28, 4, '#7fc64a', .23, .53, 0, 0, 0, -1.35).cone(.035, .12, 5, '#558f2d', 0, .48, .19, PI / 2).cone(.13, .13, 6, RED, 0, .64, -.02, -.2); return EYES(p, '#fff3a0', .53, .145, .065, .032).geo(); })));
      g.legs = [-.07, .07].map(x => limb(g, memo('ytL', () => LEG(.07, .15, '#5b9a33', DARK)), x, .17, 0));
      g.arms = [limb(g, memo('ytA', () => P().box(.055, .19, .055, '#6fb43f', 0, -.08, 0).geo()), -.15, .37, 0), limb(g, memo('ytB', () => P().box(.055, .17, .055, '#6fb43f', 0, -.07, 0).box(.03, .03, .32, WOOD, 0, -.16, .12).box(.02, .15, .12, '#d5dade', 0, -.13, .26).geo()), .15, .37, 0)];
    },
    xuong(g) {
      const B = '#f1ead6';
      g.add(mesh(memo('xg', () => P(.05).box(.03, .2, .03, B, 0, .26, 0).box(.17, .025, .09, B, 0, .34, .01).box(.15, .025, .08, B, 0, .29, .01).box(.12, .025, .07, B, 0, .24, .01).box(.11, .04, .06, B, 0, .16, 0).ball(.1, .1, .1, B, 0, .47, .01).box(.09, .05, .07, B, 0, .39, .04).ball(.03, .035, .03, '#2b1220', -.038, .475, .09).ball(.03, .035, .03, '#2b1220', .038, .475, .09).geo())));
      g.legs = [-.045, .045].map(x => limb(g, memo('xgL', () => LEG(.032, .14, B, B)), x, .16, 0));
      g.arms = [-.1, .1].map(x => limb(g, memo('xgA', () => P().box(.028, .17, .028, B, 0, -.07, 0).box(.02, .02, .2, '#b9c0c7', 0, -.15, .08).geo()), x, .34, 0));
    },
    orc(g) {
      g.add(mesh(memo('orc', () => { const p = P().cyl(.23, .19, .32, 8, '#4c7a45', 0, .43, 0).ball(.17, .16, .15, '#5c9152', 0, .72, .06).box(.05, .1, .05, '#fff6df', -.07, .68, .2).box(.05, .1, .05, '#fff6df', .07, .68, .2).box(.4, .06, .36, DARK, 0, .28, 0); return EYES(p, '#ff5b3a', .76, .195, .06, .028).geo(); })));
      g.add(mesh(memo('orcM', () => { const p = P(.05).cyl(.25, .24, .22, 8, '#8d99a6', 0, .47, .01).ball(.15, .11, .15, '#7a8794', -.27, .58, 0).ball(.15, .11, .15, '#7a8794', .27, .58, 0).cone(.18, .15, 8, '#8d99a6', 0, .87, .03); for (const s of [-1, 1]) p.cone(.04, .17, 5, '#e8e0cc', s * .3, .71, 0, 0, 0, -s * .3).cone(.04, .2, 5, '#e8e0cc', s * .18, .87, .03, 0, 0, -s * .9); return p.geo(); }), 'metal'));
      g.legs = [-.11, .11].map(x => limb(g, memo('orcL', () => LEG(.12, .24, '#4c7a45', IRON)), x, .27, 0));
      g.arms = [limb(g, memo('orcA', () => P().box(.1, .3, .1, '#5c9152', 0, -.13, 0).cyl(.2, .2, .05, 10, RED, -.06, -.2, .12, PI / 2).cyl(.07, .07, .08, 8, GOLD, -.06, -.2, .13, PI / 2).geo()), -.3, .52, 0), limb(g, memo('orcB', () => P().box(.1, .3, .1, '#5c9152', 0, -.13, 0).cyl(.025, .025, .6, 6, WOOD, 0, -.27, .14, PI / 2).box(.035, .32, .19, '#cfd6dc', 0, -.27, .4).geo()), .3, .52, 0)];
    },
    doi(g) {
      g.add(mesh(memo('doi', () => { const p = P().ball(.13, .13, .2, '#5a3a78', 0, 0, 0).ball(.12, .11, .11, '#6d4890', 0, .06, .2).cone(.045, .15, 4, '#6d4890', -.07, .19, .19).cone(.045, .15, 4, '#6d4890', .07, .19, .19).cone(.02, .06, 4, '#fff', -.035, -.02, .29, PI).cone(.02, .06, 4, '#fff', .035, -.02, .29, PI); return EYES(p, '#ffdf4d', .08, .295, .05, .027).geo(); })));
      g.wings = [-1, 1].map(s => { const w = new T.Mesh(memo('doiW' + s, () => P(.15).tri([[0, 0, .14], [s * .34, .05, .18], [0, 0, -.16], [s * .34, .05, .18], [s * .3, .02, -.12], [0, 0, -.16], [s * .34, .05, .18], [s * .66, .02, .04], [s * .3, .02, -.12], [s * .66, .02, .04], [s * .58, 0, -.2], [s * .3, .02, -.12]], '#7c4aa8').geo()), mats.wing); w.castShadow = true; w.position.set(s * .08, .04, 0); g.add(w); return w; });
    },
    thay(g) {
      g.add(mesh(memo('thay', () => { const p = P().cone(.27, .62, 9, '#3b2a55', 0, .36, 0).cyl(.17, .24, .1, 9, '#5b3f86', 0, .1, 0).cone(.17, .3, 8, '#4a3569', 0, .77, -.03, -.25).ball(.11, .11, .1, '#1a1024', 0, .67, .06).ring(.18, .02, GOLD, 0, .47, 0, PI / 2); return EYES(p, '#7dff9a', .68, .15, .042, .026).geo(); })));
      g.arms = [limb(g, memo('thayA', () => P().cone(.075, .26, 6, '#4a3569', 0, -.08, .04, .5).geo()), -.19, .54, 0), limb(g, memo('thayB', () => P().cone(.075, .24, 6, '#4a3569', 0, -.08, .04, .5).cyl(.018, .018, .95, 5, WOOD, .03, -.02, .16).ball(.075, .08, .075, '#f1ead6', .03, .5, .16).geo()), .19, .54, 0)];
      const o = limb(g, memo('thayO', () => P().ball(.05, .05, .05, '#7dff9a').geo()), .22, 1.16, .16); o.material = mats.glow; g.float = true;
    },
    rong(g) {
      const R = '#c4301f', R2 = '#8e1d14', Y = '#f0b45a';
      g.add(mesh(memo('rong', () => {
        const p = P(.12).ball(.36, .34, .6, R, 0, .62, -.05).ball(.27, .26, .5, Y, 0, .5, .02).ball(.2, .22, .3, R, 0, .86, .5, -.6).ball(.17, .19, .24, R, 0, 1.12, .68, -.4);
        for (let i = 0; i < 6; i++) p.ball(.24 - i * .036, .22 - i * .034, .22, R, Math.sin(i * .5) * .06, .56 - i * .06, -.62 - i * .24);
        p.cone(.13, .26, 4, R2, .02, .2, -2.12, -PI / 2);
        for (let i = 0; i < 9; i++) p.cone(.055, .19, 4, Y, 0, .98 - Math.abs(i - 3) * .05 - (i > 5 ? (i - 5) * .06 : 0), .38 - i * .2, -.4);
        p.box(.27, .2, .34, R, 0, 1.3, .8).box(.21, .12, .34, R, 0, 1.27, 1.08).box(.18, .06, .34, R2, 0, 1.15, 1.02, .18).cone(.05, .36, 5, '#f5e6c8', -.12, 1.47, .6, -1).cone(.05, .36, 5, '#f5e6c8', .12, 1.47, .6, -1);
        for (const x of [-.08, .08]) p.cone(.02, .07, 4, '#fff', x, 1.19, 1.2, PI);
        return EYES(p, '#ffe45c', 1.35, .95, .125, .04).geo();
      })));
      g.legs = [[-.27, .3], [.27, .3], [-.27, -.35], [.27, -.35]].map(([x, z]) => limb(g, memo('rongL', () => P().ball(.13, .2, .16, R, 0, -.05, 0).box(.13, .3, .14, R2, 0, -.26, .02).box(.19, .08, .26, R2, 0, -.42, .07).geo()), x, .46, z));
      g.wings = [-1, 1].map(s => { const w = new T.Mesh(memo('rongW' + s, () => P(.12).tri([[0, 0, .25], [s * .62, .42, .3], [0, 0, -.35], [s * .62, .42, .3], [s * .7, .1, -.45], [0, 0, -.35], [s * .62, .42, .3], [s * 1.3, .2, .05], [s * .7, .1, -.45], [s * 1.3, .2, .05], [s * 1.2, -.02, -.5], [s * .7, .1, -.45]], '#e8703a').box(.66, .06, .06, R2, s * .31, .21, .28, 0, 0, s * .6).box(.72, .05, .05, R2, s * .95, .31, .17, 0, s * .35, -s * .3).geo()), mats.wing); w.castShadow = true; w.position.set(s * .22, .85, .1); g.add(w); return w; });
    }
  };
  function foe(k) { const g = new T.Group(), in1 = new T.Group(); FOE[k](in1); g.add(in1); g.in1 = in1; g.parts = []; in1.traverse(o => { if (o.isMesh) g.parts.push([o, o.material]); }); return g; }

  // ---------- lâu đài và cổng quỷ ----------
  function flag(c, w) { const g = new T.PlaneGeometry(w, w * .6, 6, 1); g.translate(w / 2, 0, 0); const m = new T.Mesh(g, new T.MeshStandardMaterial({ color: c, side: T.DoubleSide, roughness: .9 })); m.castShadow = true; return m; }
  function castle() {
    const g = new T.Group(), p = P(), flags = [];
    const roof = (x, y, z, r, h) => { p.cone(r, h, 12, BLUE, x, y + h / 2, z).cyl(r * 1.02, r * .96, .07, 12, GOLD, x, y, z).cyl(.02, .02, .5, 4, WOOD, x, y + h + .2, z).ball(.05, .05, .05, GOLD, x, y + h + .46, z); const f = flag('#e0402f', .46); f.position.set(x, y + h + .3, z); g.add(f); flags.push(f); };
    const at = (x, z, r, h, n, tee) => { const q = P(); drum(q, r, h, 0, n, tee); for (let i = 0; i < q.p.length; i += 3) { q.p[i] += x; q.p[i + 2] += z; } p.p.push(...q.p); p.c.push(...q.c); };
    const wall = (x, z, w, d, h) => { p.box(w, h, d, S1, x, h / 2, z); const lon = Math.max(w, d), n = Math.round(lon / .3); for (let i = 0; i <= n; i++) { const o = (i / n - .5) * (lon - .16); p.box(.17, .18, .17, S3, x + (w > d ? o : 0), h + .08, z + (w > d ? 0 : o)); } for (let i = 0; i < lon * h * 6; i++) { const o = (rand() - .5) * (lon - .3), y = .1 + rand() * (h - .2), s = rand() > .5 ? 1 : -1; w > d ? p.box(.2, .1, .04, rand() > .5 ? S3 : S2, x + o, y, z + s * d / 2) : p.box(.04, .1, .2, rand() > .5 ? S3 : S2, x + s * w / 2, y, z + o); } };
    p.box(4.1, .16, 3.3, '#8f8a7c', 0, .06, -.1);
    wall(-1.05, 1.3, 1.3, .3, 1.05); wall(1.05, 1.3, 1.3, .3, 1.05); wall(0, -1.45, 3.4, .28, 1.2); wall(-1.72, 0, .28, 2.7, 1.1); wall(1.72, 0, .28, 2.7, 1.1);
    for (const [x, z] of [[-1.72, 1.3], [1.72, 1.3], [-1.72, -1.45], [1.72, -1.45]]) { at(x, z, .42, 1.75, 12, 8); roof(x, 1.98, z, .56, .85); }
    // cổng
    for (const x of [-.55, .55]) { at(x, 1.38, .27, 1.45, 10, 6); }
    p.box(.9, .42, .36, S1, 0, 1.18, 1.34).box(.7, .98, .06, DARK, 0, .5, 1.36); for (let i = -2; i <= 2; i++) p.box(.035, .98, .05, IRON, i * .14, .5, 1.42); for (const y of [.25, .55, .85]) p.box(.7, .035, .05, IRON, 0, y, 1.43);
    p.box(.42, .5, .03, BLUE, 0, 1.2, 1.54).gem(.09, .14, GOLD, 0, 1.22, 1.56);
    // nhà chính
    p.box(1.7, 1.9, 1.3, S3, 0, .95, -.35); for (let i = 0; i < 46; i++) p.box(.22, .11, .04, rand() > .5 ? S1 : '#d8d2c2', (rand() - .5) * 1.5, .15 + rand() * 1.6, .31);
    p.add(new T.CylinderGeometry(.02, 1.18, .95, 4, 1, false, PI / 4), BLUE, 0, 2.36, -.35).box(1.8, .09, 1.4, GOLD, 0, 1.92, -.35);
    at(0, -.55, .5, 3.1, 12, 9); roof(0, 3.35, -.55, .66, 1.15);
    const lit = P(.05); for (const [x, y, z] of [[-.5, 1.35, .32], [.5, 1.35, .32], [-.5, .8, .32], [.5, .8, .32], [0, 2.75, -.07], [-1.72, 1.35, 1.7], [1.72, 1.35, 1.7]]) { lit.box(.13, .24, .03, '#ffc65c', x, y, z).cyl(.065, .065, .03, 8, '#ffc65c', x, y + .12, z, PI / 2); }
    g.add(mesh(p.geo())); g.add(mesh(lit.geo(), 'glow', false)); g.flags = flags; return g;
  }
  function portal() {
    const g = new T.Group(), p = P(); const K = '#4b4358', K2 = '#625873';
    for (const s of [-1, 1]) { p.box(.34, .9, .4, K, s * .68, .45, 0, 0, 0, s * .06).box(.3, .55, .36, K2, s * .66, 1.1, 0, 0, 0, -s * .22).box(.28, .45, .32, K, s * .44, 1.47, 0, 0, 0, -s * .85).cone(.11, .5, 5, '#2f2740', s * .84, 1.45, 0, 0, 0, -s * .5).cone(.09, .4, 5, '#2f2740', s * .5, 1.86, 0, 0, 0, -s * .25); }
    p.box(.36, .34, .36, K2, 0, 1.62, 0).box(1.9, .1, .9, '#3a3346', 0, .03, 0); p.ball(.13, .14, .12, '#f1ead6', 0, 1.65, .19).ball(.035, .04, .03, '#3a0d2a', -.045, 1.66, .3).ball(.035, .04, .03, '#3a0d2a', .045, 1.66, .3);
    g.add(mesh(p.geo()));
    const disc = new T.Mesh(new T.CircleGeometry(.62, 32), new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform float t;varying vec2 u;void main(){float r=length(u)*2.,a=atan(u.y,u.x);float s=.5+.5*sin(a*3.+r*9.-t*4.);float q=.5+.5*sin(a*5.-r*14.+t*3.);vec3 c=mix(vec3(.22,.02,.42),vec3(.95,.25,.85),s*(1.-r*.4));c+=vec3(1.,.75,1.)*pow(max(0.,1.-r),3.);c+=q*.12;gl_FragColor=vec4(c,1.);}' }));
    disc.position.y = .8; disc.scale.set(1, 1.18, 1); g.add(disc); g.disc = disc; return g;
  }
  const deco = {
    pine: () => P().cyl(.07, .1, .4, 6, DARK, 0, .2, 0).cone(.52, .75, 7, '#2f6b3a', 0, .68, 0).cone(.42, .65, 7, '#3a7f43', 0, 1.08, 0, 0, .4).cone(.29, .58, 7, '#4b9650', 0, 1.46, 0, 0, .8).geo(),
    oak: () => P().cyl(.08, .13, .6, 6, WOOD, 0, .3, 0).ball(.44, .4, .42, '#5c9c35', 0, .88, 0).ball(.3, .28, .3, '#76b542', .25, 1.02, .12).ball(.28, .26, .28, '#4c8a2f', -.26, .85, .08).ball(.26, .24, .26, '#8ac650', -.02, 1.22, .02).geo(),
    rock: () => P(.14).add(new T.DodecahedronGeometry(.3, 0), '#9a978f', 0, .13, 0, .4, .3).add(new T.DodecahedronGeometry(.18, 0), '#84817a', .27, .08, .12, 1, .2).add(new T.DodecahedronGeometry(.12, 0), '#aeaaa0', -.22, .06, .2).geo(),
    cobble: () => { const g = new T.DodecahedronGeometry(.13, 0); g.scale(1, .32, .8); return P(.06).add(g, '#ffffff').geo(); },
    tuft: () => { const p = P(.12); for (const [x, z, r] of [[0, 0, 0], [.05, .02, -.4], [-.05, .01, .4], [0, -.04, .15]]) p.cone(.022, .19, 3, '#ffffff', x, .08, z, r * .6, 0, r); return p.geo(); },
    flower: () => P(.02).cyl(.008, .008, .13, 3, '#4f8f35', 0, .065, 0).ball(.04, .025, .04, '#ffffff', 0, .14, 0).geo()
  };
  const shot = { cung: () => P(.03).box(.022, .022, .36, WOOD).cone(.04, .1, 4, '#dfe5ea', 0, 0, .22, PI / 2).box(.08, .008, .09, '#fff4dd', 0, 0, -.16).box(.008, .08, .09, '#fff4dd', 0, 0, -.16).geo(), phao: () => P(.05).ball(.11, .11, .11, '#33363d').geo() };
  window.Models = { Part, P, mats, mesh, memo, tower, foe, castle, portal, deco, shot, rand };
})();
