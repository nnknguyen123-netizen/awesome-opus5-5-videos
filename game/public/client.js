import * as S from './sim.js'
import { Room } from './room.js'
import * as A from './art.js'
import * as Snd from './sound.js'
import { TREES, ITEMS, WINGS, WING_MAX, WORN, wingNote, wingCost, canMix, POT, WEAPON_COST, arms, itemCost, emptyTree, canLearn, statsOf, calc, facts, grown, shape } from './skills.js'

const $ = id => document.getElementById(id), { C, STEP, ROLES, BUILDS, MONS } = S
const view = $('view'), map = $('map').getContext('2d')
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches
const store = { get: (s, k) => { try { return window[s].getItem(k) } catch { return null } }, set: (s, k, v) => { try { v === null ? window[s].removeItem(k) : window[s].setItem(k, v) } catch {} } }
const set = (el, t) => { if (el.textContent !== t) el.textContent = t }
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), hyp = Math.hypot
const page = document.documentElement
let W = page.clientWidth || innerWidth, H = page.clientHeight || innerHeight, dpr = Math.min(devicePixelRatio || 1, 2), touch = matchMedia('(pointer:coarse)').matches
document.body.classList.toggle('touch', touch)
const fit = () => { dpr = Math.min(devicePixelRatio || 1, 2); W = page.clientWidth || innerWidth; H = page.clientHeight || innerHeight; if (loaded) quality() }
addEventListener('resize', fit)
// iPhone bỏ qua lệnh cấm phóng to. Chặn cử chỉ, nếu trang vẫn bị phóng thì co cả giao diện lại cho vừa phần đang nhìn thấy
const vv = window.visualViewport, pz = { s: 1, x: 0, y: 0 }
const unzoom = () => {
  const s = vv.scale, on = s > 1.02; Object.assign(pz, on ? { s, x: vv.offsetLeft, y: vv.offsetTop } : { s: 1, x: 0, y: 0 })
  document.body.style.transformOrigin = '0 0'; document.body.style.transform = on ? `translate(${pz.x}px,${pz.y}px) scale(${1 / s})` : ''
}
if (vv) { vv.addEventListener('resize', unzoom); vv.addEventListener('scroll', unzoom); unzoom() }
for (const t of ['pointerdown', 'pointermove', 'pointerup']) addEventListener(t, e => { if (pz.s === 1) return; const x = (e.clientX - pz.x) * pz.s, y = (e.clientY - pz.y) * pz.s; e.rawX = e.clientX; e.rawY = e.clientY; Object.defineProperties(e, { clientX: { value: x }, clientY: { value: y } }) }, true)
const rectOf = el => { const r = el.getBoundingClientRect(), k = pz.s; return { left: (r.left - pz.x) * k, top: (r.top - pz.y) * k, width: r.width * k, height: r.height * k } }
for (const t of ['gesturestart', 'gesturechange', 'dblclick']) document.addEventListener(t, e => e.preventDefault(), { passive: false })
document.addEventListener('touchmove', e => { if (e.touches.length > 1 && e.cancelable) e.preventDefault() }, { passive: false })
view.addEventListener('touchstart', e => { if (e.cancelable) e.preventDefault() }, { passive: false })

// ---------- Âm thanh ----------
let muted = store.get('localStorage', 'mute') === '1', tune = store.get('localStorage', 'music') !== '0'; Snd.mute(muted); Snd.music(tune)
addEventListener('pointerdown', Snd.wake, true); addEventListener('keydown', Snd.wake, true)
document.addEventListener('visibilitychange', () => Snd.mute(muted || document.hidden))
const au = Snd.play
const SWING = [['sword', 'axe', 'thrust'], ['bow', 'xbow', 'musket'], ['hammer', 'flame', 'zap'], ['holy', 'hammer', 'dark'], ['dagger', 'star', 'scythe'], ['ember', 'zap', 'dark']]
const HITS = [['cut', 'blunt', 'stick'], ['stick', 'stick', 'stick'], ['blunt', 'sizzle', 'shock'], ['smite', 'blunt', 'hex'], ['cut', 'cut', 'cut'], ['sizzle', 'shock', 'hex']] // tiếng trúng đòn theo vũ khí
const VOX = { 0: 'z', 1: 'd', 2: 'c', 4: 'b', 5: 'p', 6: 'a' }, vox = (ty, what, x, y, v) => ty === 5 && what === 'die' ? 0 : VOX[ty] ? au(VOX[ty] + '_' + what, x, y, v) : MONS[ty]?.boss && au(what === 'die' ? dieOf(ty) : 'boss' + ty, x, y, v)
const dieOf = ty => ty === 10 ? 'bossdie10' : 'bossdie' // Ma Vương có tiếng chết riêng
const roarOf = (ty, x, y) => au('roar' + (MONS[ty]?.boss ? ty : 10), x, y)
const heroName = (role, w) => 'hero' + role + ['', 'b', 'c'][w || 0], look = ty => MONS[ty].look || [ty, 1, 0]

// ---------- Trạng thái ----------
let conn = null, solo = false, meId = 0, lobby = null, code = null, G = null, loaded = false, paused = false, ping = 0, srvLag = 0
const pings = []
const newWorld = () => ({ nodes: [], near: null, nk: 0, bosses: {}, builds: [], camps: [], snaps: [], last: null, me: null, pend: [], seq: G?.seq || 0, err: [0, 0], off: null, jit: 0, evq: [], shots: [], pets: {}, fx: [], zones: [], decals: [], blood: [], mon: {}, hero: {}, tree: {}, learn: [], stats: null, showAim: -1, cd: 0, castAt: [0, 0, 0], over: 0, shake: 0 })
const input = { keys: new Set(), mx: 0, my: 0, mouse: [0, 0], down: false, hit: false, stick: null, aim: 0, build: -1, rot: 0, paint: null, tap: 0, cast: null, drag: null, face: null }

// ---------- Kết nối ----------
let token = store.get('sessionStorage', 'token')
if (!token) { token = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join(''); store.set('sessionStorage', 'token', token) }

