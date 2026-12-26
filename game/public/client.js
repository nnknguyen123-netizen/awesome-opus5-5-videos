import * as S from './sim.js'
import { Room } from './room.js'
import * as A from './art.js'

const $ = id => document.getElementById(id), { C, STEP, ROLES, BUILDS, MONS } = S
const view = $('view'), g = view.getContext('2d'), map = $('map').getContext('2d')
const dark = document.createElement('canvas'), dg = dark.getContext('2d')
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches
const store = { get: (s, k) => { try { return window[s].getItem(k) } catch { return null } }, set: (s, k, v) => { try { v === null ? window[s].removeItem(k) : window[s].setItem(k, v) } catch {} } }
const set = (el, t) => { if (el.textContent !== t) el.textContent = t }
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), hyp = Math.hypot
let W = 0, H = 0, dpr = 1, touch = matchMedia('(pointer:coarse)').matches
document.body.classList.toggle('touch', touch)
const fit = () => { dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; view.width = W * dpr; view.height = H * dpr; dark.width = Math.ceil(W / 4); dark.height = Math.ceil(H / 4) }
addEventListener('resize', fit); fit()

// ---------- Âm thanh ----------
let ac = null, muted = store.get('localStorage', 'mute') === '1'
addEventListener('pointerdown', () => { try { ac ??= new AudioContext(); ac.resume() } catch {} }, true)
const lastS = {}
function beep(name, f, f2, dur, type = 'triangle', vol = 0.12, noise) {
  if (muted || !ac || ac.state !== 'running') return
  const t = ac.currentTime; if (t - (lastS[name] || 0) < 0.05) return; lastS[name] = t
  const a = ac.createGain(); a.gain.setValueAtTime(vol, t); a.gain.exponentialRampToValueAtTime(0.001, t + dur); a.connect(ac.destination)
  if (noise) { const b = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const n = ac.createBufferSource(), l = ac.createBiquadFilter(); l.frequency.value = f; n.buffer = b; n.connect(l).connect(a); n.start() } else { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f2, t + dur); o.connect(a); o.start(); o.stop(t + dur) }
}
const snd = {
  swing: () => beep('swing', 900, 0, 0.09, '', 0.07, 1), shot: () => beep('shot', 700, 240, 0.1, 'triangle', 0.06), hit: () => beep('hit', 220, 90, 0.09, 'square', 0.04), chop: () => beep('chop', 320, 120, 0.09, 'triangle', 0.16),
  chest: () => beep('chest', 520, 1240, 0.3), built: () => beep('built', 160, 260, 0.14, 'square', 0.06), ouch: () => beep('ouch', 300, 110, 0.18, 'sawtooth', 0.08), night: () => beep('night', 130, 75, 1.4, 'sawtooth', 0.12), day: () => beep('day', 390, 780, 0.7), boom: () => beep('boom', 260, 0, 0.5, '', 0.3, 1), up: () => beep('up', 440, 990, 0.35)
}

// ---------- Trạng thái ----------
let conn = null, solo = false, meId = 0, lobby = null, code = null, G = null, paused = false, ping = 0
const newWorld = () => ({ nodes: [], builds: [], camps: [], snaps: [], last: null, me: null, pend: [], seq: G?.seq || 0, err: [0, 0], off: null, jit: 0, evq: [], shots: [], fx: [], swing: {}, walk: {}, stomps: [], cd: 0, skillAt: 0, over: 0, shake: 0 })
const input = { keys: new Set(), mx: 0, my: 0, mouse: [0, 0], down: false, hit: false, stick: null, aim: 0, build: -1 }

// ---------- Kết nối ----------
let token = store.get('sessionStorage', 'token')
if (!token) { token = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join(''); store.set('sessionStorage', 'token', token) }

function online(first) {
  let ws, dead = false, tries = 0, heard = 0, timer
  const open = msg => {
    ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws')
    const mine = ws
    ws.onopen = () => { heard = performance.now(); ws.send(JSON.stringify({ ...msg, token, name: myName() })) }
    ws.onmessage = e => { heard = performance.now(); const d = JSON.parse(e.data); if (d.t === 'you') { tries = 0; $('lost').hidden = true } onMsg(d) }
    ws.onclose = () => {
      if (dead || mine !== ws) return
      if (!code) { dead = true; clearInterval(timer); conn = null; return say('Không kết nối được máy chủ. Thử lại nhé.') }
      $('lost').hidden = false; setTimeout(() => !dead && code && open({ t: 'join', code }), Math.min(4000, 500 * ++tries))
    }
  }
  open(first)
  timer = setInterval(() => { if (ws.readyState !== 1) return; if (performance.now() - heard > 9000) return ws.close(); ws.send(JSON.stringify({ t: 'ping', n: Math.round(performance.now()) })) }, 2000)
  return { send: o => ws.readyState === 1 && ws.send(JSON.stringify(o)), close() { dead = true; clearInterval(timer); if (ws.readyState === 1) ws.send('{"t":"leave"}'); ws.close(); $('lost').hidden = true } }
}
function local() {
  const r = new Room('', (Math.random() * 2 ** 31) | 0); let last = performance.now(), acc = 0
  const timer = setInterval(() => { const n = performance.now(); acc = Math.min(200, acc + n - last); last = n; if (paused || document.hidden) { acc = 0; return } while (acc > 1000 / 30) { acc -= 1000 / 30; r.tick() } }, 8)
  queueMicrotask(() => r.join('solo', myName(), d => { onMsg(d); return true }))
  return { send: o => r.onMsg('solo', o), close: () => clearInterval(timer), room: r }
}
const myName = () => $('name').value.trim() || 'Người chơi'
const say = t => set($('msg'), t)
function connect(msg) { say(msg ? 'Đang kết nối...' : ''); store.set('localStorage', 'name', $('name').value); conn?.close(); solo = !msg; code = null; conn = msg ? online(msg) : local() }
function leave() { conn?.close(); conn = null; code = null; lobby = null; G = null; store.set('sessionStorage', 'code', null); closePanel(); show() }

