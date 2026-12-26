// Luật chơi. Chạy giống hệt nhau trên máy chủ và trong trình duyệt (chế độ một mình).
import { ROLES, emptyTree, canLearn, statsOf, xpNeed, calc } from './skills.js'
export { ROLES }
export const SIZE = 2600, C = SIZE / 2, CELL = 40, STEP = 1 / 30
export const DAY = 80, NIGHT = 75, NIGHTS = 7, FIRE_MAX = 1000, FIRE_REACH = 170, BUILD_REACH = 190
export const MAX_BUILD = 120, MAX_MON = 90

export const BUILDS = [
  { name: 'Tường', w: 4, s: 0, hp: 220 },
  { name: 'Trụ tên', w: 12, s: 8, hp: 200, range: 270, dmg: 12, cd: 0.8 },
  { name: 'Bẫy gai', w: 3, s: 6, hp: 130 },
  { name: 'Lò lửa', w: 0, s: 0, hp: 160, range: 200, dmg: 9, cd: 0.45 } // chỉ dựng bằng chiêu của Thợ Rèn
]
export const MONS = [
  { name: 'Thây Ma', hp: 32, spd: 55, dmg: 8, r: 15, xp: 1 },
  { name: 'Quỷ Khuyển', hp: 26, spd: 108, dmg: 7, r: 16, xp: 1.3 },
  { name: 'Tà Sư', xp: 2.2, hp: 42, spd: 45, dmg: 9, r: 16, range: 300 },
  { name: 'Chúa Tro', hp: 5600, spd: 34, dmg: 45, r: 46, xp: 0 },
  { name: 'Đồ Tể', hp: 170, spd: 44, dmg: 20, r: 26, xp: 5 }
]
export const UPS = [{ name: 'Vũ khí', note: '+20% sát thương' }, { name: 'Áo giáp', note: '+20% máu tối đa' }, { name: 'Trụ tên', note: '+25% sát thương trụ' }]
export const UP_MAX = 5
export const upCost = lv => 4 + lv * 4
// Mỗi trụ đang có làm trụ kế tiếp đắt thêm, để nhóm phải tự ra đánh chứ không chỉ xây
export const buildCost = (k, role, towers = 0, off = 0) => { const b = BUILDS[k], m = (role === 2 ? 0.7 : 1) - off, x = k === 1 ? towers : 0; return [Math.ceil((b.w + x * 5) * m), Math.ceil((b.s + x * 4) * m)] }
export const FEED_COST = 8, FEED_HP = 60
export const REVIVE = 2.5, RESPAWN = 22
// Sự kiện ban ngày. wait: giây chờ có người tới, hết giờ thì biến mất
export const QUESTS = [
  { name: 'Rương Nguyền', note: 'Lại gần để mở, hạ hết quái canh rương', r: 70, wait: 50 },
  { name: 'Tế Đàn', note: 'Đứng trong vòng để nhận phép cho cả nhóm', r: 95, wait: 50 },
  { name: 'Đầu Lĩnh', note: 'Hạ nó để lấy ngọc và vật liệu', r: 0, wait: 0 },
  { name: 'Bầy Săn', note: 'Một bầy Quỷ Khuyển đang lao tới', r: 0, wait: 0 }
]
export const BLESS = 45

export const TREE = 0, ROCK = 1, CHEST = 2, POND = 3
const HITS = [4, 5, 1]
const hyp = Math.hypot
export const angDiff = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)))

export function rng(seed) {
  let a = seed >>> 0
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}

// Di chuyển nhân vật. Trình duyệt dùng lại đúng hàm này để đoán trước vị trí của mình,
// nhờ vậy người ở xa máy chủ vẫn thấy nhân vật phản hồi tức thì.
export function moveBody(b, mx, my, spd, nodes) {
  const l = hyp(mx, my)
  if (l > 1) { mx /= l; my /= l }
  b.x += mx * spd * STEP; b.y += my * spd * STEP
  for (const n of nodes) {
    if (n.hp <= 0) continue
    const dx = b.x - n.x, dy = b.y - n.y, r = n.r + 13
    if (Math.abs(dx) >= r || Math.abs(dy) >= r) continue
    const d = hyp(dx, dy)
    if (d < r) { const k = d || 1; b.x = n.x + (d ? dx : 1) / k * r; b.y = n.y + dy / k * r }
  }
  const dx = b.x - C, dy = b.y - C, d = hyp(dx, dy)
  if (d < 38) { const k = d || 1; b.x = C + (d ? dx : 1) / k * 38; b.y = C + dy / k * 38 }
  b.x = Math.max(20, Math.min(SIZE - 20, b.x)); b.y = Math.max(20, Math.min(SIZE - 20, b.y))
}

export class Game {
  constructor(seed = 1) {
    this.r = rng(seed); this.time = 0; this.night = 0; this.phase = 0; this.left = DAY
    this.fire = FIRE_MAX; this.wood = 20; this.stone = 10; this.gem = 0; this.up = [0, 0, 0]
    this.players = new Map(); this.mons = []; this.builds = []; this.shots = []; this.nodes = []
    this.ev = []; this.nid = 1; this.over = 0; this.buildsDirty = true; this.queue = 0; this.spawnT = 0; this.stomps = []; this.zones = []; this.past = []; this.treeDirty = true
    this.stats = { kills: 0 }; this.quests = []; this.roamT = 9; this.questT = 14; this.lastQ = -1; this.bless = 0
    this.gen()
  }

