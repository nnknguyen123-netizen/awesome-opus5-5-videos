// Nổ, lửa và khói thật: khí nóng được tính sẵn, Blender vẽ ra chuỗi ảnh (dung/khoi), ở đây chiếu lại lên tấm luôn quay về máy quay
// Dùng chung cho trang hành trình và trang triệu hồi, hai bản phải giống nhau
export const taoKhoi = F => {
  const { T, V, rv, tick, add, drop, softT, nen = 0 } = F, kho = {}, cho = {}, TAM = [1, 10].map(n => { const g = new T.PlaneGeometry(1, 1, 1, n); g.userData.chung = 1; return g; });
  const nap = (get, ten) => cho[ten] ||= (async () => {
    const [m, b] = await Promise.all([get(`khoi-${ten}.json`, 'json'), get(`khoi-${ten}.webp`, 'arrayBuffer')]), i = await createImageBitmap(new Blob([b], { type: 'image/webp' }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none', imageOrientation: 'none' });
    const x = new T.Texture(i); x.flipY = false; x.premultiplyAlpha = false; x.generateMipmaps = false; x.minFilter = x.magFilter = T.LinearFilter; x.needsUpdate = true; kho[ten] = { m, x };
  })().catch(e => { delete cho[ten]; throw e; });
  // e khác 0: tấm nằm dọc theo luồng phun e, chỉ xoay quanh trục đó. e bằng 0: tấm đứng quay về máy quay
  const VS = 'uniform float c,d,q,l,gan;uniform vec3 e;varying vec2 u;varying float y;void main(){u=vec2(l>0.?uv.x:1.-uv.x,1.-uv.y);vec2 p=position.xy*vec2(c,d);vec4 m=modelViewMatrix*vec4(0.,0.,0.,1.);if(dot(e,e)>0.){vec3 a=mat3(viewMatrix)*e,s=normalize(cross(a,m.xyz)+1e-5);m.xyz+=a*(uv.y-.035)+s*p.x*mix(.5,2.1,uv.y);}else{float a=sin(q),b=cos(q);m.xy+=vec2(p.x*b-p.y*a,p.x*a+p.y*b);}vec4 g=m;g.xyz*=1.-gan/length(m.xyz);gl_Position=projectionMatrix*m;y=dot(viewMatrix[1].xyz,g.xyz-viewMatrix[3].xyz);vec4 h=projectionMatrix*g;gl_Position.z=h.z/h.w*gl_Position.w;}';
  // ảnh lưu căn bậc ba của độ sáng, để vừa giữ ruột lửa chói vừa không mất chi tiết khói tối
  const FS = 'uniform sampler2D x;uniform vec2 o;uniform float a0,a1,k,mo,sang,M,nen,am;uniform vec3 mz;varying vec2 u;varying float y;vec4 o_(float i){vec2 p=(vec2(mod(i,o.x),floor(i/o.x))+clamp(u,.004,.996))/o;vec4 t=texture2D(x,p);return vec4(t.rgb*t.rgb*t.rgb*M,t.a);}void main(){vec4 t=mix(o_(a0),o_(a1),k)*mo*smoothstep(nen,nen+.55,y);if(max(t.a,t.r)<.003)discard;if(mz.r+mz.g+mz.b>0.){float l=dot(t.rgb,vec3(.5,.35,.15));t.rgb=mix(mz*l*1.5,mix(mz,vec3(1.),.55)*l,smoothstep(M*.12,M*1.1,l));}t.rgb=t.rgb*sang+vec3(.034,.029,.025)*t.a*(1.-smoothstep(0.,.25,t.r));float A=max(t.a,1.-exp(-1.7*max(t.r,t.g)));gl_FragColor=vec4(t.rgb/max(A,.001),A);if(am>0.)gl_FragColor.rgb=1.-exp(-gl_FragColor.rgb*(am>1.5?vec3(1.35,.58,.24):vec3(1.6,1.45,.5)));else{\n#include <tonemapping_fragment>\n}\n#include <colorspace_fragment>\ngl_FragColor.rgb*=A;}';
  // am: lửa mỏng dùng thang sáng riêng để giữ sắc cam, thang chung của trận làm nó bạc màu
  // A: chỗ lửa mỏng mà sáng cũng phải che bớt nền, không thì cộng sáng lên cỏ thành lóa vàng
  // một tấm chiếu. trả về undefined khi chưa có ảnh để nơi gọi dùng cách cũ
  function tam(ten, k = 1, { sang = 1, gan = 0, nen: n0 = -99, xoay = 0, mau } = {}) {
    const D = kho[ten]; if (!D) return; const { m, x } = D, n = m.khung.length, u = { x: { value: x }, o: { value: new T.Vector2(m.cot, m.hang) }, M: { value: m.max }, am: { value: ten === 'no' ? 0 : ten === 'vong' ? 2 : 1 }, nen: { value: n0 }, a0: { value: 0 }, a1: { value: 0 }, k: { value: 0 }, mo: { value: 1 }, sang: { value: sang }, c: { value: m.co * k }, d: { value: (m.cao || m.co) * k }, q: { value: rv(xoay) }, l: { value: Math.random() < .5 ? 1 : -1 }, gan: { value: gan }, e: { value: V() }, mz: { value: mau ? new T.Color(mau) : new T.Color(0, 0, 0) } };
    const o = add(new T.Mesh(TAM[+(ten === 'phun')], new T.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, side: T.DoubleSide }))); o.frustumCulled = false; o.renderOrder = 6; let pha = Math.random() * n;
    return { o, u, m, co(k) { u.c.value = m.co * k; u.d.value = (m.cao || m.co) * k; }, lap(dt) { pha = (pha + dt * 30) % n; const i = pha | 0; u.a0.value = i; u.a1.value = (i + 1) % n; u.k.value = pha - i; }, luc(f) { const K = m.khung; let i = 0; while (i < n - 2 && K[i + 1] <= f) i++; u.a0.value = i; u.a1.value = i + 1; u.k.value = Math.min(1, Math.max(0, (f - K[i]) / (K[i + 1] - K[i]))); }, dat(p, k = 1) { o.position.set(p.x, p.y + m.tam * k, p.z); } };
  }
  const chay1 = (s, T0, k, p, mu, tan) => { const c = s.m.khung.at(-1); s.dat(p, k); tick(T0, h => { s.luc(1 + (c - 1) * (1 - (1 - h) ** mu)); s.u.mo.value = h < tan ? 1 : (1 - (h - tan) / (1 - tan)) ** 1.3; s.co(k * (1 + .12 * h)); }, () => drop(s.o)); };
  const xem = v => typeof v === 'function' ? v() : v;
  // vụ nổ tại p, to gấp k lần cỡ gốc. nen là độ cao mặt nền gần đó, ảnh mờ dần khi chạm xuống để không bị cắt ngang
  function no(p, k = 1, T0 = 1.65, sang = 1, mau) {
    const s = tam('no', k, { sang, gan: 1.7 * k, nen, xoay: .12, mau }); if (!s) return false; chay1(s, T0, k, p, 1.22, .42);
    // vết cháy đen trên đất
    const v = add(new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: softT, color: '#0c0806', transparent: true, opacity: 0, depthWrite: false }))); v.position.set(p.x, p.y + .045, p.z); v.scale.setScalar(4.4 * k); tick(T0 + 1.6, h => { v.material.opacity = .85 * Math.min(1, h * 14) * (1 - Math.max(0, h - .5) / .5); }, () => drop(v));
    return true;
  }
  // vòng lửa bung ra quanh điểm p (điểm hoặc hàm), bán kính cuối chừng k mét, nằm sau con vật ở giữa
  function vong(p, k = 2, T0 = .9, mau) { const s = tam('vong', k, { gan: -.4 * k, nen, xoay: 3, mau }); if (!s) return false; tick(T0, h => { const q = xem(p); s.o.visible = !!q; if (!q) return; s.luc(1 + 23 * (1 - (1 - h) ** 1.2)); s.dat(q, k); }, () => drop(s.o)); return true; }
  // cột lửa phun từ đất, cao chừng h mét
  function cot(p, h, T0 = 1.3) { const k = h / 5, s = tam('cot', k, { sang: 1.9, gan: .5 * k, xoay: .06 }); if (!s) return false; chay1(s, T0, k, p, 1.15, .55); return true; }
  // đám lửa cháy hoài trong dur giây. p là điểm hoặc hàm trả về điểm
  function chay(p, k, dur, sang = 2) { const s = tam('chay', k, { sang, gan: .35 * k, xoay: .08 }); if (!s) return false; const vao = Math.min(.3, dur * .2), ra = Math.min(.9, dur * .35); tick(dur, (h, dt) => { const t = h * dur, q = xem(p); if (!q) { s.o.visible = false; return; } const g = Math.min(1, t / vao) * Math.min(1, (dur - t) / ra); s.lap(dt); s.co(k * (.35 + .65 * g)); s.dat(q, k * (.35 + .65 * g)); s.u.mo.value = Math.min(1, g * 1.6); }, () => drop(s.o)); return true; }
  // lốc lửa đi theo cho()
  function loc(cho, k, dur) { const s = tam('loc', k, { sang: 1.15, gan: .75 * k, nen: nen || -99 }); if (!s) return false; s.u.l.value = 1; tick(dur, (h, dt) => { const t = h * dur, q = cho(); s.o.visible = !!q; if (!q) return; const g = Math.min(1, t / .35) * Math.min(1, (dur - t) / .5); s.lap(dt); s.co(k * (.5 + .5 * g)); s.dat(q, k * (.5 + .5 * g)); s.u.mo.value = g; }, () => drop(s.o)); return true; }
  // luồng lửa rồng: nơi gọi tự giữ, mỗi khung gọi dat(miệng, hướng dài tới đích, độ rõ, dt), xong thì bo()
  function luong(k, sang = 2.4, gan = .3) { const s = tam('phun', k, { sang, gan }); if (!s) return; s.o.visible = false; return { dat(p, e, mo, dt) { s.lap(dt); s.o.visible = mo > .01; s.o.position.copy(p); s.u.e.value.copy(e); s.u.c.value = s.m.co / s.m.cao * e.length() * k; s.u.mo.value = mo; }, bo() { drop(s.o); } }; }
  return { nap, no, vong, cot, chay, loc, luong, co: ten => !!kho[ten] };
};
