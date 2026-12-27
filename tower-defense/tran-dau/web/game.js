import { T, cv, R, S, cam, sun, pads, gate, WIND } from './canh.js';
import * as L from './luat.js';
import { updateFx, num, Q as FXQ, V, burst, dust, clamp } from './hieuung.js';
import { loadHero } from './nhanvat.js'; import { loadOrc } from './orc.js'; import { loadRong } from './rong.js'; import { Snd } from './amthanh.js';
const $ = i => document.getElementById(i), calm = matchMedia('(prefers-reduced-motion:reduce)').matches, INK = { SSS: '#ff7a55', SS: '#c795ff', S: '#ffc23c', A: '#ff9dc2', B: '#8ac2ff', C: '#b9c9a6' };
const get = (u, k) => fetch(u).then(r => { if (!r.ok) throw Error(u); return r[k](); });
let orc, rong, heroes = {}, sel = null; const foesP = Promise.all([loadOrc(get), loadRong(get)]); foesP.catch(() => { });
let G = L.create([]), playing = false, paused = false, pan = 0, sayT = 0, bars = new Map();
const say = (t, d = 2.6) => { $('say').textContent = t; $('say').className = t ? 'on' : ''; sayT = d; };
const foe = id => G.foes.find(f => f.id === id), top = f => V(f.x, f.k === 'rong' ? 3.6 : f.k === 'tuong' ? 3.5 : 2.6, f.z), nm = id => L.HERO[id].name;
// ---------- chọn đội ----------
let team = ['ignar', 'elara', 'seraphine', 'finn']; const box = $('chon');
for (const [id, D] of Object.entries(L.HERO)) { const b = document.createElement('button'); b.dataset.id = id; b.style.setProperty('--k', INK[D.rank]); b.innerHTML = `<img src="mat-${id}.jpg" alt="" loading="lazy"><i>${D.rank}</i><span>${D.name}<small>${D.sk.name}</small></span>`; b.onclick = () => { if (team.includes(id)) team = team.filter(x => x !== id); else if (team.length < 4) team.push(id); else team = [...team.slice(1), id]; pick(); }; box.append(b); }
const pick = () => { for (const b of box.children) b.setAttribute('aria-pressed', team.includes(b.dataset.id)); $('go').disabled = team.length < 4; $('go').textContent = team.length < 4 ? 'Chọn thêm ' + (4 - team.length) + ' tướng' : 'Vào trận'; }; pick();
$('go').onclick = async () => { Snd.start(); const T0 = [...team]; $('go').disabled = true; let n = 0; const st = p => p.then(v => { n++; $('go').textContent = 'Đang gọi đội hình ' + Math.round(n / 5 * 100) + '%'; return v; }); $('go').textContent = 'Đang gọi đội hình 0%';
  try { const [f, ...H] = await Promise.all([st(foesP), ...T0.map(id => st(loadHero(id, get)))]); if (!rong) { [orc, rong] = f; rong.roar = () => Snd.roar(); } H.forEach(h => heroes[h.id] = h); } catch (e) { console.error(e); $('go').disabled = false; $('go').textContent = 'Chưa tải được, bấm để thử lại'; return; }
  $('intro').hidden = true; $('bot').hidden = false; pick(); reset(T0); };
