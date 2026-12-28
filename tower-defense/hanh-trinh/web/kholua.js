// Nổ, lửa và khói thật: khí nóng được tính sẵn, Blender vẽ ra chuỗi ảnh (dung/khoi), ở đây chiếu lại lên tấm luôn quay về máy quay
// Dùng chung cho trang hành trình và trang triệu hồi, hai bản phải giống nhau
export const taoKhoi = F => {
  const { T, V, rv, tick, add, drop, softT, nen = 0 } = F, kho = {}, cho = {};
  const nap = (get, ten) => cho[ten] ||= (async () => {
    const [m, b] = await Promise.all([get(`khoi-${ten}.json`, 'json'), get(`khoi-${ten}.webp`, 'arrayBuffer')]), i = await createImageBitmap(new Blob([b], { type: 'image/webp' }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none', imageOrientation: 'none' });
    const x = new T.Texture(i); x.flipY = false; x.premultiplyAlpha = false; x.generateMipmaps = false; x.minFilter = x.magFilter = T.LinearFilter; x.needsUpdate = true; kho[ten] = { m, x };
  })().catch(e => { delete cho[ten]; throw e; });
  const VS = 'uniform float c,q,l,gan;varying vec2 u;varying float y;void main(){u=vec2(l>0.?uv.x:1.-uv.x,1.-uv.y);vec2 p=position.xy*c;float a=sin(q),b=cos(q);vec4 m=modelViewMatrix*vec4(0.,0.,0.,1.);m.xy+=vec2(p.x*b-p.y*a,p.x*a+p.y*b);vec4 g=m;g.xyz*=1.-gan/length(m.xyz);gl_Position=projectionMatrix*m;y=dot(viewMatrix[1].xyz,g.xyz-viewMatrix[3].xyz);vec4 h=projectionMatrix*g;gl_Position.z=h.z/h.w*gl_Position.w;}';
  // ảnh lưu căn bậc ba của độ sáng, để vừa giữ ruột lửa chói vừa không mất chi tiết khói tối
  const FS = 'uniform sampler2D x;uniform vec2 o;uniform float a0,a1,k,mo,sang,M,nen;varying vec2 u;varying float y;vec4 o_(float i){vec2 p=(vec2(mod(i,o.x),floor(i/o.x))+clamp(u,.004,.996))/o;vec4 t=texture2D(x,p);return vec4(t.rgb*t.rgb*t.rgb*M,t.a);}void main(){vec4 t=mix(o_(a0),o_(a1),k)*mo*smoothstep(nen,nen+.55,y);if(max(t.a,t.r)<.003)discard;gl_FragColor=vec4(t.rgb*sang+vec3(.034,.029,.025)*t.a*(1.-smoothstep(0.,.25,t.r)),t.a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}';
  // nen là độ cao mặt nền gần đó, ảnh mờ dần khi chạm xuống để không bị cắt ngang
  // nổ tại p, to gấp k lần cỡ gốc. trả về false khi chưa có ảnh để nơi gọi dùng cách cũ
  function no(p, k = 1, T0 = 1.65, sang = 1) {
    const D = kho.no; if (!D) return false; const { m, x } = D, w = { x: { value: x }, o: { value: new T.Vector2(m.cot, m.hang) }, M: { value: m.max }, nen: { value: nen }, a0: { value: 0 }, a1: { value: 0 }, k: { value: 0 }, mo: { value: 1 }, sang: { value: sang }, c: { value: m.co * k }, q: { value: rv(.12) }, l: { value: Math.random() < .5 ? 1 : -1 }, gan: { value: 1.7 * k } };
    const o = add(new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ uniforms: w, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, side: T.DoubleSide }))); o.frustumCulled = false; o.renderOrder = 6; o.position.set(p.x, p.y + m.tam * k, p.z);
    const K = m.khung, n = K.length, c = K[n - 1]; tick(T0, h => { const f = 1 + (c - 1) * (1 - (1 - h) ** 1.22); let i = 0; while (i < n - 2 && K[i + 1] <= f) i++; w.a0.value = i; w.a1.value = i + 1; w.k.value = Math.min(1, Math.max(0, (f - K[i]) / (K[i + 1] - K[i]))); w.mo.value = h < .42 ? 1 : (1 - (h - .42) / .58) ** 1.3; w.c.value = m.co * k * (1 + .12 * h); }, () => drop(o));
    // vết cháy đen trên đất
    const v = add(new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: softT, color: '#0c0806', transparent: true, opacity: 0, depthWrite: false }))); v.position.set(p.x, p.y + .045, p.z); v.scale.setScalar(4.4 * k); tick(T0 + 1.6, h => { v.material.opacity = .85 * Math.min(1, h * 14) * (1 - Math.max(0, h - .5) / .5); }, () => drop(v));
    return true;
  }
  return { nap, no };
};