const UNZIP = typeof DecompressionStream === 'function' && (() => { try { return !!new DecompressionStream('deflate-raw') } catch { return false } })()
const unzip = b => new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text()
function online(first) {
  let ws, dead = false, tries = 0, heard = 0, timer
  const open = msg => {
    ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws')
    const mine = ws; ws.binaryType = 'arraybuffer'; let line = Promise.resolve(), wait = 0 // gói nén giải xong mới tới lượt gói sau, để không đảo thứ tự
    ws.onopen = () => { heard = performance.now(); ws.send(JSON.stringify({ ...msg, token, name: myName(), z: UNZIP ? 1 : 0 })) }
    const got = s => { if (mine !== ws || dead) return; const d = JSON.parse(s); if (d.t === 'you') { tries = 0; $('lost').hidden = true } onMsg(d) }
    ws.onmessage = e => {
      heard = performance.now(); const s = e.data
      if (typeof s === 'string' && (!wait || s.startsWith('{"t":"pong"'))) return got(s)
      wait++; const job = typeof s === 'string' ? s : unzip(s); line = line.then(() => job).catch(er => { console.error(er); if (mine === ws) ws.close() }).then(s => s && got(s)).catch(console.error).finally(() => { wait-- })
    }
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
  return { send: o => { r.onMsg('solo', o); if (paused && r.game) { onMsg(r.game.snap(false)); r.game.flush() } }, close: () => clearInterval(timer), room: r }
}
const myName = () => $('name').value.trim() || 'Người chơi'
const say = t => set($('msg'), t)
function connect(msg) { say(msg ? 'Đang kết nối...' : ''); store.set('localStorage', 'name', $('name').value); conn?.close(); solo = !msg; code = null; conn = msg ? online(msg) : local() }
const IN_APP = location.hostname.endsWith('.invalid') // phần chơi một mình nằm trong app Android, sảnh chính ở app.html
function leave() { if (IN_APP) return location.replace('app.html'); conn?.close(); conn = null; code = null; lobby = null; G = null; store.set('sessionStorage', 'code', null); closePanel(); show() }

function onMsg(d) {
  if (d.t === 'you') { meId = d.id; code = d.code; store.set('sessionStorage', 'code', d.code || null); say(''); if (G) { G.snaps = []; G.off = null; G.pend = [] } }
  if (d.t === 'err') { say(d.m); if (d.gone) { conn?.close(); conn = null; code = null; lobby = null; G = null; store.set('sessionStorage', 'code', null); show() } }
  if (d.t === 'pong') { pings.push(performance.now() - d.n); if (pings.length > 5) pings.shift(); ping = Math.round([...pings].sort((a, b) => a - b)[pings.length >> 1]); srvLag = d.l || 0 }
  if (d.t === 'lobby') {
    lobby = d; const pick = +store.get('localStorage', 'wing') || 0, m0 = d.list.find(q => q.id === meId); const inGame = d.playing && !m0?.pick; if (!inGame && conn && pick && kept.includes(pick - 1) && m0 && !m0.wing && conn.wore !== meId) { conn.wore = meId; conn.send({ t: 'role', wing: pick }) } // ván mới tự đeo lại bộ đã chọn lần trước
    if (loaded) { const q = d.list.find(q => q.id === meId); A.want(heroName(q?.role ?? 0, q?.w)); for (const q of d.list) A.want(heroName(q.role, q.w)) }
    if (inGame && !G) { G = newWorld(); if (A.R?.slow) setTimeout(() => toast('Trình duyệt đang tắt tăng tốc phần cứng nên game sẽ giật. Hãy bật trong Cài đặt, mục Hệ thống', 1), 4000); if (!store.get('localStorage', 'seen')) { store.set('localStorage', 'seen', '1'); help() } }
    if (!inGame && G) { G = null; closePanel() }
    show()
  }
  if (d.t === 's' && G) snap(d)
}

// ---------- Nhận trạng thái từ máy chủ ----------
function snap(d) {
  const now = performance.now()
  if (d.N) G.nodes = d.N.map((n, id) => ({ id, ty: n[0], x: n[1], y: n[2], r: n[3], hp: n[4], shake: 0, cd: now + (n[5] || 0) * 1000 }))
  if (d.K) G.camps = d.K
  if (d.B) {
    const old = G.builds, at = new Map(); G.builds = d.B.map(b => ({ k: b[0], x: b[1], y: b[2], hp: b[3], lv: b[4], o: b[5], aim: old.find(o => o.x === b[1] && o.y === b[2])?.aim }))
    for (const b of G.builds) if (!b.k) at.set(b.x + ',' + b.y, b); G.walls = at; for (const b of at.values()) b.dir = wallDir(b.x, b.y, b.o)
  }
  if (d.X) { for (const x of d.X) G.tree[x[0]] = { lv: x[1], xp: x[2], pts: x[3], ranks: x[4], gold: x[5], bag: x[6], own: x[7], pot: x[8] }; const q = d.P.find(p => p[0] === meId), T = G.tree[meId]; if (q && T) { T.ranks = [...T.ranks]; G.learn = G.learn.filter(l => T.ranks[l.k] < l.to && now - l.t < 3000); for (const l of G.learn) if (T.pts > 0) { T.ranks[l.k]++; T.pts-- } G.stats = statsOf(q[12], T.ranks, T.bag, q[14]) } if (treeOpen) drawTree() }
  if (d.kills !== undefined) G.kills = d.kills
  d.pm = new Map(d.P.map(p => [p[0], p])); d.mm = new Map(d.M.map(m => [m[0], m]))
  G.last = d; G.snaps.push(d); if (G.snaps.length > 40) G.snaps.shift()
  // Ước lượng đồng hồ máy chủ. Mạng càng giật thì đệm càng dày để đồng đội không bị nhảy hình.
  const off = d.T - now
  if (G.off === null || off > G.off || G.off - off > 400) G.off = off; else G.off -= 0.15
  G.jit += ((G.off - off) - G.jit) * 0.08
  const p = d.pm.get(meId); for (const q of d.P) A.want(heroName(q[12], q[14]))
  if (shopOpen) drawShop()
  if (p) {
    const old = G.me && [G.me.x, G.me.y], me = { x: p[1], y: p[2] }
    G.pend = G.pend.filter(i => i.s > p[10])
    if (p[6] === 0) for (const i of G.pend) S.moveBody(me, i.x, i.y, p[8], G.nodes)
    if (old) { const ex = old[0] - me.x, ey = old[1] - me.y; if (hyp(ex, ey) < 180) { G.err[0] += ex; G.err[1] += ey; me.px = G.me.px - ex; me.py = G.me.py - ey } else G.err = [0, 0] }
    me.px ??= me.x; me.py ??= me.y; G.me = me
  }
  for (const e of d.E || []) {
    if (e[0] === 'node') { const n = G.nodes[e[1]]; if (n) n.hp = e[2] }
    if (e[0] === 'no') { if (e[1] === meId) { toast(e[2], 1); au('nope') } } else if (LATE.has(e[0])) G.evq.push([d.T, e]); else onEvent(e)
  }
  if (d.o && !G.over) { G.over = d.o; setTimeout(() => G?.over && ending(), 1500) }
  if (now - lastHud > 90) { lastHud = now; hud() }
}
let lastHud = 0
// Đầy chỗ thì hạt vụn (máu, tia lửa, khói) nhường cho chiêu, để lúc đông quái vẫn thấy chiêu của cả nhóm
const TINY = new Set(['dot', 'spark', 'smoke', 'shard', 'rock', 'txt']); let vip = 0, evict = 0
const fx = o => {
  const L = G.fx, cap = lite ? 160 : 320, tiny = TINY.has(o.k) && !(vip && o.k === 'txt'), f = { t: 0, ...o }; if (vip) f.vip = 1
  if (L.length < (tiny && !vip ? cap * 0.75 : cap)) return L.push(f)
  if (tiny && !vip) return
  for (let i = 0; i < L.length; i++) { evict = (evict + 1) % L.length; const q = L[evict]; if (!q.vip && (TINY.has(q.k) || q.k === 'corpse' && q.life < 3 && q.t > 0.5)) return L[evict] = f }
  if (!tiny && L.length < cap * 1.4) L.push(f)
}
const major = f => (...a) => { vip++; try { f(...a) } finally { vip-- } }
// col dạng "r,g,b" là đốm sáng, dạng "#..." là mảnh vụn đặc. y tính theo mặt đất
const burst = (x, y, col, n = 6, h = 14, pow = 1) => { if (!calm) for (let i = 0; i < (lite ? n * 0.6 : n); i++) { const a = Math.random() * 6.3, v = (40 + Math.random() * 100) * pow; fx({ k: 'dot', x, y: y * A.PY - h, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7 - 60, life: 0.35 + Math.random() * 0.35, col, solid: col[0] === '#' }) } }
const text = (x, y, s, col, size) => fx({ k: 'txt', x: x + (Math.random() - 0.5) * 14, y: y * A.PY - 44, vx: 0, vy: -38, life: 0.8, s, col, size })
const bleed = (x, y, r) => { G.blood.push({ x, y, r, k: Math.random() * 4 | 0, t: 0 }); if (G.blood.length > 70) G.blood.shift() }
const L0boss = () => G.last.M.find(m => MONS[m[1]].boss)?.[1] // trùm đang có mặt
const nameOf = id => lobby?.list.find(p => p.id === id)?.name || ''
const heroOf = id => G.hero[id] ??= { w: 0, i: 0, at: 1, f: 0, hit: 0, vx: 0, vy: 0 }
const knock = (m, p) => { const d = hyp(m.x - p.x, m.y - p.y) || 1; m.kx = (m.x - p.x) / d; m.ky = (m.y - p.y) / d; m.kn = 1 }
const slash = (id, x, y, a, role, w) => { const W = arms(role, w); au(SWING[role][w || 0], x, y, id === meId ? 1 : 0.6); if (W.reach) fx({ k: W.arc < 0.6 ? 'stab' : 'arc', id, x, y, a, r: W.reach + 6, vx: 0, vy: 0, life: W.dmg > 20 ? 0.3 : 0.22, col: A.COL[role] }) }
// Vũ khí bắn rất nhanh thì giữ tay ở tư thế bắn, không vung lại từ đầu mỗi phát
const kick = (h, W) => { h.at = W.cd < 0.3 && h.at < 1 ? 0.3 : 0 }
const SKILL_COL = ['#8fc2ff', '#8dffa0', '#ff9a4a', '#ffe08a', '#c78bff', '#7fe6e0']
// Chỉ những động tác này chờ khớp với hình đang nội suy. Trúng đòn, chết, nổ hiện ngay khi tin về
const LATE = new Set(['swing', 'shot'])
// ---------- Hiệu ứng chiêu ----------
const rnd = (a, b) => a + Math.random() * (b - a), decal = o => { G.decals.push({ t: 0, rot: Math.random() * 6.3, ...o }); if (G.decals.length > 40) G.decals.shift() }
const smoky = (x, y, n, col, r, h = 10) => { for (let i = 0; i < (lite ? n / 2 : n); i++) fx({ k: 'smoke', x: x + rnd(-r, r), y: y * A.PY - h + rnd(-r, r) * 0.6, vx: rnd(-22, 22), vy: rnd(-46, -12), life: rnd(0.6, 1.3), r: rnd(16, 34), rot: rnd(0, 6), col }) }
const sparks = (x, y, h, n, v, col) => { if (!calm) for (let i = 0; i < (lite ? n / 2 : n); i++) { const a = rnd(0, 6.3), q = rnd(0.4, 1) * v; fx({ k: 'spark', x, y: y * A.PY - h, vx: Math.cos(a) * q, vy: Math.sin(a) * q * 0.7 - v * 0.35, life: rnd(0.25, 0.6), col }) } }
const wave = (x, y, r, col, life = 0.6) => fx({ k: 'ring', x, y, vx: 0, vy: 0, life, r, col })
const allies = (x, y, r) => [...G.last.pm.values()].filter(p => p[6] !== 2 && hyp(p[1] - x, p[2] - y) < r)
const cast = major((pid, id, x, y, a) => { // mỗi chiêu một bộ hiệu ứng riêng, chọn theo cách hoạt động của chiêu
  const role = id / 9 | 0, w = (id / 3 | 0) % 3, T = G.tree[pid], s = statsOf(role, T?.ranks || emptyTree(), T?.bag, w), S = arms(role, w).skills[id % 3], c = calc(role, id % 3, s, 1), op = S.op, col = c.curse || role === 3 && w === 2 || role === 5 && w === 2 ? '#b46bff' : role === 5 && !w && op !== 'nova' ? '#ff9a4a' : SKILL_COL[role], r = c.r || 100, H = heroOf(pid); H.at = 0; H.face = a; H.faceT = performance.now() + 380
  fx({ k: 'flare', x, y: y * A.PY - 30, vx: 0, vy: 0, life: 0.28, r: 58, col }); const icon = (i, q, h = 84, ix = x, iy = y, cl = col) => fx({ k: 'icon', i, x: ix, y: iy * A.PY - h, vx: 0, vy: -24, life: 1.1, r: q, col: cl })
  au(op === 'shots' ? { 3: 'frostbolt', 4: 'dagger', 8: 'musket', 10: 'star', 15: 'fireball' }[c.look] || SWING[role][w] : op === 'heal' ? c.ward ? 'ward' : 'heal' : op === 'holy' ? c.curse ? 'curse' : 'ward' : { taunt: 'taunt', rage: 'shout', slam: 'leapup', line: 'crackrun', whirl: 'spin', charge: 'dash', dash: 'dash', rain: 'rain', bomb: 'fuse', frenzy: 'cock', repair: 'forge', overcharge: 'charge2', turret: 'turret', firewall: 'burn', bolts: 'holywave', hide: 'vanish', starstorm: 'spin', blink: 'blink', bounce: 'shieldhit', hook: 'chain', leap: 'leapup', rescue: 'holywave', homing: 'homing', vault: 'dash', snare: 'trap', mark: 'mark', snipe: 'cock', trail: 'burn', oil: 'oil', ball: 'charge2', wave: 'holywave', orbit: 'soulbell', drain: 'drain', raise: 'raise', decoy: 'vanish', combo: 'scythe', reap: 'scythe', nova: 'frost', meteor: 'meteor', gust: 'wind', twister: 'twister', storm: 'charge2', roots: 'roots', hole: 'hole', ray: 'ray' }[op], x, y, 1.1)
  if (op === 'taunt') { wave(x, y, r, '#ff6a4a'); wave(x, y, r * 0.7, col, 0.4); icon('shield', 30); smoky(x, y, 6, '#6d6a66', 40); sparks(x, y, 30, 16, 260, '#9fcbff') }
  if (op === 'rage') { wave(x, y, r, '#ff3a1c'); wave(x, y, r * 0.6, '#ffb04a', 0.4); smoky(x, y, 8, '#5a1c14', 50); for (const p of allies(x, y, r)) { fx({ k: 'beam', x: p[1], y: p[2], vx: 0, vy: 0, life: 0.7, w: 60, h: 170, col: '#ff4a2a', pid: p[0] }); sparks(p[1], p[2], 30, 9, 200, '#ff7a3a') } }
  if (op === 'whirl') { wave(x, y, r, col, 0.4); smoky(x, y, 6, '#7a6a58', 50) }
  if (op === 'charge' || op === 'dash' || op === 'blink') { wave(x, y, 70, col, 0.35); smoky(x, y, 5, '#7a6a80', 18); for (let i = 0; i < 9; i++) { const b = a + 3.14 + rnd(-0.5, 0.5), v = rnd(120, 300); fx({ k: 'spark', x, y: y * A.PY - rnd(8, 44), vx: Math.cos(b) * v, vy: Math.sin(b) * v * A.PY, life: 0.4, col: '#d9e0ff' }) } }
  if (op === 'shots') {
    const ice = c.look === 3; if (c.ring) { for (let i = 0; i < 3; i++) fx({ k: 'arc', id: pid, x, y, a: a + i * 2.09, r: 82, vx: 0, vy: 0, life: 0.34, col }); wave(x, y, 90, col, 0.35); sparks(x, y, 26, 14, 300, '#e6ccff') }
    else for (let i = 0; i < 8; i++) { const b = a + rnd(-0.45, 0.45), v = rnd(120, 340); fx({ k: ice ? 'shard' : 'spark', x: x + Math.cos(b) * 20, y: (y + Math.sin(b) * 20) * A.PY - 26, vx: Math.cos(b) * v, vy: Math.sin(b) * v * A.PY, life: rnd(0.2, 0.45), col: ice ? '#a8e4ff' : c.look === 8 ? '#ffd08a' : '#c9ffb0', r: 7 }) }
    if (c.look === 8) { smoky(x + Math.cos(a) * 34, y + Math.sin(a) * 34, 7, '#8a8580', 14, 26); fx({ k: 'flare', x: x + Math.cos(a) * 36, y: (y + Math.sin(a) * 36) * A.PY - 26, vx: 0, vy: 0, life: 0.14, r: 80, col: '#ffd08a' }) }
    if (ice && !c.blast) for (let i = 1; i < 9; i++) for (let j = 0; j < c.n; j++) { const b = a + (j - (c.n - 1) / 2) * 0.2; decal({ k: 'frost', x: x + Math.cos(b) * i * 58, y: y + Math.sin(b) * i * 58, r: rnd(24, 36), life: 2.2, wait: i * 0.09 }) }
  }
  if (op === 'repair' || op === 'overcharge') { const zap = op === 'overcharge', cl = zap ? '#8fdcff' : '#ffc47a'; wave(x, y, r, cl); icon('hammer', 28, 84, x, y, cl); for (const b of G.builds) if (hyp(b.x - x, b.y - y) < r) { sparks(b.x, b.y, 26, 7, 170, cl); if (!zap) icon('hammer', 13, 66, b.x, b.y, cl); else if (b.k) fx({ k: 'zap', path: [x, y, b.x, b.y], x, y, vx: 0, vy: 0, life: 0.35 }); fx({ k: 'beam', x: b.x, y: b.y, vx: 0, vy: 0, life: 0.6, w: 44, h: 90, col: cl }) } }
  if (op === 'bomb') for (const q of G.zones) if (q.kind === c.look && q.fx === undefined) { q.fx = x; q.fy = y }
  if (op === 'turret') for (const b of G.builds.filter(b => b.k > 2 && hyp(b.x - x, b.y - y) < 260)) { smoky(b.x, b.y, 6, '#4a4038', 24); sparks(b.x, b.y, 20, 14, 220, b.k === 4 ? '#8fdcff' : '#ff9a3a'); wave(b.x, b.y, 70, b.k === 4 ? '#8fdcff' : '#ff8a3a', 0.5) }
  if (op === 'frenzy' || op === 'starstorm') { wave(x, y, 90, col, 0.4); sparks(x, y, 30, 16, 260, '#d8ffd0') }
  if (op === 'heal') { wave(x, y, r, col, 0.7); if (c.cost) { bleed(x, y, 40); burst(x, y, '#8a0f0c', 14, 26) } for (const p of allies(x, y, r)) { fx({ k: 'beam', x: p[1], y: p[2], vx: 0, vy: 0, life: 0.9, w: 74, h: 250, col, pid: p[0] }); icon(c.ward ? 'shield' : 'cross', 20, 84, p[1], p[2], c.cost ? '#d9a0ff' : '#fff0b0'); for (let i = 0; i < 9; i++) fx({ k: 'dot', up: 1, x: p[1] + rnd(-24, 24), y: p[2] * A.PY - rnd(0, 30), vx: 0, vy: rnd(-90, -40), life: rnd(0.6, 1.1), col: c.cost ? '190,110,255' : '255,225,130' }) } }
  if (op === 'holy') sparks(x, y, 34, 10, 180, col)
  if (op === 'hook') { wave(x, y, 60, '#c9d3de', 0.3); sparks(x + Math.cos(a) * 30, y + Math.sin(a) * 30, 26, 10, 240, '#e8eef6') }
  if (op === 'homing' || op === 'vault' || op === 'bounce') { sparks(x + Math.cos(a) * 24, y + Math.sin(a) * 24, 28, 12, 260, col); if (op === 'vault') smoky(x, y, 7, '#7a6a58', 24) }
  if (op === 'snipe') { fx({ k: 'aim', id: pid, x, y, a, r: c.r, w: c.wide, vx: 0, vy: 0, life: 0.5 }); icon('crit', 22, 90) }
  if (op === 'trail') { smoky(x, y, 8, '#4a3a30', 26); fx({ k: 'boom', x, y, r: 60, vx: 0, vy: 0, life: 0.4, col: '255,110,30' }) }
  if (op === 'orbit') { wave(x, y, r, col, 0.5); icon('hammer', 26) }
  if (op === 'raise') { wave(x, y, 70, col, 0.5); icon('skull', 26) }
  if (op === 'drain') { wave(x, y, 80, '#b46bff', 0.5); fx({ k: 'beam', x, y, vx: 0, vy: 0, life: 0.6, w: 70, h: 180, col: '#b46bff', pid }) }
  if (op === 'gust') { for (let i = 0; i < (lite ? 14 : 30); i++) { const b = a + rnd(-c.arc, c.arc), v = rnd(380, 760), q = rnd(10, 60); fx({ k: 'gale', x: x + Math.cos(b) * q, y: (y + Math.sin(b) * q) * A.PY - rnd(6, 46), vx: Math.cos(b) * v, vy: Math.sin(b) * v * A.PY, life: rnd(0.3, 0.55), col: i % 3 ? '#d8f4ff' : '#7fe6e0' }) } smoky(x + Math.cos(a) * 60, y + Math.sin(a) * 60, 9, '#8a9aa0', 46); G.shake = Math.max(G.shake, 0.5) }
  if (op === 'storm' || op === 'ray' || op === 'meteor') { wave(x, y, 100, col, 0.5); fx({ k: 'beam', x, y, vx: 0, vy: 0, life: 0.6, w: 70, h: 260, col, pid }); sparks(x, y, 40, 14, 260, col) }
  if (op === 'bolts') { wave(x, y, 130, col, 0.5); fx({ k: 'beam', x, y, vx: 0, vy: 0, life: 0.5, w: 60, h: 320, col }); sparks(x, y, 40, 14, 260, col) }
  if (op === 'hide') { smoky(x, y, 14, '#2c2038', 26, 26); burst(x, y, '150,80,230', 16, 26); icon('hood', 24, 80) }
  if (pid !== meId) { wave(x, y, 46, A.COL[role], 0.55); fx({ k: 'txt', x, y: y * A.PY - 104, vx: 0, vy: -16, life: 1.3, s: S.name, col: A.COL[role], size: 17 }) } // đồng đội tung chiêu thì hiện tên chiêu trên đầu
})
const blast = major((kind, x, y, r) => { // khoảnh khắc chiêu nổ
  if (kind === 'slam') {
    decal({ k: 'crack', x, y, r: r * 1.05, life: 5, col: '#6fb4ff' }); wave(x, y, r, '#a9d0ff', 0.45); wave(x, y, r * 0.7, '#fff', 0.3); smoky(x, y, 12, '#75695c', r * 0.6, 4)
    for (let i = 0; i < 12; i++) { const a = i * 0.524 + rnd(-0.2, 0.2), d = r * rnd(0.35, 0.9); fx({ k: 'rock', x: x + Math.cos(a) * d, y: (y + Math.sin(a) * d) * A.PY, vx: Math.cos(a) * 50, vy: rnd(-260, -140), life: rnd(0.55, 0.9), r: rnd(3, 7), rot: rnd(0, 6), col: i % 2 ? '#6b625a' : '#4b443f' }) }
    fx({ k: 'flash', x, y, vx: 0, vy: 0, life: 0.25, r, col: '130,180,255' }); au('slam', x, y)
  } else if (kind === 'cut') { for (let i = 0; i < 3; i++) fx({ k: 'arc', x, y, a: i * 2.09, r, vx: 0, vy: 0, life: 0.32, col: '#c78bff' }); wave(x, y, r, '#c78bff', 0.35); smoky(x, y, 7, '#2c2038', 26, 20); au('scythe', x, y); return
  } else if (kind === 'reap') { for (let i = 0; i < 4; i++) fx({ k: 'arc', x, y, a: i * 1.57, r, vx: 0, vy: 0, life: 0.45, col: i % 2 ? '#ff4a5a' : '#c78bff' }); wave(x, y, r, '#ff4a5a', 0.4); smoky(x, y, 10, '#2c1626', r * 0.6, 14); sparks(x, y, 20, 18, 340, '#ff9aa8'); au('reap', x, y, 1.2); G.shake = Math.max(G.shake, 0.6); return
  } else if (kind === 'decoy') { smoky(x, y, 14, '#2c2038', 30, 26); burst(x, y, '170,90,255', 22, 26, 1.6); wave(x, y, r, '#c78bff', 0.4); for (let i = 0; i < 8; i++) { const b = i * 0.785; fx({ k: 'spark', x, y: y * A.PY - 26, vx: Math.cos(b) * 420, vy: Math.sin(b) * 320, life: 0.4, col: '#e6ccff' }) } au('vanish', x, y); return
  } else if (kind === 'dust') { smoky(x, y, 4, '#8a8478', 12, 14); burst(x, y, '#b7a988', 8, 20); return
  } else if (kind === 'heal') { wave(x, y, r, '#ffe08a', 0.6); fx({ k: 'beam', x, y, vx: 0, vy: 0, life: 0.8, w: 110, h: 300, col: '#ffe08a' }); fx({ k: 'flash', x, y, vx: 0, vy: 0, life: 0.4, r, col: '255,215,120' }); for (const p of allies(x, y, r)) fx({ k: 'icon', i: 'cross', x: p[1], y: p[2] * A.PY - 84, vx: 0, vy: -24, life: 1, r: 20, col: '#fff0b0' }); au('heal', x, y); au('slam', x, y, 0.6); return
  } else if (kind === 'void') { G.zones = G.zones.filter(q => q.kind !== 'hole' || hyp(q.x - x, q.y - y) > 8); fx({ k: 'flash', x, y, vx: 0, vy: 0, life: 0.4, r: r * 1.2, col: '150,60,255' }); wave(x, y, r * 1.1, '#b46bff', 0.5); wave(x, y, r * 0.7, '#fff', 0.3); smoky(x, y, 14, '#1c1030', r * 0.5, 20); for (let i = 0; i < (lite ? 10 : 22); i++) { const b = rnd(0, 6.3), v = rnd(160, 460); fx({ k: 'spark', x, y: y * A.PY - 20, vx: Math.cos(b) * v, vy: Math.sin(b) * v * 0.7, life: rnd(0.3, 0.6), col: '#d0a0ff' }) } au('shatter', x, y); au('dark', x, y, 1.2); G.shake = Math.max(G.shake, 0.8); return
  } else if (kind === 'ice') { G.zones = G.zones.filter(q => q.kind !== 'snare' || hyp(q.x - x, q.y - y) > 6); wave(x, y, r, '#bfeaff', 0.4); fx({ k: 'flash', x, y, vx: 0, vy: 0, life: 0.3, r, col: '110,190,255' }); for (let i = 0; i < 5; i++) decal({ k: 'frost', x: x + Math.cos(i * 1.26) * r * 0.5, y: y + Math.sin(i * 1.26) * r * 0.5, r: r * 0.36, life: 2.4 }); for (let i = 0; i < (lite ? 7 : 16); i++) { const a = rnd(0, 6.3), v = rnd(90, 330); fx({ k: 'shard', x, y: y * A.PY - 16, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7 - 90, life: rnd(0.3, 0.6), r: rnd(6, 12), col: '#a8e4ff' }) } au('ice', x, y); return
  } else if (kind === 'zap') { wave(x, y, r, '#8fdcff', 0.4); fx({ k: 'flash', x, y, vx: 0, vy: 0, life: 0.3, r, col: '90,170,255' }); for (let i = 0; i < 7; i++) fx({ k: 'zap', path: [x, y, x + Math.cos(i * 0.9) * r, y + Math.sin(i * 0.9) * r], x, y, vx: 0, vy: 0, life: rnd(0.2, 0.45) }); sparks(x, y, 20, 16, 300, '#bfeaff'); au('zap', x, y, 1.5); return
  } else if (kind === 'gas') { wave(x, y, r, '#b8ff6a', 0.4); smoky(x, y, 10, '#4c6a24', r * 0.5, 14); burst(x, y, '150,255,80', 18, 20, 1.5); burst(x, y, '#6b0c0a', 10, 20, 1.4); fx({ k: 'flash', x, y, vx: 0, vy: 0, life: 0.3, r, col: '120,220,60' }); au('gas', x, y); G.shake = Math.max(G.shake, 0.35); return
  } else if (kind === 'pop') { wave(x, y, r, '#ffc98a', 0.3); fx({ k: 'boom', x, y, r: r * 0.8, vx: 0, vy: 0, life: 0.35, col: '255,120,40' }); sparks(x, y, 14, 7, 240, '#ffc070'); au('boom', x, y, 0.45); return
  } else {
    if (kind === 'bomb') G.zones = G.zones.filter(q => q.kind !== 'oil' || hyp(q.x - x, q.y - y) > 6)
    decal({ k: 'scorch', x, y, r: r * 0.95, life: 7 }); smoky(x, y, 12, '#2a2320', r * 0.5, 24); sparks(x, y, 14, 26, 420, '#ffb04a'); wave(x, y, r * 1.15, '#ffd9a0', 0.35)
    for (let i = 0; i < 7; i++) { const a = rnd(0, 6.3); fx({ k: 'rock', x, y: y * A.PY - 8, vx: Math.cos(a) * rnd(60, 190), vy: rnd(-300, -150), life: rnd(0.5, 0.9), r: rnd(2, 5), rot: rnd(0, 6), col: '#231a16' }) }
    fx({ k: 'boom', x, y, r, vx: 0, vy: 0, life: 0.55, col: '255,110,30' }); fx({ k: 'flare', x, y: y * A.PY - 16, vx: 0, vy: 0, life: 0.22, r: r * 1.6, col: '#ffe0a0' })
  }
  if (kind !== 'slam') au(kind === 'dust' ? 'slam' : 'fireboom', x, y); G.shake = Math.max(G.shake, 0.8)
})
const thud = (m, x, y, v, by) => { const h = by && HITS[by[12]][by[14] || 0] || 'blunt', D = MONS[m?.ty]; au(D?.fixed ? 'cagehit' : (D?.hard || m?.ty === 6) && (h === 'cut' || h === 'blunt' || h === 'stick') ? 'metal' : h, x, y, v); if (D?.boss && Math.random() < 0.08) vox(m.ty, 'hurt', x, y, 0.8) }
function impact(m) { m.hit = 1; if (G.me) knock(m, G.me); m.pre = performance.now(); burst(m.x, m.y, '#7a0f0c', 6, 26); burst(m.x, m.y, '255,210,140', 3, 28); G.shake = Math.max(G.shake, 0.25); thud(m, m.x, m.y, 1, mine()) } // phản hồi tức thì, số máu thật do máy chủ báo sau
function onEvent(e) {
  const [t, a, b, c, d] = e
  if (t === 'swing' && a !== meId) { const p = G.last.pm.get(a); if (p) { kick(heroOf(a), arms(p[12], p[14])); slash(a, p[1], p[2], p[5], p[12], p[14]) } }
  if (t === 'shot' && !(e[7] === meId && e[9])) { G.shots.push({ x: a, y: b, a: c, v: d, life: e[5], half: e[5] / 2, kind: e[6], own: e[7], pierce: e[8], home: e[10], ret: e[11], wide: e[12] }); if (!e[9]) e[6] > 11 ? au('musket', a, b, 0.45) : e[6] === 2 || e[6] === 5 ? au('flame', a, b, 1.6) : !e[7] && au('bow', a, b, 0.55) }
  if (t === 'hit') { if (e[6] === meId || d && G.fx.length < 120 || G.fx.length < 40) text(a, b, String(c), d ? '#ffcf4a' : '#f2e9d8', d ? 21 : 14); const m = G.mon[e[5]]; if (!(e[6] === meId && m && performance.now() - m.pre < 700)) { if (m) { m.hit = 0.8; const q = G.last.pm.get(e[6]); if (q) knock(m, { x: q[1], y: q[2] }) } if (G.fx.length < 200) burst(a, b, '#7a0f0c', d ? 8 : 4, 26); thud(m, a, b, 0.6, G.last.pm.get(e[6])) } if (d && e[6] === meId) au('crit', a, b) }
  if (t === 'die') { const m = G.mon[e[5]], D = MONS[c], big = !!D.boss; if (m) m.dead = 1; fx({ k: 'corpse', x: a, y: b, ty: c, f: m?.f || 0, vx: (m?.kx || 0) * 26, vy: (m?.ky || 0) * 26, life: big ? 4 : 2.2, sc: m?.sc || look(c)[1] }); bleed(a, b, big ? 95 : c === 4 ? 52 : 26 + Math.random() * 12); burst(a, b, '#6b0c0a', big ? 60 : G.fx.length > 150 ? 5 : 13, 24, 1.3); if (big || c === 4 || c === 2) burst(a, b, '255,120,40', big ? 70 : 12, 30, 1.4); if (d) text(a, b - 20, '+1 ngọc', '#7fe9ff'); if (big) { au(dieOf(c), a, b); au('fireboom', a, b, 0.7); G.shake = 1.2; smoky(a, b, 16, '#2a1a20', 60, 30) } else vox(c, 'die', a, b, 0.7) }
  if (t === 'node') { const n = G.nodes[a]; if (n && c) { n.shake = 1; text(n.x, n.y, `+${c} ${['gỗ', 'đá', 'ngọc'][n.ty]}`, ['#e0b77c', '#cfd5de', '#7fe9ff'][n.ty]); burst(n.x, n.y, ['#6b4a30', '#8a8f98', '110,220,255'][n.ty], 7, 22); au(['chop', 'mine', 'chest'][n.ty], n.x, n.y) } }
  if (t === 'atk' && G.mon[a]) { const m = G.mon[a]; m.at = 0; vox(m.ty, 'atk', m.x, m.y, 0.75) }
  if (t === 'ouch') { heroOf(a).hit = 0.6; { const q = G.last.pm.get(a); if (q) au('hurt' + q[12], q[1], q[2], a === meId ? 1 : 0.6) } if (a === meId) { G.shake = Math.max(G.shake, 0.8); $('hurt').className = ''; void $('hurt').offsetWidth; $('hurt').className = 'on' } }
  if (t === 'down') { const p = G.last.pm.get(a); if (p) { bleed(p[1], p[2], 44); au('fall' + p[12], p[1], p[2]) } toast(a === meId ? 'Bạn đã gục! Chờ đồng đội đứng cạnh để cứu' : `${nameOf(a)} đã gục! Đứng cạnh để cứu`, 1) }
  if (t === 'raise') { const p = G.last.pm.get(a); if (p) { burst(p[1], p[2], '255,225,140', 24); fx({ k: 'ring', x: p[1], y: p[2], vx: 0, vy: 0, life: 0.6, r: 70, col: '#ffe08a' }) } au('heal') }
  if (t === 'undying') { const p = G.last.pm.get(a); if (p) { text(p[1], p[2], 'Bất Khuất!', '#8fc2ff', 20); burst(p[1], p[2], '120,180,255', 26) } }
  if (t === 'lv') { const p = G.last.pm.get(a); if (p) { fx({ k: 'ring', x: p[1], y: p[2], vx: 0, vy: 0, life: 0.8, r: 80, col: '#ffd879' }); burst(p[1], p[2], '255,215,120', 18) } if (a === meId) { toast(`Lên cấp ${b}! Có điểm kỹ năng`, 1); au('level') } }
  if (t === 'built') { burst(a, b, '#8a7356', 12, 6); au('built', a, b) }
  if (t === 'crash') { burst(a, b, '#5b412c', 20, 20, 1.3); au('crash', a, b); G.shake = Math.max(G.shake, 0.6) }
  if (t === 'feed') { burst(C, C, '255,190,80', 26, 40, 1.3); au('feed', C, C) }
  if (t === 'up') { toast(`${nameOf(a)} nâng cấp ${S.UPS[b].name}`, 1); au('grow') }
  if (t === 'grow') { au('grow', a, b); fx({ k: 'beam', x: a, y: b, vx: 0, vy: 0, life: 0.8, w: 70, h: 220, col: '#ffd879' }); wave(a, b, 80, '#ffd879', 0.6); sparks(a, b, 30, 16, 260, '#ffd27a'); smoky(a, b, 6, '#7a6a58', 24); text(a, b - 60, S.TIER[c][d], '#ffd879', 18) }
  if (t === 'buy' && a === meId) au('coin')
  if (t === 'arm') { const p = G.last.pm.get(a); if (p) { wave(p[1], p[2], 70, A.COL[p[12]], 0.5); sparks(p[1], p[2], 34, 12, 220, A.COL[p[12]]); au('forge', p[1], p[2]); if (a === meId) toast(arms(p[12], b).name, 1) } }
  if (t === 'pot') { const p = G.last.pm.get(a); if (p) { fx({ k: 'beam', x: p[1], y: p[2], vx: 0, vy: 0, life: 0.7, w: 60, h: 160, col: '#ff5a4a', pid: a }); au('pot', p[1], p[2]) } }
  if (t === 'arc') { fx({ k: 'zap', path: e.slice(1), x: a, y: b, vx: 0, vy: 0, life: 0.24 }); for (let i = 3; i < e.length; i += 2) sparks(e[i], e[i + 1], 20, 3, 170, '#bfeaff'); au('zap', a, b, 0.7) }
  if (t === 'gate') { for (const [x, y] of [[b, c], [d, e[5]]]) { wave(x, y, 70, '#9a6bff', 0.5); burst(x, y, '160,110,255', 18, 26); fx({ k: 'beam', x, y, vx: 0, vy: 0, life: 0.5, w: 60, h: 190, col: '#9a6bff' }) } au('blink', d, e[5]) }
  if (t === 'use') { const n = G.nodes[a], x = e[4], y = e[5]; if (n) { n.cd = performance.now() + b * 1000
    if (n.ty === S.WELL) { wave(n.x, n.y, 320, '#ff5a5a', 0.8); au('heal', n.x, n.y); toast(`${nameOf(c)} dùng Giếng Máu, ai ở gần đều đầy máu`, 1) }
    if (n.ty === S.SHRINE) { fx({ k: 'beam', x: n.x, y: n.y, vx: 0, vy: 0, life: 1.2, w: 90, h: 330, col: '#ffe08a' }); wave(n.x, n.y, 260, '#ffe08a', 0.9); au('level', n.x, n.y); toast(S.GIFTS[x], 1) }
    if (n.ty === S.MORTAR) { n.shake = 1; smoky(n.x, n.y, 9, '#8a8580', 14, 40); fx({ k: 'flare', x: n.x, y: n.y * A.PY - 46, vx: 0, vy: 0, life: 0.2, r: 90, col: '#ffd08a' }); au('cannon', n.x, n.y) } } }
  if (t === 'skill') cast(a, b, c, d, e[5])
  if (t === 'zone' && d >= 0 && e[5] > 0) G.zones.push({ kind: a, x: b, y: c, r: d, t: e[5], max: e[5], own: e[6], fx: e[7] || undefined, fy: e[8] || undefined, vx: e[9], vy: e[10] })
  if (t === 'boom') blast(a, b, c, d)
  if (t === 'bolt') { fx({ k: 'bolt', x: a, y: b, vx: 0, vy: 0, life: 0.35, seed: Math.random() * 9 }); sparks(a, b, 6, 12, 300, '#fff0b0'); decal({ k: 'crack', x: a, y: b, r: 44, life: 3, col: '#ffe08a' }); wave(a, b, 60, '#ffe9a0', 0.35); au('thunder', a, b); G.shake = Math.max(G.shake, 0.35) }
  if (t === 'tie') { const [x1, y1, x2, y2] = e.slice(2); fx({ k: 'tie', ty: a, x: x1, y: y1, x2, y2, vx: 0, vy: 0, life: a === 1 ? 0.55 : 0.4 }); if (a === 0) sparks(x2, y2, 24, 6, 200, '#e8eef6'); if (a === 1) burst(x1, y1, '170,90,255', 7, 24); if (a === 3) { fx({ k: 'icon', i: 'crit', x: x2, y: y2 * A.PY - 80, vx: 0, vy: -10, life: 1.1, r: 26, col: '#ff6a4a' }); wave(x2, y2, 60, '#ff6a4a', 0.5) } }
  if (t === 'toss') fx({ k: 'toss', x: a, y: b, x2: c, y2: d, vx: 0, vy: 0, life: e[5] })
  if (t === 'hop') { const h = heroOf(a), p = G.last.pm.get(a); h.hop = { t: 0, d: b }; if (p) smoky(p[1], p[2], 5, '#75695c', 20, 4) }
  if (t === 'rail') { fx({ k: 'rail', id: a, x: b, y: c, a: d, r: e[5], w: e[6], vx: 0, vy: 0, life: 0.5 }); const X = b + Math.cos(d) * 44, Y = c + Math.sin(d) * 44; smoky(X, Y, 10, '#8a8580', 16, 26); fx({ k: 'flare', x: X, y: Y * A.PY - 26, vx: 0, vy: 0, life: 0.2, r: 130, col: '#ffd08a' }); for (let i = 1; i < 12; i++) sparks(b + Math.cos(d) * i * e[5] / 12, c + Math.sin(d) * i * e[5] / 12, 24, 3, 220, '#ffe0a0'); au('cannon', b, c, 1.1); G.shake = Math.max(G.shake, 1.1); heroOf(a).at = 0 }
  if (t === 'cut') { fx({ k: 'arc', id: a, x: b, y: c, a: d, r: e[5], vx: 0, vy: 0, life: 0.3, col: e[6] % 2 ? '#ff6a8a' : '#c78bff' }); const h = heroOf(a); h.at = 0; h.face = d; h.faceT = performance.now() + 260; smoky(b, c, 3, '#2c2038', 16, 6); au('scythe', b, c) }
  if (t === 'mend') { const p = G.last.pm.get(a); if (p) { fx({ k: 'beam', x: p[1], y: p[2], vx: 0, vy: 0, life: 0.6, w: 60, h: 180, col: '#ffe08a', pid: a }); au('heal', p[1], p[2], 0.6) } }
  if (t === 'wing') { const p = G.last.pm.get(a), W = WINGS[b]; if (p) { fx({ k: 'beam', x: p[1], y: p[2], vx: 0, vy: 0, life: 1.6, w: 120, h: 420, col: W.col, pid: a }); wave(p[1], p[2], 110, W.col, 0.9); sparks(p[1], p[2], 40, 26, 320, W.col) } if (a === meId) { keepWing(b); showWing(b, c) } }
  if (t === 'blood') { const p = G.last.pm.get(a); if (p) { bleed(p[1], p[2], 34); burst(p[1], p[2], '200,20,30', 20, 30, 1.4); wave(p[1], p[2], 70, '#ff2a3a', 0.5); au('hex', p[1], p[2], 1.2); if (a === meId) text(p[1], p[2], 'Huyết Chú', '#ff6a6a', 18) } }
  if (t === 'wear') { const p = G.last.pm.get(a); if (p && b) { wave(p[1], p[2], 60, WINGS[b - 1].col, 0.5); sparks(p[1], p[2], 40, 14, 220, WINGS[b - 1].col); au('dash', p[1], p[2]) } }
  if (t === 'stomp') { G.zones.push({ kind: 'boss', x: a, y: b, r: c, t: d, max: d }); setTimeout(() => G && fx({ k: 'boom', x: a, y: b, r: c, vx: 0, vy: 0, life: 0.6, col: '255,80,20' }), d * 1000); setTimeout(() => { if (!G) return; decal({ k: 'crack', x: a, y: b, r: c, life: 4, col: '#ff6a1c' }); au('slam', a, b); G.shake = 1 }, d * 1000); au('warn', a, b, 0.8) }
  if (t === 'haz') { const [, k, x, y, a2, w, r, r0, tt] = e; G.zones.push({ kind: 'haz', k, x, y, a: a2, w, r, r0, t: tt, max: tt }); au('warn', x, y, 0.8); setTimeout(() => { if (!G) return; au(k === 'beam' ? 'fireboom' : 'slam', x, y); G.shake = Math.max(G.shake, 0.7); for (let i = 0; i < (lite ? 7 : 14); i++) { const b = k === 'cone' ? a2 + rnd(-w, w) : k === 'beam' ? a2 : rnd(0, TAU), q = k === 'donut' ? rnd(r0, r) : rnd(30, r); fx({ k: 'boom', x: x + Math.cos(b) * q, y: y + Math.sin(b) * q, r: 34, vx: 0, vy: 0, life: rnd(0.35, 0.6), col: '255,80,20' }) } }, tt * 1000) }
  if (t === 'ult') { const [c0] = UCOL[a]; roarOf(G.last.mm.get(b)?.[1], c, d); G.shake = 1; wave(c, d, 260, c0, 0.9); fx({ k: 'beam', x: c, y: d, vx: 0, vy: 0, life: 1.1, w: 130, h: 420, col: c0 }) }
  if (t === 'ultend') { const x = c, y = d; if (b) { au('level', x, y); if (e[5]) { toast('Phá thế! Trùm choáng, dồn sát thương!'); wave(x, y, 240, '#ffe28a', 0.8); sparks(x, y, 50, 40, 420, '#ffe28a'); G.shake = 1 } else toast(a === 'cage' ? 'Đã cứu được đồng đội!' : 'Tránh khéo lắm!', 1) } else if (!G.over && L0alive()) toast({ share: 'Chưa gộp đủ người', spread: 'Đứng gần nhau quá!', seal: 'Phong ấn thất bại', pillar: 'Cột Hồn còn sót, trùm hồi máu', cage: 'Không kịp phá lồng' }[a], 1) }
  if (t === 'nova') { fx({ k: 'boom', x: a, y: b, r: c, vx: 0, vy: 0, life: 0.6, col: d ? '170,70,255' : '90,170,255' }); wave(a, b, c, d ? '#c07aff' : '#8fd0ff', 0.6); fx({ k: 'beam', x: a, y: b, vx: 0, vy: 0, life: 0.6, w: c, h: 380, col: d ? '#a35cff' : '#8fd0ff' }); au('thunder', a, b); G.shake = Math.max(G.shake, 0.8) }
  if (t === 'smash') { const m = G.mon[d]; if (m) m.dead = 1; const bn = c === S.CAGE; for (let i = 0; i < 16; i++) fx({ k: 'rock', x: a + rnd(-20, 20), y: b * PY - rnd(5, 60), vx: rnd(-150, 150), vy: rnd(-260, -60), r: rnd(3, 7), rot: rnd(0, 6), life: rnd(0.5, 0.9), col: bn ? '#d8c7a0' : i % 3 ? '#3a3048' : '#b45cff' }); wave(a, b, 90, bn ? '#ffd9a0' : '#c07aff', 0.5); au('shatter', a, b) }
  if (t === 'line') { G.zones.push({ kind: 'line', x: a, y: b, r: 60, a: c, l: d, w: e[5], t: e[6], max: e[6] }); roarOf(L0boss(), a, b) }
  if (t === 'jump') { const m = G.mon[a]; if (m) m.jump = { t: 0, d: b }; vox(m?.ty, 'atk', m?.x, m?.y, 1.1) }
  if (t === 'mad') { toast('Trùm nổi điên! Hạ nó mau!'); roarOf(L0boss()) }
  if (t === 'rise') { burst(a, b, '#3a2c22', 16, 4, 1.2); burst(a, b, '150,60,220', 10, 6); fx({ k: 'ring', x: a, y: b, vx: 0, vy: 0, life: 0.5, r: 40, col: '#a35cff' }); au('raise', a, b, 0.5) }
  if (t === 'quest') {
    const Q = S.QUESTS[a]
    if (b === 0) { toast(`${Q.name}! ${Q.note}`, 1); au('chest') }
    if (b === 3) toast('Rương bị nguyền! Quái trồi lên từ đất', 1)
    if (b === 2) toast(`${Q.name} đã biến mất`, 1)
    if (b === 1) { toast(a === 1 ? `Cả nhóm được ban phép: đánh mạnh và chạy nhanh hơn ${S.BLESS} giây` : a === 0 ? `Phá được lời nguyền! Nhận ngọc và gỗ` : a === 2 ? 'Đã hạ Đầu Lĩnh! Nhận ngọc, gỗ và đá' : 'Đã dẹp Bầy Săn! Nhận ngọc', 1); burst(c, d, '255,215,120', 34, 30, 1.5); fx({ k: 'ring', x: c, y: d, vx: 0, vy: 0, life: 0.8, r: 130, col: '#ffd879' }); au('level') }
  }
  if (t === 'wave') { toast(`Đợt ${a}: ${S.KIND[b]}`); au('wave') }
  if (t === 'boss') setTimeout(() => { if (!G) return; toast(e.slice(1).map(k => MONS[k].name).filter((n, i, l) => l.indexOf(n) === i).join(' và ') + ' đã tới!'); roarOf(e[1]) }, 2200)
  if (t === 'day') { toast(`Hạ trùm đợt ${a}! Nghỉ ngơi, mua đồ, xây lại`); au('day') }
}

// ---------- Điều khiển ----------
const KEY = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] }
const SK = { KeyQ: 0, KeyE: 1, KeyR: 2 }
const playing = () => G && !G.over && $('panel').hidden
addEventListener('keydown', e => {
  if (e.code === 'Escape' && G) { if (!$('panel').hidden && !G.over) closePanel(); else if (input.cast) input.cast = null; else pickBuild(-1); return }
  if (!playing() || e.target.tagName === 'INPUT') return
  if (KEY[e.code] || e.code === 'Space') { e.preventDefault(); input.keys.add(e.code) }
  if (e.repeat) return
  if (/^Digit[1234]$/.test(e.code)) pickBuild(+e.code[5] - 1)
  const sk = SK[e.code]; if (sk !== undefined) aimStart(sk, 'key')
  if (e.code === 'KeyK' || e.code === 'KeyT') openTree()
  if (e.code === 'KeyF') useNear()
  if (e.code === 'KeyB' || e.code === 'KeyU') shop(e.code === 'KeyU' ? 2 : undefined)
  if (e.code === 'KeyH') conn.send({ t: 'pot' })
  if (e.code === 'KeyX') input.rot ^= 1
  if (e.code === 'Equal' || e.code === 'NumpadAdd') setCam(1.1)
  if (e.code === 'Minus' || e.code === 'NumpadSubtract') setCam(1 / 1.1)
})
addEventListener('keyup', e => { input.keys.delete(e.code); if (input.cast?.by === 'key' && SK[e.code] === input.cast.k) aimEnd() })
view.addEventListener('wheel', e => { if (playing()) setCam(e.deltaY < 0 ? 1.07 : 1 / 1.07) }, { passive: true })
addEventListener('blur', () => { input.keys.clear(); input.paint = null; input.down = input.hit = false; input.stick = input.cast = input.drag = input.face = null; $('stick').style.display = 'none' })
addEventListener('contextmenu', e => { if (G) { e.preventDefault(); if (input.cast) input.cast = null; else pickBuild(-1) } })
view.addEventListener('pointermove', e => { if (e.pointerType !== 'touch') input.mouse = [e.clientX, e.clientY] })
view.addEventListener('pointerdown', e => {
  const tch = e.pointerType === 'touch'; if (tch !== touch) { touch = tch; document.body.classList.toggle('touch', touch); hud() }
  document.activeElement?.blur?.()
  if (!playing()) return
  if (!tch) { input.mouse = [e.clientX, e.clientY]; if (e.button) return; if (input.build >= 0) { input.paint = ''; place() } else { input.down = true; input.tap = performance.now() + 350 } return }
  if (input.build >= 0 && e.clientX > W * 0.42) { input.drag = { k: input.build, id: e.pointerId, x: e.clientX, y: e.clientY, on: true, lift: 0 }; return } // đang chọn công trình thì chạm đất chỗ nào đặt chỗ đó
  if (input.stick || e.clientX > W * 0.6) return
  input.stick = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }
  Object.assign($('stick').style, { display: 'block', left: e.clientX + 'px', top: e.clientY + 'px' }); $('stick').firstElementChild.style.transform = ''
})
addEventListener('pointermove', e => {
  const s = input.stick; if (!s || s.id !== e.pointerId) return
  let dx = e.clientX - s.x, dy = e.clientY - s.y; const l = hyp(dx, dy); if (l > 46) { dx *= 46 / l; dy *= 46 / l }
  s.dx = l < 8 ? 0 : dx / 46; s.dy = l < 8 ? 0 : dy / 46; $('stick').firstElementChild.style.transform = `translate(${dx}px,${dy}px)`
})
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { if (e.pointerType !== 'touch') { input.down = false; input.paint = null } if (input.stick?.id === e.pointerId) { input.stick = null; $('stick').style.display = 'none' } })
// Nút Đánh: bấm thì tự ngắm, kéo ra khỏi nút thì đánh theo hướng kéo
$('hit').addEventListener('pointerdown', e => { e.preventDefault(); if (!playing()) return; if (input.build >= 0) { input.paint = ''; place() } else input.hit = true; input.tap = performance.now() + 350; try { $('hit').setPointerCapture(e.pointerId) } catch {} })
$('hit').addEventListener('pointermove', e => { if (!input.hit) return; const [dx, dy] = off($('hit'), e); input.face = hyp(dx, dy) > 34 ? Math.atan2(dy / A.PY, dx) : null })
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) $('hit').addEventListener(t, () => { input.hit = false; input.paint = input.face = null })
const off = (b, e) => { const r = rectOf(b); return [e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2] }
// Chiêu: bấm rồi kéo để chọn hướng, thả ra là tung. Bấm nhanh trên điện thoại thì tự ngắm quái gần nhất
document.querySelectorAll('[data-s]').forEach((b, i) => {
  b.addEventListener('pointerdown', e => { e.preventDefault(); if (e.pointerType !== 'touch') return skill(i); try { b.setPointerCapture(e.pointerId) } catch {} aimStart(i, 'pad') })
  b.addEventListener('pointermove', e => { const c = input.cast; if (c?.by !== 'pad' || c.k !== i) return; const [dx, dy] = off(b, e), l = hyp(dx, dy); if (l > 22) c.pull = true; c.cancel = c.pull && l < 22; if (c.pull && !c.cancel) { c.a = Math.atan2(dy / A.PY, dx); c.d = clamp((l - 22) / 78, 0.12, 1) } })
  b.addEventListener('pointerup', () => { if (input.cast?.by === 'pad' && input.cast.k === i) aimEnd() })
  for (const t of ['pointercancel', 'lostpointercapture']) b.addEventListener(t, () => { if (input.cast?.by === 'pad' && input.cast.k === i) input.cast = null })
  b.addEventListener('click', e => { if (!e.detail) skill(i) })
  b.addEventListener('pointerenter', e => { if (G && e.pointerType !== 'touch') G.showAim = i }); b.addEventListener('pointerleave', () => { if (G) G.showAim = -1 })
})
// Huyết Chú: chiêu R chưa hồi vẫn tung được nếu đủ máu để trả
const bleedable = (p, k) => k === 2 && G.stats?.blood && p[3] > p[4] * G.stats.blood + 1 && performance.now() >= (G.bloodT || 0)
const ready = k => { const p = mine(); return playing() && p && !p[6] && (!k || G.stats?.[k === 1 ? 'e' : 'r']) && (!(p[7][k] > 0) || bleedable(p, k)) && performance.now() >= G.castAt[k] }
let holdCast = store.get('localStorage', 'hold') !== '0' // máy tính: giữ phím để ngắm rồi thả, hay bấm là tung ngay
const figure = k => { const p = mine(), st = G.stats || statsOf(p[12], emptyTree(), [], p[14]); return shape(p[12], p[14], k, calc(p[12], k, st, 1)) }
function aimStart(k, by) {
  if (!ready(k) || by === 'key' && !holdCast || figure(k).k === 'self' && by === 'key') return skill(k) // chiêu quanh mình không cần ngắm, tung luôn
  input.cast = { k, by, a: 0, d: 0, pull: false, cancel: false }
}
function aimEnd() { const c = input.cast; input.cast = null; if (!c || c.cancel) return; if (c.by === 'pad' && c.pull) { const f = figure(c.k); skill(c.k, c.a, c.d * (f.max || 0)) } else skill(c.k) }

