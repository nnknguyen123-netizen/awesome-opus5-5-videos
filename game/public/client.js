import * as S from './sim.js'
import { Room } from './room.js'
import * as A from './art.js'
import { TREES, PERK, canLearn, statsOf, calc, facts, grown } from './skills.js'

const $ = id => document.getElementById(id), { C, STEP, ROLES, BUILDS, MONS } = S
const view = $('view'), map = $('map').getContext('2d')
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches
const store = { get: (s, k) => { try { return window[s].getItem(k) } catch { return null } }, set: (s, k, v) => { try { v === null ? window[s].removeItem(k) : window[s].setItem(k, v) } catch {} } }
const set = (el, t) => { if (el.textContent !== t) el.textContent = t }
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), hyp = Math.hypot
let W = innerWidth, H = innerHeight, dpr = Math.min(devicePixelRatio || 1, 2), touch = matchMedia('(pointer:coarse)').matches
document.body.classList.toggle('touch', touch)
const fit = () => { dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; if (loaded) quality() }
addEventListener('resize', fit)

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
  cast: id => { [[180, 90, 0.4, 'sawtooth', 0.08], [420, 900, 0.18, 'triangle', 0.1], [240, 480, 0.2, 'square', 0.05], [520, 1040, 0.45, 'sine', 0.12], [900, 260, 0.2, 'triangle', 0.09]].slice(id / 3 | 0, (id / 3 | 0) + 1).forEach(q => beep('cast' + (id / 3 | 0), ...q)) }, chest: () => beep('chest', 520, 1240, 0.3), built: () => beep('built', 160, 260, 0.14, 'square', 0.06), ouch: () => beep('ouch', 300, 110, 0.18, 'sawtooth', 0.08), night: () => beep('night', 130, 75, 1.4, 'sawtooth', 0.12), day: () => beep('day', 390, 780, 0.7), boom: () => beep('boom', 260, 0, 0.5, '', 0.3, 1), up: () => beep('up', 440, 990, 0.35)
}