function onMsg(d) {
  if (d.t === 'you') { meId = d.id; code = d.code; store.set('sessionStorage', 'code', d.code || null); say(''); if (G) { G.snaps = []; G.off = null; G.pend = [] } }
  if (d.t === 'err') { say(d.m); if (d.gone) { conn?.close(); conn = null; code = null; lobby = null; G = null; store.set('sessionStorage', 'code', null); show() } }
  if (d.t === 'pong') ping = Math.round(performance.now() - d.n)
  if (d.t === 'lobby') {
    lobby = d
    if (d.playing && !G) { G = newWorld(); if (!store.get('localStorage', 'seen')) { store.set('localStorage', 'seen', '1'); help() } }
    if (!d.playing && G) { G = null; closePanel() }
    show()
  }
  if (d.t === 's' && G) snap(d)
}

// ---------- Nhận trạng thái từ máy chủ ----------
function snap(d) {
  const now = performance.now()
  if (d.N) G.nodes = d.N.map((n, id) => ({ id, ty: n[0], x: n[1], y: n[2], r: n[3], hp: n[4], shake: 0 }))
  if (d.K) G.camps = d.K
  if (d.B) G.builds = d.B.map(b => ({ k: b[0], x: b[1], y: b[2], hp: b[3] }))
  if (d.kills !== undefined) G.kills = d.kills
  d.pm = new Map(d.P.map(p => [p[0], p])); d.mm = new Map(d.M.map(m => [m[0], m]))
  G.last = d; G.snaps.push(d); if (G.snaps.length > 40) G.snaps.shift()
  // Ước lượng đồng hồ máy chủ. Mạng càng giật thì đệm càng dày để đồng đội không bị nhảy hình.
  const off = d.T - now
  if (G.off === null || off > G.off || G.off - off > 1500) G.off = off; else G.off -= 0.4
  G.jit += ((G.off - off) - G.jit) * 0.08
  const p = d.pm.get(meId)
  if (p) {
    const old = G.me && [G.me.x, G.me.y], me = { x: p[1], y: p[2] }
    G.pend = G.pend.filter(i => i.s > p[10])
    if (p[6] === 0) for (const i of G.pend) S.moveBody(me, i.x, i.y, p[8], G.nodes)
    if (old) { const ex = old[0] - me.x, ey = old[1] - me.y; if (hyp(ex, ey) < 180) { G.err[0] += ex; G.err[1] += ey; me.px = G.me.px - ex; me.py = G.me.py - ey } else G.err = [0, 0] }
    me.px ??= me.x; me.py ??= me.y; G.me = me
  }
  for (const e of d.E || []) {
    if (e[0] === 'node') { const n = G.nodes[e[1]]; if (n) n.hp = e[2] }
    if (e[0] === 'no') { if (e[1] === meId) toast(e[2], 1) } else G.evq.push([d.T, e])
  }
  if (d.o && !G.over) { G.over = d.o; setTimeout(() => G?.over && ending(), 1500) }
  hud()
}
const fx = o => { if (G.fx.length < 220) G.fx.push({ t: 0, ...o }) }
const burst = (x, y, col, n = 6) => { if (!calm) for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, v = 40 + Math.random() * 90; fx({ k: 'dot', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, life: 0.5, col }) } }
const text = (x, y, s, col) => fx({ k: 'txt', x, y, vx: 0, vy: -38, life: 0.8, s, col })
const nameOf = id => lobby?.list.find(p => p.id === id)?.name || ''
function onEvent(e) {
  const [t, a, b, c, d] = e
  if (t === 'swing' && a !== meId) G.swing[a] = 1
  if (t === 'shot' && e[7] !== meId) { G.shots.push({ x: a, y: b, a: c, v: d, life: e[5], kind: e[6] }); snd.shot() }
  if (t === 'hit') { text(a, b - 18, String(c), '#fff'); snd.hit() }
  if (t === 'die') { burst(a, b, ['#8a6ad0', '#6b5e76', '#ff8a2a', '#ffc93c'][c], c === 3 ? 60 : 9); if (d) text(a, b - 30, '+1 ngọc', '#7fe9ff') }
  if (t === 'node') { const n = G.nodes[a]; if (n && c) { n.shake = 1; const w = ['gỗ', 'đá', 'ngọc'][n.ty]; text(n.x, n.y - 34, `+${c} ${w}`, ['#ffe0a3', '#e3eaf2', '#7fe9ff'][n.ty]); burst(n.x, n.y - 8, ['#8cc66d', '#b9c1cc', '#ffd45e'][n.ty], 5); n.ty === 2 ? snd.chest() : snd.chop() } }
  if (t === 'ouch' && a === meId) { G.shake = 1; snd.ouch() }
  if (t === 'down') { toast(a === meId ? 'Bạn gục rồi! Chờ đồng đội đứng cạnh để cứu' : `${nameOf(a)} bị gục! Đứng cạnh để cứu`, 1); snd.ouch() }
  if (t === 'raise') { const p = G.last.pm.get(a); if (p) burst(p[1], p[2], '#8ff0c4', 14); snd.up() }
  if (t === 'built') { burst(a, b, '#d8b98a', 7); snd.built() }
  if (t === 'crash') { burst(a, b, '#9c6838', 14); snd.boom() }
  if (t === 'feed') { burst(C, C - 30, '#ffd84f', 16); snd.up() }
  if (t === 'up') { toast(`${nameOf(a)} nâng cấp ${S.UPS[b].name}`, 1); snd.up() }
  if (t === 'skill') { fx({ k: 'ring', x: c, y: d, vx: 0, vy: 0, life: 0.6, r: b === 4 ? 60 : b === 1 ? 50 : 250, col: ['#a9d0ff', '#b9f0a0', '#ffd27a', '#8ff0c4', '#d7b5ff'][b] }); snd.up() }
  if (t === 'stomp') G.stomps.push({ x: a, y: b, r: c, t: d, max: d })
  if (t === 'night') { toast(`Đêm ${a}. Về giữ lửa!`); snd.night() }
  if (t === 'boss') setTimeout(() => toast('Chúa Tro đã tới!'), 2200)
  if (t === 'day') { toast(`Qua được đêm ${a}! Còn ${S.NIGHTS - a} đêm`); snd.day() }
}