const mine = () => G?.last?.pm.get(meId)
let cam = clamp(+store.get('localStorage', 'cam') || 0.86, 0.55, 1.35) // người chơi tự chỉnh nhìn cao hay thấp
const setCam = k => { cam = clamp(cam * k, 0.55, 1.35); store.set('localStorage', 'cam', cam.toFixed(3)) }
const zoom = () => clamp(Math.sqrt(W * H) / (touch ? 560 : 780), 0.7, 2) * cam
// Vị trí con trỏ so với nhân vật, đổi về tọa độ mặt đất
const mouseW = () => { const z = zoom(); return [(input.mouse[0] - W / 2) / z, (input.mouse[1] - H / 2 - 14 * z) / z / A.PY] }
const towers = () => G.builds.filter(b => b.k === 1).length
function aimNow(auto) {
  const m = G.me, p = mine()
  if (input.face !== null) return input.face
  if (!auto && !touch) return Math.atan2(...mouseW().reverse())
  const R = arms(p[12], p[14]); let best = null, bd = R.range ? R.range * (1 + (G.stats?.rng || 0)) : R.reach + 40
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
function skill(k, ga, gd) { // ga, gd: hướng và khoảng cách người chơi tự kéo
  const p = mine(); if (!playing() || !p || p[6]) return
  if (k && !G.stats?.[k === 1 ? 'e' : 'r']) return toast('Chưa học chiêu này. Mở cây kỹ năng để học', 1)
  if (p[7][k] > 0 && !bleedable(p, k) || performance.now() < G.castAt[k]) return
  if (k === 2) G.bloodT = performance.now() + 3100
  G.castAt[k] = performance.now() + 600; heroOf(meId).at = 0
  fx({ k: 'flare', x: G.me.x, y: G.me.y * PY - 30, vx: 0, vy: 0, life: 0.25, r: 46, col: SKILL_COL[p[12]] }) // phản hồi ngay khi bấm
  const K = arms(p[12], p[14]).skills[k]; let [a, d] = ga !== undefined ? [ga, gd] : target(K.aim); if (ga === undefined && touch && (K.op === 'holy' && !K.v.curse || K.op === 'rescue')) { const f = K.op === 'rescue' && hurtMate(K.aim); [a, d] = f || [a, 0] }
  const H = heroOf(meId); H.face = a; H.faceT = performance.now() + 380
  conn.send({ t: 'skill', k, a: +a.toFixed(3), d: Math.round(d) })
}
function hurtMate(max) { let best = null, low = 0.75; for (const q of G.last.P) { if (q[0] === meId || q[6] === 2) continue; const d = hyp(q[1] - G.me.x, q[2] - G.me.y), h = q[6] ? -1 : q[3] / q[4]; if (d < max && h < low) { low = h; best = [Math.atan2(q[2] - G.me.y, q[1] - G.me.x), d] } } return best }
function pickBuild(k) { // bấm Tường lần nữa thì xoay ngang dọc, lần thứ ba mới tắt
  if (k === 0 && input.build === 0 && !input.rot) input.rot = 1; else { input.build = input.build === k ? -1 : k; input.rot = 0 } input.down = false; input.paint = null; hud()
}
// Tường tự nối theo ô bên cạnh. Đứng riêng thì theo hướng đang chọn
function wallDir(x, y, o) { const w = G.walls, c = S.CELL, h = w?.has(x - c + ',' + y) || w?.has(x + c + ',' + y), v = w?.has(x + ',' + (y - c)) || w?.has(x + ',' + (y + c)); return h && v ? 'p' : h ? 'h' : v ? 'v' : o ? 'v' : 'h' }
const byFire = () => hyp(G.me.x - C, G.me.y - C) < S.FIRE_REACH
function useNear() { if (!playing()) return; if (G.near) return conn.send({ t: 'use' }); if (!byFire()) return toast('Lại gần đống lửa hoặc một đồ vật trước', 1); if (G.last.f >= S.FIRE_MAX) return toast('Lửa đang cháy hết cỡ', 1); conn.send({ t: 'feed' }) }
function ghost() {
  const m = G.me, snapc = v => Math.floor(v / S.CELL) * S.CELL + S.CELL / 2, D = input.drag
  if (D) { const z = zoom(); let x = (D.x - W / 2) / z, y = (D.y - D.lift - H / 2 - 14 * z) / z / A.PY; const l = hyp(x, y), k = l > S.BUILD_REACH - 22 && l < S.BUILD_REACH + 160 ? (S.BUILD_REACH - 22) / l : 1; return [snapc(m.x + x * k), snapc(m.y + y * k)] } // kéo quá tầm một chút thì tự kéo về trong tầm
  if (touch) return [snapc(m.x + Math.cos(input.aim) * 58), snapc(m.y + Math.sin(input.aim) * 58)]
  const [x, y] = mouseW(); return [snapc(m.x + x), snapc(m.y + y)]
}
const afford = c => c && c.every((v, i) => G.last.r[i] >= v), canPay = k => afford(S.buildCost(k, mine()[12], towers(), G.stats?.bcost))
function growAt() { // công trình sẽ được nâng cấp: dưới con trỏ, còn điện thoại thì cái gần nhất
  const m = G.me, [x, y] = ghost(); if (!touch || input.drag) return G.builds.find(b => b.k < 2 && b.x === x && b.y === y)
  let best = null, bd = 120; for (const b of G.builds) if (b.k < 2 && b.lv < BUILDS[b.k].max) { const d = hyp(b.x - x, b.y - y) + (b.k ? 0 : 30) + b.lv * 12; if (hyp(b.x - m.x, b.y - m.y) < S.BUILD_REACH && d < bd) { bd = d; best = b } } return best
}
function place(quiet) {
  if (input.build === 3) { const b = growAt(); if (!b) return quiet || toast(touch ? 'Đứng cạnh trụ hoặc tường để nâng cấp' : 'Chỉ chuột vào trụ hoặc tường để nâng cấp', 1); input.paint = b.x + ',' + b.y; return conn.send({ t: 'grow', x: b.x, y: b.y }) }
  const [x, y] = ghost(); input.paint = x + ',' + y; conn.send({ t: 'build', k: input.build, x, y, o: input.rot })
}
// Kéo một nút xây từ thanh dưới ra bản đồ, thả ở đâu xây ở đó. Thả lại lên thanh thì hủy
const overBar = e => document.elementFromPoint(e.rawX ?? e.clientX, e.rawY ?? e.clientY)?.closest?.('#bar')
let dragged = 0
$('bar').addEventListener('pointerdown', e => { const b = e.target.closest('[data-b],#growBtn'); if (!b || !playing() || e.button) return; input.drag = { k: b.dataset.b ? +b.dataset.b : 3, id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, on: false, bar: 1, lift: e.pointerType === 'touch' ? 46 : 0 } })
addEventListener('pointermove', e => { const D = input.drag; if (!D || D.id !== e.pointerId) return; D.x = e.clientX; D.y = e.clientY; if (!D.on && hyp(D.x - D.x0, D.y - D.y0) > 14) { D.on = true; if (input.build !== D.k) { input.build = D.k; input.rot = 0 } input.down = false; hud() } if (D.on && D.bar) { D.out = !overBar(e); $('bar').classList.toggle('drop', !D.out) } })
addEventListener('pointerup', e => { const D = input.drag; if (!D || D.id !== e.pointerId) return; if (D.on) { if (D.bar) dragged = performance.now(); if (playing() && (!D.bar || D.out)) { D.x = e.clientX; D.y = e.clientY; place() } if (D.bar) input.build = -1; input.paint = null } input.drag = null; $('bar').classList.remove('drop'); if (G) hud() })
addEventListener('pointercancel', e => { if (input.drag?.id === e.pointerId) { if (input.drag.bar && input.drag.on) input.build = -1; input.drag = null; $('bar').classList.remove('drop') } })
function paint() { // giữ chuột hoặc giữ nút Đặt rồi kéo để xây liền một dãy
  if (input.paint === null || input.build < 0 || input.build === 1) return
  if (input.build === 3) { const b = growAt(); if (b && input.paint !== b.x + ',' + b.y && !touch) place(1); return }
  const [x, y] = ghost(); if (input.paint !== x + ',' + y && S.canBuild(G, x, y) && hyp(x - G.me.x, y - G.me.y) <= S.BUILD_REACH && canPay(input.build)) place()
}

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
  G.cd -= STEP; paint()
  if (atk && G.cd <= 0 && p[6] === 0 && !(p[11] & 128)) {
    const R = arms(p[12], p[14]), st = G.stats || {}, fr = p[11] & 32; G.cd = R.cd / (1 + (st.aspd || 0)) / (fr ? 2 : 1); input.tap = 0; kick(heroOf(meId), R); slash(meId, G.me.x, G.me.y, input.aim, p[12], p[14])
    if (R.shot) { for (const o of st.multi ? [-0.13, 0, 0.13] : [0]) G.shots.push({ x: G.me.x, y: G.me.y, a: input.aim + o + (R.spread ? (Math.random() - 0.5) * 2 * R.spread : 0), v: R.shot, life: R.range * (1 + (st.rng || 0)) / R.shot, kind: R.look || 0, pierce: (st.pierce || 0) + (R.pierce || 0), mine: 1, home: R.home, wide: R.wide }); if (R.look === 8) { const X = G.me.x + Math.cos(input.aim) * 40, Y = G.me.y + Math.sin(input.aim) * 40; fx({ k: 'flare', x: X, y: Y * PY - 26, vx: 0, vy: 0, life: 0.12, r: 70, col: '#ffd08a' }); smoky(X, Y, 4, '#8a8580', 8, 26); G.shake = Math.max(G.shake, 0.5) } }
    else if (R.chain) { let q = null, bd = R.range; for (const id in G.mon) { const m = G.mon[id], d = hyp(m.x - G.me.x, m.y - G.me.y) - MONS[m.ty].r; if (!m.dead && performance.now() - m.seen < 200 && d < bd && (d < 30 || S.angDiff(Math.atan2(m.y - G.me.y, m.x - G.me.x), input.aim) < 0.8)) { bd = d; q = m } } if (q) { impact(q); fx({ k: 'zap', path: [G.me.x, G.me.y, q.x, q.y], x: 0, y: 0, vx: 0, vy: 0, life: 0.2 }) } }
    else {
      for (const id in G.mon) { const m = G.mon[id]; if (m.dead || performance.now() - m.seen > 200) continue; const d = hyp(m.x - G.me.x, m.y - G.me.y) - MONS[m.ty].r; if (d < R.reach && (d < 14 || S.angDiff(Math.atan2(m.y - G.me.y, m.x - G.me.x), input.aim) < R.arc)) impact(m) } }
  }
}