// ---------- Trạng thái ----------
let conn = null, solo = false, meId = 0, lobby = null, code = null, G = null, loaded = false, paused = false, ping = 0
const newWorld = () => ({ nodes: [], builds: [], camps: [], snaps: [], last: null, me: null, pend: [], seq: G?.seq || 0, err: [0, 0], off: null, jit: 0, evq: [], shots: [], fx: [], zones: [], decals: [], blood: [], mon: {}, hero: {}, tree: {}, learn: [], stats: null, showAim: -1, cd: 0, castAt: [0, 0, 0], over: 0, shake: 0 })
const input = { keys: new Set(), mx: 0, my: 0, mouse: [0, 0], down: false, hit: false, stick: null, aim: 0, build: -1, tap: 0 }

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
  const r = new Room('', (Math.random() * 2 ** 31) | 0, 1); let last = performance.now(), acc = 0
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
    lobby = d; if (loaded) { A.want('hero' + (d.list.find(q => q.id === meId)?.role ?? 0)); for (const q of d.list) A.want('hero' + q.role) }
    if (d.playing && !G) { G = newWorld(); if (A.R?.slow) setTimeout(() => toast('Trình duyệt đang tắt tăng tốc phần cứng nên game sẽ giật. Hãy bật trong Cài đặt, mục Hệ thống', 1), 4000); if (!store.get('localStorage', 'seen')) { store.set('localStorage', 'seen', '1'); help() } }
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
  if (d.B) { const old = G.builds; G.builds = d.B.map(b => ({ k: b[0], x: b[1], y: b[2], hp: b[3], aim: old.find(o => o.x === b[1] && o.y === b[2])?.aim })) }
  if (d.X) { for (const x of d.X) G.tree[x[0]] = { lv: x[1], xp: x[2], pts: x[3], ranks: x[4] }; const q = d.P.find(p => p[0] === meId), T = G.tree[meId]; if (q && T) { T.ranks = [...T.ranks]; G.learn = G.learn.filter(l => T.ranks[l.k] < l.to && now - l.t < 3000); for (const l of G.learn) if (T.pts > 0) { T.ranks[l.k]++; T.pts-- } G.stats = statsOf(q[12], T.ranks) } if (treeOpen) drawTree() }
  if (d.kills !== undefined) G.kills = d.kills
  d.pm = new Map(d.P.map(p => [p[0], p])); d.mm = new Map(d.M.map(m => [m[0], m]))
  G.last = d; G.snaps.push(d); if (G.snaps.length > 40) G.snaps.shift()
  // Ước lượng đồng hồ máy chủ. Mạng càng giật thì đệm càng dày để đồng đội không bị nhảy hình.
  const off = d.T - now
  if (G.off === null || off > G.off || G.off - off > 400) G.off = off; else G.off -= 0.15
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
    if (e[0] === 'no') { if (e[1] === meId) toast(e[2], 1) } else if (LATE.has(e[0])) G.evq.push([d.T, e]); else onEvent(e)
  }
  if (d.o && !G.over) { G.over = d.o; setTimeout(() => G?.over && ending(), 1500) }
  if (now - lastHud > 90) { lastHud = now; hud() }
}
let lastHud = 0
const fx = o => { if (G.fx.length < (lite ? 160 : 320)) G.fx.push({ t: 0, ...o }) }
// col dạng "r,g,b" là đốm sáng, dạng "#..." là mảnh vụn đặc. y tính theo mặt đất
const burst = (x, y, col, n = 6, h = 14, pow = 1) => { if (!calm) for (let i = 0; i < (lite ? n * 0.6 : n); i++) { const a = Math.random() * 6.3, v = (40 + Math.random() * 100) * pow; fx({ k: 'dot', x, y: y * A.PY - h, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7 - 60, life: 0.35 + Math.random() * 0.35, col, solid: col[0] === '#' }) } }
const text = (x, y, s, col, size) => fx({ k: 'txt', x: x + (Math.random() - 0.5) * 14, y: y * A.PY - 44, vx: 0, vy: -38, life: 0.8, s, col, size })
const bleed = (x, y, r) => { G.blood.push({ x, y, r, k: Math.random() * 4 | 0, t: 0 }); if (G.blood.length > 70) G.blood.shift() }
const nameOf = id => lobby?.list.find(p => p.id === id)?.name || ''
const heroOf = id => G.hero[id] ??= { w: 0, i: 0, at: 1, f: 0, hit: 0, vx: 0, vy: 0 }
const knock = (m, p) => { const d = hyp(m.x - p.x, m.y - p.y) || 1; m.kx = (m.x - p.x) / d; m.ky = (m.y - p.y) / d; m.kn = 1 }
const slash = (id, x, y, a, role) => { if (!ROLES[role].shot) fx({ k: 'arc', id, x, y, a, r: ROLES[role].reach + 6, vx: 0, vy: 0, life: 0.22, col: A.COL[role] }) }
const SKILL_COL = ['#8fc2ff', '#8dffa0', '#ff9a4a', '#ffe08a', '#c78bff']
// Chỉ những động tác này chờ khớp với hình đang nội suy. Trúng đòn, chết, nổ hiện ngay khi tin về
const LATE = new Set(['swing', 'shot'])
// ---------- Hiệu ứng chiêu ----------
const rnd = (a, b) => a + Math.random() * (b - a), decal = o => { G.decals.push({ t: 0, rot: Math.random() * 6.3, ...o }); if (G.decals.length > 40) G.decals.shift() }
const smoky = (x, y, n, col, r, h = 10) => { for (let i = 0; i < (lite ? n / 2 : n); i++) fx({ k: 'smoke', x: x + rnd(-r, r), y: y * A.PY - h + rnd(-r, r) * 0.6, vx: rnd(-22, 22), vy: rnd(-46, -12), life: rnd(0.6, 1.3), r: rnd(16, 34), rot: rnd(0, 6), col }) }
const sparks = (x, y, h, n, v, col) => { if (!calm) for (let i = 0; i < (lite ? n / 2 : n); i++) { const a = rnd(0, 6.3), q = rnd(0.4, 1) * v; fx({ k: 'spark', x, y: y * A.PY - h, vx: Math.cos(a) * q, vy: Math.sin(a) * q * 0.7 - v * 0.35, life: rnd(0.25, 0.6), col }) } }
const wave = (x, y, r, col, life = 0.6) => fx({ k: 'ring', x, y, vx: 0, vy: 0, life, r, col })
const allies = (x, y, r) => [...G.last.pm.values()].filter(p => p[6] !== 2 && hyp(p[1] - x, p[2] - y) < r)
function cast(pid, id, x, y, a) { // mỗi chiêu một bộ hiệu ứng riêng
  const T = G.tree[pid], s = statsOf(id / 3 | 0, T?.ranks || Array(12).fill(0)), col = SKILL_COL[id / 3 | 0]; heroOf(pid).at = 0
  fx({ k: 'flare', x, y: y * A.PY - 30, vx: 0, vy: 0, life: 0.28, r: 58, col })
  if (id === 0) { wave(x, y, 260, '#ff6a4a'); wave(x, y, 180, col, 0.4); fx({ k: 'icon', i: 'shield', x, y: y * A.PY - 84, vx: 0, vy: -26, life: 1.1, r: 30, col }); smoky(x, y, 6, '#6d6a66', 40); sparks(x, y, 30, 16, 260, '#9fcbff') }
  if (id === 2) { wave(x, y, 100, col, 0.4); smoky(x, y, 6, '#7a6a58', 50) }
  if (id === 3 || id === 4) { const ice = id === 4; for (let i = 0; i < 8; i++) { const b = a + rnd(-0.45, 0.45), v = rnd(120, 340); fx({ k: ice ? 'shard' : 'spark', x: x + Math.cos(b) * 20, y: (y + Math.sin(b) * 20) * A.PY - 26, vx: Math.cos(b) * v, vy: Math.sin(b) * v * A.PY, life: rnd(0.2, 0.45), col: ice ? '#a8e4ff' : '#c9ffb0', r: 7 }) } if (ice) for (let i = 1; i < 9; i++) for (let j = 0; j < (s.e >= 3 ? 3 : 1); j++) { const b = a + (s.e >= 3 ? (j - 1) * 0.2 : 0); decal({ k: 'frost', x: x + Math.cos(b) * i * 58, y: y + Math.sin(b) * i * 58, r: rnd(24, 36), life: 2.2, wait: i * 0.09 }) } }
  if (id === 6) { wave(x, y, 260, '#ffb45a'); fx({ k: 'icon', i: 'hammer', x, y: y * A.PY - 84, vx: 0, vy: -20, life: 1, r: 28, col: '#ffc47a' }); for (const b of G.builds) if (hyp(b.x - x, b.y - y) < 260) { sparks(b.x, b.y, 26, 7, 170, '#ffd27a'); fx({ k: 'icon', i: 'hammer', x: b.x, y: b.y * A.PY - 66, vx: 0, vy: -24, life: 0.9, r: 13, col: '#ffc47a' }); fx({ k: 'beam', x: b.x, y: b.y, vx: 0, vy: 0, life: 0.6, w: 44, h: 90, col: '#ffa94a' }) } }
  if (id === 7) for (const q of G.zones) if (q.kind === 'bomb' && q.fx === undefined) { q.fx = x; q.fy = y }
  if (id === 8) for (const b of G.builds.filter(b => b.k === 3 && hyp(b.x - x, b.y - y) < 260)) { smoky(b.x, b.y, 6, '#4a4038', 24); sparks(b.x, b.y, 20, 14, 220, '#ff9a3a'); wave(b.x, b.y, 70, '#ff8a3a', 0.5) }
  if (id === 9) { wave(x, y, 240, col, 0.7); for (const p of allies(x, y, 240)) { fx({ k: 'beam', x: p[1], y: p[2], vx: 0, vy: 0, life: 0.9, w: 74, h: 250, col: '#ffe08a', pid: p[0] }); fx({ k: 'icon', i: 'cross', x: p[1], y: p[2] * A.PY - 84, vx: 0, vy: -24, life: 1.1, r: 20, col: '#fff0b0' }); for (let i = 0; i < 9; i++) fx({ k: 'dot', up: 1, x: p[1] + rnd(-24, 24), y: p[2] * A.PY - rnd(0, 30), vx: 0, vy: rnd(-90, -40), life: rnd(0.6, 1.1), col: '255,225,130' }) } }
  if (id === 10) sparks(x, y, 34, 10, 180, '#ffe08a')
  if (id === 11) { wave(x, y, 130, '#ffe9a0', 0.5); fx({ k: 'beam', x, y, vx: 0, vy: 0, life: 0.5, w: 60, h: 320, col: '#fff0b0' }); sparks(x, y, 40, 14, 260, '#fff2b8') }
  if (id === 12) { wave(x, y, 70, col, 0.35); smoky(x, y, 5, '#7a6a80', 18); for (let i = 0; i < 9; i++) { const b = a + 3.14 + rnd(-0.5, 0.5), v = rnd(120, 300); fx({ k: 'spark', x, y: y * A.PY - rnd(8, 44), vx: Math.cos(b) * v, vy: Math.sin(b) * v * A.PY, life: 0.4, col: '#d9b0ff' }) } }
  if (id === 13) { for (let i = 0; i < 3; i++) fx({ k: 'arc', id: pid, x, y, a: a + i * 2.09, r: 82, vx: 0, vy: 0, life: 0.34, col }); wave(x, y, 90, col, 0.35); sparks(x, y, 26, 14, 300, '#e6ccff') }
  if (id === 14) { smoky(x, y, 14, '#2c2038', 26, 26); burst(x, y, '150,80,230', 16, 26); fx({ k: 'icon', i: 'hood', x, y: y * A.PY - 80, vx: 0, vy: -18, life: 0.9, r: 24, col }) }
  snd.cast(id)
}
function blast(kind, x, y, r) { // khoảnh khắc chiêu nổ
  if (kind === 'slam') {
    decal({ k: 'crack', x, y, r: r * 1.05, life: 5, col: '#6fb4ff' }); wave(x, y, r, '#a9d0ff', 0.45); wave(x, y, r * 0.7, '#fff', 0.3); smoky(x, y, 12, '#75695c', r * 0.6, 4)
    for (let i = 0; i < 12; i++) { const a = i * 0.524 + rnd(-0.2, 0.2), d = r * rnd(0.35, 0.9); fx({ k: 'rock', x: x + Math.cos(a) * d, y: (y + Math.sin(a) * d) * A.PY, vx: Math.cos(a) * 50, vy: rnd(-260, -140), life: rnd(0.55, 0.9), r: rnd(3, 7), rot: rnd(0, 6), col: i % 2 ? '#6b625a' : '#4b443f' }) }
    fx({ k: 'flash', x, y, vx: 0, vy: 0, life: 0.25, r, col: '130,180,255' })
  } else {
    decal({ k: 'scorch', x, y, r: r * 0.95, life: 7 }); smoky(x, y, 12, '#2a2320', r * 0.5, 24); sparks(x, y, 14, 26, 420, '#ffb04a'); wave(x, y, r * 1.15, '#ffd9a0', 0.35)
    for (let i = 0; i < 7; i++) { const a = rnd(0, 6.3); fx({ k: 'rock', x, y: y * A.PY - 8, vx: Math.cos(a) * rnd(60, 190), vy: rnd(-300, -150), life: rnd(0.5, 0.9), r: rnd(2, 5), rot: rnd(0, 6), col: '#231a16' }) }
    fx({ k: 'boom', x, y, r, vx: 0, vy: 0, life: 0.55, col: '255,110,30' }); fx({ k: 'flare', x, y: y * A.PY - 16, vx: 0, vy: 0, life: 0.22, r: r * 1.6, col: '#ffe0a0' })
  }
  snd.boom(); G.shake = Math.max(G.shake, 0.8)
}
function impact(m) { m.hit = 1; if (G.me) knock(m, G.me); m.pre = performance.now(); burst(m.x, m.y, '#7a0f0c', 6, 26); burst(m.x, m.y, '255,210,140', 3, 28); G.shake = Math.max(G.shake, 0.25); snd.hit() } // phản hồi tức thì, số máu thật do máy chủ báo sau
function onEvent(e) {
  const [t, a, b, c, d] = e
  if (t === 'swing' && a !== meId) { heroOf(a).at = 0; const p = G.last.pm.get(a); if (p) slash(a, p[1], p[2], p[5], p[12]) }
  if (t === 'shot' && !(e[7] === meId && e[6] < 2)) { G.shots.push({ x: a, y: b, a: c, v: d, life: e[5], kind: e[6] }); snd.shot() }
  if (t === 'hit') { text(a, b, String(c), d ? '#ffcf4a' : '#f2e9d8', d ? 21 : 14); const m = G.mon[e[5]]; if (!(e[6] === meId && m && performance.now() - m.pre < 700)) { if (m) { m.hit = 0.8; const q = G.last.pm.get(e[6]); if (q) knock(m, { x: q[1], y: q[2] }) } burst(a, b, '#7a0f0c', d ? 8 : 4, 26); snd.hit() } }
  if (t === 'die') { const m = G.mon[e[5]]; if (m) m.dead = 1; fx({ k: 'corpse', x: a, y: b, ty: c, f: m?.f || 0, vx: (m?.kx || 0) * 26, vy: (m?.ky || 0) * 26, life: c === 3 ? 4 : 2.2, sc: m?.sc }); bleed(a, b, c === 3 ? 95 : c === 4 ? 52 : 26 + Math.random() * 12); burst(a, b, '#6b0c0a', c === 3 ? 60 : 13, 24, 1.3); if (c > 1) burst(a, b, '255,120,40', c === 3 ? 70 : 12, 30, 1.4); if (d) text(a, b - 20, '+1 ngọc', '#7fe9ff') }
  if (t === 'node') { const n = G.nodes[a]; if (n && c) { n.shake = 1; text(n.x, n.y, `+${c} ${['gỗ', 'đá', 'ngọc'][n.ty]}`, ['#e0b77c', '#cfd5de', '#7fe9ff'][n.ty]); burst(n.x, n.y, ['#6b4a30', '#8a8f98', '110,220,255'][n.ty], 7, 22); n.ty === 2 ? snd.chest() : snd.chop() } }
  if (t === 'atk' && G.mon[a]) G.mon[a].at = 0
  if (t === 'ouch') { heroOf(a).hit = 0.6; if (a === meId) { G.shake = Math.max(G.shake, 0.8); snd.ouch(); $('hurt').className = ''; void $('hurt').offsetWidth; $('hurt').className = 'on' } }
  if (t === 'down') { const p = G.last.pm.get(a); if (p) bleed(p[1], p[2], 44); toast(a === meId ? 'Bạn đã gục! Chờ đồng đội đứng cạnh để cứu' : `${nameOf(a)} đã gục! Đứng cạnh để cứu`, 1); snd.ouch() }
  if (t === 'raise') { const p = G.last.pm.get(a); if (p) { burst(p[1], p[2], '255,225,140', 24); fx({ k: 'ring', x: p[1], y: p[2], vx: 0, vy: 0, life: 0.6, r: 70, col: '#ffe08a' }) } snd.up() }
  if (t === 'undying') { const p = G.last.pm.get(a); if (p) { text(p[1], p[2], 'Bất Khuất!', '#8fc2ff', 20); burst(p[1], p[2], '120,180,255', 26) } }
  if (t === 'lv') { const p = G.last.pm.get(a); if (p) { fx({ k: 'ring', x: p[1], y: p[2], vx: 0, vy: 0, life: 0.8, r: 80, col: '#ffd879' }); burst(p[1], p[2], '255,215,120', 18) } if (a === meId) { toast(`Lên cấp ${b}! Có điểm kỹ năng`, 1); snd.up() } }
  if (t === 'built') { burst(a, b, '#8a7356', 12, 6); snd.built() }
  if (t === 'crash') { burst(a, b, '#5b412c', 20, 20, 1.3); snd.boom(); G.shake = Math.max(G.shake, 0.6) }
  if (t === 'feed') { burst(C, C, '255,190,80', 26, 40, 1.3); snd.up() }
  if (t === 'up') { toast(`${nameOf(a)} nâng cấp ${S.UPS[b].name}`, 1); snd.up() }
  if (t === 'skill') cast(a, b, c, d, e[5])
  if (t === 'zone' && d >= 0 && e[5] > 0) G.zones.push({ kind: a, x: b, y: c, r: d, t: e[5], max: e[5] })
  if (t === 'boom') blast(a, b, c, d)
  if (t === 'bolt') { fx({ k: 'bolt', x: a, y: b, vx: 0, vy: 0, life: 0.35, seed: Math.random() * 9 }); sparks(a, b, 6, 12, 300, '#fff0b0'); decal({ k: 'crack', x: a, y: b, r: 44, life: 3, col: '#ffe08a' }); wave(a, b, 60, '#ffe9a0', 0.35); snd.boom(); G.shake = Math.max(G.shake, 0.35) }
  if (t === 'stomp') { G.zones.push({ kind: 'boss', x: a, y: b, r: c, t: d, max: d }); setTimeout(() => G && fx({ k: 'boom', x: a, y: b, r: c, vx: 0, vy: 0, life: 0.6, col: '255,80,20' }) || G && (snd.boom(), G.shake = 1), d * 1000) }
  if (t === 'rise') { burst(a, b, '#3a2c22', 16, 4, 1.2); burst(a, b, '150,60,220', 10, 6); fx({ k: 'ring', x: a, y: b, vx: 0, vy: 0, life: 0.5, r: 40, col: '#a35cff' }); snd.boom() }
  if (t === 'quest') {
    const Q = S.QUESTS[a]
    if (b === 0) { toast(`${Q.name}! ${Q.note}`, 1); snd.chest() }
    if (b === 3) toast('Rương bị nguyền! Quái trồi lên từ đất', 1)
    if (b === 2) toast(`${Q.name} đã biến mất`, 1)
    if (b === 1) { toast(a === 1 ? `Cả nhóm được ban phép: đánh mạnh và chạy nhanh hơn ${S.BLESS} giây` : a === 0 ? `Phá được lời nguyền! Nhận ngọc và gỗ` : a === 2 ? 'Đã hạ Đầu Lĩnh! Nhận ngọc, gỗ và đá' : 'Đã dẹp Bầy Săn! Nhận ngọc', 1); burst(c, d, '255,215,120', 34, 30, 1.5); fx({ k: 'ring', x: c, y: d, vx: 0, vy: 0, life: 0.8, r: 130, col: '#ffd879' }); snd.up() }
  }
  if (t === 'night') { toast(`Đêm ${a}. Chúng đang tới!`); snd.night() }
  if (t === 'boss') setTimeout(() => toast('Chúa Tro đã trỗi dậy!'), 2200)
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
  const sk = { KeyQ: 0, KeyE: 1, KeyR: 2 }[e.code]; if (sk !== undefined) skill(sk)
  if (e.code === 'KeyK' || e.code === 'KeyT') openTree()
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
  if (!tch) { input.mouse = [e.clientX, e.clientY]; if (e.button) return; if (input.build >= 0) place(); else { input.down = true; input.tap = performance.now() + 350 } return }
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
$('hit').addEventListener('pointerdown', e => { e.preventDefault(); if (!playing()) return; if (input.build >= 0) return place(); input.hit = true; input.tap = performance.now() + 350; try { $('hit').setPointerCapture(e.pointerId) } catch {} })
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) $('hit').addEventListener(t, () => { input.hit = false })
document.querySelectorAll('[data-s]').forEach((b, i) => {
  b.addEventListener('pointerdown', e => { e.preventDefault(); skill(i) }); b.addEventListener('click', e => { if (!e.detail) skill(i) })
  b.addEventListener('pointerenter', e => { if (G && e.pointerType !== 'touch') G.showAim = i }); b.addEventListener('pointerleave', () => { if (G) G.showAim = -1 })
})