// ---------- Điều khiển ----------
const KEY = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] }
const playing = () => G && !G.over && $('panel').hidden
addEventListener('keydown', e => {
  if (e.code === 'Escape' && G) { if (!$('panel').hidden && !G.over) closePanel(); else pickBuild(-1); return }
  if (!playing() || e.target.tagName === 'INPUT') return
  if (KEY[e.code] || e.code === 'Space') { e.preventDefault(); input.keys.add(e.code) }
  if (e.repeat) return
  if (/^Digit[123]$/.test(e.code)) pickBuild(+e.code[5] - 1)
  if (e.code === 'KeyQ' || e.code === 'KeyE') skill()
  if (e.code === 'KeyF') conn.send({ t: 'feed' })
  if (e.code === 'KeyU') upgrades()
})
addEventListener('keyup', e => input.keys.delete(e.code))
addEventListener('blur', () => { input.keys.clear(); input.down = input.hit = false; input.stick = null; $('stick').style.display = 'none' })
addEventListener('contextmenu', e => { if (G) { e.preventDefault(); pickBuild(-1) } })
view.addEventListener('pointermove', e => { if (e.pointerType !== 'touch') input.mouse = [e.clientX, e.clientY] })
view.addEventListener('pointerdown', e => {
  const tch = e.pointerType === 'touch'; if (tch !== touch) { touch = tch; document.body.classList.toggle('touch', touch); hud() }
  document.activeElement?.blur?.()
  if (!playing()) return
  if (!tch) { input.mouse = [e.clientX, e.clientY]; if (e.button) return; if (input.build >= 0) place(); else input.down = true; return }
  if (input.stick || e.clientX > W * 0.6) return
  input.stick = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }
  Object.assign($('stick').style, { display: 'block', left: e.clientX + 'px', top: e.clientY + 'px' }); $('stick').firstElementChild.style.transform = ''
})
addEventListener('pointermove', e => {
  const s = input.stick; if (!s || s.id !== e.pointerId) return
  let dx = e.clientX - s.x, dy = e.clientY - s.y; const l = hyp(dx, dy); if (l > 46) { dx *= 46 / l; dy *= 46 / l }
  s.dx = l < 8 ? 0 : dx / 46; s.dy = l < 8 ? 0 : dy / 46; $('stick').firstElementChild.style.transform = `translate(${dx}px,${dy}px)`
})
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { if (e.pointerType !== 'touch') input.down = false; if (input.stick?.id === e.pointerId) { input.stick = null; $('stick').style.display = 'none' } })
$('hit').addEventListener('pointerdown', e => { e.preventDefault(); if (!playing()) return; if (input.build >= 0) return place(); input.hit = true; try { $('hit').setPointerCapture(e.pointerId) } catch {} })
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) $('hit').addEventListener(t, () => { input.hit = false })
$('skill').addEventListener('pointerdown', e => { e.preventDefault(); skill() })
$('skill').addEventListener('click', e => { if (!e.detail) skill() })

const mine = () => G?.last?.pm.get(meId)
const zoom = () => clamp(Math.sqrt(W * H) / (touch ? 640 : 900), 0.6, 1.7)
const towers = () => G.builds.filter(b => b.k === 1).length
function aimNow(auto) {
  const m = G.me, p = mine()
  if (!auto && !touch) return Math.atan2(input.mouse[1] - H / 2, input.mouse[0] - W / 2)
  const R = ROLES[p[12]]; let best = null, bd = R.range || R.reach + 40
  for (const q of G.last.M) { const d = hyp(q[2] - m.x, q[3] - m.y) - MONS[q[1]].r; if (d < bd) { bd = d; best = [q[2], q[3]] } }
  if (!best) { bd = 50; for (const n of G.nodes) if (n.hp > 0 && n.ty < 3) { const d = hyp(n.x - m.x, n.y - m.y) - n.r; if (d < bd) { bd = d; best = [n.x, n.y] } } }
  if (best && (auto || input.hit)) return Math.atan2(best[1] - m.y, best[0] - m.x)
  return input.mx || input.my ? Math.atan2(input.my, input.mx) : input.aim
}
function skill() {
  const p = mine(); if (!playing() || !p || p[6] || p[7] > 0 || performance.now() < G.skillAt) return
  G.skillAt = performance.now() + 1000; const a = aimNow(touch); conn.send({ t: 'skill', a })
  if (p[12] === 1) for (let i = -4; i <= 4; i++) G.shots.push({ x: G.me.x, y: G.me.y, a: a + i * 0.11, v: 560, life: 0.75, kind: 0 })
}
function pickBuild(k) { input.build = input.build === k ? -1 : k; input.down = false; hud() }
function ghost() {
  const m = G.me, snapc = v => Math.floor(v / S.CELL) * S.CELL + S.CELL / 2
  if (touch) return [snapc(m.x + Math.cos(input.aim) * 58), snapc(m.y + Math.sin(input.aim) * 58)]
  const z = zoom(); return [snapc(m.x + (input.mouse[0] - W / 2) / z), snapc(m.y + (input.mouse[1] - H / 2) / z)]
}
const canPay = k => { const c = S.buildCost(k, mine()[12], towers()), r = G.last.r; return r[0] >= c[0] && r[1] >= c[1] }
function place() { const [x, y] = ghost(); conn.send({ t: 'build', k: input.build, x, y }) }