$('ago').onclick = () => { $('end').hidden = true; $('intro').hidden = false; $('bot').hidden = true; playing = false; };
// ---------- thẻ tướng ----------
let cards = [];
function build() { $('doi').innerHTML = ''; cards = G.team.map((id, i) => { const D = L.HERO[id], o = document.createElement('div'); o.className = 'o off'; o.style.setProperty('--k', INK[D.rank]); o.innerHTML = `<button class="c"><img src="mat-${id}.jpg" alt=""><b>${D.name}</b><em></em></button><button class="s"></button>`; const [c, s] = o.children; c.onclick = () => act.sel(i); s.onclick = () => act.skill(i); $('doi').append(o); return { id, o, c, s, em: c.querySelector('em'), v: {} }; }); }
function reset(t = G.team) { for (const h of Object.values(heroes)) h.hide(); G = L.create(t); orc.clear(); rong.grp.visible = false; for (const b of bars.values()) b.remove(); bars.clear(); $('end').hidden = true; playing = true; paused = false; pan = 0; build(); sel = null; act.sel(G.team.reduce((a, id, i) => L.HERO[id].cost < L.HERO[G.team[a]].cost ? i : a, 0)); }
const EV = {
  wave(e) { say(e.n === L.WAVES.length ? 'Đợt cuối, rồng tới rồi' : 'Đợt ' + e.n); Snd.wave(); }, clear() { say('Giữ được rồi, thưởng 30 vàng', 2); }, deploy(e) { Snd.land(); },
  spawn(e) { const f = foe(e.id); if (e.k === 'rong') rong.spawn(f); else orc.spawn(f); const b = document.createElement('i'); b.className = 'hp ' + e.k; b.append(document.createElement('b')); $('bars').append(b); bars.set(e.id, b); },
  swing() { Snd.swing(); }, leap() { Snd.leap(); }, land() { Snd.land(); }, skill(e) { say(L.HERO[e.h].sk.name, 1.4); Snd.skill(); }, boom() { Snd.axe(); }, up(e) { Snd.up(); say(nm(e.h) + ' lên cấp ' + (e.lv + 1), 1.8); }, burned(e) { say(nm(e.h) + ' trúng lửa rồng', 2); }, rland() { say('Rồng Đỏ đáp xuống'); },
  rfire(e) { if (e.aim >= 0) { say('Rồng nhắm ' + nm(e.h) + ', nhảy đi mau', 2.4); sel = e.h; } setTimeout(() => Snd.fire(), 2700); const p = e.aim < 0 ? gate.position : L.PADS[e.aim]; rong.fire(V(p.x, 0, p.z)); },
  hurt(e) { const f = foe(e.id); if (!f) return; num(top(f), '' + e.d, e.src === 'skill' ? '#ffb04a' : e.src === 'dot' ? '#b8f07a' : '#ffe9b0'); if (f.k === 'rong') rong.hurt(); else if (e.src !== 'dot') orc.hurt(e.id); if (e.src === 'hit') Snd.hit(); },
  axe(e) { orc.axe(e.id); }, die(e) { const f = foe(e.id); if (e.k === 'rong') { rong.die(); Snd.roar(); } else { orc.die(e.id); Snd.die(); num(top(f).add(V(0, .7, 0)), '+' + e.gold, '#ffd24a'); } bars.get(e.id)?.remove(); bars.delete(e.id); },
  gate(e) { Snd.axe(); FXQ.shake = Math.max(FXQ.shake, .2); gate.userData.k = 1; const p = gate.localToWorld(V((Math.random() - .5) * 1.4, 1.2, .4)); burst(p, 8, 3, { c: '#8a6a44', k: .13, T: .6, g: 8, add: false, o: 1 }); if (G.gate <= 6 && G.gate > 0) say('Cổng sắp vỡ', 1.6); $('gate').parentElement.classList.remove('bad'); void $('gate').offsetWidth; $('gate').parentElement.classList.add('bad'); },
  win(e) { Snd.win(); for (const h of G.heroes) heroes[h.id].cheer(); setTimeout(() => end('Giữ được thành', 'Cổng còn ' + G.gate + ' trên ' + G.max + '. ' + best(), e.stars), 3400); }, lose() { Snd.lose(); dust(gate.position.clone(), 40, 2.6); setTimeout(() => end('Cổng thành đã vỡ', G.wave === L.WAVES.length ? 'Bạn đã tới tận đợt rồng. ' + best() : 'Thử đặt đủ bốn tướng sớm hơn và tung chiêu khi quái đi thành đám nhé.', 0), 1500); }
};
const best = () => { const h = [...G.heroes].sort((a, b) => (b.sum || 0) - (a.sum || 0))[0]; return h ? nm(h.id) + ' gây nhiều sát thương nhất.' : ''; };
function end(t, d, n) { if (!G.over) return; $('endt').textContent = t; $('endd').textContent = d; $('stars').innerHTML = n ? [1, 2, 3].map(i => '<span class="' + (i <= n ? 'y' : '') + '">★</span>').join('') : ''; $('stars').setAttribute('aria-label', n + ' trên 3 sao'); $('end').hidden = false; $('again').focus(); }
// ---------- điều khiển ----------
const act = {
  sel(i) { const id = G.team[i]; if (!id || !playing) return; sel = id; if (!L.find(G, id)) say(G.gold < L.HERO[id].cost ? 'Cần ' + L.HERO[id].cost + ' vàng để gọi ' + nm(id) : 'Chạm bệ đá sáng để đặt ' + nm(id) + (port ? ', kéo ngang để xem thêm bệ' : ''), port ? 3.2 : 2.2); },
  pad(i) { if (!playing || paused) return; const on = G.heroes.find(h => h.pad === i); if (on) { sel = on.id; return; } if (!sel) return; if (L.find(G, sel)) L.leap(G, sel, i); else if (L.deploy(G, sel, i)) { const n = G.team.filter(id => !L.find(G, id)).sort((a, b) => L.HERO[a].cost - L.HERO[b].cost)[0]; if (n && G.gold >= L.HERO[n].cost) sel = n; } else if (G.gold < L.HERO[sel].cost) say('Chưa đủ vàng, cần ' + L.HERO[sel].cost, 1.6); },
  skill(i) { const id = G.team[i]; if (!playing || paused || !id) return; if (!L.find(G, id)) return act.sel(i); sel = id; L.skill(G, id); }, up() { if (playing && !paused && sel) L.upgrade(G, sel); }, call() { if (!playing || paused) return; if (!G.heroes.length) return say('Đặt ít nhất một tướng trước đã', 2); L.call(G); },
  pause() { if (!playing || G.over) return; paused = !paused; $('pause').textContent = paused ? 'Chơi tiếp' : 'Tạm dừng'; $('pause').setAttribute('aria-pressed', paused); say(paused ? 'Đang tạm dừng' : '', paused ? 1e9 : 0); }
};
$('up').onclick = act.up; $('call').onclick = act.call; $('pause').onclick = act.pause; $('snd').onclick = () => { Snd.mute(Snd.on); $('snd').textContent = Snd.on ? 'Tắt tiếng' : 'Bật tiếng'; }; $('again').onclick = () => reset();
addEventListener('keydown', e => { if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || !$('intro').hidden || !$('end').hidden) return; const k = e.key.toLowerCase(); if ('1234'.includes(k)) act.sel(+k - 1); else if ('qwer'.includes(k)) act.skill('qwer'.indexOf(k)); else if ('asdfgh'.includes(k)) act.pad('asdfgh'.indexOf(k)); else if (k === 'u') act.up(); else if (k === 'n') act.call(); else if (k === 'p') act.pause(); });
addEventListener('visibilitychange', () => { if (document.hidden && playing && !paused) act.pause(); });
const ray = new T.Raycaster(), floor = new T.Plane(V(0, 1, 0), -.4); let dn = null;
cv.addEventListener('pointerdown', e => { dn = { x: e.clientX, l: e.clientX, m: 0 }; cv.setPointerCapture(e.pointerId); }); cv.addEventListener('pointermove', e => { if (!dn) return; dn.m = Math.max(dn.m, Math.abs(e.clientX - dn.x)); if (port && dn.m > 8) pan = clamp(pan - (e.clientX - dn.l) * .035, -20, 20); dn.l = e.clientX; });
cv.addEventListener('pointerup', e => { if (dn && dn.m < 12) { ray.setFromCamera({ x: e.clientX / innerWidth * 2 - 1, y: 1 - e.clientY / innerHeight * 2 }, cam); let b = -1, d = 2.3; for (const y of [.4, 1.7]) { floor.constant = -y; const p = ray.ray.intersectPlane(floor, V()); if (p) L.PADS.forEach((q, i) => { const k = Math.hypot(q.x - p.x, q.z - p.z) * (y > 1 ? (G.heroes.some(h => h.pad === i) ? 1.4 : 9) : 1); if (k < d) { d = k; b = i; } }); } if (b >= 0) act.pad(b); } dn = null; }); cv.addEventListener('pointercancel', () => dn = null);
// ---------- khung hình ----------
let port = false, cx = 0, now = 0; const pr0 = R.getPixelRatio();
function view(dt) {
  const w = innerWidth, h = innerHeight, pr = R.getPixelRatio(); if (cv.width !== Math.floor(w * pr) || cv.height !== Math.floor(h * pr)) R.setSize(w, h, false); cam.aspect = w / h; port = w / h < 1.15;
  const tv = Math.tan(Math.PI / 12), el = port ? .92 : .78, dist = port ? 38 : Math.max(12.9 / (tv * cam.aspect), 7.7 / tv), H = sel && L.find(G, sel), hx = H ? L.heroPos(H).x : L.PADS[2].x, half = dist * tv * cam.aspect, lim = Math.max(0, 13.5 - half), want = port ? clamp(hx + pan, -lim, lim) : .7; if (view.s !== sel) { view.s = sel; pan = 0; } cx += (want - cx) * (dt ? Math.min(1, dt * 3.5) : 1);
  const cz = port ? 2.2 : .5; cam.position.set(cx, dist * Math.sin(el), dist * Math.cos(el) + cz); if (!calm && FXQ.shake > .01) cam.position.add(V((Math.random() - .5) * FXQ.shake * .5, (Math.random() - .5) * FXQ.shake * .5, 0)); cam.lookAt(cx, 0, cz); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
}
const p2 = V(), ui = {}; const set = (k, v) => { if (ui[k] !== v) { ui[k] = v; $(k).textContent = v; } }, put = (c, k, v, f) => { if (c.v[k] !== v) { c.v[k] = v; f(v); } };
function hud(dt) {
  if (sayT > 0 && (sayT -= dt) <= 0) $('say').className = '';
  set('gate', G.gate + '/' + G.max); set('gold', '' + G.gold); set('wave', G.wave + '/' + L.WAVES.length);
  for (const c of cards) { const h = L.find(G, c.id), D = L.HERO[c.id]; put(c, 'cls', 'o' + (h ? '' : ' off') + (sel === c.id ? ' sel' : ''), v => c.o.className = v); put(c, 'em', h ? 'Cấp ' + (h.lv + 1) : D.cost + ' vàng', v => c.em.textContent = v); const w = !h ? 'Chưa gọi' : h.stun > 0 ? 'Choáng' : h.sk > 0 ? Math.ceil(h.sk) + ' giây' : D.sk.name; put(c, 's', w, v => c.s.textContent = v); put(c, 'd', !h || h.sk > 0 || h.stun > 0, v => c.s.disabled = v); put(c, 'p', h ? Math.round((1 - h.sk / D.sk.cd) * 50) / 50 : 0, v => c.s.style.setProperty('--p', v)); put(c, 'pr', sel === c.id, v => c.c.setAttribute('aria-pressed', v)); }
  const h = sel && L.find(G, sel), cost = h && L.upCost(h); $('up').hidden = !h; if (h) { set('up', cost == null ? nm(sel) + ' đã đạt cấp cao nhất' : 'Nâng ' + nm(sel) + ', ' + cost + ' vàng'); const d = cost == null || G.gold < cost; if ($('up').disabled !== d) $('up').disabled = d; }
  const idle = playing && !G.over && !G.q.length && !G.foes.some(f => f.hp > 0) && G.wave < L.WAVES.length; $('call').hidden = !idle; if (idle) set('call', G.wave ? 'Gọi đợt ' + (G.wave + 1) + ' (' + Math.max(0, Math.ceil(G.rest)) + ')' : 'Gọi quái');
  for (const [id, b] of bars) { const f = foe(id); if (!f) { b.remove(); bars.delete(id); continue; } p2.copy(top(f)).project(cam); const vis = f.hp > 0 && Math.abs(p2.x) < 1.05 && !(f.k === 'rong' && f.st === 'fly'); b.style.display = vis ? '' : 'none'; if (vis) { b.style.transform = `translate(${(p2.x * .5 + .5) * innerWidth}px,${(.5 - p2.y * .5) * innerHeight}px) translate(-50%,-50%)`; b.firstChild.style.width = Math.max(0, f.hp / f.max * 100) + '%'; } }
  // bệ trống sáng xanh khi đặt được, bệ tướng đang chọn sáng vàng, bệ bị rồng nhắm sáng đỏ
  const r = G.foes.find(f => f.k === 'rong' && f.hp > 0 && f.st === 'fire' && f.a < L.FIRE.to), can = playing && sel && (h ? !(h.lc > 0) && h.act !== 'skill' : G.gold >= L.HERO[sel].cost);
  pads.forEach((p, i) => { const red = r && r.aim === i, o = G.heroes.find(q => q.pad === i), me = o && o.id === sel; p.ring.material.color.set(red ? '#ff2a10' : me ? '#ffd45a' : o ? '#c9a45a' : h ? '#ffc247' : '#7dffa0'); p.ring.material.opacity = red ? .75 + .25 * Math.sin(now * 14) : me ? .85 : o ? .25 : can ? .6 + .25 * Math.sin(now * 3) : .18; p.ring.scale.setScalar(red ? 1.25 : 1); });
}
const env0 = R.toneMappingExposure; let storm = 0;
function update(dt) {
  now += dt; WIND.value = now; if (playing && !paused) { L.step(G, dt); const E = G.ev; G.ev = []; for (const e of E) { const H = e.h && L.find(G, e.h); if (H) heroes[e.h].on(e, G, foe, H); else if (e.e === 'untrap') heroes.tobin?.on(e, G, foe, { pad: 2 }); EV[e.e]?.(e); if (e.e === 'rland') rong.land(); } }
  if (paused || !rong) return; for (const H of G.heroes) heroes[H.id].update(dt, H, L.heroPos(H)); orc.update(dt); rong.update(dt); updateFx(dt); const k = gate.userData.k = (gate.userData.k || 0) * Math.exp(-dt * 7); gate.userData.door.position.z = -.12 * k * Math.sin(now * 40);
  storm += ((FXQ.storm ? 1 : 0) - storm) * Math.min(1, dt * 5); R.toneMappingExposure = env0 * (1 - .38 * storm);
  const dr = gate.userData.door, open = G.over < 0 ? 1 : 0; dr.rotation.x += (open * -1.45 - dr.rotation.x) * Math.min(1, dt * 3);
}
// tự giảm độ nét khi máy yếu
let slow = 0, lvq = 0; function pace(dt) { slow += ((dt > .028 ? 1 : 0) - slow) * .02; if (slow > .6 && lvq < 3) { lvq++; slow = 0; if (lvq === 1) R.setPixelRatio(Math.min(pr0, 1.25)); if (lvq === 2) { R.setPixelRatio(1); FXQ.lite = .5; } if (lvq === 3) { sun.shadow.mapSize.set(1024, 1024); sun.shadow.map?.dispose(); sun.shadow.map = null; R.setPixelRatio(.8); } } }
function frame(dt) { update(dt); view(dt); hud(dt); R.render(S, cam); }
view(0); window.Game = { get G() { return G; }, get heroes() { return heroes; }, L, act, update, view, hud, frame, R, S, cam, reset, manual: false };
let last = 0; const loop = t => { const raw = (t - last) / 1000 || 0, dt = Math.min(.05, raw); last = t; if (!Game.manual && dt) { if (raw < .5) pace(raw); frame(dt); } requestAnimationFrame(loop); }; requestAnimationFrame(loop);