const mine = () => G?.last?.pm.get(meId)
const zoom = () => clamp(Math.sqrt(W * H) / (touch ? 560 : 780), 0.7, 2)
// Vị trí con trỏ so với nhân vật, đổi về tọa độ mặt đất
const mouseW = () => { const z = zoom(); return [(input.mouse[0] - W / 2) / z, (input.mouse[1] - H / 2 - 14 * z) / z / A.PY] }
const towers = () => G.builds.filter(b => b.k === 1).length
function aimNow(auto) {
  const m = G.me, p = mine()
  if (!auto && !touch) return Math.atan2(...mouseW().reverse())
  const R = ROLES[p[12]]; let best = null, bd = R.range ? R.range * (1 + (G.stats?.rng || 0)) : R.reach + 40
  for (const q of G.last.M) { const d = hyp(q[2] - m.x, q[3] - m.y) - MONS[q[1]].r; if (d < bd) { bd = d; best = [q[2], q[3]] } }
  if (!best) { bd = 50; for (const n of G.nodes) if (n.hp > 0 && n.ty < 3) { const d = hyp(n.x - m.x, n.y - m.y) - n.r; if (d < bd) { bd = d; best = [n.x, n.y] } } }
  if (best && (auto || input.hit || performance.now() < input.tap)) return Math.atan2(best[1] - m.y, best[0] - m.x)
  return input.mx || input.my ? Math.atan2(input.my, input.mx) : input.aim
}
function target(max) { // hướng và khoảng cách thả chiêu: theo chuột, hoặc tự nhắm quái gần nhất trên điện thoại
  if (!touch) { const [x, y] = mouseW(); return [Math.atan2(y, x), Math.min(max || 0, hyp(x, y))] }
  let best = null, bd = (max || 300) + 60; for (const q of G.last.M) { const d = hyp(q[2] - G.me.x, q[3] - G.me.y); if (d < bd) { bd = d; best = q } }
  return best ? [Math.atan2(best[3] - G.me.y, best[2] - G.me.x), Math.min(max || 0, bd)] : [input.aim, Math.min(max || 0, 110)]
}
function skill(k) {
  const p = mine(); if (!playing() || !p || p[6]) return
  if (k && !G.stats?.[k === 1 ? 'e' : 'r']) return toast('Chưa học chiêu này. Mở cây kỹ năng để học', 1)
  if (p[7][k] > 0 || performance.now() < G.castAt[k]) return
  G.castAt[k] = performance.now() + 600; heroOf(meId).at = 0
  fx({ k: 'flare', x: G.me.x, y: G.me.y * PY - 30, vx: 0, vy: 0, life: 0.25, r: 46, col: SKILL_COL[p[12]] }) // phản hồi ngay khi bấm
  let [a, d] = target(ROLES[p[12]].skills[k].aim); if (p[12] === 3 && k === 1 && touch) d = 0
  conn.send({ t: 'skill', k, a: +a.toFixed(3), d: Math.round(d) })
}
function pickBuild(k) { input.build = input.build === k ? -1 : k; input.down = false; hud() }
function ghost() {
  const m = G.me, snapc = v => Math.floor(v / S.CELL) * S.CELL + S.CELL / 2
  if (touch) return [snapc(m.x + Math.cos(input.aim) * 58), snapc(m.y + Math.sin(input.aim) * 58)]
  const [x, y] = mouseW(); return [snapc(m.x + x), snapc(m.y + y)]
}
const canPay = k => { const c = S.buildCost(k, mine()[12], towers(), G.stats?.bcost), r = G.last.r; return r[0] >= c[0] && r[1] >= c[1] }
function place() { const [x, y] = ghost(); conn.send({ t: 'build', k: input.build, x, y }) }

// Mỗi 1/30 giây: đọc phím, đoán trước vị trí của mình rồi gửi cho máy chủ
function tick() {
  const p = mine(); if (!p || !G.me || paused || G.over) return
  let x = 0, y = 0
  if (playing()) { for (const k of input.keys) if (KEY[k]) { x += KEY[k][0]; y += KEY[k][1] } if (input.stick) { x += input.stick.dx; y += input.stick.dy } }
  const l = hyp(x, y); if (l > 1) { x /= l; y /= l }
  x = +x.toFixed(2); y = +y.toFixed(2); input.mx = x; input.my = y
  const space = input.keys.has('Space'), tap = performance.now() < input.tap, atk = playing() && (input.down || input.hit || space || tap)
  input.aim = +aimNow(space && !input.down).toFixed(2)
  const i = { t: 'i', s: ++G.seq, x, y, a: input.aim, k: atk ? 1 : 0, v: Math.round(G.rt || 0) }
  G.me.px = G.me.x; G.me.py = G.me.y
  if (p[6] === 0) S.moveBody(G.me, x, y, p[8], G.nodes)
  G.pend.push(i); if (G.pend.length > 90) G.pend.shift()
  conn.send(i)
  G.cd -= STEP
  if (atk && G.cd <= 0 && p[6] === 0) {
    const R = ROLES[p[12]], st = G.stats || {}; G.cd = R.cd / (1 + (st.aspd || 0)); input.tap = 0; heroOf(meId).at = 0
    if (R.shot) { for (const o of st.multi ? [-0.13, 0, 0.13] : [0]) G.shots.push({ x: G.me.x, y: G.me.y, a: input.aim + o, v: R.shot, life: R.range * (1 + (st.rng || 0)) / R.shot, kind: p[12] === 3 ? 1 : 0, pierce: st.pierce || 0, mine: 1 }); snd.shot() } else { slash(meId, G.me.x, G.me.y, input.aim, p[12]); snd.swing()
      for (const id in G.mon) { const m = G.mon[id]; if (m.dead || performance.now() - m.seen > 200) continue; const d = hyp(m.x - G.me.x, m.y - G.me.y) - MONS[m.ty].r; if (d < R.reach && (d < 14 || S.angDiff(Math.atan2(m.y - G.me.y, m.x - G.me.x), input.aim) < R.arc)) impact(m) } }
  }
}