// Mỗi 1/30 giây: đọc phím, đoán trước vị trí của mình rồi gửi cho máy chủ
function tick() {
  const p = mine(); if (!p || !G.me || paused || G.over) return
  let x = 0, y = 0
  if (playing()) { for (const k of input.keys) if (KEY[k]) { x += KEY[k][0]; y += KEY[k][1] } if (input.stick) { x += input.stick.dx; y += input.stick.dy } }
  const l = hyp(x, y); if (l > 1) { x /= l; y /= l }
  x = +x.toFixed(2); y = +y.toFixed(2); input.mx = x; input.my = y
  const space = input.keys.has('Space'), atk = playing() && (input.down || input.hit || space)
  input.aim = +aimNow(space && !input.down).toFixed(2)
  const i = { t: 'i', s: ++G.seq, x, y, a: input.aim, k: atk ? 1 : 0 }
  G.me.px = G.me.x; G.me.py = G.me.y
  if (p[6] === 0) S.moveBody(G.me, x, y, p[8], G.nodes)
  if (x || y) G.walk[meId] = (G.walk[meId] || 0) + p[8] * STEP * 0.075
  G.pend.push(i); if (G.pend.length > 90) G.pend.shift()
  conn.send(i)
  G.cd -= STEP
  if (atk && G.cd <= 0 && p[6] === 0) { const R = ROLES[p[12]]; G.cd = R.cd; G.swing[meId] = 1; if (R.shot) { G.shots.push({ x: G.me.x, y: G.me.y, a: input.aim, v: R.shot, life: R.range / R.shot, kind: p[12] === 3 ? 1 : 0 }); snd.shot() } else snd.swing() }
}

// ---------- Vẽ ----------
const hash = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296 }
function ground(x0, y0, x1, y1) {
  g.fillStyle = '#2c6f7c'; g.fillRect(x0, y0, x1 - x0, y1 - y0)
  g.fillStyle = '#c9b57e'; g.beginPath(); g.roundRect(-26, -26, S.SIZE + 52, S.SIZE + 52, 60); g.fill()
  g.fillStyle = '#5f9e54'; g.beginPath(); g.roundRect(0, 0, S.SIZE, S.SIZE, 44); g.fill()
  const each = (c, f) => { for (let i = Math.max(0, Math.floor(x0 / c) - 1); i <= Math.min(S.SIZE / c - 1, x1 / c + 1); i++) for (let j = Math.max(0, Math.floor(y0 / c) - 1); j <= Math.min(S.SIZE / c - 1, y1 / c + 1); j++) f(i, j, hash(i, j + c)) }
  each(150, (i, j, h) => { g.fillStyle = h < 0.5 ? '#68a95b' : '#56934f'; g.beginPath(); g.ellipse(i * 150 + 75 + h * 40, j * 150 + 75, 45 + h * 30, 28 + h * 18, h * 3, 0, 7); g.fill() })
  each(52, (i, j, h) => {
    const x = i * 52 + hash(j, i) * 40, y = j * 52 + h * 40
    if (h < 0.45) { g.strokeStyle = '#457f41'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 4, y - 6); g.lineTo(x, y); g.lineTo(x + 1, y - 9); g.moveTo(x, y); g.lineTo(x + 6, y - 5); g.stroke() } else if (h > 0.93) { g.fillStyle = h > 0.965 ? '#fff3c9' : '#f4a6bd'; for (const [a, b] of [[-3, 0], [3, 0], [0, -3], [0, 3]]) { g.beginPath(); g.arc(x + a, y + b, 2.4, 0, 7); g.fill() } g.fillStyle = '#ffcf4a'; g.fillRect(x - 1.5, y - 1.5, 3, 3) }
  })
}
const dirt = (x, y, r) => { g.fillStyle = '#a98a5c'; g.beginPath(); g.ellipse(x, y, r, r * 0.86, 0, 0, 7); g.fill(); g.fillStyle = '#b89a6b'; g.beginPath(); g.ellipse(x, y, r * 0.78, r * 0.64, 0, 0, 7); g.fill() }
function night(k, lights) { // lights: [x, y, bán kính] theo tọa độ màn hình
  if (k <= 0.01) return
  dg.globalCompositeOperation = 'source-over'; dg.clearRect(0, 0, dark.width, dark.height); dg.fillStyle = `rgba(22,16,52,${0.8 * k})`; dg.fillRect(0, 0, dark.width, dark.height)
  dg.globalCompositeOperation = 'destination-out'
  for (const [x, y, r] of lights) { const q = dg.createRadialGradient(x / 4, y / 4, 0, x / 4, y / 4, r / 4); q.addColorStop(0, 'rgba(0,0,0,1)'); q.addColorStop(0.45, 'rgba(0,0,0,.72)'); q.addColorStop(1, 'rgba(0,0,0,0)'); dg.fillStyle = q; dg.beginPath(); dg.arc(x / 4, y / 4, r / 4, 0, 7); dg.fill() }
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.drawImage(dark, 0, 0, W, H)
}
const label = (s, x, y, size, col = '#fff') => { g.font = `800 ${size}px "Baloo 2",sans-serif`; g.textAlign = 'center'; g.lineWidth = 4; g.lineJoin = 'round'; g.strokeStyle = '#2b2130'; g.strokeText(s, x, y); g.fillStyle = col; g.fillText(s, x, y) }
const hpBar = (x, y, w, v, col) => { g.fillStyle = '#2b2130'; g.fillRect(x - w / 2 - 1, y - 1, w + 2, 6); g.fillStyle = col; g.fillRect(x - w / 2, y, w * clamp(v, 0, 1), 4) }