// ---------- Vẽ ----------
const PY = A.PY, label = A.label, TAU = Math.PI * 2
const UCOL = { share: ['#6fc4ff'], spread: ['#c07aff'], seal: ['#ffd879'], pillar: ['#c07aff'], cage: ['#ff7a5a'] }, L0alive = () => G.last?.M.some(m => MONS[m[1]].boss)
// Vẽ vùng của tuyệt kỹ: vòng chia lửa, vòng lây, vòng phong ấn, dây nối cột với trùm
function drawUlt(U, t, at, tops, lamp) {
  const [k, left, bid, pid, spots, prog] = U, T = S.TEAM[k], c = UCOL[k][0], u = 1 - left / T.t, b = G.mon[bid], blink = left < 1.5 ? 0.6 + 0.4 * Math.sin(t * 22) : 1
  if (k === 'share') { const p = at(pid); if (!p) return; const [x, y] = p; A.disc('90,170,255', x, y * PY, T.r, T.r * PY, 0.16); A.sigil(x, y, T.r, t * 1.6, c, 0.85 * blink); A.ring(x, y, T.r * (1 - u), '#e6f6ff', 0.95); lamp(x, y, 200, '110,190,255', 0.9); for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + t * 0.6, r0 = T.r + 34 - (t * 40 % 26); A.shard(x + Math.cos(a) * r0, (y + Math.sin(a) * r0) * PY, 15, 7, Math.atan2(-Math.sin(a) * PY, -Math.cos(a)), c, 0.95) } tops.push(() => label('Vào đây!', x, y * PY - 96, 17, '#bfe6ff')) }
  if (k === 'spread') for (const p of G.last.P) if (!p[6]) { const [x, y] = at(p[0]) || [p[1], p[2]], near = G.last.P.some(q => q !== p && !q[6] && hyp(q[1] - p[1], q[2] - p[2]) < T.r), cc = near ? '#ff5a4a' : c; A.disc(near ? '255,60,40' : '170,80,255', x, y * PY, T.r, T.r * PY, near ? 0.2 : 0.12); A.sigil(x, y, T.r, -t * 1.4, cc, 0.7 * blink); A.ring(x, y, T.r * (1 - u), '#f0d8ff', 0.8) }
  if (k === 'seal') for (const [x, y, on] of spots) { const cc = on ? '#8dff9a' : c; A.disc(on ? '110,255,140' : '255,210,110', x, y * PY, T.r, T.r * PY, on ? 0.2 : 0.1); A.sigil(x, y, T.r, t, cc, 0.9 * blink); if (on) A.ring(x, y, T.r * Math.max(0.05, prog), '#eaffea', 1); A.beam(x, y, 60, 190, cc, on ? 0.5 : 0.22 + Math.sin(t * 4) * 0.08); lamp(x, y, 150, on ? '130,255,150' : '255,214,130', 0.8); tops.push(() => label(on ? 'Giữ nguyên' : 'Đứng vào đây', x, y * PY - 40, 15, cc)) }
  if (k === 'pillar' && b) for (const q of G.last.M) if (q[1] === S.PILLAR) { let px = q[2], py = q[3] * PY - 60; for (let i = 1; i <= 8; i++) { const v = i / 8, X = lerp(q[2], b.x, v), Y = lerp(q[3] * PY - 60, b.y * PY - 50, v) + Math.sin(v * 9 - t * 8) * 7 * Math.sin(v * Math.PI); A.soft(px, py, X, Y, 12, '170,80,255', 0.5); A.streak(px, py, X, Y, 2, '240,210,255', 0.8, 1); px = X; py = Y } lamp(q[2], q[3], 150, '170,90,255', 0.9) }
}
const WGLOW = ['255,120,30', '220,40,30', '200,130,100', '180,100,255', '255,225,150', '200,80,255', '90,255,200', '255,96,30', '80,170,255', '120,230,255', '255,170,50', '225,190,255']
const wingPos = k => `${k % 6 * 20}% ${k < 6 ? 0 : 100}%`
// Hiệu ứng cánh. Bậc 1: hạt riêng của từng bộ. Bậc 2: thêm quầng sáng sau lưng và lớp bóng nhịp nhàng. Bậc 3: thêm vòng ấn dưới chân và hiệu ứng đặc trưng
// (bx, by) là gốc cánh, tp là hai đầu cánh, đều theo tọa độ màn hình
function wingBack(k, lv, x, y, h, w) { // vẽ trước khi vẽ cánh
  const c = WGLOW[k], q = 0.5 + 0.5 * Math.sin(w.t * 2.4 + h.id0)
  if (lv > 1) A.puff(c, w.bx, w.by, 62 + q * 8, 52 + q * 6, (lv > 2 ? 0.26 : 0.17) + q * 0.05)
  if (lv > 2) A.sigil(x, y, 44 + q * 2, w.t * 1.4, WINGS[k].col, 0.3 + q * 0.12)
  if (k === 11) { A.flare(w.bx, w.by - 10, 44 + q * 8, w.t * 0.5, '#ffe9b0', 0.4); if (lv > 1) A.flare(w.bx, w.by - 10, 64, -w.t * 0.35, '#c58aff', 0.3) }
}
function wingFront(k, lv, h, w, dt, far) {
  const c = WGLOW[k], [bx, by] = [w.bx, w.by], rate = (lv > 2 ? 11 : lv > 1 ? 7 : 4) * (lite ? 0.4 : 1) * (far ? 1.4 : 1), T = w.tp[Math.random() < 0.5 ? 0 : 1], u = Math.random() ** 0.6, px = lerp(bx, T[0], u) + rnd(-5, 5), py = lerp(by, T[1], u) + rnd(-6, 12), go = Math.random() < dt * rate
  if (k === 3 && lv > 1) for (let i = 0; i < lv + 1; i++) { const b = w.t * 1.7 + i * TAU / (lv + 1), X = bx + Math.cos(b) * 46, Y = by + Math.sin(b) * 17; A.shard(X, Y, 8, 3.4, 1.57, '#d9b0ff', 0.55 + Math.sin(b) * 0.35) }
  if (k === 8 && lv > 1) for (let i = 0; i < lv; i++) for (let j = 0; j < 6; j++) { const b = w.t * 2.6 + i * TAU / lv - j * 0.13; A.puff('110,190,255', bx + Math.cos(b) * 50, by - 4 + Math.sin(b * 1.0) * 20 + Math.sin(b * 2) * 7, 8 - j, 8 - j, 0.6 - j * 0.09) }
  if ((k === 9 || k === 5 && lv > 2) && !calm && (h.arcT = (h.arcT || 0) - dt) < 0.09) { if (h.arcT < 0) { h.arcT = rnd(0.25, 0.9) / lv + 0.09; h.arcS = rnd(0, 99) } // tia điện chạy dọc cánh
    for (const [i, e] of w.tp.entries()) { let X = bx, Y = by; for (let j = 1; j <= 5; j++) { const v = j / 5, nx = lerp(bx, e[0], v) + (j < 5 ? Math.sin(h.arcS * 7 + j * 9.1 + i) * 8 : 0), ny = lerp(by, e[1], v) + (j < 5 ? Math.cos(h.arcS * 5 + j * 7.3 + i) * 9 : 0); A.soft(X, Y, nx, ny, 9, c, 0.4); A.streak(X, Y, nx, ny, 1.8, '255,255,255', 0.95, 1); X = nx; Y = ny } } }
  if (calm || !go) return
  const dot = o => fx({ k: 'dot', x: px, y: py, vx: rnd(-10, 10), vy: rnd(-26, 6), life: rnd(0.5, 1), col: c, ...o })
  if (k === 0 || k === 7) { dot({ up: 1, vy: rnd(-60, -24), col: Math.random() < 0.4 ? '255,210,110' : c }); if (lv > 1) fx({ k: 'lick', x: px, y: py, vx: 0, vy: rnd(-46, -26), life: rnd(0.3, 0.5), r: rnd(9, 15), col: c }) }
  else if (k === 1) dot({ vy: rnd(0, 30), solid: 1, col: '170,14,18', life: 0.7 })
  else if (k === 2) { fx({ k: 'smoke', x: px, y: py, r: 9, rot: rnd(0, 6), vx: rnd(-8, 8), vy: -14, life: 0.8, col: '#3a2430' }); if (lv > 1) dot({ up: 1, col: '255,60,50', vy: -12 }) }
  else if (k === 3) dot({ up: 1, vy: rnd(-24, 4) })
  else if (k === 4 || k === 11) { fx({ k: 'plume', x: px, y: py, vx: rnd(-8, 8), vy: rnd(16, 26), life: rnd(1, 1.6), seed: rnd(0, 6), r: rnd(6, 9), col: k === 11 && Math.random() < 0.5 ? '#c9a2ff' : '#fff6df' }); dot({ up: 1, vy: rnd(-20, -4) }) }
  else if (k === 5) { fx({ k: 'lick', x: px, y: py, vx: 0, vy: rnd(-40, -20), life: 0.5, r: rnd(9, 14), col: c }); dot({ up: 1, vy: -30 }) }
  else if (k === 6) { Math.random() < 0.3 ? fx({ k: 'moth', x: px, y: py, vx: rnd(-22, 22), vy: rnd(-26, -10), life: rnd(1.1, 1.8), seed: rnd(0, 6), r: rnd(5, 7.5), col: Math.random() < 0.5 ? '#9dffd8' : '#6fd0ff' }) : dot({ up: 1, vy: rnd(-14, 14), col: Math.random() < 0.4 ? '230,255,170' : c }) }
  else if (k === 8) dot({ up: 1, vy: rnd(-44, -16), vx: 0, col: Math.random() < 0.4 ? '225,245,255' : c })
  else if (k === 9) fx({ k: 'spark', x: px, y: py, vx: rnd(-90, 90), vy: rnd(-90, 20), life: 0.3, col: c })
  else if (k === 10) { Math.random() < 0.4 ? fx({ k: 'plume', x: px, y: py, vx: rnd(-8, 8), vy: rnd(14, 24), life: rnd(1, 1.5), seed: rnd(0, 6), r: rnd(6, 9), col: '#ff9a2e', hot: 1 }) : fx({ k: 'lick', x: px, y: py, vx: 0, vy: rnd(-50, -28), life: rnd(0.35, 0.55), r: rnd(10, 17), col: c }); dot({ up: 1, vy: rnd(-70, -30), col: '255,225,130' }) }
  if (far && lv > 1) for (const e of w.tp) fx({ k: 'dot', up: 1, x: e[0], y: e[1], vx: 0, vy: 0, life: 0.55, col: c }) // vệt sáng ở đầu cánh khi chạy
}
const ZCOL = { spear: '#8fc2ff', meteor: '#ff7a2e', snare: '#9adcff', oil: '#6a5a40', ball: '#8fdcff', twister: '#bfeaf0', storm: '#8fdcff', roots: '#a35cff', hole: '#a35cff', reap: '#ff4a5a', curse: '#a35cff', ice: '#9adcff', zap: '#8fdcff', shell: '#ff7a2e', burn: '#ff7a2e', rain: '#8dffa0', holy: '#ffd879', bomb: '#ff7a2e', slam: '#8fc2ff' }
const TINT = ['90,170,255', '107,224,122', '255,138,58', '255,216,121', '185,107,255', '80,220,215']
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
  if (s.kind === 8) { A.streak(s.x - vx * 80, y - vy * 80, s.x, y, 5, '255,200,120', 0.35, 1); A.streak(s.x - vx * 16, y - vy * 16, s.x, y, 3.6, '#fff0c8', 1, 1); return } // đạn súng
  if (s.kind === 9) { const g = clamp(s.life * 2.2, 0, 1), r = 26 - g * 17; A.puff(g > 0.5 ? '255,190,80' : '255,90,24', s.x, y, r, r, 0.5 + g * 0.3); A.puff('255,235,170', s.x, y, r * 0.4, r * 0.4, g); return } // lưỡi lửa
  if (s.kind === 10) { const r = s.life * 17; A.puff('170,90,255', s.x, y, 44, 34, 0.5); for (let i = 0; i < 4; i++) A.shard(s.x + Math.cos(r + i * 1.571) * 13, y + Math.sin(r + i * 1.571) * 10, 24, 9, r + i * 1.571 + 0.5, i % 2 ? '#e6dcf5' : '#b9a2d8', 1, 0); return } // phi tiêu khổng lồ
  if (s.kind === 14 || s.kind === 15) { const r = s.kind === 15 ? 30 : 13; A.soft(s.x - vx * r * 3.6, y - vy * r * 3.6, s.x, y, r * 1.3, '255,90,20', 0.8); for (let i = 0; i < 6; i++) A.puff(i < 2 ? '255,220,130' : '255,100,26', s.x - vx * i * r * 0.6 + Math.sin(i * 2 + s.life * 30) * r * 0.2, y - vy * i * r * 0.6 + Math.cos(i * 3 + s.life * 24) * r * 0.2, r * (1.7 - i * 0.2), undefined, 0.9 - i * 0.13); A.puff('255,250,225', s.x, y, r * 0.7); return } // cầu lửa
  if (s.kind === 16) { const g = Math.atan2(vy, vx); A.crescent(s.x, s.y, 24, s.a, 0.2, '#8fe8ff'); A.streak(s.x - vx * 40, y - vy * 40, s.x, y, 5, '150,220,255', 0.4, 1); for (let i = 0; i < 2; i++) { const e = Math.floor(s.life * 30 + i * 4) * 2.4; A.streak(s.x, y, s.x + Math.cos(g + e) * 16, y + Math.sin(g + e) * 12, 2, '#eaf8ff', 0.9, 1) } return } // phong đao
  if (s.kind === 17) { for (let i = 0; i < 6; i++) A.puff(i % 2 ? '170,70,255' : '70,20,170', s.x - vx * i * 11 + Math.sin(i + s.life * 14) * i * 1.6, y - vy * i * 11 + Math.cos(i * 1.7 + s.life * 14) * i * 1.6, 22 - i * 3, undefined, 0.9 - i * 0.13); A.disc('#07020c', s.x, y, 8, 8, 1); A.ring(s.x, y / PY, 13, '#d9a8ff', 0.9); return } // cầu hư không
  if (s.kind === 18) { const g = s.a, w = s.wide; for (let i = -4; i <= 4; i++) { const e = i / 4 * w, b = -Math.abs(i) * 5, X = s.x - Math.sin(g) * e + Math.cos(g) * b, Y = s.y + Math.cos(g) * e + Math.sin(g) * b; A.beam(X, Y, 34, 74 - Math.abs(i) * 6, '#ffe08a', 0.8); A.puff('255,214,120', X, Y * PY, 24, 14, 0.6) } A.puff('255,220,140', s.x, y, w * 1.6, w, 0.4); return } // sóng thánh
  if (s.kind > 11) { A.streak(s.x - vx * 40, y - vy * 40, s.x, y, 9, s.kind === 13 ? '180,70,255' : '255,120,40', 0.4, 1); A.disc('#17120f', s.x, y, 6, 6, 1); A.disc('#6a5a50', s.x - 2, y - 2, 2, 2, 1); return } // đạn pháo của trụ
  if (s.kind === 7) { for (let i = 0; i < 5; i++) A.puff(i % 2 ? '120,50,230' : '80,20,150', s.x - vx * i * 9, y - vy * i * 9 + Math.sin(i * 2 + s.life * 26) * i, 15 - i * 2, undefined, 0.9 - i * 0.16); A.disc('#120618', s.x, y, 5, 5, 1); A.puff('190,255,120', s.x, y, 5); return } // đầu lâu tối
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
// Vẽ hình ngắm của chiêu đang giữ: vòng tròn chỗ thả, đường thẳng hoặc hình quạt
function aimDraw(x, y, t) {
  const c = input.cast, k = c ? c.k : !touch ? G.showAim : -1; if (k < 0) return
  const f = figure(k), [a, d] = c?.pull ? [c.a, c.d * (f.max || 0)] : target(f.max), col = c?.cancel ? '#ff5a3a' : '#ffe9b0', al = c?.cancel ? 0.35 : 0.85, ray = (b, r, w, o) => A.streak(x + Math.cos(b) * 24, (y + Math.sin(b) * 24) * PY, x + Math.cos(b) * r, (y + Math.sin(b) * r) * PY, w, col, o, 1)
  if (f.k === 'self') { A.ring(x, y, f.r, col, al); return A.disc(col, x, y * PY, f.r, f.r * PY, 0.07) }
  if (f.k === 'spot') { const X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d; A.ring(x, y, f.max, col, al * 0.35); ray(a, Math.max(24, d - f.r * 0.7), 2.5, al * 0.5); if (f.wall) return A.streak(X - Math.sin(a) * f.wall, (Y + Math.cos(a) * f.wall) * PY, X + Math.sin(a) * f.wall, (Y - Math.cos(a) * f.wall) * PY, 30, col, al * 0.5, 1); A.disc(col, X, Y * PY, f.r, f.r * PY, 0.1); A.ring(X, Y, f.r, col, al); return A.flare(X, Y * PY, 13, t, col, al) }
  if (f.k === 'cone') { for (let i = 0; i <= 14; i++) { const q = i / 14 * 2 - 1; ray(a + q * f.arc, f.r, i % 14 ? 7 : 3.5, i % 14 ? al * 0.12 : al) } let px, py; for (let i = 0; i <= 14; i++) { const b = a + (i / 7 - 1) * f.arc, X = x + Math.cos(b) * f.r, Y = (y + Math.sin(b) * f.r) * PY; if (i) A.streak(px, py, X, Y, 3.5, col, al, 1); px = X; py = Y } return }
  const n = -Math.sin(a) * f.w, m = Math.cos(a) * f.w, X = x + Math.cos(a) * f.r, Y = y + Math.sin(a) * f.r; for (const e of [1, -1]) A.streak(x + n * e, (y + m * e) * PY, X + n * e, (Y + m * e) * PY, 3, col, al * 0.8, 1); for (let i = 1; i < 7; i++) { const p = (i / 7 + t * 0.7) % 1; A.streak(x + Math.cos(a) * f.r * p, (y + Math.sin(a) * f.r * p) * PY, x + Math.cos(a) * (f.r * p + 22), (y + Math.sin(a) * (f.r * p + 22)) * PY, 5, col, al * 0.6 * (1 - p * 0.5), 1) }
  ray(a, f.r, Math.max(6, f.w * 1.5), al * 0.1); for (const e of [2.6, -2.6]) A.streak(X, Y * PY, X + Math.cos(a + e) * 26, (Y + Math.sin(a + e) * 26) * PY, 4, col, al, 1)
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
  const kd = S.kindOf(L.n), dark = L.ph ? [1, 0.5, 0.68, 0.84, 1][kd] : L.l < 10 ? (10 - L.l) / 25 : 0; G.nk = lerp(G.nk, dark, 1 - Math.exp(-dt * 0.8)); G.red = lerp(G.red || 0, L.ph && !kd ? 1 : 0, 1 - Math.exp(-dt)) // càng gần đợt trùm trời càng tối
  const nk = G.nk, amb = [[236, 38 + 26 * G.red], [224, 43 - 8 * G.red], [216, 74 - 22 * G.red]].map(([a, b]) => lerp(a, b, nk))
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
  const lamp = (x, y, r, col, a = 1) => { if (lights.length < 70 && x + r > x0 && x - r < x1 && y + r > y0 && y - r < y1) lights.push([x, y, r, col, a]) }
  lamp(C, C, (330 + 290 * fire) * flick, '255,176,104'); lamp(C, C, 210 * flick, '255,214,160', 0.8)
  G.zones = G.zones.filter(q => { // vùng chiêu trên mặt đất
    q.t -= paused ? 0 : dt; if (q.t <= 0) return false; if (q.vx !== undefined && !paused) { q.x += q.vx * dt; q.y += q.vy * dt } if (q.own) { const h = q.own === meId ? [0, mx, my] : L.pm.get(q.own); if (h) { q.x = h[1]; q.y = h[2] } } const a = Math.min(1, q.t * 2, (q.max - q.t) * 5), col = ZCOL[q.kind] || '#fff'
    const u = 1 - q.t / q.max
    if (q.kind === 'haz') { // vùng quạt, vành khuyên, chùm tia
      const at2 = (b, r) => [q.x + Math.cos(b) * r, (q.y + Math.sin(b) * r) * PY], ln = (b, r1, r2, w, c, al, add) => { const p = at2(b, r1), s = at2(b, r2); A.streak(p[0], p[1], s[0], s[1], w, c, al, add) }
      if (q.k === 'beam') { ln(q.a, 0, q.r, q.w * 1.7, '#ff280a', 0.16 + u * 0.2); ln(q.a, 0, q.r * u, q.w * 1.7, '#ff5a1c', 0.24); for (const s of [1, -1]) { const ox = -Math.sin(q.a) * q.w * s, oy = Math.cos(q.a) * q.w * s, e2 = at2(q.a, q.r); A.streak(q.x + ox, (q.y + oy) * PY, e2[0] + ox, e2[1] + oy * PY, 2, '#ff8a3a', 0.8) } }
      if (q.k === 'cone') { const n = 16; for (let i = 0; i <= n; i++) { const b = q.a + (i / n * 2 - 1) * q.w, ed = i % n === 0; ln(b, 20, q.r, ed ? 3 : 15, ed ? '#ff8a3a' : '#ff280a', ed ? 0.85 : 0.1 + u * 0.08); if (i) for (const [r, al] of [[q.r, 0.85], [Math.max(20, q.r * u), 0.9]]) { const p = at2(q.a + ((i - 1) / n * 2 - 1) * q.w, r), s = at2(b, r); A.streak(p[0], p[1], s[0], s[1], 3, '#ff8a3a', al) } } }
      if (q.k === 'donut') { const n = 44; for (let i = 0; i < n; i++) ln(i * TAU / n + t * 0.1, q.r0, q.r, 17, '#ff280a', 0.1 + u * 0.12); A.ring(q.x, q.y, q.r, '#ff8a3a', 0.9); A.ring(q.x, q.y, lerp(q.r, q.r0, u), '#ffb060', 0.7); A.ring(q.x, q.y, q.r0, '#8dff9a', 1); A.disc('110,255,140', q.x, q.y * PY, q.r0, q.r0 * PY, 0.1); tops.push(() => label('Chạy vào trong', q.x, (q.y + q.r0 * 0.6) * PY, 16, '#a8ffb0')) }
      return true
    }
    if (q.kind === 'line') { const X = q.x + Math.cos(q.a) * q.l, Y = q.y + Math.sin(q.a) * q.l; A.streak(q.x, q.y * PY, X, Y * PY, q.w * 1.7, '#ff280a', 0.16 + u * 0.2); A.streak(q.x, q.y * PY, lerp(q.x, X, u), lerp(q.y, Y, u) * PY, q.w * 1.7, '#ff5a1c', 0.22); return true }
    if (q.kind === 'bomb' || q.kind === 'shell') { // bom bay vòng cung từ tay người ném tới đích
      const hi = q.kind === 'shell' ? 420 : 120; A.disc(col, q.x, q.y * PY, q.r, q.r * PY, 0.14); A.sigil(q.x, q.y, q.r, t, col, 0.35); A.ring(q.x, q.y, q.r * (1 - u), col, 0.8); const X = lerp(q.fx ?? q.x, q.x, u), Y = lerp(q.fy ?? q.y, q.y, u) * PY - 24 * (1 - u) - Math.sin(u * Math.PI) * hi
      tops.push(() => { A.disc('#17120f', X, Y, 9, 9, 1); A.disc('#5a4a40', X - 3, Y - 3, 3, 3, 0.9); A.flare(X + 6, Y - 9, 15, t * 20, q.kind === 'bomb' || q.kind === 'shell' ? '#ffd27a' : '#bfeaff', 1); A.puff(q.kind === 'bomb' || q.kind === 'shell' ? '255,130,40' : '100,180,255', X, Y, 26, 26, 0.6) }); if (Math.random() < 0.5 && !lite) fx({ k: 'smoke', x: X, y: Y, vx: 0, vy: -10, life: 0.5, r: 9, rot: t, col: '#5b5048' })
    } else if (q.kind === 'boss') { A.disc('#ff280a', q.x, q.y * PY, q.r, q.r * PY, 0.2); A.sigil(q.x, q.y, q.r, t * 2, '#ff4a1c', 0.85); A.ring(q.x, q.y, q.r * (1 - q.t / q.max), '#ff8a3a', 0.9) }
    else if (q.kind === 'slam') { A.ring(q.x, q.y, q.r * u, col, 0.7); A.crack(q.x, q.y, q.r * 0.8, 1, 0.3, col, u * 0.6) }
    else if (q.kind === 'burn') { A.puff('255,90,20', q.x, q.y * PY, q.r * 1.2, q.r * PY * 1.2, a * 0.45); for (let i = 0; i < 6; i++) { const b = i * 2.4 + q.x, d = q.r * [0.15, 0.7, 0.45][i % 3]; list.push([q.y + Math.sin(b) * d, () => A.flames(q.x + Math.cos(b) * d, q.y + Math.sin(b) * d, t + i, 0.3 * a, 0.42 * a + 0.05, 7)]) } }
    else if (q.kind === 'spear') { // giáo ánh sáng đâm lên từ đất
      A.puff('80,150,255', q.x, q.y * PY, q.r * 1.3, q.r * PY * 1.3, a * 0.3); A.sigil(q.x, q.y, q.r, t, col, a * 0.7); A.ring(q.x, q.y, q.r, '#d8e8ff', a * 0.5)
      for (let i = 0; i < (lite ? 7 : 13); i++) { const c = t * 2.4 + i * 0.618, p = c % 1, s = Math.floor(c) * 7.3 + i * 2.4, rr = Math.sqrt(Math.abs(Math.sin(s * 5))) * q.r, X = q.x + Math.cos(s) * rr, Y = q.y + Math.sin(s) * rr, h = Math.sin(Math.min(1, p * 2.4) * 1.57) * 62; list.push([Y, () => { A.streak(X, Y * PY, X + 3, Y * PY - h, 9, '110,170,255', a * (1 - p) * 0.6, 1); A.streak(X, Y * PY, X + 3, Y * PY - h, 3, '#dfe9f5', a * (1 - p)); A.shard(X + 3, Y * PY - h - 7, 20, 6, -1.57, '#cfe4ff', a * (1 - p) * 1.2) }]) }
    } else if (q.kind === 'meteor') { // thiên thạch rơi chéo từ trời xuống
      A.disc('#ff5a14', q.x, q.y * PY, q.r, q.r * PY, 0.1 + u * 0.12); A.ring(q.x, q.y, q.r * (1 - u * 0.4), col, 0.35 + u * 0.5); A.sigil(q.x, q.y, q.r, t, col, 0.4)
      const h = Math.min(1, q.t / 0.55), X = q.x + h * 210, Y = q.y * PY - h * 560; if (h < 1) tops.push(() => { A.soft(X + 82, Y - 219, X, Y, 34, '255,80,16', 0.8); A.soft(X + 52, Y - 139, X, Y, 20, '255,190,90', 0.9); A.puff('255,130,40', X, Y, 60, 60, 0.9); A.disc('#2a1712', X, Y, 17, 17, 1); A.puff('255,220,150', X - 4, Y + 6, 22, 22, 0.9) })
    } else if (q.kind === 'snare') { // bẫy băng nằm chờ
      A.puff('70,160,255', q.x, q.y * PY, 34, 24, 0.35 + Math.sin(t * 4 + q.x) * 0.1); A.sigil(q.x, q.y, 24, t, col, 0.8); for (let i = 0; i < 5; i++) { const b = i * 1.257 + t * 0.3; A.shard(q.x + Math.cos(b) * 13, (q.y + Math.sin(b) * 13) * PY - 5, 13, 3.6, -1.57 + Math.cos(b) * 0.7, '#bfe8ff', 0.95) }
    } else if (q.kind === 'oil') {
      A.disc('#0a0806', q.x, q.y * PY, q.r * 0.98, q.r * PY * 0.98, a * 0.62); for (let i = 0; i < 7; i++) { const b = i * 2.4 + q.x, d = q.r * [0.3, 0.72, 0.52][i % 3]; A.disc('#15100b', q.x + Math.cos(b) * d, (q.y + Math.sin(b) * d) * PY, q.r * 0.4, q.r * 0.3, a * 0.6); A.puff(i % 2 ? '120,90,160' : '90,130,90', q.x + Math.cos(b + 1) * d * 0.8, (q.y + Math.sin(b + 1) * d * 0.8) * PY, 34, 13, a * (0.5 + Math.sin(t * 2 + i) * 0.15)) } A.ring(q.x, q.y, q.r * 0.98, '#8a7a9a', a * 0.4); if (q.t < 0.9) A.ring(q.x, q.y, q.r, '#ff7a2e', 0.6 + Math.sin(t * 22) * 0.3)
    } else if (q.kind === 'ball') {
      A.puff('60,140,255', q.x, q.y * PY, q.r * 0.9, q.r * PY * 0.9, a * 0.35); A.ring(q.x, q.y, q.r, col, a * 0.22); list.push([q.y, () => { const Y = q.y * PY - 34; A.shadow(q.x, q.y, 22); A.puff('90,170,255', q.x, Y, 62, 62, a * 0.9); A.disc('#cfeaff', q.x, Y, 15, 15, a); A.wind(q.x, q.y, 32, t * 14, '#e4f4ff', a, 34); for (let i = 0; i < 5; i++) { const b = Math.floor(t * 14 + i * 3) * 2.4 + i; let px = q.x, py = Y; for (let n = 1; n < 4; n++) { const X = q.x + Math.cos(b + n * 0.3) * n * 14, Z = Y + Math.sin(b + n * 0.4) * n * 12; A.streak(px, py, X, Z, 2.6, '#dff2ff', a * 0.9, 1); px = X; py = Z } } }])
    } else if (q.kind === 'twister') { // lốc: nhiều vòng gió xếp chồng, càng cao càng rộng
      A.puff('150,210,220', q.x, q.y * PY, q.r * 1.2, q.r * PY, a * 0.3); list.push([q.y, () => { A.shadow(q.x, q.y, 34, a * 0.6); for (let i = 0; i < (lite ? 7 : 11); i++) { const h = i * 13, w = 16 + i * 5.4, X = q.x + Math.sin(t * 5 + i * 0.5) * i * 1.3; A.smoke(X, q.y * PY - h, w * 1.05, t * 9 + i, i % 2 ? '#5f747c' : '#86a0a6', a * 0.34); A.wind(X, q.y, w * 1.25, t * 13 + i * 1.3, '#dff6fa', a * 0.75, h) } for (let i = 0; i < 6; i++) { const b = t * 9 + i * 1.05, h = i * 20; A.shard(q.x + Math.cos(b) * (18 + h * 0.35), q.y * PY - h + Math.sin(b) * 8, 6, 3, b, '#4a3c30', a, 0) } }]); if (Math.random() < dt * 14) smoky(q.x, q.y, 1, '#7a6a58', 40, 4)
    } else if (q.kind === 'storm') {
      A.ring(q.x, q.y, q.r, col, a * 0.35); A.sigil(q.x, q.y, q.r, t * 0.6, col, a * 0.14); tops.push(() => { for (let i = 0; i < (lite ? 6 : 12); i++) { const b = i * 2.4 + t * 0.25, d = 26 + (i % 4) * 34; A.smoke(q.x + Math.cos(b) * d * 1.4, q.y * PY - 190 + Math.sin(b) * d * 0.4, 62, i + t * 0.3, i % 3 ? '#1c2434' : '#33425c', a * 0.34) } if (Math.sin(t * 31) > 0.72) A.puff('150,200,255', q.x + Math.sin(t * 7) * 90, q.y * PY - 190, 130, 46, a * 0.7) })
    } else if (q.kind === 'roots') { // xúc tu uốn éo trồi lên
      A.shadow(q.x, q.y, q.r * 0.8, a * 0.6); A.sigil(q.x, q.y, q.r, -t, col, a * 0.7); A.puff('100,30,190', q.x, q.y * PY, q.r * 1.2, q.r * PY * 1.2, a * 0.45)
      for (let i = 0; i < (lite ? 7 : 11); i++) { const b = i * 2.4, d = q.r * [0.25, 0.85, 0.58][i % 3], X = q.x + Math.cos(b) * d, Y = q.y + Math.sin(b) * d, H1 = (46 + (i % 3) * 14) * Math.min(1, (q.max - q.t) * 5, q.t * 4); list.push([Y, () => { let px = X, py = Y * PY; for (let n = 1; n < 8; n++) { const k2 = n / 7, nx = X + Math.sin(t * 5 + i * 1.7 + k2 * 3.4) * 15 * k2, ny = Y * PY - H1 * k2; A.streak(px, py, nx, ny, 15 * (1 - k2 * 0.82), '#1d0d2e', a); A.streak(px - 2, py, nx - 2, ny, 5 * (1 - k2 * 0.8), '#7a3cc0', a * 0.8); px = nx; py = ny } A.puff('190,90,255', px, py, 9, 9, a) }]) }
    } else if (q.kind === 'hole') { // hố đen: lõi tối, vòng xoáy, vệt sáng bị hút vào
      const w = 1 + Math.sin(t * 8) * 0.04; A.puff('110,40,220', q.x, q.y * PY, q.r * 1.35, q.r * PY * 1.35, a * 0.55); A.wind(q.x, q.y, q.r, -t * 7, '#a05cff', a * 0.9, 0); A.wind(q.x, q.y, q.r * 0.66, -t * 11, '#e0c0ff', a, 0); A.ring(q.x, q.y, q.r * (1 - (t * 1.4) % 1), col, a * 0.6)
      list.push([q.y, () => { const Y = q.y * PY - 14; A.puff('150,70,255', q.x, Y, q.r * 0.62, q.r * 0.5, a); A.disc('#030105', q.x, Y, q.r * 0.27 * w, q.r * 0.24 * w, a); for (let i = 0; i < 9; i++) { const p = (t * 1.3 + i * 0.27) % 1, b = i * 2.4 + p * 3, d = q.r * (1 - p); A.streak(q.x + Math.cos(b) * d, Y + Math.sin(b) * d * PY, q.x + Math.cos(b + 0.25) * d * 0.8, Y + Math.sin(b + 0.25) * d * 0.8 * PY, 3, '200,140,255', a * p, 1) } }])
    } else if (q.kind === 'reap') { A.ring(q.x, q.y, q.r, col, 0.6); A.disc('#5a0a14', q.x, q.y * PY, q.r, q.r * PY, 0.18); for (let i = 0; i < 3; i++) A.crescent(q.x, q.y, q.r * (0.5 + u * 0.5), u * 9 + i * 2.09, 0.2, '#ff5a6a')
    } else if (q.kind === 'curse') { // vùng nguyền: khói tím và đầu lâu bay
      A.shadow(q.x, q.y, q.r * 0.8, a * 0.6); A.puff('110,40,200', q.x, q.y * PY, q.r * 1.3, q.r * PY * 1.3, a * 0.5); A.sigil(q.x, q.y, q.r, -t, col, a * 0.9); A.sigil(q.x, q.y, q.r * 0.6, t * 2, '#7dff6a', a * 0.4)
      for (let i = 0; i < (lite ? 6 : 12); i++) { const p = (t * 0.5 + i * 0.27) % 1, b = i * 2.4 + t * 0.4, m = q.r * 0.85 * ((i % 4 + 1) / 4); A.smoke(q.x + Math.cos(b) * m, (q.y + Math.sin(b) * m) * PY - p * 66, 16 + p * 14, i + t, i % 3 ? '#4a1f80' : '#2c5a20', a * (1 - p) * 0.6) }
    } else if (q.kind === 'rain') {
      A.puff('70,200,110', q.x, q.y * PY, q.r * 1.3, q.r * PY * 1.3, a * 0.32); A.sigil(q.x, q.y, q.r, t, col, a * 0.7); A.ring(q.x, q.y, q.r, '#d8ffd0', a * 0.5)
      tops.push(() => { for (let i = 0; i < (lite ? 9 : 18); i++) { const c = t * 2.6 + i * 0.618, p = c % 1, s = Math.floor(c) * 7.3 + i * 2.4, rr = Math.sqrt(Math.abs(Math.sin(s * 5))) * q.r, X = q.x + Math.cos(s) * rr, Y = (q.y + Math.sin(s) * rr) * PY, h = (1 - p) * 300; A.streak(X + h * 0.16 + 7, Y - h - 44, X + h * 0.16, Y - h, 5, '120,255,140', a * 0.35, 1); A.streak(X + h * 0.16 + 4, Y - h - 26, X + h * 0.16, Y - h, 2, '#e8ffd8', a); if (p > 0.86) A.flare(X, Y - 2, 13, s, '#c9ffb0', a * (1 - p) * 6) } })
      if (Math.random() < dt * 9) { const b = rnd(0, 6.3), d = Math.sqrt(Math.random()) * q.r; decal({ k: 'arrow', x: q.x + Math.cos(b) * d, y: q.y + Math.sin(b) * d, life: 2.5 }) }
    } else if (q.kind === 'holy') { // vòng phép hai lớp quay ngược nhau, hàng rào ánh sáng dựng quanh mép
      A.puff('255,206,110', q.x, q.y * PY, q.r * 1.3, q.r * PY * 1.3, a * 0.35); A.sigil(q.x, q.y, q.r, t, col, a * 0.8); A.sigil(q.x, q.y, q.r * 0.55, -t * 2, '#fff0c0', a * 0.6); A.ring(q.x, q.y, q.r * ((t * 0.9) % 1), '#fff0c0', a * (1 - (t * 0.9) % 1) * 0.7)
      for (let i = 0; i < 12; i++) { const b = i * TAU / 12 + t * 0.3, X = q.x + Math.cos(b) * q.r * 0.97, Y = q.y + Math.sin(b) * q.r * 0.97; list.push([Y, () => A.beam(X, Y, 30, 62 + Math.sin(t * 4 + i * 2) * 16, '#ffd879', a * 0.5)]) }
      for (let i = 0; i < 10; i++) { const p = (t * 0.6 + i * 0.27) % 1, b = i * 2.4, m = q.r * 0.8 * ((i % 4 + 1) / 4); A.flare(q.x + Math.cos(b) * m, (q.y + Math.sin(b) * m) * PY - p * 70, 9 * (1 - p) + 2, p * 3, '#fff0b8', a * (1 - p)) }
    }
    lamp(q.x, q.y, q.r * 1.7, { rain: '110,220,130', holy: '255,214,130', slam: '130,180,255', spear: '130,180,255', snare: '120,190,255', ball: '120,190,255', storm: '130,180,255', twister: '170,210,220', oil: '60,50,30', roots: '150,80,255', hole: '150,80,255', reap: '255,70,90', curse: '170,90,255' }[q.kind] || '255,90,30', 0.8 * a); return true
  })
  list.push([C, () => { A.shadow(C, C, 48); A.prop('pit', C, C); A.flames(C, C, calm ? 2 : t, fire) }])
  for (const n of G.nodes) if (n.ty < 3 && (n.hp > 0 || n.ty === 2) && vis(n.x, n.y, 110)) {
    n.shake = Math.max(0, n.shake - dt * 5); const x = n.x + (calm ? 0 : Math.sin(t * 60) * n.shake * 3), key = n.ty === 2 ? 'chest' + (n.hp > 0 ? 0 : 1) : (n.ty ? 'rock' : 'tree') + n.id % 3
    list.push([n.y, () => { A.shadow(n.x, n.y, n.ty === 0 ? 26 : 22); A.prop(key, x, n.y, n.ty === 0 ? 1.02 + (n.id % 5) * 0.05 : n.ty === 1 ? 0.98 : 0.85) }]); if (n.ty === 2 && n.hp > 0) lamp(n.x, n.y, 60, '255,200,110', 0.4)
  }
  G.near = null; let nd = S.USE_REACH
  for (const n of G.nodes) if (n.ty >= S.BARREL && n.hp > 0) { // vật tương tác
    const d = hyp(n.x - me.x, n.y - me.y) - n.r, T = S.THINGS[n.ty]; if (T && d < nd) { nd = d; G.near = n } if (!vis(n.x, n.y, 130)) continue
    n.shake = Math.max(0, n.shake - dt * 3); const rdy = (n.cd - now) / 1000, ok = rdy <= 0, ty = n.ty; lamp(n.x, n.y, ty === S.BARREL ? 50 : 130, ['255,120,50', '255,70,60', '255,214,130', '150,100,255', '255,170,90'][ty - 4], ok ? 0.8 : 0.3)
    list.push([n.y, () => { A.shadow(n.x, n.y, n.r * 1.1); A.prop(['barrel', 'well', 'shrine', 'gate', 'mortar'][ty - 4], n.x - n.shake * 6, n.y)
      if (ty === S.GATE) { const Y = n.y * PY - 34; A.puff('130,80,255', n.x, Y, 34, 42, 0.6); A.wind(n.x, n.y, 26, t * 5, '#c0a0ff', 0.8, 34) }
      if (ok && (ty === S.WELL || ty === S.SHRINE)) { const c = ty === S.WELL ? '255,60,50' : '255,220,130'; A.puff(c, n.x, n.y * PY - (ty === S.WELL ? 24 : 40), 34, 26, 0.45 + Math.sin(t * 3) * 0.12); for (let i = 0; i < 4; i++) { const p = (t * 0.4 + i * 0.27) % 1; A.puff(c, n.x + Math.sin(i * 2.4 + t) * 16, n.y * PY - 24 - p * 50, 4, 4, 1 - p) } } }])
    if (T && d < 170) tops.push(() => label(ok ? T.name : `${T.name} ${Math.ceil(rdy)}s`, n.x, n.y * PY - 72, 14, ok ? '#ffe2a0' : '#9a8f80'))
  }
  for (const q of L.Q || []) if (q[1] < 2) { // sự kiện nằm trên mặt đất
    const [, ty, x, y, st, pr] = q, R = S.QUESTS[ty].r, col = ty ? '#ffd879' : '#a35cff'; lamp(x, y, 190, ty ? '255,214,130' : '170,90,255', 1); if (!vis(x, y, 150)) continue
    A.sigil(x, y, R, t * 0.6, col, 0.45 + Math.sin(t * 3) * 0.12); if (ty) A.ring(x, y, R * pr, '#fff0c0', 0.9)
    for (let i = 0; i < 7; i++) { const p = (t * 0.45 + i * 0.37) % 1; A.puff(ty ? '255,215,130' : '170,90,255', x + Math.cos(i * 2.4) * R * 0.6, (y + Math.sin(i * 2.4) * R * 0.6) * PY - p * 70, 5, 5, (1 - p) * 0.8) }
    list.push([y, () => { A.shadow(x, y, 26); if (ty) { A.prop('pit', x, y, 0.62); A.flames(x, y, t + 3, 0.35 + pr * 0.65, 0.6, 14) } else { A.puff('150,70,255', x, y * PY - 12, 40, 30, 0.5); A.prop(st ? 'chest1' : 'chest0', x, y, 1.15) } }])
    tops.push(() => label(ty ? (st ? `Tế Đàn ${Math.round(pr * 100)}%` : 'Đứng vào vòng') : st ? 'Hạ hết quái canh' : 'Rương Nguyền', x, y * PY - (ty ? 96 : 46), 15, col))
  }
  const mons = []
  if (L.U) { const at = id => { if (id === meId) return [mx, my]; const p = s1.pm.get(id), o = s0.pm.get(id) || p; return p && [lerp(o[1], p[1], k), lerp(o[2], p[2], k)] }; drawUlt(L.U, t, at, tops, lamp) }
  for (const [id, m] of s1.mm) {
    const o = s0.mm.get(id) || m, x = lerp(o[2], m[2], k), y = lerp(o[3], m[3], k), v = hyp(m[2] - o[2], m[3] - o[3]), ty = m[1], q = G.mon[id] ??= { w: id * 0.37 % 1, i: id * 0.61 % 1, f: Math.atan2(C - y, C - x), at: 1, hit: 0, kn: 0, sc: look(ty)[1] * (m[5] & 8 ? 1.32 : 1) }, sp = look(ty)[0], D = MONS[ty], go = v / Math.max(1, span) * 1000 > 12
    if (go) q.f = turn(q.f, Math.atan2(m[3] - o[3], m[2] - o[2]), dt * 9)
    if (!paused) { const sl = m[5] & 1 ? 0.5 : 1; if (go) q.w += dt * [0.95, 1.7, 0.6, 0.5, 0.72][sp] * sl / Math.sqrt(q.sc); q.i += dt * 0.45; if (!(m[5] & 2)) q.at += dt * [1.7, 2.4, 1.7, 1.14, 1.26][sp] * sl; q.hit = Math.max(0, q.hit - dt * 7); q.kn = Math.max(0, q.kn - dt * 6) } q.x = x; q.y = y; q.ty = ty; q.seen = now
    if (q.jump && (q.jump.t += paused ? 0 : dt) > q.jump.d) q.jump = null; const air = q.jump ? Math.sin(q.jump.t / q.jump.d * Math.PI) * 150 : 0
    if (q.hp !== m[4]) { if (q.hp !== undefined) q.hpT = now; q.hp = m[4] } // thanh máu chỉ hiện khi vừa trúng đòn cho đỡ rối
    if (q.dead) continue
    mons.push([x, y, MONS[ty].r, q]); if (!vis(x, y, 130)) continue
    if (m[5] & 1) { A.puff('80,170,255', x, y * PY, 38, 28, 0.55); for (let i = 0; i < 4; i++) A.shard(x + Math.cos(i * 1.7 + id) * 17, (y + Math.sin(i * 1.7 + id) * 13) * PY - 4, 9 + i, 3, -1.57 + Math.cos(i * 1.7 + id) * 0.5, '#9adcff', 0.8) }
    if (D.fixed) { const cg = ty === S.CAGE, sx = Math.sin(now / 18) * q.hit * 4; list.push([y + (cg ? 2 : 0), () => { A.shadow(x, y, 26); A.puff(cg ? '255,70,40' : '170,80,255', x, y * PY - 20, 44, 40, 0.4); A.prop(cg ? 'cage' : 'pillar', x + sx, y + (cg ? 6 : 0), cg ? 1.3 : 1.1) }]); lamp(x, y, 130, cg ? '255,110,70' : '170,90,255', 0.8); tops.push(() => { label(D.name, x, y * PY - 104, 15, cg ? '#ffb09a' : '#e0b8ff'); hpBar(x, y * PY - 98, 62, m[4] / 100, cg ? '#ff7a4a' : '#b45cff') }); continue }
    if (m[5] & 64) { A.puff('170,80,255', x, y * PY - 46, 96, 104, 0.3 + Math.sin(t * 5) * 0.06); A.ring(x, y, 72, '#c07aff', 0.9) }
    if (m[5] & 128) tops.push(() => { for (let i = 0; i < 5; i++) { const b = t * 4 + i * TAU / 5; A.flare(x + Math.cos(b) * 42, y * PY - 118 + Math.sin(b) * 13, 11, t * 5, '#ffe28a', 0.95) } label('Phá thế +30%', x, y * PY - 146, 17, '#ffe28a') })
    const act = q.at < 1 ? 'atk' : q.kn > 0.35 && !D.boss && ty !== 4 ? 'hurt' : go ? 'walk' : 'idle', nm = 'mon' + sp, fr = pose(q, nm, act, act === 'atk' ? q.at : act === 'walk' ? q.w : q.i, dt), kb = Math.sin(q.kn * Math.PI) * (D.boss ? 1.5 : ty === 4 ? 3 : 7), hov = air + (sp === 2 ? 6 + Math.sin(t * 2 + id) * 3 : 0), big = (sp === 3 ? 96 : sp === 4 ? 78 : 58) * q.sc
    list.push([y, () => { A.shadow(x, y, MONS[ty].r * (sp === 1 ? 1.7 : 1.35)); if (m[5] & 16) A.puff('150,50,255', x, y * PY - 14, 34, 34, 0.5); if (D.blow) A.puff('130,255,60', x, y * PY - 22, 24, 24, 0.4 + Math.sin(t * 8 + id) * 0.2); if (D.boss) A.puff(D.look?.[2] || '255,90,30', x, y * PY, 70, 48, 0.4); if (m[5] & 8) A.puff('255,50,20', x, y * PY, 52, 36, 0.4); A.unit(nm, x, y, q.f, fr, { flash: q.hit, z: hov, tint: m[5] & 1 ? '150,200,255' : m[5] & 8 ? '255,190,170' : look(ty)[2], sc: q.sc, dx: (q.kx || 0) * kb, dy: (q.ky || 0) * kb, lean: (q.kx || 0) * q.kn * 5, sq: 1 - q.hit * 0.05 })
      if (m[5] & 4) for (let i = 0; i < 3; i++) { const p = (t + i / 3 + id * 0.1) % 1; A.puff('120,255,70', x + Math.sin(i * 3 + id) * 12, y * PY - 12 - p * 36, 6, 6, 1 - p) } }])
    if (m[5] & 32) tops.push(() => { A.ring(x, y, MONS[ty].r + 14, '#ff5a3a', 0.8); A.flare(x, y * PY - big - 12, 13, t * 3, '#ff5a3a', 1) })
    if (m[5] & 2) tops.push(() => { for (let i = 0; i < 3; i++) { const a = t * 5 + i * 2.09; A.flare(x + Math.cos(a) * 15, y * PY - big + 6 + Math.sin(a) * 5, 9, t * 4 + i, '#ffe98a', 1) } })
    if (D.boss) { lamp(x, y, 260, D.look?.[2] || '255,96,34', 0.9); tops.push(() => { label(D.name, x, y * PY - big - 8, 16, '#ff9a7a'); hpBar(x, y * PY - big, 84, m[4] / 100, '#e0402a') }); if (Math.random() < 0.4 && !paused) fx({ k: 'dot', x: x + (Math.random() - 0.5) * 60, y: y * PY - 40 - Math.random() * 60, vx: 0, vy: -50, life: 0.8, col: '255,110,30', up: 1 }) } else { if (sp === 2) lamp(x, y, 90, '255,110,40', 0.7); if (m[5] & 8) { lamp(x, y, 130, '255,80,40', 0.6); tops.push(() => { label('Đầu Lĩnh', x, y * PY - big - 6, 14, '#ff8a6a'); hpBar(x, y * PY - big, 60, m[4] / 100, '#e0402a') }) } else if (now - (q.hpT || 0) < 1400) tops.push(() => hpBar(x, y * PY - big, ty === 4 ? 46 : 30, m[4] / 100, '#b3261e')) }
  }
  for (const id in G.mon) if (now - G.mon[id].seen > 3000) delete G.mon[id]
  for (const b of G.builds) if (b.k !== 2 && vis(b.x, b.y, 110)) {
    if (b.k === 1) { let bd = S.TOWER[b.lv].range; for (const m of mons) { const d = hyp(m[0] - b.x, m[1] - b.y); if (d < bd) { bd = d; b.aim = Math.atan2(m[1] - b.y, m[0] - b.x) } } }
    if (b.k !== 0) lamp(b.x, b.y, b.k === 3 ? 190 * flick : 110 + (b.lv || 1) * 14, b.k === 3 ? '255,130,50' : b.k === 4 ? '120,190,255' : ['', '255,190,120', '150,200,255', '255,130,50', '190,90,255'][b.lv], b.k > 2 ? 1 : 0.55 + b.lv * 0.1)
    list.push([b.y + 6, () => drawBuild(b, t)]); if (b.hp < 100) tops.push(() => hpBar(b.x, b.y * PY + 16, 32, b.hp / 100, '#d9a441'))
  }
  for (const f of G.fx) if (f.k === 'corpse') { if ((f.vx *= 0.9), (f.vy *= 0.9), vis(f.x, f.y, 130)) list.push([f.y - 8, () => { const D = look(f.ty), e = f.t / (MONS[f.ty].boss ? 1.3 : f.ty === 4 ? 0.75 : 0.5), a = Math.min(1, (f.life - f.t) * 1.8); A.shadow(f.x, f.y, MONS[f.ty].r * 1.5, a * 0.7); A.unit('mon' + D[0], f.x, f.y, f.f, null, { die: Math.min(1, e), alpha: a, sc: f.sc, tint: D[2] }) }]) }
  if (s1.Z) for (const q of s1.Z) { // quân xương và bóng giả
    const [id, kind, x1, y1, f, own, at] = q, o = s0.Z?.find(o => o[0] === id) || q, x = lerp(o[2], x1, k), y = lerp(o[3], y1, k), h = G.pets[id] ??= { w: id * 0.37 % 1, i: 0, at: 1, n: at, f }; h.seen = now
    if (!paused) { const go = hyp(x1 - o[2], y1 - o[3]) > 0.4; h.go = go; if (go) h.w += dt * 2; h.i += dt * 0.42; h.at += dt * 2; h.f = turn(h.f, f, dt * 10); if (h.n !== at) { h.n = at; h.at = 0 } } if (!vis(x, y)) continue
    if (kind) { const pl = L.pm.get(own); if (pl) list.push([y, () => { A.shadow(x, y, 21); A.puff('170,90,255', x, y * PY - 24, 40, 54, 0.5); A.unit(heroName(pl[12], pl[14]), x, y, f + Math.sin(t * 3) * 0.2, A.clip(heroName(pl[12], pl[14]), 'idle', t * 0.5), { alpha: 0.75, tint: '200,140,255' }); A.ring(x, y, 34 + Math.sin(t * 8) * 4, '#c78bff', 0.7) }]); continue }
    const act = h.at < 1 ? 'atk' : h.go ? 'walk' : 'idle', fr = pose(h, 'mon0', act, act === 'atk' ? h.at : act === 'walk' ? h.w : h.i, dt)
    list.push([y, () => { A.shadow(x, y, 18); A.puff('130,60,230', x, y * PY - 4, 30, 20, 0.6); A.unit('mon0', x, y, h.f, fr, { tint: '185,150,255', sc: 0.92, alpha: 0.95 }); A.puff('190,120,255', x, y * PY - 48, 8, 8, 0.8) }])
  }
  for (const id in G.pets) if (now - G.pets[id].seen > 2000) delete G.pets[id]
  for (const [id, p] of s1.pm) {
    if (p[6] === 2) continue
    const o = s0.pm.get(id) || p, self = id === meId, far = hyp(p[1] - o[1], p[2] - o[2]), far2 = self ? input.mx || input.my : far > 0.5
    const x = self ? mx : far > 200 ? p[1] : lerp(o[1], p[1], k), y = self ? my : far > 200 ? p[2] : lerp(o[2], p[2], k), q = self ? L.pm.get(id) : p, h = heroOf(id), fl = q[11], role = q[12], wp = q[14] || 0, W = arms(role, wp), down = q[6] === 1
    if (!paused) { const vx = self ? input.mx * q[8] : (p[1] - o[1]) / Math.max(1, span) * 1000, vy = self ? input.my * q[8] : (p[2] - o[2]) / Math.max(1, span) * 1000; h.vx = lerp(h.vx, vx, Math.min(1, dt * 7)); h.vy = lerp(h.vy, vy, Math.min(1, dt * 7)); const was = h.w; if (far2) h.w += dt * q[8] * 0.0092; if (Math.floor(h.w * 2) !== Math.floor(was * 2) && !down && !lite) for (let i = 0; i < 2; i++) fx({ k: 'dust', x: x - h.vx * 0.05, y: y + 3, vx: -h.vx * 0.08 + (Math.random() - 0.5) * 16, vy: -6, life: 0.5 }); h.i += dt * 0.42; h.at += dt / clamp(W.cd * 0.9, 0.24, 0.5); h.hit = Math.max(0, h.hit - dt * 5); if (Math.random() < 0.3 && fl & 8 && !calm) fx({ k: 'ghost', x, y, f: h.f, role, wp, vx: 0, vy: 0, life: 0.35 }) }
    const aim = self ? input.aim : p[5]; let f = now < (h.faceT || 0) ? h.face : fl & 128 || h.at < 1 || !far2 ? aim : self ? Math.atan2(input.my, input.mx) : Math.atan2(p[2] - o[2], p[1] - o[1]); if (fl & 66) f = t * 17; h.f = fl & 66 ? f : turn(h.f, f, dt * 18)
    if (h.hop && (h.hop.t += paused ? 0 : dt) > h.hop.d) { h.hop = null; smoky(x, y, 5, '#75695c', 18, 4) } const air = h.hop ? Math.sin(h.hop.t / h.hop.d * Math.PI) * (h.hop.d > 0.4 ? 110 : 34) : 0
    lamp(x, y, 175, '255,214,170', 0.62); if (!vis(x, y)) continue
    const nm = heroName(role, wp), act = fl & 66 ? 'ratk' : h.at < 1 ? (far2 ? 'ratk' : 'atk') : h.hit > 0.3 ? 'hurt' : far2 ? 'walk' : 'idle', fr = pose(h, nm, act, fl & 66 ? 0.5 : h.at < 1 ? 0.26 + h.at * 0.74 : act === 'walk' ? h.w : h.i, dt), lu = h.at < 0.6 && W.reach ? Math.sin(h.at / 0.6 * Math.PI) * 7 : 0
    list.push([y, () => { A.shadow(x, y, 21); A.puff(TINT[role], x, y * PY, 30, 22, self ? 0.32 : 0.2)
      const bg = G.tree[id]?.bag, wk = down ? 0 : bg?.[WORN] || 0, wo = { dx: Math.cos(h.f) * lu, dy: Math.sin(h.f) * lu, z: air + Math.sin(h.i * TAU) * 1.2, lean: h.vx * 0.026, alpha: fl & 4 ? 0.35 : 1 }; let wu = 0, wv = null; const wlv = bg?.[WORN + wk] || 1
      if (wk) { A.want('wing' + (wk - 1)); if (!paused) h.fw = (h.fw || 0) + dt * (h.hop ? 3.4 : fl & 8 || fl & 512 ? 2.4 : far2 ? 1.5 : 0.55); wu = 0.5 - Math.cos(h.fw * TAU) * (far2 || h.hop ? 0.5 : 0.26); const X = x + wo.dx, Y = (y + wo.dy) * PY - wo.z, cs = Math.cos(h.f), sn = Math.sin(h.f), rise = 62 - wu * 44
        wv = { t: rt / 1000, bx: X - cs * 9, by: Y - 44 - sn * 7, tp: [1, -1].map(q => [X - cs * 24 - sn * q * 44, Y - rise + (cs * q * 44 - sn * 24) * PY]) }; h.id0 ??= id * 1.7; wo.shine = wlv > 1 ? (wlv > 2 ? 0.2 : 0.09) + (wlv > 2 ? 0.16 : 0.08) * Math.sin(rt / 420 + h.id0) : 0
        if (!(fl & 4)) wingBack(wk - 1, wlv, X, y + wo.dy, h, wv); A.wings(wk - 1, x, y, h.f, wu, false, wo) }
      A.unit(nm, x, y, h.f, fr, { down, flash: h.hit * 0.8, lean: h.vx * 0.026, dx: Math.cos(h.f) * lu, dy: Math.sin(h.f) * lu, z: air, alpha: fl & 4 ? 0.35 : 1 })
      if (wk) { A.wings(wk - 1, x, y, h.f, wu, true, wo); if (!(fl & 4) && !paused) wingFront(wk - 1, wlv, h, wv, dt, far2) }
      if (fl & 2) { const rr = W.skills[2].v.r || 100, c = '#ff7a5a'; A.wind(x, y, rr * 1.18, t * 13, c, 0.7, 6); A.wind(x, y, rr * 0.92, t * 17 + 2, '#e4f0ff', 0.55, 30); for (let i = 0; i < 3; i++) A.crescent(x, y, rr - i * 14, t * 15 + i * 2.1, 0.25, c) }
      if (fl & 16) { A.puff('255,50,20', x, y * PY - 20, 40, 48, 0.32 + Math.sin(t * 9) * 0.08); A.ring(x, y, 28, '#ff5a3a', 0.5) }
      if (fl & 32) A.wind(x, y, 36, t * 15, '#9dff8a', 0.8, 20)
      if (fl & 256) { const c = calc(role, 2, statsOf(role, G.tree[id]?.ranks || emptyTree(), G.tree[id]?.bag, wp), 1); A.ring(x, y, c.r, '#ffe08a', 0.3); for (let i = 0; i < c.n; i++) for (let j = 0; j < 4; j++) { const b = rt / 1000 * S.ORBIT + i * TAU / c.n - j * 0.13, X = x + Math.cos(b) * c.r, Y = (y + Math.sin(b) * c.r) * PY - 26; if (j) A.puff('255,205,110', X, Y, 26 - j * 5, 26 - j * 5, 0.5 - j * 0.1); else { A.puff('255,220,140', X, Y, 44, 44, 0.8); A.emblem('hammer', X, Y, 27, '#fff0b0', 1) } } }
      if (fl & 512) A.flames(x - Math.cos(h.f) * 16, y - Math.sin(h.f) * 16, t * 2, 0.5, 0.4, 9)
      if (fl & 8) A.wind(x, y, 40, t * 12, '#c78bff', 0.5, 4)
      if (fl & 1) { const c = role === 0 ? '#8fc2ff' : '#ffe08a'; A.puff(role === 0 ? '110,180,255' : '255,220,130', x, y * PY - 26, 46, 54, (role === 0 ? 0.28 : 0.14) + Math.sin(t * 6) * 0.05); A.ring(x, y, 32, c, 0.6); for (let i = 0; i < 6; i++) { const b = t * 1.6 + i * 1.047; A.plate(x + Math.cos(b) * 34, y * PY - 30 + Math.sin(b) * 13, Math.abs(Math.sin(b)) * 24 + 6, 32, c, Math.sin(b) > 0 ? 0.85 : 0.3) } }
      if (fl & 4 && !lite) for (let i = 0; i < 4; i++) { const p = (t * 0.6 + i / 4) % 1; A.smoke(x + Math.sin(i * 2.4 + t) * 16, y * PY - 6 - p * 46, 13 + p * 10, i + t, '#3a2850', (1 - p) * 0.55) } }])
    if (fl & 128) { const c = calc(role, 2, statsOf(role, G.tree[id]?.ranks || emptyTree(), G.tree[id]?.bag, wp), 1), X0 = x + Math.cos(h.f) * 30, Y0 = (y + Math.sin(h.f) * 30) * PY - 34, X1 = x + Math.cos(aim) * c.r, Y1 = (y + Math.sin(aim) * c.r) * PY - 20, wv = 1 + Math.sin(t * 40) * 0.12; lamp((X0 + X1) / 2, (Y0 + Y1) / 2 / PY, 260, '170,90,255', 1); lamp(X1, Y1 / PY, 150, '170,90,255', 0.9)
      tops.push(() => { A.soft(X0, Y0, X1, Y1, c.wide * 2.6 * wv, '120,40,230', 0.8); A.soft(X0, Y0, X1, Y1, c.wide * 1.3 * wv, '200,120,255', 1); A.streak(X0, Y0, X1, Y1, c.wide * 0.4, '#0a0312', 0.9); A.streak(X0, Y0, X1, Y1, c.wide * 0.16, '#f0dcff', 0.9, 1); A.puff('190,110,255', X0, Y0, 46, 46, 1); A.puff('190,110,255', X1, Y1, 60, 44, 0.9); for (let i = 0; i < 8; i++) { const p = (t * 2.4 + i * 0.31) % 1, e = Math.sin(p * 18 + i * 2) * c.wide * 0.9; A.flare(lerp(X0, X1, p) - Math.sin(aim) * e, lerp(Y0, Y1, p) + Math.cos(aim) * e, 9, i + t, '#e0b8ff', 0.9) } }); if (!paused) G.shake = Math.max(G.shake, 0.28) }
    if (fl & 2 && !paused && Math.random() < dt * 22) { const b = rnd(0, 6.3); sparks(x + Math.cos(b) * 80, y + Math.sin(b) * 80, 18, 2, 160, '#cfe4ff') }
    if (self && !down) { let c = 0; for (const m of mons) if (Math.abs(m[0] - x) < 60 && m[1] > y - 10 && m[1] < y + 70) c++; if (c > 2) tops.push(() => { A.ring(x, y, 26, A.COL[role], 0.9); A.unit(nm, x, y, h.f, fr, { alpha: 0.4 }) }) } // bị quái che kín vẫn thấy mình ở đâu
    tops.push(() => { const yy = y * PY; if (!self) label(nameOf(id), x, yy - 74, 14, A.COL[role]); if (down) { label(`${q[13]}`, x, yy - 34, 17, '#ff8a7a'); hpBar(x, yy - 30, 40, q[9], '#8ff0c4') } else if (!self || q[3] < q[4]) hpBar(x, yy - 70, 36, q[3] / q[4], '#c8322b'); })
  }
  list.sort((a, b) => a[0] - b[0]).forEach(l => l[1]())
  if (input.build >= 0 && playing() && (input.drag || touch)) A.ring(mx, my, S.BUILD_REACH, '#cdbb90', 0.45)
  if (input.build === 3 && playing()) { const b = growAt(), c = b && S.growCost(b.k, b.lv, mine()[12], G.stats?.bcost); if (b) { A.ring(b.x, b.y, 34, c && afford(c) ? '#78e68c' : '#ff5a3a', 0.9); if (c && b.k) A.ring(b.x, b.y, S.TOWER[b.lv + 1].range, '#cdbb90', 0.3); tops.push(() => label(c ? `Lên ${S.TIER[b.k][b.lv + 1]}: ${['gỗ', 'đá', 'ngọc'].map((n, i) => c[i] ? `${c[i]} ${n}` : '').filter(Boolean).join(' ')}` : `${S.TIER[b.k][b.lv]}, cấp cao nhất`, b.x, b.y * PY - (b.k ? 104 : 60), 15, c && afford(c) ? '#b8ffb0' : '#ffb0a0')) } }
  else if (input.build >= 0 && playing() && !mine()?.[6]) { const [x, y] = ghost(), ok = S.canBuild(G, x, y) && hyp(x - me.x, y - me.y) <= S.BUILD_REACH && canPay(input.build); A.rect(ok ? '#78e68c' : '#ff3c28', x - 20, (y - 20) * PY, 40, 40 * PY, 0.38); if (input.build === 1) A.ring(x, y, S.TOWER[1].range, '#cdbb90', 0.35, 1.5); A.alpha(0.6); drawBuild({ k: input.build, x, y, lv: 1, dir: wallDir(x, y, input.rot) }, t); A.alpha(1) }
  if (playing() && !mine()?.[6]) aimDraw(mx, my, t)
  sounds(now, L, me, z, mons)

  G.lights = lights; A.R.camera(W, H, 1, 0, 0)
  if (!calm && !lite) for (let i = 0; i < 4; i++) { const r = 300 * z, X = ((i * 397 + t * (9 + i * 3) - cx * z * 0.9) % (W + r * 2) + W + r * 2) % (W + r * 2) - r, Y = ((i * 263 - cy * PY * z * 0.9) % (H + r) + H + r) % (H + r) - r / 2; A.puff('150,165,190', X, Y, r, r * 0.45, 0.07 + nk * 0.03) } // sương trôi
  world(); if (vis(C, C, 200)) A.flames(C, C, calm ? 2 : t, fire * 0.8, 0.86, 16)
  G.shots = G.shots.filter(s => {
    if (!paused && s.home) { const q = { x: s.x, y: s.y, vx: Math.cos(s.a), vy: Math.sin(s.a) }; S.steer(q, mons, dt); s.a = Math.atan2(q.vy, q.vx) }
    if (!paused && s.ret && s.life < s.half) { if (!s.back) { s.back = 1; s.hits = [] } const h = s.own === meId ? [0, mx, my] : L.pm.get(s.own); if (h) { s.a = Math.atan2(h[2] - s.y, h[1] - s.x); if (hyp(h[1] - s.x, h[2] - s.y) < 26) return false } }
    if (!paused) { s.x += Math.cos(s.a) * s.v * dt; s.y += Math.sin(s.a) * s.v * dt; s.life -= dt }
    if (s.life <= 0) return false
    if (s.kind !== 2) for (const m of mons) if (Math.abs(m[0] - s.x) < 70 && Math.abs(m[1] - s.y) < 70 && hyp(m[0] - s.x, m[1] - s.y) < m[2] + (s.wide || 6) && !s.hits?.includes(m[3])) { (s.hits ??= []).push(m[3]); if (s.mine) impact(m[3]); if ((s.pierce = (s.pierce || 0) - 1) < 0) return false }
    if (s.kind === 2 && (hyp(s.x - C, s.y - C) < 30 || G.builds.some(b => b.k !== 2 && hyp(b.x - s.x, b.y - s.y) < 20))) return false
    if (vis(s.x, s.y)) drawShot(s); return true
  })
  G.fx = G.fx.filter(f => {
    f.t += dt; if (f.t > f.life) return false
    f.x += f.vx * dt; f.y += f.vy * dt; const u = f.t / f.life, a = 1 - u
    if (f.k === 'dot') { if (!f.up) f.vy += 300 * dt; const v = Math.min(1, a * 2); if (f.solid) A.disc(f.col, f.x, f.y, 1.2 + a * 2.6, 1.2 + a * 2.6, v); else A.puff(f.col, f.x, f.y, 3 + a * 6, 3 + a * 6, v) }
    else if (f.k === 'lick') { const r = f.r * (0.4 + a * 0.6); A.puff(f.col, f.x, f.y, r * 0.7, r * 1.35, a * 0.5); A.puff('255,220,150', f.x, f.y + r * 0.3, r * 0.32, r * 0.7, a * 0.5) }
    else if (f.k === 'plume') { const w = Math.sin(f.t * 3.2 + f.seed); A.shard(f.x + w * 9, f.y, f.r, f.r * 0.36, w * 0.7 + 0.3, f.col, Math.min(1, a * 2) * 0.9, f.hot ? 1 : 0) }
    else if (f.k === 'moth') { const w = Math.abs(Math.sin(f.t * 15 + f.seed)), X = f.x + Math.sin(f.t * 4 + f.seed) * 10, al = Math.min(1, a * 3); A.puff('110,255,210', X, f.y, 9, 9, al * 0.3); for (const q of [1, -1]) { A.shard(X + q * f.r * 0.5 * w, f.y - 2, f.r * 0.9, f.r * 0.5 * (0.25 + w), 1.57 - q * 0.8 * w, f.col, al); A.shard(X + q * f.r * 0.35 * w, f.y + 2, f.r * 0.6, f.r * 0.4 * (0.25 + w), 1.57 + q * 0.7 * w, f.col, al * 0.8) } }
    else if (f.k === 'txt') { A.alpha(Math.min(1, a * 2)); label(f.s, f.x, f.y, f.size || 14, f.col); A.alpha(1) }
    else if (f.k === 'ring') A.ring(f.x, f.y, f.r * (1 - a * a), f.col, a, 5)
    else if (f.k === 'arc') { A.crescent(f.id === meId ? mx : f.x, f.id === meId ? my : f.y, f.r, f.a, u, f.col) }
    else if (f.k === 'stab') { const X = f.id === meId ? mx : f.x, Y = f.id === meId ? my : f.y, r0 = f.r * 0.25, r1 = f.r * Math.min(1, 0.55 + u * 2), q = (r, w, c, al) => A.streak(X + Math.cos(f.a) * r0, (Y + Math.sin(f.a) * r0) * PY - 22, X + Math.cos(f.a) * r, (Y + Math.sin(f.a) * r) * PY - 22, w, c, al, 1); q(r1, 20 * a, f.col, a * 0.5); q(r1, 6 * a, '#fff', a) }
    else if (f.k === 'zap') { for (let i = 2; i < f.path.length; i += 2) { const [ax, ay, bx, by] = [f.path[i - 2], f.path[i - 1] * PY - 26, f.path[i], f.path[i + 1] * PY - 20], n = 5; let px = ax, py = ay; for (let j = 1; j <= n; j++) { const e = j < n ? 13 : 0, qx = lerp(ax, bx, j / n) + rnd(-e, e), qy = lerp(ay, by, j / n) + rnd(-e, e); A.streak(px, py, qx, qy, 9, '70,150,255', a * 0.5, 1); A.streak(px, py, qx, qy, 2.4, '#e4f4ff', a, 1); px = qx; py = qy } A.puff('120,190,255', bx, by, 24, 24, a) } }
    else if (f.k === 'tie') { const n = 9, y1 = f.y * PY - 24, y2 = f.y2 * PY - 24, h = f.ty === 1 ? u : 0, cl = ['#c9d3de', '170,80,255', '', '255,90,60'][f.ty]; for (let i = 0; i < n; i++) { const p = i / n, q = (i + 1) / n, w = f.ty === 1 ? 12 : 0, P1 = [lerp(f.x, f.x2, p), lerp(y1, y2, p) + Math.sin(p * 9 + u * 12) * w], P2 = [lerp(f.x, f.x2, q), lerp(y1, y2, q) + Math.sin(q * 9 + u * 12) * w]; if (f.ty === 0) { if (q < a * 1.2) { A.streak(...P1, ...P2, 6, '#2a2c33', a * 1.5); A.streak(...P1, ...P2, i % 2 ? 3.4 : 1.6, '#c9d3de', a * 1.5) } } else A.soft(...P1, ...P2, f.ty === 1 ? 14 : 6, cl, a) } if (f.ty === 1) for (let i = 0; i < 3; i++) { const p = clamp(h * 1.4 - i * 0.16, 0, 1); A.puff('215,150,255', lerp(f.x, f.x2, p), lerp(y1, y2, p) + Math.sin(p * 9 + u * 12) * 12, 13, 13, a) } }
    else if (f.k === 'toss') { const X = lerp(f.x, f.x2, u), Y = lerp(f.y, f.y2, u) * PY - 26; A.streak(lerp(f.x, f.x2, Math.max(0, u - 0.5)), lerp(f.y, f.y2, Math.max(0, u - 0.5)) * PY - 26, X, Y, 5, '190,220,255', 0.5, 1); A.soft(lerp(f.x, f.x2, Math.max(0, u - 0.6)), lerp(f.y, f.y2, Math.max(0, u - 0.6)) * PY - 26, X, Y, 22, '120,180,255', 0.8); A.puff('130,190,255', X, Y, 40, 32, 0.8); A.disc('#8a94a6', X, Y, 17, 13, 1); A.disc('#b98a3d', X, Y, 11, 8, 1); A.disc('#4fa8ff', X, Y, 5, 4, 1); A.wind(X, Y / PY, 24, t * 30, '#e4f0ff', 0.9) }
    else if (f.k === 'gale') { f.vx *= 1 - dt; A.streak(f.x - f.vx * 0.11, f.y - f.vy * 0.11, f.x, f.y, 3.4, f.col, a * 0.75, 1) }
    else if (f.k === 'aim' || f.k === 'rail') { const me2 = f.id === meId && f.k === 'aim', X = me2 ? mx : f.x, Y = me2 ? my : f.y, x1 = X + Math.cos(f.a) * f.r, y1 = (Y + Math.sin(f.a) * f.r) * PY - 24, x0b = X + Math.cos(f.a) * 34, y0b = (Y + Math.sin(f.a) * 34) * PY - 24; if (f.k === 'aim') { A.streak(x0b, y0b, x1, y1, 2.5 + u * 3, '#ff5a3a', 0.35 + u * 0.5, 1); A.puff('255,160,80', x0b, y0b, 20 + u * 40, 20 + u * 40, u) } else { A.soft(x0b, y0b, x1, y1, f.w * 2.2 * a, '255,120,40', a); A.soft(x0b, y0b, x1, y1, f.w * a, '255,215,140', a); A.streak(x0b, y0b, x1, y1, f.w * 0.35 * a, '#fff', a, 1) } }
    else if (f.k === 'smoke') A.smoke(f.x, f.y, f.r * (0.6 + u * 1.3), f.rot + u, f.col, Math.min(1, u * 8) * a * 0.55)
    else if (f.k === 'spark') { f.vx *= 1 - dt * 2; f.vy += 260 * dt; A.streak(f.x - f.vx * 0.06, f.y - f.vy * 0.06, f.x, f.y, 2.2, f.col, Math.min(1, a * 2), 1) }
    else if (f.k === 'shard') { f.vy += 160 * dt; A.shard(f.x, f.y, f.r * (0.5 + a), 2.6, Math.atan2(f.vy, f.vx), f.col, a) }
    else if (f.k === 'rock') { f.vy += 720 * dt; f.rot += dt * 9; A.shard(f.x, f.y, f.r * 1.3, f.r, f.rot, f.col, Math.min(1, a * 4), 0) }
    else if (f.k === 'flare') A.flare(f.x, f.y, f.r * (0.5 + u * 0.7), u, f.col, a)
    else if (f.k === 'icon') A.emblem(f.i, f.x, f.y, f.r * (u < 0.15 ? 1.6 - u * 4 : 1), f.col, Math.min(1, a * 2))
    else if (f.k === 'beam') { const q = f.pid && (f.pid === meId ? [0, mx, my] : L.pm.get(f.pid)); A.beam(q ? q[1] : f.x, (q ? q[2] : f.y) + 6, f.w * (0.4 + a * 0.6), f.h, f.col, a) }
    else if (f.k === 'flash') A.puff(f.col, f.x, f.y * PY, f.r * 1.4, f.r * PY * 1.4, a * 0.8)
    else if (f.k === 'dust') A.disc('120,104,86', f.x, f.y * PY, 3 + u * 9, 2 + u * 6, a * 0.16)
    else if (f.k === 'ghost') A.unit(heroName(f.role, f.wp), f.x, f.y, f.f, A.clip(heroName(f.role, f.wp), 'walk', 0.3), { alpha: a * 0.4 })
    else if (f.k === 'bolt') A.bolt(f.x, f.y, u, f.seed)
    else if (f.k === 'boom') { for (let i = 0; i < 13; i++) { const q = i * 2.4, e = f.r * (0.25 + u * 0.75) * ((i % 3 + 1) / 3), m = f.r * 0.42 * (0.6 + a * 0.6); A.puff(i % 3 ? f.col : '255,215,150', f.x + Math.cos(q) * e, (f.y + Math.sin(q) * e) * PY - u * 34, m, m, a * 0.3) } A.ring(f.x, f.y, f.r * Math.sqrt(u), '#ffc98a', a) }
    return true
  })
  tops.forEach(f => f())
  for (const [, ty, x, y, , , , nm] of [...L.Q || [], ...(L.U?.[4] || []).map(q => [0, 1, q[0], q[1], 0, 0, 0, 'Phong Ấn']), ...L.M.filter(m => MONS[m[1]].fixed).map(m => [0, 0, m[2], m[3], 0, 0, 0, MONS[m[1]].name]), ...L.P.filter(q => L.U?.[0] === 'share' && q[0] === L.U[3]).map(q => [0, 1, q[1], q[2], 0, 0, 0, 'Gộp lại'])]) if (!vis(x, y, -70)) { // mũi tên chỉ đường tới sự kiện ngoài màn hình
    const a = Math.atan2((y - cy) * PY, x - cx), ex = Math.min((W / 2 - 46) / z / Math.abs(Math.cos(a) || 0.01), (H / 2 - (touch ? 90 : 105)) / z / Math.abs(Math.sin(a) || 0.01)), X = cx + Math.cos(a) * ex, Y = cy * PY + Math.sin(a) * ex, col = ['#b478ff', '#ffd879', '#ff6a4a', '#ff6a4a'][ty]
    A.puff(col === '#ffd879' ? '255,216,121' : ty ? '255,90,50' : '170,90,255', X, Y, 26, 26, 0.5 + Math.sin(t * 5) * 0.2); for (const e of [2.5, -2.5]) A.streak(X + Math.cos(a) * 11, Y + Math.sin(a) * 11, X + Math.cos(a + e) * 11, Y + Math.sin(a + e) * 11, 4, col)
    label(`${nm || S.QUESTS[ty].name} ${Math.round(hyp(x - me.x, y - me.y) / 20)}m`, clamp(X, x0 + 60, x1 - 60), Y + (Math.sin(a) > 0 ? -16 : 30), 13, col)
  }
  A.R.end()
  if (now - lastMap > 100) { lastMap = now; minimap(L, me) }
}
const TOP = [0, 59, 62, 72, 80] // độ cao bệ súng của từng cấp trụ
function drawBuild(b, t) {
  if (b.k !== 2) A.shadow(b.x, b.y, b.k === 0 ? 24 : 27 + (b.lv || 1) * 3)
  if (b.k === 0) A.prop('wall' + (b.dir || 'h') + b.lv, b.x, b.y + (b.dir === 'h' ? 5 : 0))
  if (b.k === 1) { A.prop('tower' + b.lv, b.x, b.y + 4); A.prop((b.lv > 2 ? 'cannon_' : 'ballista_') + ((Math.round((b.aim ?? 1.57) / 6.2832 * 16) % 16) + 16) % 16, b.x, b.y + 4, 0.8 + b.lv * 0.04, TOP[b.lv]); if (b.lv === 3) A.flames(b.x, b.y + 8, t + b.x, 0.3, 0.22, 5); if (b.lv === 4) { A.puff('170,70,255', b.x, b.y * PY - 40, 34, 46, 0.35 + Math.sin(t * 3 + b.x) * 0.12); for (let i = 0; i < 3; i++) { const q = t * 1.4 + i * 2.09; A.flare(b.x + Math.cos(q) * 32, b.y * PY - 44 + Math.sin(q) * 12, 8, q, '#d09aff', 0.8) } } }
  if (b.k === 2) A.prop('trap', b.x, b.y)
  if (b.k === 3) { A.prop('forge', b.x, b.y); A.flames(b.x, b.y - 30 / A.PY, t + b.x, 0.5, 0.42, 12) }
  if (b.k === 4) { A.prop('tesla', b.x, b.y); const Y = b.y * PY - 46; A.puff('100,180,255', b.x, Y, 30, 30, 0.6 + Math.sin(t * 17) * 0.2); for (let i = 0; i < 2; i++) { const q = Math.floor(t * 12 + i * 5) * 2.4; A.streak(b.x, Y, b.x + Math.cos(q) * 20, Y + Math.sin(q) * 14, 2, '#cfeaff', 0.9, 1) } }
}
// Tiếng quái gầm gừ quanh người chơi, nhạc theo tình hình trận đánh
let moan = 0
function sounds(now, L, me, z, mons) {
  if (paused) return; Snd.listen(me.x, me.y, W / z * 0.6); if (now < moan) return; moan = now + 350 + Math.random() * 700
  const p = mine(); Snd.scene(!L.ph ? 0 : L.M.some(m => MONS[m[1]].boss) ? 2 : 1, clamp(mons.length / 60, 0, 1), clamp(1.4 - hyp(me.x - C, me.y - C) / 420, 0, 1), p && !p[6] && p[3] < p[4] * 0.3)
  const m = mons[Math.random() * mons.length | 0]; if (m) vox(m[3].ty, 'say', m[0], m[1])
}
function minimap(L, me) {
  const k = 240 / S.SIZE, dot = (x, y, r, c) => { map.fillStyle = c; map.beginPath(); map.arc(x * k, y * k, r, 0, 7); map.fill() }
  map.fillStyle = L.ph ? '#14141d' : '#2b2a22'; map.fillRect(0, 0, 240, 240)
  for (const n of G.nodes) if (n.ty === 3) dot(n.x, n.y, n.r * k, '#29484a'); else if (n.hp > 0 && n.ty < 2) dot(n.x, n.y, 2.3, n.ty ? '#7d8088' : '#5f4a35'); else if (n.ty > 4) dot(n.x, n.y, 5, ['#ff6a5a', '#ffe08a', '#9a7aff', '#d8a070'][n.ty - 5])
  for (const c of G.camps) if (G.nodes.some(n => n.ty === 2 && n.hp > 0 && hyp(n.x - c[0], n.y - c[1]) < 60)) dot(c[0], c[1], 8, '#e3b341')
  for (const b of G.builds) dot(b.x, b.y, 2.5, '#d8cfb8')
  for (const q of L.Q || []) dot(q[2], q[3], 11 + Math.sin(performance.now() / 200) * 2, ['#a35cff', '#ffd879', '#ff5a3a', '#ff5a3a'][q[1]])
  dot(C, C, 9, '#ff7a2e'); for (const m of L.M) dot(m[2], m[3], MONS[m[1]].boss ? 12 : m[1] === 4 ? 6.5 : 4, '#d3222a')
  for (const p of L.P) if (p[6] !== 2) { const s = p[0] === meId; dot(s ? me.x : p[1], s ? me.y : p[2], s ? 8 : 7, '#fff'); dot(s ? me.x : p[1], s ? me.y : p[2], s ? 6 : 5, p[6] ? '#2b2130' : A.COL[p[12]]) }
}