// ---------- Vẽ ----------
const PY = A.PY, label = A.label, TAU = Math.PI * 2
const ZCOL = { burn: '#ff7a2e', rain: '#8dffa0', holy: '#ffd879', bomb: '#ff7a2e', slam: '#8fc2ff' }
const TINT = ['90,170,255', '107,224,122', '255,138,58', '255,216,121', '185,107,255']
const hpBar = (x, y, w, v, col) => { A.rect('#080508', x - w / 2 - 1.5, y - 1.5, w + 3, 6, 0.85); A.rect(col, x - w / 2, y, w * clamp(v, 0, 1), 3) }
const lerp = (a, b, k) => a + (b - a) * k
function decorate() { // cỏ khô, bia mộ, xương rải rác, giống nhau trên mọi máy vì tính từ vị trí cây đá
  const r = S.rng(G.nodes.reduce((a, n) => (a * 31 + n.x * 7 + n.y) | 0, 7)), out = []
  for (let i = 0; i < 620; i++) { const x = 40 + r() * (S.SIZE - 80), y = 40 + r() * (S.SIZE - 80), q = r(), k = q < 0.62 ? 3 : q < 0.9 ? 4 : q < 0.96 ? 1 : 0; if (hyp(x - C, y - C) < (k > 2 ? 150 : 260) || G.nodes.some(n => hyp(n.x - x, n.y - y) < n.r + (k > 2 ? 12 : 34))) continue; out.push([x, y, 'deco' + k, 0.8 + r() * 0.5]) }
  return out.sort((a, b) => a[1] - b[1])
}
function drawShot(s) {
  const y = s.y * PY - 24, vx = Math.cos(s.a), vy = Math.sin(s.a) * PY
  if (s.kind === 4) { const r = s.life * 26; A.streak(s.x - vx * 40, y - vy * 40, s.x, y, 9, '170,90,255', 0.35, 1); A.shard(s.x, y, 15, 4.5, r, '#e6dcf5', 1, 0); A.shard(s.x, y, 17, 6, r, '#b070ff', 0.6); return } // dao xoay
  if (s.kind === 3) { // mũi giáo băng
    const g = Math.atan2(vy, vx); A.streak(s.x - vx * 90, y - vy * 90, s.x, y, 16, '70,160,255', 0.3, 1); A.puff('110,200,255', s.x, y, 34, 24, 0.6); for (const [o, l, w] of [[0, 34, 8], [0.28, 20, 5], [-0.28, 20, 5]]) A.shard(s.x - vx * (o ? 12 : 0) - Math.sin(g) * o * 26, y - vy * (o ? 12 : 0) + Math.cos(g) * o * 26, l, w, g, '#c4efff', 0.95)
    if (Math.random() < 0.6 && !lite) fx({ k: 'shard', x: s.x - vx * 20, y, vx: rnd(-50, 50), vy: rnd(-50, 30), life: 0.4, r: rnd(3, 6), col: '#a8e4ff' }); return
  }
  if (s.kind === 0 || s.kind === 6) { A.streak(s.x - vx * 44, y - vy * 44, s.x, y, 4, s.kind === 4 ? '190,120,255' : s.kind === 6 ? '120,255,140' : '255,220,160', 0.33, 1); A.streak(s.x - vx * 21, y - vy * 21, s.x, y, 3.4, '#17100c'); A.streak(s.x - vx * 21, y - vy * 21, s.x, y, 1.7, s.kind === 4 ? '#d9cdf0' : '#c9a97a'); return }
  const c = { 1: ['255,226,140', 15], 2: ['255,92,24', 17], 5: ['255,130,40', 13] }[s.kind]
  for (let i = 0; i < 6; i++) A.puff(c[0], s.x - vx * i * 7, y - vy * i * 7 + Math.sin(i * 2 + s.life * 30) * i * 0.7, c[1] * (1.25 - i * 0.14), undefined, 1 - i / 6)
  A.puff('255,255,235', s.x, y, 6)
}
// Tự chỉnh độ nét theo sức máy. Nếu giảm mà không nhanh hơn thì lỗi không nằm ở card đồ họa, trả lại như cũ
const GFX = ['tự động', 'nhẹ', 'đẹp'], best = () => Math.min(dpr, touch ? 1.75 : 1.5)
let gfx = Math.max(0, GFX.indexOf(store.get('localStorage', 'gfx'))), res = best(), slowN = 0, slowT = 0, tries = [], settle = 0, lite = false, fps = 0
const setRes = v => { res = v; const w = Math.round(W * res), h = Math.round(H * res); if (view.width !== w || view.height !== h) { view.width = w; view.height = h } }
function quality() { tries = gfx ? null : []; settle = slowN = slowT = 0; lite = gfx === 1 || !gfx && !!A.R?.slow; setRes(lite ? Math.min(best(), 0.7) : best()) }
function pace(ms) {
  if (ms < 250) fps += (1000 / ms - fps) * 0.04
  if (ms > 250 || (settle += ms) < 1200) return
  slowT += ms; if (++slowN < 40 && slowT < 1500) return
  const avg = slowT / slowN; slowN = slowT = 0; if (tries === null) return
  if (tries.length > 1 && avg > tries.at(-1)[1] * 0.93 && avg > 20) { setRes(Math.min(tries[0][0], 1)); tries = null; return }
  if (avg > 20 && res > 0.62) { tries.push([res, avg]); lite = lite || avg > 30; setRes(Math.max(0.6, res * 0.72)); settle = 900 }
}
// Đồng hồ phát lại: luôn chạy đều, chỉ nhanh chậm nhẹ để bám theo máy chủ, không bao giờ khựng rồi nhảy
function playhead(now, dt) {
  const want = now + G.off - (solo ? 55 : 95 + Math.min(220, G.jit * 2)), d = want - (G.clk ?? want)
  return G.clk = G.clk === undefined || Math.abs(d) > 350 ? want : G.clk + dt * 1000 * (1 + clamp(d / 400, -0.12, 0.12))
}
const turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * Math.min(1, k)
// Đổi động tác thì pha từ khung cũ sang khung mới trong 0,1 giây
function pose(h, name, act, u, dt) {
  const f = A.clip(name, act, u); if (h.act !== act) { h.from = h.shown; h.tr = h.from === undefined ? 1 : 0; h.act = act }
  h.tr = Math.min(1, h.tr + dt * (act === 'atk' || act === 'ratk' || act === 'hurt' ? 20 : 10)); const now = f[2] < 0.5 ? f[0] : f[1]
  if (h.tr < 1) return [h.from, now, h.tr]
  h.shown = now; return f
}
let lastF = performance.now(), acc = 0, lastMap = 0
function frame(now) {
  requestAnimationFrame(frame)
  const dt = Math.min(0.1, (now - lastF) / 1000), t = now / 1000, raw = now - lastF; lastF = now
  if (!G?.last || !G.me || !loaded || A.R.lost) return
  if (!document.hidden) pace(raw)
  paused = solo && !$('panel').hidden && !G.over
  if (paused) { G.clk = undefined; G.off = null } else { acc += dt; while (acc >= STEP) { acc -= STEP; tick() } }
  const L = G.last, me = G.me
  // Vẽ thế giới trễ lại một chút để nội suy mượt giữa hai lần cập nhật
  const rt = G.off === null ? L.T : playhead(now, dt)
  G.rt = rt
  while (G.evq.length && G.evq[0][0] <= rt + 5) onEvent(G.evq.shift()[1])
  let s1 = L, s0 = L; for (let i = G.snaps.length - 1; i > 0; i--) if (G.snaps[i - 1].T <= rt) { s0 = G.snaps[i - 1]; s1 = G.snaps[i]; break }
  const span = s1.T - s0.T, k = span > 0 ? clamp((rt - s0.T) / span, 0, 1 + 60 / span) : 1
  const decay = Math.exp(-dt * 10); G.err[0] *= decay; G.err[1] *= decay
  const al = clamp(acc / STEP, 0, 1), mx = lerp(me.px, me.x, al) + G.err[0], my = lerp(me.py, me.y, al) + G.err[1]
  G.shake = Math.max(0, G.shake - dt * 4); const sh = calm ? 0 : G.shake * G.shake * 9, z = zoom()
  const cx = mx + Math.sin(t * 70) * sh, cy = my + Math.cos(t * 83) * sh, SX = x => (x - cx) * z + W / 2, SY = y => (y - cy) * PY * z + H / 2 + 14 * z
  const world = () => A.R.camera(W, H, z, W / 2 - cx * z, H / 2 + 14 * z - cy * PY * z)
  const x0 = cx - W / 2 / z - 2, x1 = cx + W / 2 / z + 2, y0 = cy - (H / 2 + 14 * z) / z / PY - 2, y1 = cy + H / 2 / z / PY + 2, vis = (x, y, r = 90) => x > x0 - r && x < x1 + r && y > y0 - r && y < y1 + r * 1.8
  // Ánh sáng: đèn của khung trước tô thẳng vào đỉnh hình, nên lửa hắt màu cam thật lên mọi thứ
  const nk = L.ph ? Math.min(1, (S.NIGHT - L.l) / 3, L.n < S.NIGHTS ? L.l / 3 : 1) : L.l < 10 ? (10 - L.l) / 25 : 0, amb = [[236, 38], [224, 43], [216, 74]].map(([a, b]) => lerp(a, b, nk))
  A.R.begin(); A.alpha(1); A.lighting(x0, y0, x1, y1, amb, G.lights || [], 0.42 + nk * 0.72); world()
  A.ground(S.SIZE, x0, y0, x1, y1); A.stones(C, C, 255); for (const c of G.camps) if (vis(c[0], c[1], 170)) A.stones(c[0], c[1], 165)
  for (const n of G.nodes) if (n.ty === 3 && vis(n.x, n.y, 120)) A.pond(n, calm ? 0 : t)
  G.decor ??= decorate(); for (const d of G.decor) if (d[0] > x0 - 40 && d[0] < x1 + 40 && d[1] > y0 - 30 && d[1] < y1 + 60) A.prop(d[2], d[0], d[1], d[3])
  G.blood = G.blood.filter(b => { b.t += dt; if (vis(b.x, b.y)) A.splatter(b.k, b.x, b.y, b.r, Math.min(1, (24 - b.t) / 6) * 0.85); return b.t < 24 })
  for (const b of G.builds) if (b.k === 2 && vis(b.x, b.y)) { A.prop('trap', b.x, b.y); if (b.hp < 100) hpBar(b.x, b.y * PY - 24, 28, b.hp / 100, '#d9a441') }
  G.decals = G.decals.filter(d => { // dấu vết chiêu để lại trên đất
    if ((d.t += paused ? 0 : dt) > d.life) return false; const u = d.t - (d.wait || 0); if (u < 0 || !vis(d.x, d.y, 150)) return true; const a = Math.min(1, (d.life - d.t) * 1.2), g = Math.min(1, 0.55 + u * 5)
    if (d.k === 'crack') A.crack(d.x, d.y, d.r * g, d.rot, a, d.col, Math.max(0, 1 - u / 1.8))
    else if (d.k === 'scorch') { A.shadow(d.x, d.y, d.r * 0.72, a * 0.8); A.crack(d.x, d.y, d.r * 0.85, d.rot, a * 0.5, '#ff6a1c', Math.max(0, 0.9 - u / 2.5)) }
    else if (d.k === 'frost') { A.puff('60,140,230', d.x, d.y * PY, d.r * 1.3, d.r, a * 0.4); for (let i = 0; i < 4; i++) { const q = d.rot + i * 1.7; A.shard(d.x + Math.cos(q) * d.r * 0.5, (d.y + Math.sin(q) * d.r * 0.5) * PY - 6 * g, (8 + i * 2) * g, 3.4, -1.57 + Math.cos(q) * 0.5, '#9adcff', a * 0.85) } }
    else if (d.k === 'arrow') { const X = d.x, Y = d.y * PY; A.streak(X, Y, X + 4, Y - 20, 2, '#b5966a', a); A.streak(X + 3, Y - 15, X + 5, Y - 22, 4, '#7fd98a', a) }
    return true
  })
  const lights = [], tops = [], list = [], fire = L.f / S.FIRE_MAX, flick = calm ? 1 : 1 + Math.sin(t * 9) * 0.025 + Math.sin(t * 23) * 0.015
  const lamp = (x, y, r, col, a = 1) => { if (x + r > x0 && x - r < x1 && y + r > y0 && y - r < y1) lights.push([x, y, r, col, a]) }
  lamp(C, C, (330 + 290 * fire) * flick, '255,176,104'); lamp(C, C, 210 * flick, '255,214,160', 0.8)
  G.zones = G.zones.filter(q => { // vùng chiêu trên mặt đất
    q.t -= paused ? 0 : dt; if (q.t <= 0) return false; const a = Math.min(1, q.t * 2, (q.max - q.t) * 5), col = ZCOL[q.kind] || '#fff'
    const u = 1 - q.t / q.max
    if (q.kind === 'bomb') { // bom bay vòng cung từ tay thợ rèn tới đích
      A.disc('#ff5a14', q.x, q.y * PY, q.r, q.r * PY, 0.14); A.sigil(q.x, q.y, q.r, t, '#ff7a2e', 0.35); A.ring(q.x, q.y, q.r * (1 - u), '#ffb070', 0.8); const X = lerp(q.fx ?? q.x, q.x, u), Y = lerp(q.fy ?? q.y, q.y, u) * PY - 24 * (1 - u) - Math.sin(u * Math.PI) * 120
      tops.push(() => { A.disc('#17120f', X, Y, 9, 9, 1); A.disc('#5a4a40', X - 3, Y - 3, 3, 3, 0.9); A.flare(X + 6, Y - 9, 15, t * 20, '#ffd27a', 1); A.puff('255,130,40', X, Y, 26, 26, 0.6) }); if (Math.random() < 0.5 && !lite) fx({ k: 'smoke', x: X, y: Y, vx: 0, vy: -10, life: 0.5, r: 9, rot: t, col: '#5b5048' })
    } else if (q.kind === 'boss') { A.disc('#ff280a', q.x, q.y * PY, q.r, q.r * PY, 0.2); A.sigil(q.x, q.y, q.r, t * 2, '#ff4a1c', 0.85); A.ring(q.x, q.y, q.r * (1 - q.t / q.max), '#ff8a3a', 0.9) }
    else if (q.kind === 'slam') { A.ring(q.x, q.y, q.r * u, col, 0.7); A.crack(q.x, q.y, q.r * 0.8, 1, 0.3, col, u * 0.6) }
    else if (q.kind === 'burn') { A.puff('255,90,20', q.x, q.y * PY, q.r * 1.2, q.r * PY * 1.2, a * 0.45); for (let i = 0; i < 6; i++) { const b = i * 2.4 + q.x, d = q.r * [0.15, 0.7, 0.45][i % 3]; list.push([q.y + Math.sin(b) * d, () => A.flames(q.x + Math.cos(b) * d, q.y + Math.sin(b) * d, t + i, 0.3 * a, 0.42 * a + 0.05, 7)]) } }
    else if (q.kind === 'rain') {
      A.puff('70,200,110', q.x, q.y * PY, q.r * 1.3, q.r * PY * 1.3, a * 0.32); A.sigil(q.x, q.y, q.r, t, col, a * 0.7); A.ring(q.x, q.y, q.r, '#d8ffd0', a * 0.5)
      tops.push(() => { for (let i = 0; i < (lite ? 9 : 18); i++) { const c = t * 2.6 + i * 0.618, p = c % 1, s = Math.floor(c) * 7.3 + i * 2.4, rr = Math.sqrt(Math.abs(Math.sin(s * 5))) * q.r, X = q.x + Math.cos(s) * rr, Y = (q.y + Math.sin(s) * rr) * PY, h = (1 - p) * 300; A.streak(X + h * 0.16 + 7, Y - h - 44, X + h * 0.16, Y - h, 5, '120,255,140', a * 0.35, 1); A.streak(X + h * 0.16 + 4, Y - h - 26, X + h * 0.16, Y - h, 2, '#e8ffd8', a); if (p > 0.86) A.flare(X, Y - 2, 13, s, '#c9ffb0', a * (1 - p) * 6) } })
      if (Math.random() < dt * 9) { const b = rnd(0, 6.3), d = Math.sqrt(Math.random()) * q.r; decal({ k: 'arrow', x: q.x + Math.cos(b) * d, y: q.y + Math.sin(b) * d, life: 2.5 }) }
    } else if (q.kind === 'holy') { // vòng phép hai lớp quay ngược nhau, hàng rào ánh sáng dựng quanh mép
      A.puff('255,206,110', q.x, q.y * PY, q.r * 1.3, q.r * PY * 1.3, a * 0.35); A.sigil(q.x, q.y, q.r, t, col, a * 0.8); A.sigil(q.x, q.y, q.r * 0.55, -t * 2, '#fff0c0', a * 0.6); A.ring(q.x, q.y, q.r * ((t * 0.9) % 1), '#fff0c0', a * (1 - (t * 0.9) % 1) * 0.7)
      for (let i = 0; i < 12; i++) { const b = i * TAU / 12 + t * 0.3, X = q.x + Math.cos(b) * q.r * 0.97, Y = q.y + Math.sin(b) * q.r * 0.97; list.push([Y, () => A.beam(X, Y, 30, 62 + Math.sin(t * 4 + i * 2) * 16, '#ffd879', a * 0.5)]) }
      for (let i = 0; i < 10; i++) { const p = (t * 0.6 + i * 0.27) % 1, b = i * 2.4, m = q.r * 0.8 * ((i % 4 + 1) / 4); A.flare(q.x + Math.cos(b) * m, (q.y + Math.sin(b) * m) * PY - p * 70, 9 * (1 - p) + 2, p * 3, '#fff0b8', a * (1 - p)) }
    }
    lamp(q.x, q.y, q.r * 1.7, q.kind === 'boss' || q.kind === 'bomb' || q.kind === 'burn' ? '255,90,30' : q.kind === 'rain' ? '110,220,130' : '255,214,130', 0.8 * a); return true
  })
  list.push([C, () => { A.shadow(C, C, 48); A.prop('pit', C, C); A.flames(C, C, calm ? 2 : t, fire) }])
  for (const n of G.nodes) if (n.ty < 3 && (n.hp > 0 || n.ty === 2) && vis(n.x, n.y, 110)) {
    n.shake = Math.max(0, n.shake - dt * 5); const x = n.x + (calm ? 0 : Math.sin(t * 60) * n.shake * 3), key = n.ty === 2 ? 'chest' + (n.hp > 0 ? 0 : 1) : (n.ty ? 'rock' : 'tree') + n.id % 3
    list.push([n.y, () => { A.shadow(n.x, n.y, n.ty === 0 ? 26 : 22); A.prop(key, x, n.y, n.ty === 0 ? 1.02 + (n.id % 5) * 0.05 : n.ty === 1 ? 0.98 : 0.85) }]); if (n.ty === 2 && n.hp > 0) lamp(n.x, n.y, 60, '255,200,110', 0.4)
  }
  for (const q of L.Q || []) if (q[1] < 2) { // sự kiện nằm trên mặt đất
    const [, ty, x, y, st, pr] = q, R = S.QUESTS[ty].r, col = ty ? '#ffd879' : '#a35cff'; lamp(x, y, 190, ty ? '255,214,130' : '170,90,255', 1); if (!vis(x, y, 150)) continue
    A.sigil(x, y, R, t * 0.6, col, 0.45 + Math.sin(t * 3) * 0.12); if (ty) A.ring(x, y, R * pr, '#fff0c0', 0.9)
    for (let i = 0; i < 7; i++) { const p = (t * 0.45 + i * 0.37) % 1; A.puff(ty ? '255,215,130' : '170,90,255', x + Math.cos(i * 2.4) * R * 0.6, (y + Math.sin(i * 2.4) * R * 0.6) * PY - p * 70, 5, 5, (1 - p) * 0.8) }
    list.push([y, () => { A.shadow(x, y, 26); if (ty) { A.prop('pit', x, y, 0.62); A.flames(x, y, t + 3, 0.35 + pr * 0.65, 0.6, 14) } else { A.puff('150,70,255', x, y * PY - 12, 40, 30, 0.5); A.prop(st ? 'chest1' : 'chest0', x, y, 1.15) } }])
    tops.push(() => label(ty ? (st ? `Tế Đàn ${Math.round(pr * 100)}%` : 'Đứng vào vòng') : st ? 'Hạ hết quái canh' : 'Rương Nguyền', x, y * PY - (ty ? 96 : 46), 15, col))
  }
  const mons = []
  for (const [id, m] of s1.mm) {
    const o = s0.mm.get(id) || m, x = lerp(o[2], m[2], k), y = lerp(o[3], m[3], k), v = hyp(m[2] - o[2], m[3] - o[3]), ty = m[1], q = G.mon[id] ??= { w: id * 0.37 % 1, i: id * 0.61 % 1, f: Math.atan2(C - y, C - x), at: 1, hit: 0, kn: 0, sc: m[5] & 8 ? 1.32 : 1 }, go = v / Math.max(1, span) * 1000 > 12
    if (go) q.f = turn(q.f, Math.atan2(m[3] - o[3], m[2] - o[2]), dt * 9)
    if (!paused) { const sl = m[5] & 1 ? 0.5 : 1; if (go) q.w += dt * [0.95, 1.7, 0.6, 0.5, 0.72][ty] * sl; q.i += dt * 0.45; if (!(m[5] & 2)) q.at += dt * [1.7, 2.4, 1.7, 1.14, 1.26][ty] * sl; q.hit = Math.max(0, q.hit - dt * 7); q.kn = Math.max(0, q.kn - dt * 6) } q.x = x; q.y = y; q.ty = ty; q.seen = now
    if (q.dead) continue
    mons.push([x, y, MONS[ty].r, q]); if (!vis(x, y, 130)) continue
    if (m[5] & 1) { A.puff('80,170,255', x, y * PY, 38, 28, 0.55); for (let i = 0; i < 4; i++) A.shard(x + Math.cos(i * 1.7 + id) * 17, (y + Math.sin(i * 1.7 + id) * 13) * PY - 4, 9 + i, 3, -1.57 + Math.cos(i * 1.7 + id) * 0.5, '#9adcff', 0.8) }
    const act = q.at < 1 ? 'atk' : q.kn > 0.35 && ty !== 3 && ty !== 4 ? 'hurt' : go ? 'walk' : 'idle', nm = 'mon' + ty, fr = pose(q, nm, act, act === 'atk' ? q.at : act === 'walk' ? q.w : q.i, dt), kb = Math.sin(q.kn * Math.PI) * (ty === 3 ? 1.5 : ty === 4 ? 3 : 7), hov = ty === 2 ? 6 + Math.sin(t * 2 + id) * 3 : 0, big = (ty === 3 ? 96 : ty === 4 ? 78 : 58) * q.sc
    list.push([y, () => { A.shadow(x, y, MONS[ty].r * (ty === 1 ? 1.7 : 1.35)); if (m[5] & 8) A.puff('255,50,20', x, y * PY, 52, 36, 0.4); A.unit(nm, x, y, q.f, fr, { flash: q.hit, z: hov, tint: m[5] & 1 ? '150,200,255' : m[5] & 8 ? '255,190,170' : 0, sc: q.sc, dx: (q.kx || 0) * kb, dy: (q.ky || 0) * kb, lean: (q.kx || 0) * q.kn * 5, sq: 1 - q.hit * 0.05 })
      if (m[5] & 4) for (let i = 0; i < 3; i++) { const p = (t + i / 3 + id * 0.1) % 1; A.puff('120,255,70', x + Math.sin(i * 3 + id) * 12, y * PY - 12 - p * 36, 6, 6, 1 - p) } }])
    if (m[5] & 2) tops.push(() => { for (let i = 0; i < 3; i++) { const a = t * 5 + i * 2.09; A.flare(x + Math.cos(a) * 15, y * PY - big + 6 + Math.sin(a) * 5, 9, t * 4 + i, '#ffe98a', 1) } })
    if (ty === 3) { lamp(x, y, 260, '255,96,34', 0.9); if (Math.random() < 0.4 && !paused) fx({ k: 'dot', x: x + (Math.random() - 0.5) * 60, y: y * PY - 40 - Math.random() * 60, vx: 0, vy: -50, life: 0.8, col: '255,110,30', up: 1 }) } else { if (ty === 2) lamp(x, y, 90, '255,110,40', 0.7); if (m[5] & 8) { lamp(x, y, 130, '255,80,40', 0.6); tops.push(() => { label('Đầu Lĩnh', x, y * PY - big - 6, 14, '#ff8a6a'); hpBar(x, y * PY - big, 60, m[4] / 100, '#e0402a') }) } else if (m[4] < 100 || ty === 4) tops.push(() => hpBar(x, y * PY - big, ty === 4 ? 46 : 30, m[4] / 100, '#b3261e')) }
  }
  for (const id in G.mon) if (now - G.mon[id].seen > 3000) delete G.mon[id]
  for (const b of G.builds) if (b.k !== 2 && vis(b.x, b.y, 110)) {
    if (b.k === 1) { let bd = BUILDS[1].range; for (const m of mons) { const d = hyp(m[0] - b.x, m[1] - b.y); if (d < bd) { bd = d; b.aim = Math.atan2(m[1] - b.y, m[0] - b.x) } } }
    if (b.k !== 0) lamp(b.x, b.y, b.k === 3 ? 190 * flick : 120, b.k === 3 ? '255,130,50' : '255,190,120', b.k === 3 ? 1 : 0.6)
    list.push([b.y + 6, () => drawBuild(b, t)]); if (b.hp < 100) tops.push(() => hpBar(b.x, b.y * PY + 16, 32, b.hp / 100, '#d9a441'))
  }
  for (const f of G.fx) if (f.k === 'corpse') { if ((f.vx *= 0.9), (f.vy *= 0.9), vis(f.x, f.y, 130)) list.push([f.y - 8, () => { const e = f.t / (f.ty === 3 ? 1.3 : f.ty === 4 ? 0.75 : 0.5), a = Math.min(1, (f.life - f.t) * 1.8); A.shadow(f.x, f.y, MONS[f.ty].r * 1.5, a * 0.7); A.unit('mon' + f.ty, f.x, f.y, f.f, null, { die: Math.min(1, e), alpha: a, sc: f.sc }) }]) }
  for (const [id, p] of s1.pm) {
    if (p[6] === 2) continue
    const o = s0.pm.get(id) || p, self = id === meId, far = hyp(p[1] - o[1], p[2] - o[2]), far2 = self ? input.mx || input.my : far > 0.5
    const x = self ? mx : far > 200 ? p[1] : lerp(o[1], p[1], k), y = self ? my : far > 200 ? p[2] : lerp(o[2], p[2], k), q = self ? L.pm.get(id) : p, h = heroOf(id), fl = q[11], role = q[12], down = q[6] === 1
    if (!paused) { const vx = self ? input.mx * q[8] : (p[1] - o[1]) / Math.max(1, span) * 1000, vy = self ? input.my * q[8] : (p[2] - o[2]) / Math.max(1, span) * 1000; h.vx = lerp(h.vx, vx, Math.min(1, dt * 7)); h.vy = lerp(h.vy, vy, Math.min(1, dt * 7)); const was = h.w; if (far2) h.w += dt * q[8] * 0.0092; if (Math.floor(h.w * 2) !== Math.floor(was * 2) && !down && !lite) for (let i = 0; i < 2; i++) fx({ k: 'dust', x: x - h.vx * 0.05, y: y + 3, vx: -h.vx * 0.08 + (Math.random() - 0.5) * 16, vy: -6, life: 0.5 }); h.i += dt * 0.42; h.at += dt / clamp(ROLES[role].cd * 0.9, 0.24, 0.5); h.hit = Math.max(0, h.hit - dt * 5); if (Math.random() < 0.3 && fl & 8 && !calm) fx({ k: 'ghost', x, y, f: h.f, role, vx: 0, vy: 0, life: 0.35 }) }
    const aim = self ? input.aim : p[5]; let f = h.at < 1 || !far2 ? aim : self ? Math.atan2(input.my, input.mx) : Math.atan2(p[2] - o[2], p[1] - o[1]); if (fl & 2) f = t * 17; h.f = fl & 2 ? f : turn(h.f, f, dt * 18)
    lamp(x, y, 175, '255,214,170', 0.62); if (!vis(x, y)) continue
    const nm = 'hero' + role, act = fl & 2 ? 'ratk' : h.at < 1 ? (far2 ? 'ratk' : 'atk') : h.hit > 0.3 ? 'hurt' : far2 ? 'walk' : 'idle', fr = pose(h, nm, act, fl & 2 ? 0.5 : h.at < 1 ? 0.26 + h.at * 0.74 : act === 'walk' ? h.w : h.i, dt), lu = h.at < 0.6 && !ROLES[role].shot ? Math.sin(h.at / 0.6 * Math.PI) * 7 : 0
    list.push([y, () => { A.shadow(x, y, 21); A.puff(TINT[role], x, y * PY, 30, 22, self ? 0.32 : 0.2)
      A.unit(nm, x, y, h.f, fr, { down, flash: h.hit * 0.8, lean: h.vx * 0.026, dx: Math.cos(h.f) * lu, dy: Math.sin(h.f) * lu, alpha: fl & 4 ? 0.35 : 1 })
      if (fl & 2) { A.wind(x, y, 118, t * 13, '#a9cdff', 0.7, 6); A.wind(x, y, 92, t * 17 + 2, '#e4f0ff', 0.55, 30); for (let i = 0; i < 3; i++) A.crescent(x, y, 100 - i * 14, t * 15 + i * 2.1, 0.25, '#7db8ff') }
      if (fl & 8) A.wind(x, y, 40, t * 12, '#c78bff', 0.5, 4)
      if (fl & 1) { const c = role === 0 ? '#8fc2ff' : '#ffe08a'; A.puff(role === 0 ? '110,180,255' : '255,220,130', x, y * PY - 26, 46, 54, (role === 0 ? 0.28 : 0.14) + Math.sin(t * 6) * 0.05); A.ring(x, y, 32, c, 0.6); for (let i = 0; i < 6; i++) { const b = t * 1.6 + i * 1.047; A.plate(x + Math.cos(b) * 34, y * PY - 30 + Math.sin(b) * 13, Math.abs(Math.sin(b)) * 24 + 6, 32, c, Math.sin(b) > 0 ? 0.85 : 0.3) } }
      if (fl & 4 && !lite) for (let i = 0; i < 4; i++) { const p = (t * 0.6 + i / 4) % 1; A.smoke(x + Math.sin(i * 2.4 + t) * 16, y * PY - 6 - p * 46, 13 + p * 10, i + t, '#3a2850', (1 - p) * 0.55) } }])
    if (fl & 2 && !paused && Math.random() < dt * 22) { const b = rnd(0, 6.3); sparks(x + Math.cos(b) * 80, y + Math.sin(b) * 80, 18, 2, 160, '#cfe4ff') }
    tops.push(() => { const yy = y * PY; if (!self) label(nameOf(id), x, yy - 74, 14, A.COL[role]); if (down) { label(`${q[13]}`, x, yy - 34, 17, '#ff8a7a'); hpBar(x, yy - 30, 40, q[9], '#8ff0c4') } else if (!self || q[3] < q[4]) hpBar(x, yy - 70, 36, q[3] / q[4], '#c8322b') })
  }
  list.sort((a, b) => a[0] - b[0]).forEach(l => l[1]())
  if (input.build >= 0 && playing() && !mine()?.[6]) { const [x, y] = ghost(), ok = S.canBuild(G, x, y) && hyp(x - me.x, y - me.y) <= S.BUILD_REACH && canPay(input.build); A.rect(ok ? '#78e68c' : '#ff3c28', x - 20, (y - 20) * PY, 40, 40 * PY, 0.38); if (input.build === 1) A.ring(x, y, BUILDS[1].range, '#cdbb90', 0.35, 1.5); A.alpha(0.6); drawBuild({ k: input.build, x, y }, t); A.alpha(1) }
  const pc = mine(), aimed = input.mouse && !touch && playing() && pc && !pc[6] && ROLES[pc[12]].skills.find((s, i) => s.aim && i === G.showAim); if (aimed) { const q = target(aimed.aim); A.ring(me.x + Math.cos(q[0]) * q[1], me.y + Math.sin(q[0]) * q[1], calcR(pc[12]), '#fff0c0', 0.5) }

  G.lights = lights; A.R.camera(W, H, 1, 0, 0)
  if (!calm && !lite) for (let i = 0; i < 4; i++) { const r = 300 * z, X = ((i * 397 + t * (9 + i * 3) - cx * z * 0.9) % (W + r * 2) + W + r * 2) % (W + r * 2) - r, Y = ((i * 263 - cy * PY * z * 0.9) % (H + r) + H + r) % (H + r) - r / 2; A.puff('150,165,190', X, Y, r, r * 0.45, 0.07 + nk * 0.03) } // sương trôi
  world(); if (vis(C, C, 200)) A.flames(C, C, calm ? 2 : t, fire * 0.8, 0.86, 16)
  G.shots = G.shots.filter(s => {
    if (!paused) { s.x += Math.cos(s.a) * s.v * dt; s.y += Math.sin(s.a) * s.v * dt; s.life -= dt }
    if (s.life <= 0) return false
    if (s.kind !== 2 && s.kind !== 3) for (const m of mons) if (hyp(m[0] - s.x, m[1] - s.y) < m[2] + 6 && s.last !== m[3]) { if (s.mine && s.last !== m[3]) impact(m[3]); s.last = m[3]; if ((s.pierce = (s.pierce || 0) - 1) < 0) return false }
    if (s.kind === 2 && (hyp(s.x - C, s.y - C) < 30 || G.builds.some(b => b.k !== 2 && hyp(b.x - s.x, b.y - s.y) < 20))) return false
    if (vis(s.x, s.y)) drawShot(s); return true
  })
  G.fx = G.fx.filter(f => {
    f.t += dt; if (f.t > f.life) return false
    f.x += f.vx * dt; f.y += f.vy * dt; const u = f.t / f.life, a = 1 - u
    if (f.k === 'dot') { if (!f.up) f.vy += 300 * dt; const v = Math.min(1, a * 2); if (f.solid) A.disc(f.col, f.x, f.y, 1.2 + a * 2.6, 1.2 + a * 2.6, v); else A.puff(f.col, f.x, f.y, 3 + a * 6, 3 + a * 6, v) }
    else if (f.k === 'txt') { A.alpha(Math.min(1, a * 2)); label(f.s, f.x, f.y, f.size || 14, f.col); A.alpha(1) }
    else if (f.k === 'ring') A.ring(f.x, f.y, f.r * (1 - a * a), f.col, a, 5)
    else if (f.k === 'arc') { A.crescent(f.id === meId ? mx : f.x, f.id === meId ? my : f.y, f.r, f.a, u, f.col) }
    else if (f.k === 'smoke') A.smoke(f.x, f.y, f.r * (0.6 + u * 1.3), f.rot + u, f.col, Math.min(1, u * 8) * a * 0.55)
    else if (f.k === 'spark') { f.vx *= 1 - dt * 2; f.vy += 260 * dt; A.streak(f.x - f.vx * 0.06, f.y - f.vy * 0.06, f.x, f.y, 2.2, f.col, Math.min(1, a * 2), 1) }
    else if (f.k === 'shard') { f.vy += 160 * dt; A.shard(f.x, f.y, f.r * (0.5 + a), 2.6, Math.atan2(f.vy, f.vx), f.col, a) }
    else if (f.k === 'rock') { f.vy += 720 * dt; f.rot += dt * 9; A.shard(f.x, f.y, f.r * 1.3, f.r, f.rot, f.col, Math.min(1, a * 4), 0) }
    else if (f.k === 'flare') A.flare(f.x, f.y, f.r * (0.5 + u * 0.7), u, f.col, a)
    else if (f.k === 'icon') A.emblem(f.i, f.x, f.y, f.r * (u < 0.15 ? 1.6 - u * 4 : 1), f.col, Math.min(1, a * 2))
    else if (f.k === 'beam') { const q = f.pid && (f.pid === meId ? [0, mx, my] : L.pm.get(f.pid)); A.beam(q ? q[1] : f.x, (q ? q[2] : f.y) + 6, f.w * (0.4 + a * 0.6), f.h, f.col, a) }
    else if (f.k === 'flash') A.puff(f.col, f.x, f.y * PY, f.r * 1.4, f.r * PY * 1.4, a * 0.8)
    else if (f.k === 'dust') A.disc('120,104,86', f.x, f.y * PY, 3 + u * 9, 2 + u * 6, a * 0.16)
    else if (f.k === 'ghost') A.unit('hero' + f.role, f.x, f.y, f.f, A.clip('hero' + f.role, 'walk', 0.3), { alpha: a * 0.4 })
    else if (f.k === 'bolt') A.bolt(f.x, f.y, u, f.seed)
    else if (f.k === 'boom') { for (let i = 0; i < 13; i++) { const q = i * 2.4, e = f.r * (0.25 + u * 0.75) * ((i % 3 + 1) / 3), m = f.r * 0.42 * (0.6 + a * 0.6); A.puff(i % 3 ? f.col : '255,215,150', f.x + Math.cos(q) * e, (f.y + Math.sin(q) * e) * PY - u * 34, m, m, a * 0.3) } A.ring(f.x, f.y, f.r * Math.sqrt(u), '#ffc98a', a) }
    return true
  })
  tops.forEach(f => f())
  for (const [, ty, x, y] of L.Q || []) if (!vis(x, y, -70)) { // mũi tên chỉ đường tới sự kiện ngoài màn hình
    const a = Math.atan2((y - cy) * PY, x - cx), ex = Math.min((W / 2 - 46) / z / Math.abs(Math.cos(a) || 0.01), (H / 2 - (touch ? 90 : 105)) / z / Math.abs(Math.sin(a) || 0.01)), X = cx + Math.cos(a) * ex, Y = cy * PY + Math.sin(a) * ex, col = ['#b478ff', '#ffd879', '#ff6a4a', '#ff6a4a'][ty]
    A.puff(col === '#ffd879' ? '255,216,121' : ty ? '255,90,50' : '170,90,255', X, Y, 26, 26, 0.5 + Math.sin(t * 5) * 0.2); for (const e of [2.5, -2.5]) A.streak(X + Math.cos(a) * 11, Y + Math.sin(a) * 11, X + Math.cos(a + e) * 11, Y + Math.sin(a + e) * 11, 4, col)
    label(`${S.QUESTS[ty].name} ${Math.round(hyp(x - me.x, y - me.y) / 20)}m`, clamp(X, x0 + 60, x1 - 60), Y + (Math.sin(a) > 0 ? -16 : 30), 13, col)
  }
  A.R.end()
  if (now - lastMap > 100) { lastMap = now; minimap(L, me) }
}
function drawBuild(b, t) {
  if (b.k !== 2) A.shadow(b.x, b.y, b.k === 0 ? 24 : 27)
  if (b.k === 0) A.prop('wall', b.x, b.y + 5)
  if (b.k === 1) { A.prop('tower', b.x, b.y + 4); A.prop('ballista' + ((Math.round((b.aim ?? 1.57) / 6.2832 * 16) % 16) + 16) % 16, b.x, b.y + 4, 0.8, 59) }
  if (b.k === 2) A.prop('trap', b.x, b.y)
  if (b.k === 3) { A.prop('forge', b.x, b.y); A.flames(b.x, b.y - 30 / A.PY, t + b.x, 0.5, 0.42, 12) }
}
function minimap(L, me) {
  const k = 240 / S.SIZE, dot = (x, y, r, c) => { map.fillStyle = c; map.beginPath(); map.arc(x * k, y * k, r, 0, 7); map.fill() }
  map.fillStyle = L.ph ? '#14141d' : '#2b2a22'; map.fillRect(0, 0, 240, 240)
  for (const n of G.nodes) if (n.ty === 3) dot(n.x, n.y, n.r * k, '#29484a'); else if (n.hp > 0 && n.ty < 2) dot(n.x, n.y, 2.3, n.ty ? '#7d8088' : '#5f4a35')
  for (const c of G.camps) if (G.nodes.some(n => n.ty === 2 && n.hp > 0 && hyp(n.x - c[0], n.y - c[1]) < 60)) dot(c[0], c[1], 8, '#e3b341')
  for (const b of G.builds) dot(b.x, b.y, 2.5, '#d8cfb8')
  for (const q of L.Q || []) dot(q[2], q[3], 11 + Math.sin(performance.now() / 200) * 2, ['#a35cff', '#ffd879', '#ff5a3a', '#ff5a3a'][q[1]])
  dot(C, C, 9, '#ff7a2e'); for (const m of L.M) dot(m[2], m[3], m[1] === 3 ? 12 : m[1] === 4 ? 6.5 : 4.5, '#d3222a')
  for (const p of L.P) if (p[6] !== 2) { const s = p[0] === meId; dot(s ? me.x : p[1], s ? me.y : p[2], s ? 8 : 7, '#fff'); dot(s ? me.x : p[1], s ? me.y : p[2], s ? 6 : 5, p[6] ? '#2b2130' : A.COL[p[12]]) }
}