function title(t) {
  const z = clamp(Math.min(W / 520, H / 640), 0.7, 1.7), cy = H * (lobby ? 0.3 : 0.36)
  g.setTransform(dpr * z, 0, 0, dpr * z, dpr * (W / 2 - 1000 * z), dpr * (cy - 1000 * z))
  ground(1000 - W / z, 1000 - H / z, 1000 + W / z, 1000 + H / z); dirt(1000, 1006, 170)
  const list = []
  for (let i = 0; i < 46; i++) { const a = i * 2.4, r = 215 + i * 13, x = 1000 + Math.cos(a) * r * 1.25, y = 1000 + Math.sin(a) * r * 0.8; list.push([y, () => A.node(g, { x, y, ty: i % 6 === 5 ? 1 : 0, hp: 1 }, i)]) }
  for (let i = 0; i < 5; i++) { const a = Math.PI + i * Math.PI / 4, x = 1000 - Math.cos(a) * 118, y = 1012 + Math.sin(a) * -44; list.push([y, () => A.hero(g, x, y, i, { aim: Math.atan2(1000 - y, 1000 - x), walk: calm ? 0 : t * 3 + i, s: 1.35 })]) }
  list.push([1001, () => A.campfire(g, 1000, 1000, t, 1, 1.25)])
  list.sort((a, b) => a[0] - b[0]).forEach(l => l[1]())
  night(1, [[W / 2, cy, 330 * z + Math.sin(t * 9) * 5]])
}