  gen() {
    const r = this.r, N = this.nodes
    const free = (x, y, rad) => N.every(n => hyp(n.x - x, n.y - y) > n.r + rad)
    const put = (ty, x, y, rad) => N.push({ id: N.length, ty, x: Math.round(x), y: Math.round(y), r: rad, hp: HITS[ty] || 1 })
    this.camps = []
    for (let i = 0; i < 4; i++) {
      const a = Math.PI / 4 + i * Math.PI / 2 + (r() - 0.5) * 0.7, d = 860 + r() * 150
      const x = C + Math.cos(a) * d, y = C + Math.sin(a) * d
      this.camps.push([Math.round(x), Math.round(y)])
      put(CHEST, x - 28, y, 14); put(CHEST, x + 28, y, 14)
      for (let k = 0; k < 3; k++) this.spawn(k ? 0 : 1, x + Math.cos(k * 2.1) * 75, y + Math.sin(k * 2.1) * 75, [x, y])
    }
    const nearCamp = (x, y, d) => this.camps.some(c => hyp(c[0] - x, c[1] - y) < d)
    const scatter = (ty, count, rad, rmin, gap) => {
      for (let t = 0, made = 0; made < count && t < count * 30; t++) {
        const x = 60 + r() * (SIZE - 120), y = 60 + r() * (SIZE - 120), rr = rad + (ty === POND ? r() * 45 : 0)
        if (hyp(x - C, y - C) < rmin + rr || nearCamp(x, y, 130 + rr) || !free(x, y, rr + gap)) continue
        put(ty, x, y, Math.round(rr)); made++
      }
    }
    scatter(POND, 9, 55, 420, 30); scatter(CHEST, 7, 14, 480, 20)
    scatter(TREE, 190, 17, 230, 16); scatter(ROCK, 75, 18, 260, 18)
  }

  get alive() { return [...this.players.values()].filter(p => p.on) }
  get factor() { return 0.5 + 0.5 * Math.max(1, this.alive.length) }
  maxHp(p) { return Math.round(ROLES[p.role].hp * (1 + 0.2 * this.up[1] + p.s.hp)) }

  addPlayer(id, role) {
    const a = id * 1.257, p = { id, role, x: C + Math.cos(a) * 80, y: C + Math.sin(a) * 80, aim: 0, atk: 0, hp: 1, down: 0, rev: 0, cd: 0, cds: [0, 0, 0], shield: 0, dash: 0, whirl: 0, hide: 0, und: 0, beat: 0, lv: 1, xp: 0, pts: 1, tree: emptyTree(), s: statsOf(role, emptyTree()), on: true, q: [], ack: 0, budget: 0 }
    p.hp = this.maxHp(p); this.players.set(id, p); this.treeDirty = true; return p
  }
  speed(p) { return ROLES[p.role].spd * (1 + p.s.spd + (this.bless > 0 ? 0.12 : 0)) * (p.dash > 0 ? 1.9 : 1) * (p.whirl > 0 && p.s.gale ? 1.25 : 1) }
  gainXp(n) {
    n /= this.factor
    for (const p of this.players.values()) { p.xp += n; while (p.xp >= xpNeed(p.lv)) { p.xp -= xpNeed(p.lv); p.lv++; p.pts++; p.hp = p.down ? p.hp : Math.min(this.maxHp(p), p.hp + 30); this.ev.push(['lv', p.id, p.lv]) } }
    this.treeDirty = true
  }

  // Mỗi input là đúng một bước 1/30 giây do trình duyệt tạo ra
  input(id, m) {
    const p = this.players.get(id); if (!p) return
    const n = v => (Number.isFinite(v) ? Math.max(-1, Math.min(1, v)) : 0)
    if (!Number.isInteger(m.s) || m.s <= p.ack) return
    p.q.push({ s: m.s, x: n(m.x), y: n(m.y), a: Number.isFinite(m.a) ? m.a : 0, k: m.k ? 1 : 0, v: Number.isFinite(m.v) ? m.v / 1000 : this.time })
    if (p.q.length > 45) p.q.shift()
  }

  action(id, m) {
    const p = this.players.get(id); if (!p || !p.on || this.over) return
    if (m.t === 'learn') { // học được cả khi đang gục
      if (p.pts < 1 || !canLearn(p.role, p.tree, m.k)) return
      const was = this.maxHp(p); p.pts--; p.tree[m.k]++; p.s = statsOf(p.role, p.tree); if (!p.down) p.hp += this.maxHp(p) - was
      this.treeDirty = true; return
    }
    if (p.down) return
    if (m.t === 'skill') this.skill(p, m.k ?? 0, Number.isFinite(m.a) ? m.a : p.aim, Number.isFinite(m.d) ? Math.max(0, m.d) : 0)
    else if (m.t === 'build') this.build(p, m.k, m.x, m.y)
    else if (m.t === 'feed') {
      if (hyp(p.x - C, p.y - C) > FIRE_REACH || this.fire >= FIRE_MAX) return
      if (this.wood < FEED_COST) return this.no(p, 'Chưa đủ gỗ')
      this.wood -= FEED_COST; this.fire = Math.min(FIRE_MAX, this.fire + FEED_HP); this.ev.push(['feed'])
    } else if (m.t === 'up') {
      const k = m.k; if (![0, 1, 2].includes(k) || this.up[k] >= UP_MAX) return
      if (this.gem < upCost(this.up[k])) return this.no(p, 'Chưa đủ ngọc')
      this.gem -= upCost(this.up[k]); this.up[k]++
      if (k === 1) for (const q of this.players.values()) if (!q.down) q.hp += Math.round(ROLES[q.role].hp * 0.2)
      this.ev.push(['up', p.id, k])
    }
  }
  no(p, why) { this.ev.push(['no', p.id, why]) }

  build(p, k, x, y) {
    if (![0, 1, 2].includes(k) || !Number.isFinite(x) || !Number.isFinite(y)) return
    x = Math.floor(x / CELL) * CELL + CELL / 2; y = Math.floor(y / CELL) * CELL + CELL / 2
    const [w, s] = buildCost(k, p.role, this.builds.filter(b => b.k === 1).length, p.s.bcost)
    if (hyp(p.x - x, p.y - y) > BUILD_REACH) return this.no(p, 'Xa quá, lại gần hơn')
    if (!canBuild(this, x, y)) return this.no(p, 'Chỗ này không xây được')
    if (this.builds.length >= MAX_BUILD) return this.no(p, 'Đã đạt giới hạn công trình')
    if (this.wood < w || this.stone < s) return this.no(p, this.wood < w ? 'Chưa đủ gỗ' : 'Chưa đủ đá')
    this.wood -= w; this.stone -= s
    const hp = BUILDS[k].hp * ((p.role === 2 ? 1.4 : 1) + p.s.bhp)
    this.builds.push({ id: this.nid++, k, x, y, hp, max: hp, cd: 0 }); this.buildsDirty = true
    this.ev.push(['built', x, y])
  }