// ---------- Giao diện ----------
let toastT
function toast(s, small) { const e = $('toast'); e.textContent = s; e.className = small ? 'on small' : 'on'; clearTimeout(toastT); toastT = setTimeout(() => { e.className = small ? 'small' : '' }, 2300) }
const teamEls = new Map()
function hud() {
  set($('fps'), `${Math.round(fps)} fps`)
  const L = G?.last, p = mine(); if (!L || !p) return
  set($('phase'), L.ph ? `Đêm ${L.n}/${S.NIGHTS}` : `Ngày ${L.n + 1}`)
  const l = Math.ceil(L.l); set($('time'), L.ph && L.n === S.NIGHTS ? 'Hạ trùm!' : `${Math.floor(l / 60)}:${String(l % 60).padStart(2, '0')}`)
  $('fireBar').firstElementChild.style.transform = `scaleX(${L.f / S.FIRE_MAX})`; set($('fireBar').lastElementChild, `Lửa ${L.f}`)
  document.querySelectorAll('#res b').forEach((b, i) => set(b, String(L.r[i])))
  document.querySelectorAll('[data-b]').forEach((b, i) => { const c = S.buildCost(i, p[12], towers(), G.stats?.bcost), txt = `${c[0]} gỗ${c[1] ? ` ${c[1]} đá` : ''}`; if (b.dataset.v !== txt) { b.dataset.v = txt; b.textContent = BUILDS[i].name; const s = document.createElement('small'); s.textContent = txt; b.append(s) } b.classList.toggle('on', input.build === i); b.classList.toggle('poor', !canPay(i)) })
  set($('feed').lastElementChild, `${S.FEED_COST} gỗ`); $('feed').classList.toggle('poor', L.r[0] < S.FEED_COST)
  set($('ups').lastElementChild, S.UPS.some((_, i) => L.u[i] < S.UP_MAX && L.r[2] >= S.upCost(L.u[i])) ? 'Đủ ngọc!' : `${L.r[2]} ngọc`)
  document.querySelectorAll('[data-s]').forEach((b, i) => {
    const K = ROLES[p[12]].skills[i], has = !i || G.stats?.[i === 1 ? 'e' : 'r'], key = p[12] + '.' + i + '.' + (G.tree[meId]?.ranks || ''); if (b.dataset.v !== key) { b.dataset.v = key; b.querySelector('span').innerHTML = A.svg(A.SKILL_ICON[p[12]][i], A.COL[p[12]]); b.title = `${K.name}: ${K.note}\n` + facts(p[12], i, G.stats || statsOf(p[12], Array(12).fill(0)), baseDmg(p[12], G.stats)).map(f => f.join(': ')).join('\n'); b.setAttribute('aria-label', K.name) }
    b.classList.toggle('lock', !has); const cd = has ? clamp(p[7][i] / K.cd, 0, 1).toFixed(2) : '0'; if (b.dataset.c !== cd) { b.dataset.c = cd; b.style.setProperty('--cd', cd) } set(b.querySelector('b'), has && p[7][i] > 0 ? String(Math.ceil(p[7][i])) : '')
  })
  $('orb').style.setProperty('--hp', clamp(p[3] / p[4], 0, 1)); set($('orb').lastElementChild, `${p[3]}/${p[4]}`)
  const T = G.tree[meId]; if (T) { set($('lv'), `Cấp ${T.lv}` + (L.b ? `, phép ${L.b}s` : '')); $('xp').firstElementChild.style.transform = `scaleX(${clamp(T.xp, 0, 1)})`; set($('treeBtn').querySelector('i'), T.pts ? String(T.pts) : ''); $('treeBtn').classList.toggle('has', T.pts > 0) }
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
$('treeBtn').onclick = () => openTree()

function panel(h, fill, acts) {
  treeOpen = null; $('panel').className = ''; $('panel').hidden = false; input.keys.clear(); input.down = input.hit = false; $('panel').querySelector('h2').textContent = h
  const b = $('body'); b.replaceChildren(); fill(b)
  $('acts').replaceChildren(...acts.map(([t, f, main]) => { const e = document.createElement('button'); e.textContent = t; if (main) e.className = 'main'; e.onclick = f; return e }))
}
function closePanel() { $('panel').hidden = true; treeOpen = null }
// ---------- Cây kỹ năng ----------
let treeOpen = null, pick = 0, armed = false // armed: người chơi đã tự chọn ô, chạm lần nữa vào ô đó là học
function openTree(role) { // có role: xem trước ở sảnh. Không có: cây của mình trong ván
  if (treeOpen) return closePanel()
  const r = role ?? mine()?.[12]; if (r === undefined || G?.over) return
  pick = 0; armed = false; panel(`Cây kỹ năng ${ROLES[r].name}`, () => {}, [['Đóng', closePanel]]); $('panel').className = 'tree'; treeOpen = { role: r, view: role !== undefined }; drawTree()
}
// Cộng điểm hiện ngay trên máy mình, máy chủ xác nhận sau
function learn(k) {
  const T = G?.tree[meId], role = mine()?.[12]; if (!T || T.pts < 1 || !canLearn(role, T.ranks, k)) return
  conn.send({ t: 'learn', k }); T.ranks = [...T.ranks]; T.ranks[k]++; T.pts--; G.learn.push({ k, to: T.ranks[k], t: performance.now() }); G.stats = statsOf(role, T.ranks)
  snd.up(); hud(); drawTree(); $('body').querySelectorAll('.node')[k]?.classList.add('pop')
}
let treeSig = '', treeImg = null
const baseDmg = (role, s) => ROLES[role].dmg * (1 + 0.2 * (G?.last?.u?.[0] || 0) + (s?.dmg || 0))
const calcR = role => calc(role, G.showAim, G.stats || statsOf(role, Array(12).fill(0)), 1).r || 60
function drawTree() {
  const { role, view } = treeOpen, T = view ? { pts: 0, lv: 1, ranks: Array(12).fill(0) } : G.tree[meId]; if (!T) return
  const sig = [role, view, pick, T.pts, T.lv, T.ranks, G?.last?.u?.[0]].join(); if (sig === treeSig && $('body').querySelector('.tw')) return // chỉ có điểm kinh nghiệm đổi thì giữ nguyên nút, để cú bấm không bị mất
  treeSig = sig
  const D = TREES[role], b = $('body'), mk = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e }, can = i => T.pts > 0 && canLearn(role, T.ranks, i)
  const wrap = mk('div', 'tw'), side = mk('div', 'side'), img = treeImg?.kind === role ? treeImg : mk('img'); if (img !== treeImg) { img.src = `img/portrait${role}.webp?v=4`; img.alt = ''; img.kind = role; treeImg = img } side.append(img); if (!view) side.append(mk('b', 'pts', `${T.pts} điểm`), mk('span', '', `Cấp ${T.lv}`))
  const qb = mk('button', 'qskill' + (pick < 0 ? ' on' : '')); qb.innerHTML = A.svg(A.SKILL_ICON[role][0], A.COL[role]); qb.append(mk('span', '', `Q ${ROLES[role].skills[0].name}`)); qb.onclick = () => { pick = -1; drawTree() }; side.append(qb)
  const grid = mk('div', 'grid')
  D.cols.forEach((c, x) => { const col = mk('div', 'col'); col.append(mk('h3', '', c)); for (let y = 0; y < 4; y++) { const i = x * 4 + y, n = D.nodes[i], e = mk('button', 'node' + (T.ranks[i] ? ' own' : '') + (can(i) ? ' can' : '') + (pick === i ? ' pick' : '') + (y === 3 ? ' key' : '') + (n.st.e || n.st.r ? ' act' : '') + (y && !T.ranks[i - 1] ? ' shut' : '')); e.style.setProperty('--c', A.COL[role]); e.innerHTML = A.svg(A.nodeIcon(role, i, n.st), T.ranks[i] ? A.COL[role] : '#8b8171'); e.append(mk('i', '', `${T.ranks[i]}/${n.max}`)); e.setAttribute('aria-label', `${n.name}, cấp ${T.ranks[i]} trên ${n.max}`); e.onclick = () => { if (armed && pick === i && can(i)) learn(i); else { armed = true; pick = i; drawTree() } }; col.append(e) } grid.append(col) })
  // Bảng chi tiết: chiêu thì liệt kê số liệu cấp này so với cấp sau, ô cộng chỉ số thì ghi tổng đang có
  const n = D.nodes[pick], info = mk('div', 'info'), txt = mk('div'), k = pick < 0 ? 0 : n.st.e ? 1 : n.st.r ? 2 : -1
  if (k >= 0) {
    const K = ROLES[role].skills[k], rank = pick < 0 ? 1 : T.ranks[pick], next = pick >= 0 && rank > 0 && rank < n.max, now = [...T.ranks], then = [...T.ranks]; if (pick >= 0) { now[pick] = Math.max(1, rank); then[pick] = rank + 1 }
    const F = r => { const s = statsOf(role, r); return facts(role, k, s, baseDmg(role, s)) }, A1 = F(now), B1 = next ? F(then) : A1, dl = mk('div', 'facts')
    for (const [l, v] of B1) { const o = A1.find(f => f[0] === l)?.[1], e = mk('span', o !== v ? 'more' : ''); e.append(mk('small', '', l), mk('b', '', o === v ? v : o ? `${o.split(' ')[0]} → ${v}` : v)); dl.append(e) }
    txt.append(mk('b', '', `${K.name} (chiêu ${'QER'[k]}${pick < 0 ? ', có sẵn' : rank ? `, cấp ${rank}${next ? ` → ${rank + 1}` : ''}` : ''})`), mk('p', '', K.note + '.'), dl); if (PERK[role][k]) txt.append(mk('p', 'perk' + (rank >= 3 ? ' on' : ''), `Cấp 3: ${PERK[role][k]}.`))
  } else { const rank = T.ranks[pick]; txt.append(mk('b', '', n.name), mk('p', '', (n.max > 1 ? grown(n, Math.max(1, rank)) : n.note) + '.')); if (n.max > 1 && rank && rank < n.max) txt.append(mk('p', 'perk on', `Cấp sau: ${grown(n, rank + 1)}.`)) }
  info.append(txt)
  if (!view && pick >= 0) { const full = T.ranks[pick] >= n.max, l = mk('button', 'main', full ? 'Đã tối đa' : pick % 4 && !T.ranks[pick - 1] ? 'Cần học ô phía trên' : T.pts < 1 ? 'Hết điểm' : 'Học'); l.disabled = !can(pick); l.onclick = () => learn(pick); info.append(l) }
  wrap.append(side, grid); b.replaceChildren(wrap, info)
}
const para = t => { const p = document.createElement('p'); p.textContent = t; return p }
function upgrades() {
  if (!G?.last) return
  panel(`Nâng cấp cả nhóm (${G.last.r[2]} ngọc)`, b => S.UPS.forEach((u, i) => {
    const lv = G.last.u[i], full = lv >= S.UP_MAX, e = document.createElement('button'), s = document.createElement('small'), c = document.createElement('span')
    e.append(`${u.name} cấp ${lv}`); c.textContent = full ? 'Tối đa' : `${S.upCost(lv)} ngọc`; s.textContent = u.note; e.append(c, s); e.disabled = full || G.last.r[2] < S.upCost(lv)
    e.onclick = () => { closePanel(); conn.send({ t: 'up', k: i }) }; b.append(e)
  }), [['Đóng', closePanel]])
}
function gfxButton() { const b = document.createElement('button'), s = document.createElement('small'), draw = () => { b.textContent = `Hình ảnh: ${GFX[gfx]}`; s.textContent = `Đang chạy ${Math.round(fps)} khung hình mỗi giây. Bấm để đổi nếu thấy giật.`; b.append(s) }; b.onclick = () => { gfx = (gfx + 1) % 3; store.set('localStorage', 'gfx', GFX[gfx]); quality(); draw() }; draw(); return b }
function help() {
  panel('Cách chơi', b => b.append(
    para('Giữ đống lửa cháy qua 7 đêm rồi hạ Chúa Tro. Lửa tắt là thua.'),
    para('Ban ngày: đánh vào cây lấy gỗ, vào đá lấy đá. Rương và quái cho ngọc để nâng cấp. Chấm vàng trên bản đồ là hang có 2 rương và quái canh.'),
    para('Ban ngày vẫn có quái đi săn và sự kiện: Rương Nguyền, Tế Đàn, Đầu Lĩnh, Bầy Săn. Mũi tên ở mép màn hình chỉ đường. Quái luôn vung tay lấy đà trước khi đánh nên lùi ra là né được.'),
    para('Ban đêm: quái kéo tới từ rìa bản đồ. Xây tường, trụ và bẫy quanh lửa. Tà Sư bắn xa hơn trụ nên phải ra tận nơi hạ nó.'),
    para('Hạ quái để lên cấp. Mỗi cấp có 1 điểm cho cây kỹ năng riêng của vai mình. Ô đầu của nhánh giữa và nhánh phải mở chiêu E và R.'),
    para('Đồng đội gục thì đứng cạnh để cứu. Không ai cứu thì tự hồi sinh nhưng lửa mất 60 máu.'),
    para(touch ? 'Kéo nửa trái màn hình để đi. Giữ nút Đánh, game tự ngắm mục tiêu gần nhất. Chọn công trình rồi bấm Đặt.' : 'WASD để đi, chuột để ngắm và đánh, giữ Space để tự ngắm. Q E R dùng chiêu, K mở cây kỹ năng, 1 2 3 xây, F thêm củi, U nâng cấp.'), gfxButton()
  ), [['Chơi thôi', closePanel, 1]])
}
function ending() {
  const win = G.over === 1, host = lobby?.host === meId
  panel(win ? 'Lửa vẫn cháy, cả nhóm thắng!' : 'Lửa tắt mất rồi', b => b.append(para(win ? 'Chúa Tro đã bị hạ sau 7 đêm.' : `Cả nhóm trụ được tới đêm ${G.last.n}.`), para(`Đã hạ ${G.kills || 0} quái.`), ...(host ? [] : [para('Chờ chủ phòng mở ván mới.')])), [['Thoát', leave], ...(host ? [['Chơi ván mới', () => conn.send({ t: 'again' }), 1]] : [])])
}
$('help').onclick = help; $('mute').onclick = () => { muted = !muted; store.set('localStorage', 'mute', muted ? '1' : '0'); set($('mute'), muted ? 'Bật tiếng' : 'Tắt tiếng') }; if (muted) set($('mute'), 'Bật tiếng')
$('quit').onclick = () => panel('Thoát ván này?', b => b.append(para(solo ? 'Ván đang chơi sẽ mất.' : 'Những người còn lại vẫn chơi tiếp.')), [['Ở lại', closePanel], ['Thoát', leave, 1]])