let lastF = performance.now(), acc = 0
const lerp = (a, b, k) => a + (b - a) * k
function frame(now) {
  requestAnimationFrame(frame)
  const dt = Math.min(0.1, (now - lastF) / 1000), t = now / 1000; lastF = now
  g.setTransform(dpr, 0, 0, dpr, 0, 0)
  if (!G?.last || !G.me) return title(t)
  paused = solo && !$('panel').hidden && !G.over
  if (!paused) { acc += dt; while (acc >= STEP) { acc -= STEP; tick() } }
  const L = G.last, me = G.me
  // Vẽ thế giới trễ lại một chút để nội suy mượt giữa hai lần cập nhật
  const rt = Math.min(now + G.off - (solo ? 70 : 110) - Math.min(260, G.jit * 2), L.T)
  while (G.evq.length && G.evq[0][0] <= rt + 5) onEvent(G.evq.shift()[1])
  let s1 = L, s0 = L; for (let i = G.snaps.length - 1; i > 0; i--) if (G.snaps[i - 1].T <= rt) { s0 = G.snaps[i - 1]; s1 = G.snaps[i]; break }
  const k = s1.T > s0.T ? clamp((rt - s0.T) / (s1.T - s0.T), 0, 1) : 1
  const decay = Math.exp(-dt * 10); G.err[0] *= decay; G.err[1] *= decay
  const al = clamp(acc / STEP, 0, 1), mx = lerp(me.px, me.x, al) + G.err[0], my = lerp(me.py, me.y, al) + G.err[1]
  G.shake = Math.max(0, G.shake - dt * 5); const sh = calm ? 0 : G.shake * 5, z = zoom()
  const cx = mx + Math.sin(t * 70) * sh, cy = my + Math.cos(t * 83) * sh, SX = x => (x - cx) * z + W / 2, SY = y => (y - cy) * z + H / 2
  g.setTransform(dpr * z, 0, 0, dpr * z, dpr * (W / 2 - cx * z), dpr * (H / 2 - cy * z))
  const x0 = cx - W / 2 / z, y0 = cy - H / 2 / z, x1 = cx + W / 2 / z, y1 = cy + H / 2 / z, vis = (x, y, r = 80) => x > x0 - r && x < x1 + r && y > y0 - r && y < y1 + r
  ground(x0, y0, x1, y1); dirt(C, C, 130); for (const c of G.camps) if (vis(c[0], c[1], 130)) dirt(c[0], c[1], 95)
  for (const n of G.nodes) if (n.ty === 3 && vis(n.x, n.y, 120)) A.pond(g, n)
  for (const b of G.builds) if (b.k === 2 && vis(b.x, b.y)) { A.building(g, 2, b.x, b.y); if (b.hp < 100) hpBar(b.x, b.y - 24, 28, b.hp / 100, '#ffc93c') }
  G.stomps = G.stomps.filter(s => { s.t -= paused ? 0 : dt; if (s.t <= 0) { burst(s.x, s.y, '#ff7a2e', 26); snd.boom(); G.shake = 1; return false } g.fillStyle = 'rgba(255,70,40,.25)'; g.beginPath(); g.arc(s.x, s.y, s.r, 0, 7); g.fill(); g.fillStyle = 'rgba(255,70,40,.4)'; g.beginPath(); g.arc(s.x, s.y, s.r * (1 - s.t / s.max), 0, 7); g.fill(); return true })

  const list = [[C + 2, () => A.campfire(g, C, C, t, L.f / S.FIRE_MAX)]], lights = [[SX(C), SY(C), (190 + 210 * L.f / S.FIRE_MAX + (calm ? 0 : Math.sin(t * 9) * 5)) * z]], tops = []
  for (const n of G.nodes) if (n.ty < 3 && (n.hp > 0 || n.ty === 2) && vis(n.x, n.y)) { n.shake = Math.max(0, n.shake - dt * 5); const sx = calm ? 0 : Math.sin(t * 60) * n.shake * 3; list.push([n.y, () => A.node(g, sx ? { ...n, x: n.x + sx } : n, n.id)]) }
  const mons = []
  for (const [id, m] of s1.mm) { const o = s0.mm.get(id) || m, x = lerp(o[2], m[2], k), y = lerp(o[3], m[3], k); if (hyp(m[2] - o[2], m[3] - o[3]) > 0.5) m.face = Math.atan2(m[3] - o[3], m[2] - o[2]); else m.face = o.face || 0; mons.push([x, y, MONS[m[1]].r]); if (vis(x, y)) { list.push([y + (m[1] === 3 ? 36 : 0), () => A.monster(g, x, y, m[1], t, id, m.face)]); if (m[1] === 3) lights.push([SX(x), SY(y), 190 * z]); else if (m[4] < 100) tops.push(() => hpBar(x, y - 32, 30, m[4] / 100, '#ff5a4d')) } }
  for (const b of G.builds) if (b.k < 2 && vis(b.x, b.y)) {
    if (b.k === 1) { lights.push([SX(b.x), SY(b.y), 120 * z]); let bd = BUILDS[1].range; for (const m of mons) { const d = hyp(m[0] - b.x, m[1] - b.y); if (d < bd) { bd = d; b.aim = Math.atan2(m[1] - b.y, m[0] - b.x) } } }
    list.push([b.y + 8, () => A.building(g, b.k, b.x, b.y, b.aim || 0)]); if (b.hp < 100) tops.push(() => hpBar(b.x, b.y + 20, 32, b.hp / 100, '#ffc93c'))
  }
  for (const [id, p] of s1.pm) {
    if (p[6] === 2) continue
    const o = s0.pm.get(id) || p, self = id === meId, far = hyp(p[1] - o[1], p[2] - o[2])
    const x = self ? mx : far > 200 ? p[1] : lerp(o[1], p[1], k), y = self ? my : far > 200 ? p[2] : lerp(o[2], p[2], k), q = self ? L.pm.get(id) : p
    if (!self && far > 0.5) G.walk[id] = (G.walk[id] || 0) + dt * p[8] * 0.075
    G.swing[id] = Math.max(0, (G.swing[id] || 0) - dt * 5); lights.push([SX(x), SY(y), 150 * z])
    if (!vis(x, y)) continue
    list.push([y, () => A.hero(g, x, y, q[12], { aim: self ? input.aim : p[5], walk: G.walk[id] || 0, swing: G.swing[id], down: q[6] === 1, shield: q[11] })])
    tops.push(() => { if (!self) label(nameOf(id), x, y - 44, 14); if (q[6] === 1) { label(`${q[13]}`, x, y - 26, 16, '#ff9d8a'); hpBar(x, y - 22, 40, q[9], '#8ff0c4') } else if (!self || q[3] < q[4]) hpBar(x, y - 40, 34, q[3] / q[4], '#7bd36b') })
  }
  list.sort((a, b) => a[0] - b[0]).forEach(l => l[1]())
  if (input.build >= 0 && playing() && !mine()?.[6]) { const [x, y] = ghost(), ok = S.canBuild(G, x, y) && hyp(x - me.x, y - me.y) <= S.BUILD_REACH && canPay(input.build); g.fillStyle = ok ? 'rgba(140,240,150,.4)' : 'rgba(255,80,60,.4)'; g.fillRect(x - 20, y - 20, 40, 40); if (input.build === 1) { g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, BUILDS[1].range, 0, 7); g.stroke() } g.globalAlpha = 0.65; A.building(g, input.build, x, y); g.globalAlpha = 1 }

  G.shots = G.shots.filter(s => {
    if (!paused) { s.x += Math.cos(s.a) * s.v * dt; s.y += Math.sin(s.a) * s.v * dt; s.life -= dt }
    if (s.life <= 0 || s.kind < 2 && mons.some(m => hyp(m[0] - s.x, m[1] - s.y) < m[2] + 6)) return false
    if (s.kind === 2 && (hyp(s.x - C, s.y - C) < 30 || G.builds.some(b => b.k < 2 && hyp(b.x - s.x, b.y - s.y) < 20))) return false
    if (s.kind) { lights.push([SX(s.x), SY(s.y), 60 * z]); g.fillStyle = s.kind === 1 ? '#8ff0c4' : '#ff7a2e'; g.beginPath(); g.arc(s.x, s.y, 7, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(s.x, s.y, 3, 0, 7); g.fill() } else { g.strokeStyle = '#2b2130'; g.lineWidth = 4; g.beginPath(); g.moveTo(s.x - Math.cos(s.a) * 18, s.y - Math.sin(s.a) * 18); g.lineTo(s.x, s.y); g.stroke(); g.strokeStyle = '#ffe9b8'; g.lineWidth = 2; g.stroke() }
    return true
  })
  const nk = L.ph ? Math.min(1, (S.NIGHT - L.l) / 3, L.n < S.NIGHTS ? L.l / 3 : 1) : L.l < 10 ? (10 - L.l) / 25 : 0
  night(nk, lights)
  g.setTransform(dpr * z, 0, 0, dpr * z, dpr * (W / 2 - cx * z), dpr * (H / 2 - cy * z))
  tops.forEach(f => f())
  G.fx = G.fx.filter(f => {
    f.t += dt; if (f.t > f.life) return false
    f.x += f.vx * dt; f.y += f.vy * dt; const a = 1 - f.t / f.life; g.globalAlpha = Math.min(1, a * 2)
    if (f.k === 'dot') { f.vy += 260 * dt; g.fillStyle = f.col; g.beginPath(); g.arc(f.x, f.y, 2 + a * 3, 0, 7); g.fill() } else if (f.k === 'txt') label(f.s, f.x, f.y, 14, f.col); else { g.strokeStyle = f.col; g.lineWidth = 5 * a; g.beginPath(); g.arc(f.x, f.y, f.r * (1 - a * a), 0, 7); g.stroke() }
    g.globalAlpha = 1; return true
  })
  if (now - lastMap > 100) { lastMap = now; minimap(L, me) }
}
let lastMap = 0
function minimap(L, me) {
  const k = 240 / S.SIZE, dot = (x, y, r, c) => { map.fillStyle = c; map.beginPath(); map.arc(x * k, y * k, r, 0, 7); map.fill() }
  map.fillStyle = L.ph ? '#2f4a4a' : '#5f9e54'; map.fillRect(0, 0, 240, 240)
  for (const n of G.nodes) if (n.ty === 3) dot(n.x, n.y, n.r * k, '#3d9fb5'); else if (n.hp > 0 && n.ty < 2) dot(n.x, n.y, 2.5, n.ty ? '#b9c1cc' : '#2f6b41')
  for (const c of G.camps) if (G.nodes.some(n => n.ty === 2 && n.hp > 0 && hyp(n.x - c[0], n.y - c[1]) < 60)) dot(c[0], c[1], 8, '#ffd45e')
  for (const b of G.builds) dot(b.x, b.y, 2.5, '#fff')
  dot(C, C, 9, '#ff7a2e'); for (const m of L.M) dot(m[2], m[3], m[1] === 3 ? 12 : 4.5, '#e02f4b')
  for (const p of L.P) if (p[6] !== 2) { const s = p[0] === meId; dot(s ? me.x : p[1], s ? me.y : p[2], s ? 8 : 7, '#fff'); dot(s ? me.x : p[1], s ? me.y : p[2], s ? 6 : 5, p[6] ? '#2b2130' : A.COL[p[12]]) }
}