// ---------- Giao diện ----------
let toastT
function toast(s, small) { const e = $('toast'); e.textContent = s; e.className = small ? 'on small' : 'on'; clearTimeout(toastT); toastT = setTimeout(() => { e.className = small ? 'small' : '' }, 2300) }
const teamEls = new Map() // khung máu đồng đội
function hud() {
  set($('fps'), `${Math.round(fps)} fps${!solo && srvLag > 120 ? `, máy chủ chậm ${srvLag}ms` : ''}`)
  const L = G?.last, p = mine(); if (!L || !p) return
  const kd = S.kindOf(L.n), left = L.q + L.M.filter(m => !MONS[m[1]].boss).length
  set($('phase'), L.ph ? `Đợt ${L.n}/${S.WAVES}` : L.n ? 'Nghỉ' : 'Chuẩn bị')
  const l = Math.ceil(L.l); set($('time'), L.ph && !kd ? 'Hạ trùm!' : `${Math.floor(l / 60)}:${String(l % 60).padStart(2, '0')}`)
  set($('left'), L.ph ? `${S.KIND[kd]}, còn ${left} quái` : `Sắp tới đợt ${L.n + 1}: ${S.KIND[S.kindOf(L.n + 1)]}`)
  $('fireBar').firstElementChild.style.transform = `scaleX(${L.f / S.FIRE_MAX})`; set($('fireBar').lastElementChild, `Lửa ${L.f}`)
  const T = G.tree[meId]; document.querySelectorAll('#res b').forEach((b, i) => set(b, String(i < 3 ? L.r[i] : T?.gold ?? 0)))
  document.querySelectorAll('[data-b]').forEach((b, i) => { const c = S.buildCost(i, p[12], towers(), G.stats?.bcost), txt = `${c[0]} gỗ${c[1] ? ` ${c[1]} đá` : ''}`; if (b.dataset.v !== txt) { b.dataset.v = txt; b.textContent = i ? BUILDS[i].name : ''; if (!i) { const w = document.createElement('span'); b.append(w) } const s = document.createElement('small'); s.textContent = txt; b.append(s) } if (!i) set(b.firstElementChild, input.build ? 'Tường' : input.rot ? 'Tường dọc' : 'Tường ngang'); b.classList.toggle('on', input.build === i); b.classList.toggle('poor', !canPay(i)) })
  $('growBtn').classList.toggle('on', input.build === 3)
  const nr = G.near && S.THINGS[G.near.ty], wait = nr ? Math.ceil((G.near.cd - performance.now()) / 1000) : 0, F = $('feed'), low = !nr && byFire() && L.f < S.FIRE_MAX - 20; F.hidden = !(nr || low) || !!p[6]
  if (!F.hidden) { const ic = nr ? ['well', 'shrine', 'gate', 'mortar'][G.near.ty - 5] : 'flame'; if (F.dataset.v !== ic) { F.dataset.v = ic; F.querySelector('i').innerHTML = A.svg(ic, nr ? '#ffe2a0' : '#ff9a4a') } set(F.querySelector('b'), nr ? nr.use : 'Thêm củi'); set(F.querySelector('small'), nr ? wait > 0 ? `${nr.name}, chờ ${wait}s` : G.near.ty === S.MORTAR ? `${nr.name}, ${S.SHELL} đá` : nr.name : `${S.FEED_COST} gỗ`); F.classList.toggle('poor', nr ? wait > 0 : L.r[0] < S.FEED_COST) }
  const rich = T && ITEMS.some((q, i) => T.bag[i] < q.max && T.gold >= itemCost(i, T.bag[i])); set($('ups').lastElementChild, `${T?.gold ?? 0} vàng`); $('ups').classList.toggle('on', !!rich)
  const pots = T?.pot || 0; set($('pot').querySelector('i'), String(pots)); $('pot').classList.toggle('lock', !pots); $('pot').classList.toggle('need', pots > 0 && !p[6] && p[3] < p[4] * 0.4)
  document.querySelectorAll('[data-s]').forEach((b, i) => {
    const K = arms(p[12], p[14]).skills[i], has = !i || G.stats?.[i === 1 ? 'e' : 'r'], key = p[12] + '.' + p[14] + '.' + i + '.' + (G.tree[meId]?.ranks || ''); if (b.dataset.v !== key) { b.dataset.v = key; b.querySelector('span').innerHTML = A.svg(K.icon, A.COL[p[12]]); b.title = `${K.name}: ${K.note}\n` + facts(p[12], i, G.stats || statsOf(p[12], emptyTree(), [], p[14]), baseDmg(p[12], G.stats, p[14])).map(f => f.join(': ')).join('\n'); b.setAttribute('aria-label', K.name) }
    b.classList.toggle('lock', !has); const cd = has ? clamp(p[7][i] / K.cd, 0, 1).toFixed(2) : '0'; if (b.dataset.c !== cd) { b.dataset.c = cd; b.style.setProperty('--cd', cd) } const cc = input.cast?.by === 'pad' && input.cast.k === i; b.classList.toggle('blood', p[7][i] > 0 && !!bleedable(p, i)); b.classList.toggle('aim', cc); set(b.querySelector('b'), cc && input.cast.pull ? 'Hủy' : has && p[7][i] > 0 ? String(Math.ceil(p[7][i])) : '')
  })
  $('orb').style.setProperty('--hp', clamp(p[3] / p[4], 0, 1)); set($('orb').lastElementChild, `${p[3]}/${p[4]}`)
  if (T) { set($('lv'), `Cấp ${T.lv}` + (L.b ? `, phép ${L.b}s` : '')); $('xp').firstElementChild.style.transform = `scaleX(${clamp(T.xp, 0, 1)})`; set($('treeBtn').querySelector('i'), T.pts ? String(T.pts) : ''); $('treeBtn').classList.toggle('has', T.pts > 0) }
  set($('hit'), input.build >= 0 ? 'Đặt' : 'Đánh')
  const U = L.U, ub = $('ult'); ub.hidden = !U
  if (U) { const T = S.TEAM[U[0]], held = U[0] === 'cage', me1 = U[3] === meId; ub.style.setProperty('--c', UCOL[U[0]][0]); set(ub.children[0], `${T.name}, ${Math.ceil(U[1])}s`); set(ub.children[1], held ? me1 ? 'Mình bị nhốt, chờ đồng đội đập lồng!' : `${nameOf(U[3]) || 'Đồng đội'} bị nhốt! ${T.tip}` : U[0] === 'share' && me1 ? 'Trúng mình rồi! Đứng yên cho cả nhóm vào vòng' : U[0] === 'seal' && U[4].length < 2 ? 'Đứng vào vòng để phá thế trùm' : U[0] === 'pillar' ? `Đập hết Cột Hồn, còn ${U[5]}. Trùm đang gần như bất tử` : T.tip); ub.children[2].style.transform = `scaleX(${clamp(U[1] / T.t, 0, 1)})`; const bb = $('boss'), tp = bb.offsetTop + bb.offsetHeight + 6 + 'px'; if (bb.offsetHeight && ub.style.top !== tp) ub.style.top = tp } // nằm sát dưới thanh máu trùm
  const bs = L.M.filter(m => MONS[m[1]].boss).slice(0, 3), sig = bs.map(b => b[0]).join(); $('boss').hidden = !bs.length
  if ($('boss').dataset.v !== sig) { $('boss').dataset.v = sig; $('boss').replaceChildren(...bs.map(b => { const e = document.createElement('div'), n = document.createElement('span'); n.textContent = MONS[b[1]].name; e.append(n, document.createElement('i')); return e })) }
  bs.forEach((b, i) => { $('boss').children[i].lastElementChild.style.transform = `scaleX(${b[4] / 100})` })
  for (const q of L.P) {
    let e = teamEls.get(q[0]); if (!e) { e = document.createElement('div'); e.append(document.createElement('span'), document.createElement('i')); teamEls.set(q[0], e); $('team').append(e) }
    e.style.borderColor = A.COL[q[12]]; e.style.opacity = q[6] === 2 ? 0.45 : 1
    set(e.firstChild, (q[6] === 2 ? 'Rớt mạng: ' : q[6] ? 'Gục: ' : q[0] === meId && !solo && ping ? `${ping}ms ` : '') + nameOf(q[0])); e.lastChild.style.transform = `scaleX(${q[3] / q[4]})`
  }
  for (const [id, e] of teamEls) if (!L.pm.has(id)) { e.remove(); teamEls.delete(id) }
}
$('bar').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !playing() || performance.now() - dragged < 60) return; b.blur(); if (b.dataset.b) pickBuild(+b.dataset.b); else if (b.id === 'growBtn') pickBuild(3); else shop() })
$('feed').addEventListener('pointerdown', e => { e.preventDefault(); useNear() }); $('feed').addEventListener('click', e => { if (!e.detail) useNear() })
$('pot').innerHTML = A.svg(POT.icon, '#ff6a55') + '<i></i><kbd>H</kbd>'; $('pot').addEventListener('pointerdown', e => { e.preventDefault(); if (playing()) conn.send({ t: 'pot' }) })
$('treeBtn').onclick = () => openTree()