  skill(p, k, a, d) {
    const R = ROLES[p.role], K = R.skills[k], s = p.s
    if (!K || !([1, s.e, s.r][k]) || p.cds[k] > 0) return
    const c = calc(p.role, k, s, this.dmg(p)), id = p.role * 3 + k, x = p.x, y = p.y; p.cds[k] = c.cd; p.hide = 0
    d = Math.min(d, K.aim || 0); const tx = x + Math.cos(a) * d, ty = y + Math.sin(a) * d
    const near = r => this.mons.filter(m => m.hp > 0 && hyp(m.x - x, m.y - y) < r + MONS[m.ty].r)
    if (id === 0) { p.shield = c.t; for (const m of near(c.r)) { m.taunt = p.id; m.tt = p.shield; m.think = 0 } }
    if (id === 1) { this.zone('slam', x, y, c.r, 0, { dmg: c.dmg, stun: c.stun, own: p.id }); if (c.again) this.zone('slam', x, y, c.r, 0.6, { dmg: c.again, stun: c.stun, own: p.id }) }
    if (id === 2) p.whirl = c.t
    if (id === 3) for (let i = 0; i < c.n; i++) this.shoot(x, y, a + (i - (c.n - 1) / 2) * 0.1, 560, c.r, c.dmg, 0, p.id, 6)
    if (id === 4) for (let i = 0; i < c.n; i++) this.shoot(x, y, a + (i - (c.n - 1) / 2) * 0.2, 620, c.r, c.dmg, 0, p.id, 3, { pierce: 99, chill: c.chill })
    if (id === 5) this.zone('rain', tx, ty, c.r, c.t, { dmg: c.dmg, every: c.every, chill: c.chill, own: p.id })
    if (id === 6) { for (const b of this.builds) if (hyp(b.x - x, b.y - y) < c.r) b.hp = Math.min(b.max, b.hp + b.max * c.fix); this.buildsDirty = true }
    if (id === 7) for (let i = 0; i < c.n; i++) this.zone('bomb', tx + (i ? Math.cos(a + i * 3 - 4.5) * 85 : 0), ty + (i ? Math.sin(a + i * 3 - 4.5) * 85 : 0), c.r, 0.65 + i * 0.15, { dmg: c.dmg, burn: c.burn, own: p.id })
    if (id === 8) for (let i = 0; i < c.n; i++) this.forge(p, tx + i * CELL * 1.5, ty, c)
    if (id === 9) for (const q of this.alive) if (hyp(q.x - x, q.y - y) < c.r) { if (q.down) this.raise(q, 0.5); q.hp = Math.min(this.maxHp(q), q.hp + c.heal); if (s.ward) q.shield = Math.max(q.shield, s.ward) }
    if (id === 10) this.zone('holy', tx, ty, c.r, c.t, { dmg: c.dmg, heal: c.heal, every: c.every, own: p.id })
    if (id === 11) for (const m of near(c.r).sort((m, n) => hyp(m.x - x, m.y - y) - hyp(n.x - x, n.y - y)).slice(0, c.n)) {
      this.ev.push(['bolt', Math.round(m.x), Math.round(m.y)]); if (c.stun) this.stun(m, c.stun); this.hurtMon(m, c.dmg, p)
      if (c.splash) for (const q of this.mons) if (q !== m && q.hp > 0 && hyp(q.x - m.x, q.y - m.y) < 80) this.hurtMon(q, c.splash, p)
    }
    if (id === 12) p.dash = c.t
    if (id === 13) { this.fan(p.id, x, y, c); if (c.waves > 1) this.zone('fan', x, y, 0, 0.45, { fan: c, own: p.id }) }
    if (id === 14) { p.hide = c.t; if (!p.down) p.hp = Math.min(this.maxHp(p), p.hp + c.heal); for (const m of this.mons) if (m.tg === p) m.think = 0 }
    this.ev.push(['skill', p.id, id, Math.round(x), Math.round(y), +a.toFixed(2)])
  }
  fan(own, x, y, c) { for (let i = 0; i < c.n; i++) this.shoot(x, y, i * 2 * Math.PI / c.n, 520, c.r, c.dmg, 0, own, 4) }
  stun(m, t) { m.stun = Math.max(m.stun || 0, m.ty === 3 ? t * 0.3 : t) }
  forge(p, x, y, c) {
    let best = null, bd = 1e9
    for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { const cx = (Math.floor(x / CELL) + i + 0.5) * CELL, cy = (Math.floor(y / CELL) + j + 0.5) * CELL, d = hyp(cx - x, cy - y); if (d < bd && canBuild(this, cx, cy)) { bd = d; best = [cx, cy] } }
    if (!best) return
    const hp = BUILDS[3].hp; this.builds.push({ id: this.nid++, k: 3, x: best[0], y: best[1], hp, max: hp, cd: 0, ttl: c.t, dmg: c.dmg, balls: c.balls, own: p.id }); this.buildsDirty = true
  }
  // Vùng tác dụng. every: đánh nhiều nhịp. Không có every: nổ một lần khi hết giờ
  zone(kind, x, y, r, t, o) { this.zones.push({ kind, x, y, r, t, beat: 0, ...o }); this.ev.push(['zone', kind, Math.round(x), Math.round(y), Math.round(r), t]) }
  stepZones(dt) {
    const hit = z => { for (const m of this.mons) if (m.hp > 0 && hyp(m.x - z.x, m.y - z.y) < z.r + MONS[m.ty].r) { if (z.stun) this.stun(m, z.stun); if (z.chill) m.chill = Math.max(m.chill || 0, z.chill); this.hurtMon(m, z.dmg, z.own) } if (z.heal) for (const q of this.alive) if (!q.down && hyp(q.x - z.x, q.y - z.y) < z.r) q.hp = Math.min(this.maxHp(q), q.hp + z.heal) }
    const all = this.zones; this.zones = []
    for (const z of all) {
      z.t -= dt
      if (z.every) { if ((z.beat -= dt) <= 0) { z.beat = z.every; hit(z) } } else if (z.t <= 0) { if (z.kind === 'fan') { const p = this.players.get(z.own); if (p) this.fan(z.own, p.x, p.y, z.fan) } else { hit(z); this.ev.push(['boom', z.kind, Math.round(z.x), Math.round(z.y), Math.round(z.r)]); if (z.burn) this.zone('burn', z.x, z.y, z.r * 0.85, 3, { dmg: z.burn, every: 0.5, own: z.own }) } }
      if (z.t > 0) this.zones.push(z)
    }
  }
  raise(q, part) { q.down = 0; q.rev = 0; q.hp = Math.round(this.maxHp(q) * part); this.ev.push(['raise', q.id]) }
  dmg(p) { return ROLES[p.role].dmg * (1 + 0.2 * this.up[0] + p.s.dmg + (this.bless > 0 ? 0.35 : 0)) }