// ---------- Giao diện ----------
let toastT
function toast(s, small) { const e = $('toast'); e.textContent = s; e.className = small ? 'on small' : 'on'; clearTimeout(toastT); toastT = setTimeout(() => { e.className = small ? 'small' : '' }, 2300) }
const teamEls = new Map()
function hud() {
  const L = G?.last, p = mine(); if (!L || !p) return
  set($('phase'), L.ph ? `Đêm ${L.n}/${S.NIGHTS}` : `Ngày ${L.n + 1}`)
  const l = Math.ceil(L.l); set($('time'), L.ph && L.n === S.NIGHTS ? 'Hạ trùm!' : `${Math.floor(l / 60)}:${String(l % 60).padStart(2, '0')}`)
  $('fireBar').firstElementChild.style.transform = `scaleX(${L.f / S.FIRE_MAX})`; set($('fireBar').lastElementChild, `Lửa ${L.f}`)
  document.querySelectorAll('#res b').forEach((b, i) => set(b, String(L.r[i])))
  document.querySelectorAll('[data-b]').forEach((b, i) => { const c = S.buildCost(i, p[12], towers()), txt = `${c[0]} gỗ${c[1] ? ` ${c[1]} đá` : ''}`; if (b.dataset.v !== txt) { b.dataset.v = txt; b.textContent = BUILDS[i].name; const s = document.createElement('small'); s.textContent = txt; b.append(s) } b.classList.toggle('on', input.build === i); b.classList.toggle('poor', !canPay(i)) })
  set($('feed').lastElementChild, `${S.FEED_COST} gỗ`); $('feed').classList.toggle('poor', L.r[0] < S.FEED_COST)
  set($('ups').lastElementChild, S.UPS.some((_, i) => L.u[i] < S.UP_MAX && L.r[2] >= S.upCost(L.u[i])) ? 'Đủ ngọc!' : `${L.r[2]} ngọc`)
  set($('skill'), p[7] > 0 ? String(Math.ceil(p[7])) : ROLES[p[12]].skill); $('skill').disabled = p[7] > 0
  set($('hit'), input.build >= 0 ? 'Đặt' : 'Đánh')
  const boss = L.M.find(m => m[1] === 3); $('boss').hidden = !boss; if (boss) $('boss').lastElementChild.style.transform = `scaleX(${boss[4] / 100})`
  for (const q of L.P) {
    let e = teamEls.get(q[0]); if (!e) { e = document.createElement('div'); e.append(document.createElement('span'), document.createElement('i')); teamEls.set(q[0], e); $('team').append(e) }
    e.style.borderColor = A.COL[q[12]]; e.style.opacity = q[6] === 2 ? 0.45 : 1
    set(e.firstChild, (q[6] === 2 ? 'Rớt mạng: ' : q[6] ? 'Gục: ' : q[0] === meId && !solo && ping ? `${ping}ms ` : '') + nameOf(q[0])); e.lastChild.style.transform = `scaleX(${q[3] / q[4]})`
  }
  for (const [id, e] of teamEls) if (!L.pm.has(id)) { e.remove(); teamEls.delete(id) }
}
$('bar').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !playing()) return; b.blur(); if (b.dataset.b) pickBuild(+b.dataset.b); else if (b.id === 'feed') { if (G.me && hyp(G.me.x - C, G.me.y - C) > S.FIRE_REACH) toast('Lại gần đống lửa để thêm củi', 1); else if (G.last.f >= S.FIRE_MAX) toast('Lửa đang cháy hết cỡ', 1); else conn.send({ t: 'feed' }) } else upgrades() })