function panel(h, fill, acts) {
  treeOpen = null; shopOpen = 0; $('panel').className = ''; $('panel').hidden = false; input.keys.clear(); input.down = input.hit = false; $('panel').querySelector('h2').textContent = h
  const b = $('body'); b.replaceChildren(); fill(b)
  $('acts').replaceChildren(...acts.map(([t, f, main]) => { const e = document.createElement('button'); e.textContent = t; if (main) e.className = 'main'; e.onclick = f; return e }))
}
function closePanel() { $('panel').hidden = true; treeOpen = null; shopOpen = 0 }
// ---------- Cây kỹ năng ----------
let treeOpen = null, pick = 0, armed = false // armed: người chơi đã tự chọn ô, chạm lần nữa vào ô đó là học
function openTree(role, wv) { // có role: xem trước ở sảnh. Không có: cây của mình trong ván
  if (treeOpen) return closePanel()
  const q = mine(), r = role ?? q?.[12], w = role !== undefined ? wv || 0 : q?.[14]; if (r === undefined || G?.over) return
  pick = 0; armed = false; panel(`Cây kỹ năng ${ROLES[r].name}`, () => {}, [['Đóng', closePanel]]); $('panel').className = 'tree'; treeOpen = { role: r, w, view: role !== undefined }; drawTree()
}
// Cộng điểm hiện ngay trên máy mình, máy chủ xác nhận sau
function learn(k) {
  const T = G?.tree[meId], role = mine()?.[12]; if (!T || T.pts < 1 || !canLearn(role, T.ranks, k)) return
  conn.send({ t: 'learn', k }); T.ranks = [...T.ranks]; T.ranks[k]++; T.pts--; G.learn.push({ k, to: T.ranks[k], t: performance.now() }); G.stats = statsOf(role, T.ranks, T.bag, mine()[14])
  au('learn'); hud(); drawTree(); $('body').querySelectorAll('.node')[k]?.classList.add('pop')
}
let treeSig = '', treeImg = null
const baseDmg = (role, s, w) => (arms(role, w).pow || arms(role, w).dmg) * (1 + 0.15 * (G?.last?.u?.[0] || 0) + (s?.dmg || 0))
function drawTree() {
  const { role, view } = treeOpen, w = treeOpen.w = view ? treeOpen.w : mine()?.[14] ?? treeOpen.w, arm = arms(role, w), T = view ? { pts: 0, lv: 1, ranks: emptyTree() } : G.tree[meId]; if (!T) return
  const sig = [role, w, view, pick, T.pts, T.lv, T.ranks, G?.last?.u?.[0]].join(); if (sig === treeSig && $('body').querySelector('.tw')) return // chỉ có điểm kinh nghiệm đổi thì giữ nguyên nút, để cú bấm không bị mất
  treeSig = sig
  const D = TREES[role], b = $('body'), mk = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e }, can = i => T.pts > 0 && canLearn(role, T.ranks, i)
  const wrap = mk('div', 'tw'), side = mk('div', 'side'), img = treeImg?.kind === role ? treeImg : mk('img'); if (img !== treeImg) { img.src = `img/portrait${role}.webp?v=6`; img.alt = ''; img.kind = role; treeImg = img } side.append(img); if (!view) side.append(mk('b', 'pts', `${T.pts} điểm`), mk('span', '', `Cấp ${T.lv}`))
  const qb = mk('button', 'qskill' + (pick < 0 ? ' on' : '')); qb.innerHTML = A.svg(arm.skills[0].icon, A.COL[role]); qb.append(mk('span', '', `Q ${arm.skills[0].name}`)); qb.onclick = () => { pick = -1; drawTree() }; side.append(qb)
  const grid = mk('div', 'grid'), nm = n => n.st.e ? arm.skills[1].name : n.st.r ? arm.skills[2].name : n.name
  D.cols.forEach((c, x) => { const col = mk('div', 'col'); col.append(mk('h3', '', c)); for (let y = 0; y < 4; y++) { const i = x * 4 + y, n = D.nodes[i], e = mk('button', 'node' + (T.ranks[i] ? ' own' : '') + (can(i) ? ' can' : '') + (pick === i ? ' pick' : '') + (y === 3 ? ' key' : '') + (n.st.e || n.st.r ? ' act' : '') + (y && !T.ranks[i - 1] ? ' shut' : '')); e.style.setProperty('--c', A.COL[role]); e.innerHTML = A.svg(A.nodeIcon(role, i, n.st, arm), T.ranks[i] ? A.COL[role] : '#8b8171'); e.append(mk('i', '', `${T.ranks[i]}/${n.max}`)); e.setAttribute('aria-label', `${nm(n)}, cấp ${T.ranks[i]} trên ${n.max}`); e.onclick = () => { if (armed && pick === i && can(i)) learn(i); else { armed = true; pick = i; drawTree() } }; col.append(e) } grid.append(col) })
  // Bảng chi tiết: chiêu thì liệt kê số liệu cấp này so với cấp sau, ô cộng chỉ số thì ghi tổng đang có
  const n = D.nodes[pick], info = mk('div', 'info'), txt = mk('div'), k = pick < 0 ? 0 : n.st.e ? 1 : n.st.r ? 2 : -1
  if (k >= 0) {
    const K = arm.skills[k], rank = pick < 0 ? 1 : T.ranks[pick], next = pick >= 0 && rank > 0 && rank < n.max, now = [...T.ranks], then = [...T.ranks]; if (pick >= 0) { now[pick] = Math.max(1, rank); then[pick] = rank + 1 }
    const F = r => { const s = statsOf(role, r, T.bag, w); return facts(role, k, s, baseDmg(role, s, w)) }, A1 = F(now), B1 = next ? F(then) : A1, dl = mk('div', 'facts')
    for (const [l, v] of B1) { const o = A1.find(f => f[0] === l)?.[1], e = mk('span', o !== v ? 'more' : ''); e.append(mk('small', '', l), mk('b', '', o === v ? v : o ? `${o.split(' ')[0]} → ${v}` : v)); dl.append(e) }
    txt.append(mk('b', '', `${K.name} (chiêu ${'QER'[k]}${pick < 0 ? ', có sẵn' : rank ? `, cấp ${rank}${next ? ` → ${rank + 1}` : ''}` : ''})`), mk('p', '', K.note + '.'), dl); if (K.perk) txt.append(mk('p', 'perk' + (rank >= 3 ? ' on' : ''), `Cấp 3: ${K.perk}.`))
  } else { const rank = T.ranks[pick]; txt.append(mk('b', '', n.name), mk('p', '', (n.max > 1 ? grown(n, Math.max(1, rank)) : n.note) + '.')); if (n.max > 1 && rank && rank < n.max) txt.append(mk('p', 'perk on', `Cấp sau: ${grown(n, rank + 1)}.`)) }
  info.append(txt)
  if (!view && pick >= 0) { const full = T.ranks[pick] >= n.max, l = mk('button', 'main', full ? 'Đã tối đa' : pick % 4 && !T.ranks[pick - 1] ? 'Cần học ô phía trên' : T.pts < 1 ? 'Hết điểm' : 'Học'); l.disabled = !can(pick); l.onclick = () => learn(pick); info.append(l) }
  wrap.append(side, grid); b.replaceChildren(wrap, info)
}
const para = t => { const p = document.createElement('p'); p.textContent = t; return p }
// ---------- Cửa hàng ----------
let shopOpen = 0, shopTab = 0, shopSig = ''
function shop(tab = shopTab) { if (!G?.last || G.over) return; panel('Cửa hàng', () => {}, [['Đóng', closePanel]]); $('panel').className = 'shop'; shopOpen = 1; shopTab = tab; shopSig = ''; drawShop() }
function drawShop() {
  const T = G.tree[meId], p = mine(), L = G.last; if (!T || !p) return
  const sig = [shopTab, T.gold, T.bag, T.own, T.pot, p[14], L.u, shopTab === 2 ? L.r[2] : 0].join('|'); if (sig === shopSig) return; shopSig = sig
  const mk = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e }, b = $('body'), tabs = mk('div', 'tabs'), list = mk('div', 'goods')
  ;['Đồ của mình', 'Vũ khí', 'Cả nhóm', 'Cánh'].forEach((n, i) => { const e = mk('button', i === shopTab ? 'on' : '', n); e.onclick = () => { shopTab = i; au('click'); drawShop() }; tabs.append(e) })
  tabs.append(mk('b', '', shopTab === 2 ? `${L.r[2]} ngọc` : `${T.gold} vàng`))
  const row = (icon, name, lv, note, price, can, act) => { const e = mk('button', 'good'); e.innerHTML = A.svg(icon, A.COL[p[12]]); const q = mk('span'), h = mk('b', '', name); if (lv) h.append(mk('i', '', lv)); q.append(h, mk('small', '', note)); e.append(q, mk('em', can ? '' : 'poor', price)); e.disabled = !act; if (act) e.onclick = () => { if (can) act(); else { toast(shopTab === 2 ? 'Chưa đủ ngọc' : 'Chưa đủ vàng', 1); au('nope') } }; list.append(e) }
  if (shopTab === 0) {
    row(POT.icon, POT.name, `${T.pot}/${POT.max}`, POT.note + (touch ? '' : ' (phím H)'), T.pot >= POT.max ? 'Đầy túi' : `${POT.cost} vàng`, T.gold >= POT.cost, T.pot < POT.max && (() => conn.send({ t: 'buy', k: 9 })))
    ITEMS.forEach((q, i) => { const lv = T.bag[i], full = lv >= q.max, c = itemCost(i, lv); row(q.icon, q.name, `${lv}/${q.max}`, q.note + (lv ? `. Đang có ${grown(q, lv).match(/\d+(,\d+)?%/)[0]}` : ''), full ? 'Tối đa' : `${c} vàng`, T.gold >= c, !full && (() => conn.send({ t: 'buy', k: i }))) })
  }
  if (shopTab === 1) ROLES[p[12]].weapons.forEach((W, w) => {
    const on = p[14] === w, own = T.own[w], e = mk('div', 'arm' + (on ? ' on' : '')), h = mk('b', '', W.name), k = mk('div', 'kit'), a = mk('button', on || !own && T.gold < WEAPON_COST ? '' : 'main', on ? 'Đang dùng' : own ? 'Cầm lên' : `${WEAPON_COST} vàng`); a.disabled = on
    W.skills.forEach((s, i) => { const q = mk('span'); q.innerHTML = A.svg(s.icon, A.COL[p[12]]); q.append(`${'QER'[i]} ${s.name}`); q.title = s.note; k.append(q) }); a.onclick = () => own || T.gold >= WEAPON_COST ? conn.send({ t: 'arm', w }) : (toast('Chưa đủ vàng', 1), au('nope'))
    e.append(h, a, mk('small', 'pro', 'Mạnh: ' + W.pro), mk('small', 'con', 'Yếu: ' + W.con), k); list.append(e)
  })
  if (shopTab === 3) WINGS.forEach((W, k) => {
    const lv = T.bag[WORN + 1 + k], on = T.bag[WORN] === k + 1, e = mk('button', 'good wingrow' + (on ? ' on' : lv ? '' : ' off')), i = mk('i', 'pic'), q = mk('span'), h = mk('b', '', W.name); i.style.backgroundPosition = wingPos(k); if (lv) h.append(mk('i', '', `bậc ${lv}/${WING_MAX}`)); const ok = canMix(T.bag, k), c = W.mix ? wingCost(k, lv) : 0, fuse = () => { if (T.gold >= c) conn.send({ t: 'mix', k }); else { toast('Chưa đủ vàng', 1); au('nope') } }
    q.append(h, mk('small', '', wingNote(k, lv || 1)), mk('small', 'from', W.from)); e.append(i, q, mk('em', !lv && ok ? 'cost' : '', on ? 'Cởi ra' : lv ? 'Đeo' : ok ? `Ghép ${c} vàng` : 'Chưa có')); e.disabled = !lv && !ok; e.classList.toggle('off', !lv && !ok); e.onclick = () => lv ? conn.send({ t: 'wear', k: on ? 0 : k + 1 }) : fuse(); const box = mk('div', 'wingbox'); box.append(e); list.append(box)
    if (lv && ok) { const m = mk('button', 'mixup' + (T.gold < c ? ' poor' : ''), `Nâng lên bậc ${lv + 1}: ${c} vàng`); m.onclick = fuse; box.append(m) }
  })
  if (shopTab === 2) S.UPS.forEach((u, i) => { const lv = L.u[i], full = lv >= S.UP_MAX, c = S.upCost(lv); row(['sword', 'shield', 'tower'][i], u.name, `${lv}/${S.UP_MAX}`, u.note, full ? 'Tối đa' : `${c} ngọc`, L.r[2] >= c, !full && (() => conn.send({ t: 'up', k: i }))) })
  b.replaceChildren(tabs, list)
}
function gfxButton() { const b = document.createElement('button'), s = document.createElement('small'), draw = () => { b.textContent = `Hình ảnh: ${GFX[gfx]}`; s.textContent = `Đang chạy ${Math.round(fps)} khung hình mỗi giây. Bấm để đổi nếu thấy giật.`; b.append(s) }; b.onclick = () => { gfx = (gfx + 1) % 3; store.set('localStorage', 'gfx', GFX[gfx]); quality(); draw() }; draw(); return b }
function menu() {
  const mk = (t, f) => { const b = document.createElement('button'); b.textContent = t(); b.onclick = () => { f(); b.textContent = t() }; return b }
  panel(solo ? 'Tạm dừng' : 'Menu', b => b.append(
    mk(() => muted ? 'Âm thanh: tắt' : 'Âm thanh: bật', () => { muted = !muted; Snd.mute(muted); store.set('localStorage', 'mute', muted ? '1' : '0') }),
    mk(() => tune ? 'Nhạc nền: bật' : 'Nhạc nền: tắt', () => { tune = !tune; Snd.music(tune); store.set('localStorage', 'music', tune ? '1' : '0') }),
    gfxButton(), ...(touch ? [] : [mk(() => holdCast ? 'Phím chiêu: giữ để ngắm, thả để tung' : 'Phím chiêu: bấm là tung ngay', () => { holdCast = !holdCast; store.set('localStorage', 'hold', holdCast ? '1' : '0') })]), mk(() => 'Cách chơi', help), mk(() => 'Thoát ván', quit)), [['Chơi tiếp', closePanel, 1]])
}
function help() {
  panel('Cách chơi', b => b.append(
    para(`Giữ đống lửa cháy qua ${S.WAVES} đợt quái. Cứ 5 đợt có trùm, mỗi lần một mạnh hơn. Lửa tắt là thua.`),
    para('Hạ trùm xong trời sáng, cả nhóm được nghỉ để gom gỗ đá, mua đồ và xây lại. Dọn sạch quái sớm thì đợt sau tới sớm.'),
    para('Hạ quái để có vàng và cấp. Vàng của ai người đó tiêu: mua đồ tăng chỉ số, bình máu, vũ khí mới. Ngọc dùng chung để nâng trụ và nâng cả nhóm.'),
    para('Mỗi vai có 3 vũ khí với bộ chiêu riêng. Đổi vũ khí trong Cửa hàng, điểm kỹ năng giữ nguyên.'),
    para('Hạ trùm được thưởng Cánh, mỗi trùm một loại với chỉ số khác nhau. Hạ lại cùng trùm thì cánh lên bậc. Có đủ hai bộ thì ghép được cánh mới mạnh và đẹp hơn trong Cửa hàng, mục Cánh. Bộ đã có được giữ lại cho ván sau.'),
    para('Trên bản đồ có Giếng Máu, Miếu Cổ, Cổng Dịch Chuyển, Súng Cối và thùng thuốc nổ. Đứng gần thì hiện nút dùng riêng, còn thùng nổ thì đánh hoặc bắn vào.'),
    para('Trùm mất máu tới một mức sẽ tung tuyệt kỹ, cả nhóm phải phối hợp: gộp lại, tách ra, giữ vòng phong ấn, đập Cột Hồn hoặc phá lồng cứu bạn. Làm đúng thì trùm bị choáng và chịu thêm sát thương.'),
    para('Thây Nổ phát sáng xanh, chết là nổ nên đừng để nó tới gần tường. Vệt đỏ dưới đất là chỗ trùm sắp đánh, tránh ra ngay.'),
    para('Đồng đội gục thì đứng cạnh để cứu. Không ai cứu thì tự hồi sinh nhưng lửa mất 60 máu.'),
    para(touch ? 'Kéo nửa trái màn hình để đi. Giữ nút Đánh thì game tự ngắm, kéo nút ra thì đánh theo hướng kéo. Chiêu cũng vậy: bấm nhanh là tự ngắm, giữ rồi kéo để chọn hướng, thả ra là tung, kéo về giữa nút để hủy. Kéo nút Tường, Trụ, Bẫy từ thanh dưới thả ra đất để xây, hoặc bấm chọn rồi chạm vào chỗ muốn đặt. Bấm Tường lần nữa để xoay dọc. Nút + và − chỉnh góc nhìn.' : 'WASD để đi, chuột để ngắm và đánh, giữ Space để tự ngắm. Giữ Q E R để hiện hướng chiêu theo chuột, thả ra là tung, chuột phải để hủy. H uống máu, K cây kỹ năng, B cửa hàng. 1 2 3 để xây, 4 để nâng cấp, hoặc kéo nút xây thả ra đất. X xoay tường, giữ chuột kéo để xây cả dãy. F thêm củi hoặc dùng đồ vật. Lăn chuột để nhìn cao thấp.')
  ), [['Chơi thôi', closePanel, 1]])
}
function ending() {
  const win = G.over === 1; au(win ? 'win' : 'lose'); const host = lobby?.host === meId
  panel(win ? 'Lửa vẫn cháy, cả nhóm thắng!' : 'Lửa tắt mất rồi', b => b.append(para(win ? `Ma Vương đã bị hạ sau ${S.WAVES} đợt, độ khó ${S.HARD[lobby?.hard ?? 1].name}.` : `Cả nhóm trụ được tới đợt ${G.last.n}/${S.WAVES}, độ khó ${S.HARD[lobby?.hard ?? 1].name}.`), para(`Đã hạ ${G.kills || 0} quái.`), ...(host ? [] : [para('Chờ chủ phòng mở ván mới.')])), [['Thoát', leave], ...(host ? [['Chơi ván mới', () => conn.send({ t: 'again' }), 1]] : [])])
}
$('menuBtn').onclick = menu; $('zin').onclick = () => setCam(1.12); $('zout').onclick = () => setCam(1 / 1.12)
function quit() { panel('Thoát ván này?', b => b.append(para(solo ? 'Ván đang chơi sẽ mất.' : 'Những người còn lại vẫn chơi tiếp.')), [['Ở lại', closePanel], ['Thoát', leave, 1]]) }

