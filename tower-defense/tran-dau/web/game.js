import { T, cv, R, S, cam, sun, pads, gate, WIND } from './canh.js';
import * as L from './luat.js';
import { updateFx, num, Q as FXQ, V, burst, dust, flashL, clamp } from './hieuung.js';
import { loadIgnar } from './ignar.js'; import { loadOrc } from './orc.js'; import { loadRong } from './rong.js'; import { Snd } from './amthanh.js';
const $ = i => document.getElementById(i), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
let done = 0; const get = (u, k) => fetch(u).then(r => { if (!r.ok) throw Error(u); return r[k](); }), step = p => p.then(v => { done++; $('load').textContent = 'Đang chuẩn bị trận đấu ' + Math.round(done / 3 * 100) + '%'; return v; });
let hero, orc, rong; try { [hero, orc, rong] = await Promise.all([step(loadIgnar(get)), step(loadOrc(get)), step(loadRong(get))]); } catch (e) { console.error(e); $('load').textContent = 'Chưa tải được trận đấu. Bạn mở lại trang giúp mình nhé.'; throw e; }
rong.roar = () => Snd.roar();
let G = L.create(), playing = false, paused = false, pan = 0, sayT = 0, bars = new Map();
const say = (t, d = 2.6) => { $('say').textContent = t; $('say').className = 'on'; sayT = d; };
const foe = id => G.foes.find(f => f.id === id), top = f => V(f.x, f.k === 'rong' ? 3.6 : f.k === 'tuong' ? 3.5 : 2.6, f.z);
function reset() { G = L.create(); orc.clear(); rong.grp.visible = false; for (const b of bars.values()) b.remove(); bars.clear(); $('end').hidden = true; playing = true; paused = false; pan = 0; hero.on({ e: 'none' }, G); }
const EV = {
  wave(e) { say(e.n === L.WAVES.length ? 'Đợt cuối, rồng tới rồi' : 'Đợt ' + e.n); Snd.wave(); }, clear() { say('Giữ được rồi, thưởng 25 vàng', 2); },
  spawn(e) { const f = foe(e.id); if (e.k === 'rong') rong.spawn(f); else orc.spawn(f); const b = document.createElement('i'); b.className = 'hp ' + e.k; b.append(document.createElement('b')); $('bars').append(b); bars.set(e.id, b); },
  swing() { Snd.swing(); }, leap() { Snd.leap(); }, land() { Snd.land(); }, crack() { Snd.skill(); }, up() { Snd.up(); say('Ignar lên cấp ' + (G.hero.lv + 1), 1.8); }, burned() { say('Ignar trúng lửa rồng', 2); }, rland() { say('Rồng Đỏ đáp xuống'); },
  rfire(e) { if (e.aim >= 0) say('Rồng nhắm Ignar, nhảy sang bệ khác mau', 2.4); setTimeout(() => Snd.fire(), 2700); const p = e.aim < 0 ? gate.position : L.PADS[e.aim]; rong.fire(V(p.x, 0, p.z)); },
  hurt(e) { const f = foe(e.id); if (!f) return; num(top(f), '' + e.d, e.src === 'skill' ? '#ff9a40' : e.src === 'burn' ? '#ff7a30' : '#ffe9b0'); if (f.k === 'rong') rong.hurt(); else if (e.src !== 'burn') orc.hurt(e.id); if (e.src === 'slash') Snd.hit(); },
  axe(e) { orc.axe(e.id); }, die(e) { const f = foe(e.id); if (e.k === 'rong') { rong.die(); Snd.roar(); } else { orc.die(e.id); Snd.die(); num(top(f).add(V(0, .7, 0)), '+' + e.gold, '#ffd24a'); } bars.get(e.id)?.remove(); bars.delete(e.id); },
  gate(e) { Snd.axe(); FXQ.shake = Math.max(FXQ.shake, .2); gate.userData.k = 1; const p = gate.localToWorld(V((Math.random() - .5) * 1.4, 1.2, .4)); burst(p, 8, 3, { c: '#8a6a44', k: .13, T: .6, g: 8, add: false, o: 1 }); if (G.gate <= 6 && G.gate > 0) say('Cổng sắp vỡ', 1.6); $('gate').parentElement.classList.remove('bad'); void $('gate').offsetWidth; $('gate').parentElement.classList.add('bad'); },
  win(e) { Snd.win(); hero.cheer(); setTimeout(() => end('Giữ được thành', 'Cổng còn ' + G.gate + ' trên ' + G.max + '. Hạ ' + G.kills + ' quái.', e.stars), 3400); }, lose() { Snd.lose(); dust(gate.position.clone(), 40, 2.6); setTimeout(() => end('Cổng thành đã vỡ', G.wave === L.WAVES.length ? 'Bạn đã tới tận đợt rồng. Né lửa bằng cách nhảy sang bệ khác nhé.' : 'Thử nhảy tới bệ gần đám quái đi xa nhất nhé.', 0), 1500); }
};
function end(t, d, n) { if (!G.over) return; $('endt').textContent = t; $('endd').textContent = d; $('stars').innerHTML = n ? [1, 2, 3].map(i => '<span class="' + (i <= n ? 'y' : '') + '">★</span>').join('') : ''; $('stars').setAttribute('aria-label', n + ' trên 3 sao'); $('end').hidden = false; $('again').focus(); }
// ---------- điều khiển ----------
const act = { jump: i => { if (playing && !paused) L.leap(G, i); }, skill: () => playing && !paused && L.skill(G), up: () => playing && !paused && L.upgrade(G), call: () => { if (playing && !paused) L.call(G); }, pause: () => { if (!playing || G.over) return; paused = !paused; $('pause').textContent = paused ? 'Chơi tiếp' : 'Tạm dừng'; $('pause').setAttribute('aria-pressed', paused); say(paused ? 'Đang tạm dừng' : '', paused ? 1e9 : 0); } };
$('skill').onclick = act.skill; $('up').onclick = act.up; $('call').onclick = act.call; $('pause').onclick = act.pause; $('snd').onclick = () => { Snd.mute(Snd.on); $('snd').textContent = Snd.on ? 'Tắt tiếng' : 'Bật tiếng'; };
$('go').onclick = () => { Snd.start(); $('intro').hidden = true; reset(); say('Chạm bệ đá sáng để Ignar nhảy tới', 4); }; $('again').onclick = () => { reset(); say('Bấm Gọi quái khi sẵn sàng', 3); };
addEventListener('keydown', e => { if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || !$('intro').hidden || !$('end').hidden) return; const k = e.key.toLowerCase(); if (k >= '1' && k <= '5') act.jump(+k - 1); else if (k === 'q') act.skill(); else if (k === 'e') act.up(); else if (k === 'n') act.call(); else if (k === 'p') act.pause(); });
addEventListener('visibilitychange', () => { if (document.hidden && playing && !paused) act.pause(); });
const ray = new T.Raycaster(), floor = new T.Plane(V(0, 1, 0), -.4); let dn = null;
cv.addEventListener('pointerdown', e => { dn = { x: e.clientX, y: e.clientY, l: e.clientX, m: 0 }; cv.setPointerCapture(e.pointerId); }); cv.addEventListener('pointermove', e => { if (!dn) return; dn.m = Math.max(dn.m, Math.abs(e.clientX - dn.x)); if (port && dn.m > 8) pan = clamp(pan - (e.clientX - dn.l) * .035, -20, 20); dn.l = e.clientX; });
cv.addEventListener('pointerup', e => { if (dn && dn.m < 12) { ray.setFromCamera({ x: e.clientX / innerWidth * 2 - 1, y: 1 - e.clientY / innerHeight * 2 }, cam); const p = ray.ray.intersectPlane(floor, V()); if (p) { let b = -1, d = 2.3; L.PADS.forEach((q, i) => { const k = Math.hypot(q.x - p.x, q.z - p.z); if (k < d) { d = k; b = i; } }); if (b >= 0) { act.jump(b); pan = 0; } } } dn = null; }); cv.addEventListener('pointercancel', () => dn = null);
// ---------- khung hình ----------
let port = false, cx = 0, now = 0; const pr0 = R.getPixelRatio();
function view(dt) {
  const w = innerWidth, h = innerHeight, pr = R.getPixelRatio(); if (cv.width !== Math.floor(w * pr) || cv.height !== Math.floor(h * pr)) R.setSize(w, h, false); cam.aspect = w / h; port = w / h < 1.15;
  const tv = Math.tan(Math.PI / 12), el = port ? .92 : .74, dist = port ? 37 : Math.max(12.9 / (tv * cam.aspect), 7 / tv), hx = L.heroPos(G).x, half = dist * tv * cam.aspect, lim = Math.max(0, 13.5 - half), want = port ? clamp(hx + pan, -lim, lim) : .7; cx += (want - cx) * (dt ? Math.min(1, dt * 3.5) : 1);
  cam.position.set(cx, dist * Math.sin(el), dist * Math.cos(el) + (port ? .4 : -.9)); if (!calm && FXQ.shake > .01) cam.position.add(V((Math.random() - .5) * FXQ.shake * .5, (Math.random() - .5) * FXQ.shake * .5, 0)); cam.lookAt(cx, 0, port ? .4 : -.9); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
}
const p2 = V(), ui = {}; const set = (k, v) => { if (ui[k] !== v) { ui[k] = v; $(k).textContent = v; } }, dis = (k, v) => { if ($(k).disabled !== v) $(k).disabled = v; };
function hud(dt) {
  if (sayT > 0 && (sayT -= dt) <= 0) $('say').className = '';
  set('gate', G.gate + '/' + G.max); set('gold', '' + G.gold); set('wave', G.wave + '/' + L.WAVES.length); const c = L.upCost(G), h = G.hero; set('upt', c == null ? 'Cấp cao nhất' : 'Lên cấp ' + (h.lv + 2)); set('upc', c == null ? '' : c + ' vàng'); dis('up', c == null || G.gold < c); dis('skill', h.sk > 0 || h.stun > 0); set('skc', h.sk > 0 ? 'Còn ' + Math.ceil(h.sk) + ' giây' : 'Sẵn sàng'); $('skill').style.setProperty('--k', 1 - h.sk / L.HERO.skCd);
  const idle = playing && !G.over && !G.q.length && !G.foes.some(f => f.hp > 0) && G.wave < L.WAVES.length; $('call').hidden = !idle; if (idle) set('call', G.wave ? 'Gọi đợt ' + (G.wave + 1) + ' (' + Math.max(0, Math.ceil(G.rest)) + ')' : 'Gọi quái');
  for (const [id, b] of bars) { const f = foe(id); if (!f) { b.remove(); bars.delete(id); continue; } p2.copy(top(f)).project(cam); const vis = f.hp > 0 && Math.abs(p2.x) < 1.05 && !(f.k === 'rong' && f.st === 'fly'); b.style.display = vis ? '' : 'none'; if (vis) { b.style.transform = `translate(${(p2.x * .5 + .5) * innerWidth}px,${(.5 - p2.y * .5) * innerHeight}px) translate(-50%,-50%)`; b.firstChild.style.width = Math.max(0, f.hp / f.max * 100) + '%'; } }
  // bệ đá: bệ đang đứng sáng vàng, bệ bị rồng nhắm sáng đỏ
  const r = G.foes.find(f => f.k === 'rong' && f.hp > 0 && f.st === 'fire' && f.a < L.FIRE.to); pads.forEach((p, i) => { const red = r && r.aim === i; p.ring.material.color.set(red ? '#ff2a10' : '#ffc247'); p.ring.material.opacity = red ? .75 + .25 * Math.sin(now * 14) : i === h.pad ? .3 : h.lc > 0 || !playing ? .22 : .6 + .25 * Math.sin(now * 3); p.ring.scale.setScalar(red ? 1.25 : 1); });
}
function update(dt) {
  now += dt; WIND.value = now; if (playing && !paused) { L.step(G, dt); const E = G.ev; G.ev = []; for (const e of E) { hero.on(e, G, e.id ? foe(e.id) : null); EV[e.e]?.(e); if (e.e === 'rland') rong.land(); } }
  if (paused) return; const P = L.heroPos(G); hero.update(dt, G, P); orc.update(dt); rong.update(dt); updateFx(dt); const k = gate.userData.k = (gate.userData.k || 0) * Math.exp(-dt * 7); gate.userData.door.position.z = -.12 * k * Math.sin(now * 40);
  const dr = gate.userData.door, open = G.over < 0 ? 1 : 0; dr.rotation.x += (open * -1.45 - dr.rotation.x) * Math.min(1, dt * 3);
}
// tự giảm độ nét khi máy yếu
let slow = 0, lvq = 0; function pace(dt) { slow += ((dt > .028 ? 1 : 0) - slow) * .02; if (slow > .6 && lvq < 3) { lvq++; slow = 0; if (lvq === 1) R.setPixelRatio(Math.min(pr0, 1.25)); if (lvq === 2) { R.setPixelRatio(1); FXQ.lite = .5; } if (lvq === 3) { sun.shadow.mapSize.set(1024, 1024); sun.shadow.map?.dispose(); sun.shadow.map = null; R.setPixelRatio(.8); } } }
function frame(dt) { update(dt); view(dt); hud(dt); R.render(S, cam); }
view(0); $('load').hidden = true; $('go').hidden = false; $('go').focus();
window.Game = { get G() { return G; }, L, act, update, view, hud, frame, R, S, cam, reset, manual: false };
let last = 0; const loop = t => { const raw = (t - last) / 1000 || 0, dt = Math.min(.05, raw); last = t; if (!Game.manual && dt) { if (raw < .5) pace(raw); frame(dt); } requestAnimationFrame(loop); }; requestAnimationFrame(loop);