function panel(h, fill, acts) {
  $('panel').hidden = false; input.keys.clear(); input.down = input.hit = false; $('panel').querySelector('h2').textContent = h
  const b = $('body'); b.replaceChildren(); fill(b)
  $('acts').replaceChildren(...acts.map(([t, f, main]) => { const e = document.createElement('button'); e.textContent = t; if (main) e.className = 'main'; e.onclick = f; return e }))
}
function closePanel() { $('panel').hidden = true }
const para = t => { const p = document.createElement('p'); p.textContent = t; return p }
function upgrades() {
  if (!G?.last) return
  panel(`Nâng cấp cả nhóm (${G.last.r[2]} ngọc)`, b => S.UPS.forEach((u, i) => {
    const lv = G.last.u[i], full = lv >= S.UP_MAX, e = document.createElement('button'), s = document.createElement('small'), c = document.createElement('span')
    e.append(`${u.name} cấp ${lv}`); c.textContent = full ? 'Tối đa' : `${S.upCost(lv)} ngọc`; s.textContent = u.note; e.append(c, s); e.disabled = full || G.last.r[2] < S.upCost(lv)
    e.onclick = () => { closePanel(); conn.send({ t: 'up', k: i }) }; b.append(e)
  }), [['Đóng', closePanel]])
}
function help() {
  panel('Cách chơi', b => b.append(
    para('Giữ đống lửa cháy qua 7 đêm rồi hạ Chúa Tro. Lửa tắt là thua.'),
    para('Ban ngày: đánh vào cây lấy gỗ, vào đá lấy đá. Rương và quái cho ngọc để nâng cấp. Chấm vàng trên bản đồ là hang có 2 rương và quái canh.'),
    para('Ban đêm: quái kéo tới từ rìa bản đồ. Xây tường, trụ và bẫy quanh lửa. Quái phun lửa bắn xa hơn trụ nên phải ra tận nơi hạ nó.'),
    para('Đồng đội gục thì đứng cạnh để cứu. Không ai cứu thì tự hồi sinh nhưng lửa mất 60 máu.'),
    para(touch ? 'Kéo nửa trái màn hình để đi. Giữ nút Đánh, game tự ngắm mục tiêu gần nhất. Chọn công trình rồi bấm Đặt.' : 'WASD để đi, chuột để ngắm và đánh, giữ Space để tự ngắm. Q dùng kỹ năng, 1 2 3 xây, F thêm củi, U nâng cấp.')
  ), [['Chơi thôi', closePanel, 1]])
}
function ending() {
  const win = G.over === 1, host = lobby?.host === meId
  panel(win ? 'Lửa vẫn cháy, cả nhóm thắng!' : 'Lửa tắt mất rồi', b => b.append(para(win ? 'Chúa Tro đã bị hạ sau 7 đêm.' : `Cả nhóm trụ được tới đêm ${G.last.n}.`), para(`Đã hạ ${G.kills || 0} quái.`), ...(host ? [] : [para('Chờ chủ phòng mở ván mới.')])), [['Thoát', leave], ...(host ? [['Chơi ván mới', () => conn.send({ t: 'again' }), 1]] : [])])
}
$('help').onclick = help; $('mute').onclick = () => { muted = !muted; store.set('localStorage', 'mute', muted ? '1' : '0'); set($('mute'), muted ? 'Bật tiếng' : 'Tắt tiếng') }; if (muted) set($('mute'), 'Bật tiếng')
$('quit').onclick = () => panel('Thoát ván này?', b => b.append(para(solo ? 'Ván đang chơi sẽ mất.' : 'Những người còn lại vẫn chơi tiếp.')), [['Ở lại', closePanel], ['Thoát', leave, 1]])

const cards = ROLES.map((r, i) => { const b = document.createElement('button'), c = document.createElement('canvas'), s = document.createElement('small'); c.width = c.height = 144; b.append(c, r.name, s); b.onclick = () => conn?.send({ t: 'role', r: i }); $('roles').append(b); const x = c.getContext('2d'); x.scale(2, 2); A.hero(x, 34, 46, i, { aim: 0.25, s: 1.1 }); return [b, s] })
function show() {
  $('menu').hidden = !!G; $('hud').hidden = !G; $('home').hidden = !!lobby; $('lobby').hidden = !lobby
  if (!G) { teamEls.forEach(e => e.remove()); teamEls.clear(); input.build = -1 }
  if (!lobby || G) return
  const me = lobby.list.find(p => p.id === meId), host = lobby.host === meId
  $('codeRow').hidden = solo; set($('codeText'), lobby.code)
  cards.forEach(([b, s], i) => { b.setAttribute('aria-pressed', me?.role === i); set(s, solo ? '' : lobby.list.filter(p => p.role === i).map(p => p.name).join(', ')) })
  if (me) { const r = ROLES[me.role]; set($('roleNote'), `${r.name}, ${r.hp} máu. Kỹ năng ${r.skill}: ${r.note}.`) }
  $('start').hidden = !host; set($('wait'), host ? '' : 'Chờ chủ phòng bắt đầu.')
}
$('create').onclick = () => connect({ t: 'create' }); $('solo').onclick = () => connect(null)
$('joinForm').onsubmit = e => { e.preventDefault(); const c = $('code').value.trim().toUpperCase(); if (c.length !== 4) return say('Mã phòng gồm 4 chữ cái'); connect({ t: 'join', code: c }) }
$('start').onclick = () => conn?.send({ t: 'start' }); $('leave').onclick = leave
$('copy').onclick = async () => { const u = `${location.origin}/?p=${lobby.code}`; try { await navigator.clipboard.writeText(u); set($('copy'), 'Đã chép') } catch { set($('copy'), u) } setTimeout(() => set($('copy'), 'Chép link mời'), 4000) }

$('name').value = store.get('localStorage', 'name') || ''
{ // Nơi chỉ có file tĩnh, không có máy chủ, thì chỉ mở chế độ một mình
  const off = () => { $('net').hidden = true; $('solo').className = 'main'; say('Bản này chỉ chơi một mình. Muốn chơi chung thì cần bật máy chủ.') }
  const inv = (new URLSearchParams(location.search).get('p') || '').slice(0, 4).toUpperCase(); if (inv) $('code').value = inv
  fetch('api/ping').then(r => r.json()).then(j => { if (j.game !== 'giu-lua') return off(); const c = store.get('sessionStorage', 'code'); if (c && !conn && (!inv || inv === c)) connect({ t: 'join', code: c }) }).catch(off)
}
show(); requestAnimationFrame(frame)