// Bộ cánh đã có được nhớ trên máy này, ván sau được chọn một bộ đeo từ đầu ở bậc 1
let kept = (store.get('localStorage', 'wings') || '').split(',').filter(k => WINGS[k]).map(Number)
const keepWing = k => { if (!kept.includes(k)) { kept.push(k); store.set('localStorage', 'wings', kept.join()) } }
let prizes = [], wingT = 0 // nhận nhiều bộ một lúc thì hiện lần lượt
function showWing(k, lv) { prizes.push([k, lv]); if (!wingT) nextWing() }
function nextWing() {
  const q = prizes.shift(), e = $('prize'); wingT = 0; if (!q || !G) { prizes = []; e.hidden = true; return }
  const [k, lv] = q, W = WINGS[k]; e.style.setProperty('--c', W.col); e.querySelector('i').style.backgroundPosition = wingPos(k); set(e.querySelector('b'), W.name + (lv > 1 ? `, bậc ${lv}` : '')); set(e.querySelector('small'), wingNote(k, lv)); set(e.querySelector('em'), [k + 1, 0].includes(G.tree[meId]?.bag[WORN] || 0) ? 'Đang đeo' : 'Vào Cửa hàng, mục Cánh để đeo')
  e.hidden = false; e.classList.remove('in'); void e.offsetWidth; e.classList.add('in'); au('level'); wingT = setTimeout(nextWing, prizes.length ? 2600 : 3600)
}
const cards = ROLES.map((r, i) => { const b = document.createElement('button'), c = document.createElement('img'), n = document.createElement('b'), j = document.createElement('span'), s = document.createElement('small'); c.src = `img/portrait${i}.webp?v=6`; c.alt = ''; n.textContent = r.name; j.textContent = r.job; b.append(c, n, j, s); b.style.setProperty('--c', A.COL[i]); b.onclick = () => conn?.send({ t: 'role', r: i }); $('roles').append(b); return [b, s] })
const armBtns = [0, 1, 2].map(w => { const b = document.createElement('button'), n = document.createElement('b'), s = document.createElement('small'); b.append(n, s); b.onclick = () => conn?.send({ t: 'role', w }); $('arms').append(b); return [b, n, s] })
const wingBtns = [0, ...WINGS.map((_, i) => i + 1)].map(k => { const b = document.createElement('button'), i = document.createElement('i'), s = document.createElement('span'); if (k) i.style.backgroundPosition = wingPos(k - 1); else i.className = 'none'; s.textContent = k ? WINGS[k - 1].name : 'Không đeo'; if (k) b.title = wingNote(k - 1, 1); b.append(i, s); b.onclick = () => { store.set('localStorage', 'wing', String(k)); conn?.send({ t: 'role', wing: k }) }; $('wings').append(b); return b })
const hardBtns = S.HARD.map((h, v) => { const b = document.createElement('button'); b.textContent = h.name; b.onclick = () => conn?.send({ t: 'hard', v }); $('hard').append(b); return b })
$('see').onclick = () => { const q = lobby?.list.find(p => p.id === meId); if (q) openTree(q.role, q.w) }
function show() {
  $('menu').hidden = !!G; $('hud').hidden = !G; $('home').hidden = !!lobby; $('lobby').hidden = !lobby
  if (!G) { teamEls.forEach(e => e.remove()); teamEls.clear(); input.build = -1 }
  if (!lobby || G) return
  const me = lobby.list.find(p => p.id === meId), host = lobby.host === meId
  $('codeRow').hidden = solo; set($('codeText'), lobby.code)
  cards.forEach(([b, s], i) => { b.setAttribute('aria-pressed', me?.role === i); set(s, solo ? '' : lobby.list.filter(p => p.role === i).map(p => p.name).join(', ')) })
  if (me) { const W = arms(me.role, me.w); armBtns.forEach(([b, n, s], w) => { const q = arms(me.role, w); b.setAttribute('aria-pressed', me.w === w); b.style.setProperty('--c', A.COL[me.role]); set(n, q.name); set(s, q.pro) }); set($('roleNote'), `Điểm yếu: ${W.con.toLowerCase()}. Chiêu: ${W.skills.map(k => k.name).join(', ')}.`) }
  $('wings').hidden = !kept.length; wingBtns.forEach((b, k) => { b.hidden = k > 0 && !kept.includes(k - 1); b.classList.toggle('on', (me?.wing || 0) === k) })
  hardBtns.forEach((b, i) => { b.setAttribute('aria-pressed', lobby.hard === i); b.disabled = (!host || me?.pick) && lobby.hard !== i })
  const late = me?.pick; $('start').hidden = !host && !late; set($('start'), late ? 'Vào trận' : 'Bắt đầu'); set($('wait'), late ? `Trận đang ở đợt ${lobby.wave || 1}. Chọn nhân vật và vũ khí rồi bấm Vào trận.` : host ? '' : 'Chờ chủ phòng bắt đầu.')
}
$('create').onclick = () => connect({ t: 'create' }); $('solo').onclick = () => connect(null)
$('joinForm').onsubmit = e => { e.preventDefault(); const c = $('code').value.trim().toUpperCase(); if (c.length !== 4) return say('Mã phòng gồm 4 chữ cái'); connect({ t: 'join', code: c }) }
$('start').onclick = () => conn?.send({ t: lobby?.list.find(p => p.id === meId)?.pick ? 'go' : 'start' }); $('leave').onclick = leave
$('copy').onclick = async () => { const u = `${location.origin}/?p=${lobby.code}`; try { await navigator.clipboard.writeText(u); set($('copy'), 'Đã chép') } catch { set($('copy'), u) } setTimeout(() => set($('copy'), 'Chép link mời'), 4000) }