  shoot(x, y, a, v, range, dmg, team, own, kind, more) {
    this.shots.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: range / v, dmg, team, own, pierce: 0, ...more })
    this.ev.push(['shot', Math.round(x), Math.round(y), +a.toFixed(2), v, +(range / v).toFixed(2), kind, own])
  }

  spawn(ty, x, y, camp) {
    if (this.mons.length >= MAX_MON) return
    const D = MONS[ty], n = Math.max(1, this.night)
    let hp = D.hp * (ty === 3 ? this.factor * 1.175 - 0.525 : 1 + 0.38 * (n - 1)); if (camp) hp *= 1.8
    const m = { id: this.nid++, ty, x, y, hp, max: hp, cd: 0.5, think: 0, tg: null, camp: camp || null, st: 5, su: 9, tt: 0 }
    this.mons.push(m); return m
  }

  hurtMon(m, d, own) {
    if (m.hp <= 0) return
    const p = typeof own === 'number' ? this.players.get(own) : own; let crit = 0
    if (p) {
      const s = p.s; m.mad = 5
      if (s.crit && this.r() < s.crit) { d *= 2; crit = 1 }
      if (s.shatter && m.chill > 0) d *= 1 + s.shatter
      if (s.exec && m.hp < m.max * 0.3) d *= 2
      if (s.leech && !p.down) p.hp = Math.min(this.maxHp(p), p.hp + Math.min(d, m.hp) * s.leech)
    }
    m.hp -= d
    this.ev.push(['hit', Math.round(m.x), Math.round(m.y), Math.round(d), crit, m.id, p?.id || 0])
    if (m.hp <= 0) {
      this.stats.kills++
      let g = 0
      if (this.r() < (m.roam ? 0.07 : 0.16) || m.camp) { g = 1; this.gem++ }
      this.ev.push(['die', Math.round(m.x), Math.round(m.y), m.ty, g, m.id])
      this.gainXp(MONS[m.ty].xp * (m.camp ? 2 : m.elite ? 4 : m.roam ? 0.5 : 1))
      if (m.ty === 3) this.finish(1)
    }
  }
  hurtPlayer(p, d) {
    if (p.down || !p.on) return
    if (p.dash > 0 && p.s.ghost) return
    d *= (1 - p.s.arm) * (p.shield > 0 ? 0.5 : 1)
    if (d >= p.hp && p.s.undying && p.und <= 0) { p.und = 60; p.hp = 1; p.shield = 3; this.ev.push(['undying', p.id]); return }
    p.hp -= d; this.ev.push(['ouch', p.id])
    if (p.hp <= 0) { p.hp = 0; p.down = RESPAWN; p.rev = 0; p.dash = p.shield = p.whirl = p.hide = 0; this.ev.push(['down', p.id]) }
  }
  hurtFire(d) { this.fire -= d; this.ev.push(['fire']); if (this.fire <= 0) { this.fire = 0; this.finish(2) } }
  hurtBuild(b, d) { b.hp -= d; this.buildsDirty = true; if (b.hp <= 0) this.ev.push(['crash', b.x, b.y]) }
  finish(how) { if (!this.over) { this.over = how; this.ev.push(['over', how]) } }

  step() {
    if (this.over) return
    const dt = STEP; this.time += dt; this.clock(dt); this.day(dt); this.past.push([this.time, new Map(this.mons.map(m => [m.id, [m.x, m.y]]))]); if (this.past.length > 18) this.past.shift()
    for (const p of this.players.values()) this.stepPlayer(p, dt)
    for (const m of this.mons) this.stepMon(m, dt)
    this.stepBuilds(dt); this.stepShots(dt); this.stepZones(dt)
    this.stomps = this.stomps.filter(s => {
      if ((s.t -= dt) > 0) return true
      for (const p of this.alive) if (hyp(p.x - s.x, p.y - s.y) < s.r) this.hurtPlayer(p, 40)
      for (const b of this.builds) if (hyp(b.x - s.x, b.y - s.y) < s.r) this.hurtBuild(b, 90)
      if (hyp(C - s.x, C - s.y) < s.r + 20) this.hurtFire(50)
      return false
    })
    this.mons = this.mons.filter(m => m.hp > 0)
    const n = this.builds.length; this.builds = this.builds.filter(b => b.hp > 0); if (n !== this.builds.length) this.buildsDirty = true
  }

  clock(dt) {
    this.left -= dt
    if (this.phase === 0 && this.left <= 0) {
      this.phase = 1; this.night++; for (const m of this.mons) m.roam = 0; this.left = NIGHT
      this.queue = Math.round((10 + this.night * 7.5) * this.factor); this.spawnT = 1
      this.dirs = [0, 1, 2].slice(0, 1 + (this.night > 1) + (this.night > 4)).map(() => this.r() * 6.283)
      this.gap = NIGHT * 0.65 / this.queue
      this.ev.push(['night', this.night])
      if (this.night === NIGHTS) { const p = this.edge(); this.spawn(3, p[0], p[1]); this.ev.push(['boss']) }
    } else if (this.phase === 1) {
      if (this.queue > 0 && (this.spawnT -= dt) <= 0) {
        this.spawnT = this.gap; this.queue--
        const p = this.edge(), q = this.r(), n = this.night
        this.spawn(n > 2 && q > 0.9 ? 4 : n > 2 && q < 0.22 ? 2 : n > 1 && q < 0.52 ? 1 : 0, p[0], p[1])
      }
      if (this.night === NIGHTS) { this.left = Math.max(0, this.left); return } // đêm cuối chỉ kết thúc khi hạ trùm
      if (this.queue <= 0 && this.left > 4 && !this.mons.some(m => !m.camp)) this.left = 4 // dọn sạch sớm thì trời sáng sớm
      if (this.left <= 0) {
        this.phase = 0; this.quests = []; this.roamT = 7; this.questT = 6; this.left = DAY; this.queue = 0
        for (const m of this.mons) if (!m.camp) { m.hp = 0; this.ev.push(['die', Math.round(m.x), Math.round(m.y), m.ty, 0, m.id]) }
        for (const p of this.alive) if (p.down) this.raise(p, 0.6)
        this.regrow(); this.ev.push(['day', this.night]); this.gainXp((8 + this.night) * this.factor)
      }
    }
  }
  // ---------- Ban ngày: quái đi săn và sự kiện ----------
  day(dt) {
    if (this.bless > 0) this.bless -= dt
    if (this.phase === 0 && this.left > 7) {
      const busy = this.quests.some(q => q.st) || this.mons.some(m => m.roam && this.alive.some(p => hyp(p.x - m.x, p.y - m.y) < 700))
      this.calm = busy ? 0 : (this.calm || 0) + dt; if (this.calm > 6) this.roamT = Math.min(this.roamT, 0) // yên quá 6 giây thì thả tốp mới
      if ((this.roamT -= dt) <= 0) { // tốp nhỏ lần theo người chơi, luân phiên từng người
        this.roamT = (12 - Math.min(4, this.night)) * (0.8 + this.r() * 0.5)
        const who = this.alive.filter(p => !p.down), roam = this.mons.filter(m => m.roam).length
        if (who.length && roam < 4 + this.factor * 4) { const n = 1 + Math.round(this.r() * 1.5 + this.factor * 0.7); this.pack(who[Math.floor(this.r() * who.length)], n, () => { const q = this.r(); return this.night > 2 && q > 0.93 ? 4 : this.night > 1 && q < 0.18 ? 2 : q < 0.45 && this.night ? 1 : 0 }) }
      }
      if (!this.quests.length && this.left > 24 && (this.questT -= dt) <= 0) this.newQuest()
    }
    this.quests = this.quests.filter(q => this.stepQuest(q, dt))
  }
  // Thả một tốp ngoài tầm nhìn, cùng một hướng
  pack(p, n, ty, far = 640) {
    const out = []
    for (let k = 0, a = this.r() * 6.283; k < 8; k++, a += 0.8) {
      const x = p.x + Math.cos(a) * far, y = p.y + Math.sin(a) * far; if (x < 60 || y < 60 || x > SIZE - 60 || y > SIZE - 60) continue
      for (let i = 0; i < n; i++) { const m = this.spawn(ty(i), x + Math.cos(i * 2.4) * 16 * i ** 0.5, y + Math.sin(i * 2.4) * 16 * i ** 0.5); if (m) { m.roam = 1; out.push(m) } }
      break
    }
    return out
  }
  newQuest() {
    let k; do k = Math.floor(this.r() * (this.night ? 4 : 3)); while (k === this.lastQ); this.lastQ = k
    const who = this.alive.filter(p => !p.down), p = who[Math.floor(this.r() * who.length)]; if (!p) return
    this.questT = 12 + this.r() * 8; let x = 0, y = 0
    for (let i = 0; i < 40; i++) { const a = this.r() * 6.283, d = 330 + this.r() * 200; x = Math.round(p.x + Math.cos(a) * d); y = Math.round(p.y + Math.sin(a) * d); if (x > 120 && y > 120 && x < SIZE - 120 && y < SIZE - 120 && hyp(x - C, y - C) > 260 && this.nodes.every(n => n.hp <= 0 && n.ty !== POND || hyp(n.x - x, n.y - y) > n.r + 34)) break; if (i === 39) return }
    const q = { id: this.nid++, k, x, y, st: 0, prog: 0, wait: QUESTS[k].wait, mobs: [], t: 0 }
    if (k === 2) { const n = Math.max(1, this.night), m = this.spawn(n > 2 ? 4 : this.r() < 0.5 ? 0 : 1, x, y); if (!m) return; m.elite = m.roam = 1; m.hp = m.max = m.hp * (n > 2 ? 2.2 : 6) * (0.6 + 0.4 * this.factor); q.mobs = [m, this.spawn(0, x + 40, y), this.spawn(n > 1 ? 1 : 0, x - 40, y)].filter(Boolean); for (const o of q.mobs) o.roam = 1; q.st = 1 }
    if (k === 3) { q.mobs = this.pack(p, Math.round(2 + this.factor * 1.6 + this.night * 0.4), () => 1, 700); if (!q.mobs.length) return; q.x = Math.round(q.mobs[0].x); q.y = Math.round(q.mobs[0].y); q.st = 1 }
    this.quests.push(q); this.ev.push(['quest', k, 0, q.x, q.y])
  }
  ringMobs(q, n, ty) { for (let i = 0, a = this.r() * 6.283; i < n; i++) { const x = q.x + Math.cos(a + i * 6.283 / n) * 190, y = q.y + Math.sin(a + i * 6.283 / n) * 190, m = this.spawn(ty(i), x, y); if (m) { m.roam = 1; q.mobs.push(m); this.ev.push(['rise', Math.round(x), Math.round(y)]) } } }
  stepQuest(q, dt) {
    const near = q.k < 2 ? this.alive.filter(p => !p.down && hyp(p.x - q.x, p.y - q.y) < QUESTS[q.k].r) : [], n = Math.max(1, this.night), dead = q.mobs.every(m => m.hp <= 0)
    const end = ok => { this.ev.push(['quest', q.k, ok ? 1 : 2, q.x, q.y]); if (ok) { this.gainXp((3 + n) * this.factor); for (const p of this.alive) if (!p.down) p.hp = Math.min(this.maxHp(p), p.hp + 25) } return false }
    if (this.phase === 1 && q.k < 2) return end(0)
    if (q.st === 0 && !near.length) { q.wait -= dt; return q.wait > 0 || end(0) }
    if (q.k === 0) {
      if (q.st === 0) { q.st = 1; this.ringMobs(q, Math.round(2 + this.factor), () => 0); this.ev.push(['quest', 0, 3, q.x, q.y]) }
      else if (dead) { if (q.st === 1) { q.st = 2; this.ringMobs(q, Math.round(2 + this.factor * 1.3), i => n > 2 && !i ? 4 : i % 2) } else { this.gem += 2 + this.alive.length; this.wood += 6; return end(1) } }
    }
    if (q.k === 1) {
      q.st = 1; if (near.length) q.prog += dt / 7; else if ((q.prog -= dt / 14) < 0) { q.prog = 0; q.st = 0 }
      if (near.length && (q.t -= dt) <= 0) { q.t = 2.6 / this.factor + 0.6; this.ringMobs(q, 1, () => this.r() < 0.4 ? 1 : 0) }
      if (q.prog >= 1) { this.bless = BLESS; return end(1) }
    }
    if (q.k >= 2) { const m = q.mobs[0]; if (m && m.hp > 0) { q.x = Math.round(m.x); q.y = Math.round(m.y) } if (q.k === 2 ? !m || m.hp <= 0 : dead) { this.gem += q.k === 2 ? 3 + this.alive.length : 2; if (q.k === 2) { this.wood += 10; this.stone += 8 } return end(1) } }
    return true
  }
  edge() {
    const a = this.dirs[Math.floor(this.r() * this.dirs.length)] + (this.r() - 0.5) * 0.7, d = 720 + this.r() * 130
    return [C + Math.cos(a) * d, C + Math.sin(a) * d]
  }
  regrow() {
    for (const [ty, k] of [[TREE, 34], [ROCK, 16], [CHEST, 3]]) {
      const dead = this.nodes.filter(n => n.ty === ty && n.hp <= 0)
      for (let i = 0; i < k && dead.length; i++) {
        const n = dead.splice(Math.floor(this.r() * dead.length), 1)[0]
        if (this.builds.some(b => hyp(b.x - n.x, b.y - n.y) < 45)) continue
        n.hp = HITS[ty]; this.ev.push(['node', n.id, n.hp])
      }
    }
  }

  stepPlayer(p, dt) {
    if (!p.on) return
    for (const k of ['cd', 'shield', 'dash', 'whirl', 'hide', 'und']) if (p[k] > 0) p[k] -= dt
    for (let k = 0; k < 3; k++) if (p.cds[k] > 0) p.cds[k] -= dt
    if ((p.whirl > 0 || p.dash > 0 && p.s.ghost) && (p.beat -= dt) <= 0) {
      p.beat = 0.3; const w = p.whirl > 0, c = w && calc(p.role, 2, p.s, this.dmg(p)), r = w ? c.r : 48, dm = w ? c.dmg : this.dmg(p) * 1.2
      if (w && c.top) for (const m of this.mons) { const d = hyp(m.x - p.x, m.y - p.y); if (m.ty !== 3 && d < 190 && d > 46) { m.x += (p.x - m.x) / d * 16; m.y += (p.y - m.y) / d * 16 } }
      for (const m of this.mons) if (m.hp > 0 && hyp(m.x - p.x, m.y - p.y) < r + MONS[m.ty].r) this.hurtMon(m, dm, p)
    }
    p.budget = Math.min(12, p.budget + (p.q.length > 4 ? 1.25 : 1)) // rút dần hàng chờ sau khi mạng khựng
    while (p.q.length && p.budget >= 1) {
      p.budget--
      const i = p.q.shift(); p.ack = i.s; p.aim = i.a; p.atk = i.k; p.seen = i.v; if (i.k) p.want = 0.15
      if (!p.down) moveBody(p, i.x, i.y, this.speed(p), this.nodes)
    }
    if (p.down) {
      p.down -= dt
      const near = this.alive.some(q => q !== p && !q.down && hyp(q.x - p.x, q.y - p.y) < 62)
      p.rev = near ? p.rev + dt : Math.max(0, p.rev - dt)
      if (p.rev >= REVIVE) this.raise(p, 0.45)
      else if (p.down <= 0) { p.x = C + Math.cos(p.id) * 80; p.y = C + Math.sin(p.id) * 80; this.raise(p, 0.5); this.fire = Math.max(1, this.fire - 60) }
      return
    }
    let heal = hyp(p.x - C, p.y - C) < FIRE_REACH ? 4 : 0
    for (const q of this.alive) if (q.role === 3 && !q.down && hyp(q.x - p.x, q.y - p.y) < 140) { heal += 3 + q.s.aura; break }
    const mx = this.maxHp(p); if (heal && p.hp < mx) p.hp = Math.min(mx, p.hp + heal * dt)
    if (p.want > 0) { if (p.cd <= 0) { p.want = 0; this.attack(p) } else p.want -= dt } // nhớ cú bấm một thoáng để không bị nuốt
  }

  // Bù trễ mạng: xét trúng theo vị trí quái ở thời điểm người chơi nhìn thấy, tối đa 0,45 giây trước
  back(p) { return Math.max(0, Math.min(0.45, this.time - (p.seen ?? this.time))) }
  at(m, ago) { return ago > 0.02 && this.past[Math.max(0, this.past.length - 1 - Math.round(ago / STEP))]?.[1].get(m.id) || [m.x, m.y] }
  attack(p) {
    const R = ROLES[p.role], s = p.s; p.cd = R.cd / (1 + s.aspd)
    let dm = this.dmg(p); if (p.hide > 0) { dm *= 2 + s.r; p.hide = 0 }
    this.ev.push(['swing', p.id])
    if (R.shot) for (const o of s.multi ? [-0.13, 0, 0.13] : [0]) this.shoot(p.x, p.y, p.aim + o, R.shot, R.range * (1 + s.rng), dm * (o ? 0.6 : 1), 0, p.id, p.role === 3 ? 1 : 0, { pierce: s.pierce, ago: this.back(p) })
    else for (const m of this.mons) {
      const [qx, qy] = this.at(m, this.back(p)), d = hyp(qx - p.x, qy - p.y) - MONS[m.ty].r
      if (d < R.reach && (d < 14 || angDiff(Math.atan2(qy - p.y, qx - p.x), p.aim) < R.arc)) {
        this.hurtMon(m, dm, p); if (s.poison) { m.pois = 4; m.poisD = s.poison; m.poisBy = p.id }
        if (m.ty < 3 && !m.elite) { const l = hyp(m.x - p.x, m.y - p.y) || 1; m.x += (m.x - p.x) / l * 12; m.y += (m.y - p.y) / l * 12 }
      }
    }
    const n = nodeInReach(this.nodes, p.x, p.y, p.aim); if (!n) return
    n.hp--; const x = (p.role === 4 ? 3 : 2) + s.gath
    if (n.ty === TREE) this.wood += x
    if (n.ty === ROCK) this.stone += x
    if (n.ty === CHEST) this.gem += p.role === 4 ? 4 : 3
    this.ev.push(['node', n.id, n.hp, n.ty === CHEST ? (p.role === 4 ? 4 : 3) : x])
  }

  stepMon(m, dt) {
    if (m.hp <= 0) return
    const D = MONS[m.ty]
    if (m.pois > 0) { m.pois -= dt; m.poisT = (m.poisT || 0) - dt; if (m.poisT <= 0) { m.poisT = 1; this.hurtMon(m, m.poisD, m.poisBy); if (m.hp <= 0) return } }
    if (m.stun > 0) { m.stun -= dt; return }
    const slow = m.chill > 0 ? (m.chill -= dt, m.ty === 3 ? 0.8 : 0.45) : 1
    if (m.wind > 0) { // đang vung tay: đứng lại, hết đà mới tính trúng nên né được
      if ((m.wind -= dt * slow) > 0) return
      const t = m.wt, dm = D.dmg * (1.15 + 0.1 * this.night) * (m.elite ? 1.5 : 1)
      if (D.range) { if (t) this.shoot(m.x, m.y, Math.atan2(t.y - m.y, t.x - m.x), 260, D.range + 80, dm, 1, 0, 2) }
      else if (t === FIRE) this.hurtFire(m.ty === 3 ? dm * 0.4 : dm)
      else if (t?.k !== undefined) { if (t.hp > 0) this.hurtBuild(t, dm * 1.6) }
      else if (t && t.on && !t.down && hyp(t.x - m.x, t.y - m.y) < D.r + 13 + 24) { this.hurtPlayer(t, dm); if (t.s.thorn) this.hurtMon(m, t.s.thorn, t) }
      return
    }
    m.cd -= dt * slow; m.think -= dt; if (m.tt > 0) m.tt -= dt; if (m.mad > 0) m.mad -= dt
    if (m.think <= 0) { m.think = 0.4 + this.r() * 0.2; m.tg = this.pick(m) }
    let t = m.tg
    if (t && t.on === false || t && (t.down > 0 || t.hide > 0)) t = m.tg = this.pick(m)
    if (!t && !m.camp && !m.roam) t = m.tg = this.pick(m)
    if (m.roam && !t) return
    if (m.camp && !t) { if (hyp(m.x - m.camp[0], m.y - m.camp[1]) > 90) t = { x: m.camp[0], y: m.camp[1], home: 1 }; else return }
    const fx = t.x - m.x, fy = t.y - m.y, d = hyp(fx, fy) || 1
    const tr = t === FIRE ? 30 : t.k !== undefined ? 20 : 13, gap = d - tr - D.r
    if (m.ty === 3) this.boss(m, dt)
    const reach = D.range || 8
    if (gap > reach) {
      let vx = fx / d, vy = fy / d
      // bầy quái tự tách nhau ra
      for (const o of this.mons) if (o !== m) { const ax = m.x - o.x, ay = m.y - o.y; if (Math.abs(ax) < 26 && Math.abs(ay) < 26) { const l = hyp(ax, ay) || 1; if (l < 26) { vx += ax / l * 0.5; vy += ay / l * 0.5 } } }
      m.x += vx * D.spd * slow * dt; m.y += vy * D.spd * slow * dt
      for (const n of this.nodes) if (n.ty === POND) {
        const ax = m.x - n.x, ay = m.y - n.y, l = hyp(ax, ay), r = n.r + D.r
        if (l < r) { m.x = n.x + ax / l * r - ay / l * D.spd * dt; m.y = n.y + ay / l * r + ax / l * D.spd * dt }
      }
      for (const b of this.builds) {
        if (b.k === 2) continue
        const ax = m.x - b.x, ay = m.y - b.y, r = 18 + D.r
        if (Math.abs(ax) >= r || Math.abs(ay) >= r) continue
        const l = hyp(ax, ay) || 1
        if (l < r) { m.x = b.x + ax / l * r; m.y = b.y + ay / l * r; if (m.cd <= 0) { m.cd = 1; this.ev.push(['atk', m.id]); this.hurtBuild(b, D.dmg * 1.6) } }
      }
    } else if (m.cd <= 0 && !t.home) {
      m.cd = D.range ? 1.8 : m.ty === 4 ? 1.4 : 1; this.ev.push(['atk', m.id])
      m.wind = m.ty === 3 ? 0.42 : m.ty === 4 ? 0.38 : m.ty === 1 ? 0.2 : 0.28; m.wt = t; m.cd -= m.wind
    }
  }
  pick(m) {
    if (m.tt > 0) { const p = this.players.get(m.taunt); if (p && p.on && !p.down && !(p.hide > 0)) return p }
    if (m.camp) {
      let best = null, bd = m.mad > 0 ? 420 : 190
      for (const p of this.alive) if (!p.down && !(p.hide > 0) && hyp(p.x - m.camp[0], p.y - m.camp[1]) < 460) { const d = hyp(p.x - m.x, p.y - m.y); if (d < bd) { bd = d; best = p } }
      return best
    }
    if (m.roam) { let best = null, bd = 1300; for (const p of this.alive) if (!p.down && !(p.hide > 0)) { const d = hyp(p.x - m.x, p.y - m.y); if (d < bd) { bd = d; best = p } } return best }
    let best = FIRE, bd = m.ty === 1 ? 460 : m.ty === 3 ? 130 : 170
    for (const p of this.alive) if (!p.down && !(p.hide > 0)) { const d = hyp(p.x - m.x, p.y - m.y); if (d < bd) { bd = d; best = p } }
    if (m.ty === 2 && best === FIRE) { bd = 380; for (const b of this.builds) if (b.k !== 2) { const d = hyp(b.x - m.x, b.y - m.y); if (d < bd) { bd = d; best = b } } }
    if (best.k !== undefined && best.hp <= 0) return FIRE
    return best
  }
  boss(m, dt) {
    if ((m.st -= dt) <= 0) {
      m.st = 6; let tx = m.x, ty = m.y, bd = 330
      for (const p of this.alive) if (!p.down) { const d = hyp(p.x - m.x, p.y - m.y); if (d < bd) { bd = d; tx = p.x; ty = p.y } }
      this.stomps.push({ x: tx, y: ty, r: 115, t: 1.4 }); this.ev.push(['stomp', Math.round(tx), Math.round(ty), 115, 1.4])
    }
    if ((m.su -= dt) <= 0) { m.su = 13; for (let i = 0; i < 1 + Math.round(this.factor); i++) this.spawn(i % 2, m.x + Math.cos(i * 2) * 60, m.y + Math.sin(i * 2) * 60) }
  }

  stepBuilds(dt) {
    for (const b of this.builds) {
      if (b.ttl && (b.ttl -= dt) <= 0) { b.hp = 0; continue }
      if (b.k === 0 || (b.cd -= dt) > 0) continue
      if (b.k !== 2) {
        const T = BUILDS[b.k]
        let best = null, bd = T.range
        for (const m of this.mons) { const d = hyp(m.x - b.x, m.y - b.y); if (d < bd) { bd = d; best = m } }
        if (best) {
          const boss = b.k === 1 && this.alive.some(p => p.s.fort && !p.down && hyp(p.x - b.x, p.y - b.y) < 280), y = b.y - 14
          b.cd = T.cd / (boss ? 1.5 : 1); for (const o of b.balls > 1 ? [-0.12, 0.12] : [0]) this.shoot(b.x, y, Math.atan2(best.y - y, best.x - b.x) + o, b.k === 1 ? 620 : 420, T.range + 60, b.k === 1 ? T.dmg * (1 + 0.25 * this.up[2]) : b.dmg, 0, b.k === 1 ? 0 : b.own, b.k === 1 ? 0 : 5)
        } else b.cd = 0.15
      } else {
        let any = false
        for (const m of this.mons) if (hyp(m.x - b.x, m.y - b.y) < 24 + MONS[m.ty].r) { this.hurtMon(m, 12); any = true }
        if (any) { b.cd = 0.6; this.hurtBuild(b, 5) }
      }
    }
  }
  stepShots(dt) {
    const fly = s => {
      s.x += s.vx * dt; s.y += s.vy * dt; if ((s.life -= dt) <= 0) return false
      if (s.team === 0) { for (const m of this.mons) { const q = s.ago ? this.at(m, s.ago) : [m.x, m.y]; if (m.hp > 0 && hyp(q[0] - s.x, q[1] - s.y) < MONS[m.ty].r + 9 && !s.hit?.includes(m.id)) { if (s.chill) m.chill = s.chill; this.hurtMon(m, s.dmg, s.own); if (s.pierce-- > 0) { (s.hit ??= []).push(m.id); continue } return false } } } else {
        for (const p of this.alive) if (!p.down && hyp(p.x - s.x, p.y - s.y) < 18) { this.hurtPlayer(p, s.dmg); return false }
        for (const b of this.builds) if (b.k !== 2 && b.hp > 0 && hyp(b.x - s.x, b.y - s.y) < 22) { this.hurtBuild(b, s.dmg * 1.6); return false }
        if (hyp(C - s.x, C - s.y) < 32) { this.hurtFire(s.dmg); return false }
      }
      return true
    }
    // Tên của người ở xa bay bù phần thời gian đã trễ trên đường truyền
    this.shots = this.shots.filter(s => { while (s.ago > 0) { if (!fly(s)) return false; s.ago -= dt } s.ago = 0; return fly(s) })
  }

  snap(full) {
    const R = Math.round, o = {
      t: 's', T: R(this.time * 1000), ph: this.phase, n: this.night, l: +this.left.toFixed(1), f: R(this.fire), r: [this.wood, this.stone, this.gem], u: this.up, o: this.over,
      P: [...this.players.values()].map(p => [p.id, +p.x.toFixed(1), +p.y.toFixed(1), Math.ceil(p.hp), this.maxHp(p), +p.aim.toFixed(2), !p.on ? 2 : p.down ? 1 : 0, p.cds.map(c => +Math.max(0, c).toFixed(1)), Math.round(this.speed(p) * 100) / 100, p.down ? +(p.rev / REVIVE).toFixed(2) : 0, p.ack, (p.shield > 0 ? 1 : 0) | (p.whirl > 0 ? 2 : 0) | (p.hide > 0 ? 4 : 0) | (p.dash > 0 ? 8 : 0), p.role, R(p.down)]),
      M: this.mons.map(m => [m.id, m.ty, +m.x.toFixed(1), +m.y.toFixed(1), Math.ceil(m.hp / m.max * 100), (m.chill > 0 ? 1 : 0) | (m.stun > 0 ? 2 : 0) | (m.pois > 0 ? 4 : 0) | (m.elite ? 8 : 0)])
    }
    if (this.quests.length) o.Q = this.quests.map(q => [q.id, q.k, q.x, q.y, q.st, q.k === 1 ? +q.prog.toFixed(2) : Math.ceil(q.wait), q.mobs.filter(m => m.hp > 0).length])
    if (this.bless > 0) o.b = Math.ceil(this.bless)
    if (full || this.treeDirty) o.X = [...this.players.values()].map(p => [p.id, p.lv, +(p.xp / xpNeed(p.lv)).toFixed(2), p.pts, p.tree])
    if (full || this.buildsDirty) o.B = this.builds.map(b => [b.k, b.x, b.y, Math.ceil(b.hp / b.max * 100)])
    if (full) { o.N = this.nodes.map(n => [n.ty, n.x, n.y, n.r, n.hp]); o.K = this.camps; o.kills = this.stats.kills } else o.E = this.ev
    if (this.over) o.kills = this.stats.kills
    return o
  }
  flush() { this.ev = []; this.buildsDirty = false; this.treeDirty = false }
}
const FIRE = { x: C, y: C }

export function canBuild(g, x, y) {
  if (x < CELL || y < CELL || x > SIZE - CELL || y > SIZE - CELL || hyp(x - C, y - C) < 75) return false
  if (g.builds.some(b => b.x === x && b.y === y)) return false
  return !g.nodes.some(n => n.hp > 0 && hyp(n.x - x, n.y - y) < n.r + 15)
}
export function nodeInReach(nodes, x, y, aim) {
  let best = null, bd = 50
  for (const n of nodes) {
    if (n.hp <= 0 || n.ty === POND) continue
    const d = hyp(n.x - x, n.y - y) - n.r
    if (d < bd && angDiff(Math.atan2(n.y - y, n.x - x), aim) < 1) { bd = d; best = n }
  }
  return best
}