const cards = ROLES.map((r, i) => { const b = document.createElement('button'), c = document.createElement('img'), n = document.createElement('b'), j = document.createElement('span'), s = document.createElement('small'); c.src = `img/portrait${i}.webp?v=4`; c.alt = ''; n.textContent = r.name; j.textContent = r.job; b.append(c, n, j, s); b.style.setProperty('--c', A.COL[i]); b.onclick = () => conn?.send({ t: 'role', r: i }); $('roles').append(b); return [b, s] })
$('see').onclick = () => { const r = lobby?.list.find(p => p.id === meId)?.role; if (r !== undefined) openTree(r) }
function show() {
  $('menu').hidden = !!G; $('hud').hidden = !G; $('home').hidden = !!lobby; $('lobby').hidden = !lobby
  if (!G) { teamEls.forEach(e => e.remove()); teamEls.clear(); input.build = -1 }
  if (!lobby || G) return
  const me = lobby.list.find(p => p.id === meId), host = lobby.host === meId
  $('codeRow').hidden = solo; set($('codeText'), lobby.code)
  cards.forEach(([b, s], i) => { b.setAttribute('aria-pressed', me?.role === i); set(s, solo ? '' : lobby.list.filter(p => p.role === i).map(p => p.name).join(', ')) })
  if (me) { const r = ROLES[me.role]; set($('roleNote'), `${r.hp} máu. Chiêu ${r.skills[0].name}: ${r.skills[0].note}. Học thêm ${r.skills[1].name} và ${r.skills[2].name} trong cây kỹ năng.`) }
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
fit(); show(); requestAnimationFrame(frame)
A.load(view, k => { $('load').firstElementChild.style.transform = `scaleX(${k})` }, slow => A.sharp(zoom() * 0.64 * (slow || gfx === 1 ? 0.6 : best()))).then(() => { quality(); loaded = true; for (const q of lobby?.list || []) A.want('hero' + q.role); A.want('mon2').then(() => { A.want('mon4'); A.want('mon3') }); $('load').hidden = true }).catch(() => { $('load').lastElementChild.textContent = 'Không tải được hình hoặc trình duyệt tắt WebGL. Tải lại trang để thử lại.' })