$('name').value = store.get('localStorage', 'name') || ''
{ // Nơi chỉ có file tĩnh, không có máy chủ, thì chỉ mở chế độ một mình
  const off = () => { $('net').hidden = true; $('solo').className = 'main'; say('Bản này chỉ chơi một mình. Muốn chơi chung thì cần bật máy chủ.') }
  // App Android đã hỏi tên và việc cần làm ở màn hình đầu: vao=tao (tạo phòng), vao=phong (vào phòng p), vao=mot (chơi một mình)
  const Q = new URLSearchParams(location.search), vao = Q.get('vao'), ten = Q.get('ten'); if (ten) $('name').value = ten.slice(0, 14)
  const inv = (Q.get('p') || '').slice(0, 4).toUpperCase(); if (inv) $('code').value = inv
  if (vao) history.replaceState(null, '', location.pathname + (inv ? '?p=' + inv : ''))
  if (vao === 'mot') connect(null); else fetch('api/ping').then(r => r.json()).then(j => { if (j.game !== 'giu-lua') return off(); if (vao === 'tao') return connect({ t: 'create' }); if (vao === 'phong' && inv.length === 4) return connect({ t: 'join', code: inv }); const c = store.get('sessionStorage', 'code'); if (c && !conn && (!inv || inv === c)) connect({ t: 'join', code: c }) }).catch(off)
}
fit(); show(); requestAnimationFrame(frame)
A.load(view, k => { $('load').firstElementChild.style.transform = `scaleX(${k})` }, slow => A.sharp(zoom() / cam * 0.6 * (slow || gfx === 1 ? 0.6 : best()))).then(() => { quality(); loaded = true; for (const q of lobby?.list || []) A.want(heroName(q.role, q.w)); A.want('mon2').then(() => { A.want('mon4'); A.want('mon3') }); $('load').hidden = true }).catch(() => { $('load').lastElementChild.textContent = 'Không tải được hình hoặc trình duyệt tắt WebGL. Tải lại trang để thử lại.' })
