// Luật chơi. Chạy giống hệt nhau trên máy chủ và trong trình duyệt (chế độ một mình).
export const SIZE = 2600, C = SIZE / 2, CELL = 40, STEP = 1 / 30
export const DAY = 80, NIGHT = 75, NIGHTS = 7, FIRE_MAX = 1000, FIRE_REACH = 170, BUILD_REACH = 190
export const MAX_BUILD = 120, MAX_MON = 90

export const ROLES = [
  { key: 'tank', name: 'Đỡ đòn', hp: 180, spd: 160, dmg: 16, cd: 0.55, reach: 78, arc: 1.2, scd: 14, skill: 'Khiêu khích', note: 'Kéo quái về mình, giảm nửa sát thương trong 4 giây' },
  { key: 'archer', name: 'Cung thủ', hp: 90, spd: 168, dmg: 14, cd: 0.5, shot: 560, range: 400, scd: 9, skill: 'Mưa tên', note: 'Bắn một chùm 9 mũi tên' },
  { key: 'builder', name: 'Thợ xây', hp: 115, spd: 165, dmg: 12, cd: 0.5, reach: 66, arc: 1.1, scd: 15, skill: 'Sửa gấp', note: 'Sửa mọi công trình gần đó. Xây rẻ hơn 30%, bền hơn 40%' },
  { key: 'medic', name: 'Hồi máu', hp: 100, spd: 168, dmg: 9, cd: 0.55, shot: 430, range: 320, scd: 14, skill: 'Hồi sinh', note: 'Hồi 50 máu và đỡ dậy đồng đội gần đó' },
  { key: 'scout', name: 'Trinh sát', hp: 90, spd: 210, dmg: 11, cd: 0.32, reach: 60, arc: 1.1, scd: 8, skill: 'Bứt tốc', note: 'Chạy rất nhanh trong 2 giây. Gom đồ được nhiều hơn' }
]
export const BUILDS = [
  { name: 'Tường', w: 4, s: 0, hp: 220 },
  { name: 'Trụ tên', w: 12, s: 8, hp: 200, range: 270, dmg: 12, cd: 0.8 },
  { name: 'Bẫy gai', w: 3, s: 6, hp: 130 }
]
export const MONS = [
  { name: 'Nhầy', hp: 30, spd: 55, dmg: 8, r: 15 },
  { name: 'Sói', hp: 24, spd: 105, dmg: 7, r: 14 },
  { name: 'Phun lửa', hp: 40, spd: 45, dmg: 9, r: 16, range: 300 },
  { name: 'Chúa Tro', hp: 3200, spd: 34, dmg: 45, r: 46 }
]
export const UPS = [{ name: 'Vũ khí', note: '+20% sát thương' }, { name: 'Áo giáp', note: '+20% máu tối đa' }, { name: 'Trụ tên', note: '+25% sát thương trụ' }]
export const UP_MAX = 5
export const upCost = lv => 4 + lv * 4
// Mỗi trụ đang có làm trụ kế tiếp đắt thêm, để nhóm phải tự ra đánh chứ không chỉ xây
export const buildCost = (k, role, towers = 0) => { const b = BUILDS[k], m = role === 2 ? 0.7 : 1, x = k === 1 ? towers : 0; return [Math.ceil((b.w + x * 5) * m), Math.ceil((b.s + x * 4) * m)] }
export const FEED_COST = 8, FEED_HP = 60
export const REVIVE = 2.5, RESPAWN = 22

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
    this.ev = []; this.nid = 1; this.over = 0; this.buildsDirty = true; this.queue = 0; this.spawnT = 0; this.stomps = []
    this.stats = { kills: 0 }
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
  maxHp(p) { return Math.round(ROLES[p.role].hp * (1 + 0.2 * this.up[1])) }

  addPlayer(id, role) {
    const a = id * 1.257, p = { id, role, x: C + Math.cos(a) * 80, y: C + Math.sin(a) * 80, aim: 0, atk: 0, hp: 1, down: 0, rev: 0, cd: 0, scd: 0, shield: 0, dash: 0, on: true, q: [], ack: 0, budget: 0 }
    p.hp = this.maxHp(p); this.players.set(id, p); return p
  }
  speed(p) { return ROLES[p.role].spd * (p.dash > 0 ? 1.9 : 1) }

  // Mỗi input là đúng một bước 1/30 giây do trình duyệt tạo ra
  input(id, m) {
    const p = this.players.get(id); if (!p) return
    const n = v => (Number.isFinite(v) ? Math.max(-1, Math.min(1, v)) : 0)
    if (!Number.isInteger(m.s) || m.s <= p.ack) return
    p.q.push({ s: m.s, x: n(m.x), y: n(m.y), a: Number.isFinite(m.a) ? m.a : 0, k: m.k ? 1 : 0 })
    if (p.q.length > 45) p.q.shift()
  }

  action(id, m) {
    const p = this.players.get(id); if (!p || !p.on || p.down || this.over) return
    if (m.t === 'skill') this.skill(p, Number.isFinite(m.a) ? m.a : p.aim)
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
    const [w, s] = buildCost(k, p.role, this.builds.filter(b => b.k === 1).length)
    if (hyp(p.x - x, p.y - y) > BUILD_REACH) return this.no(p, 'Xa quá, lại gần hơn')
    if (!canBuild(this, x, y)) return this.no(p, 'Chỗ này không xây được')
    if (this.builds.length >= MAX_BUILD) return this.no(p, 'Đã đạt giới hạn công trình')
    if (this.wood < w || this.stone < s) return this.no(p, this.wood < w ? 'Chưa đủ gỗ' : 'Chưa đủ đá')
    this.wood -= w; this.stone -= s
    const hp = BUILDS[k].hp * (p.role === 2 ? 1.4 : 1)
    this.builds.push({ id: this.nid++, k, x, y, hp, max: hp, cd: 0 }); this.buildsDirty = true
    this.ev.push(['built', x, y])
  }

  skill(p, a) {
    if (p.scd > 0) return
    const R = ROLES[p.role]; p.scd = R.scd
    if (p.role === 0) { p.shield = 4; for (const m of this.mons) if (hyp(m.x - p.x, m.y - p.y) < 260) { m.taunt = p.id; m.tt = 4 } }
    if (p.role === 1) for (let i = -4; i <= 4; i++) this.shoot(p.x, p.y, a + i * 0.11, 560, 420, this.dmg(p) * 1.3, 0, p.id, 0)
    if (p.role === 2) { for (const b of this.builds) if (hyp(b.x - p.x, b.y - p.y) < 260) b.hp = Math.min(b.max, b.hp + b.max * 0.5); this.buildsDirty = true }
    if (p.role === 3) for (const q of this.alive) if (hyp(q.x - p.x, q.y - p.y) < 240) { if (q.down) this.raise(q, 0.5); q.hp = Math.min(this.maxHp(q), q.hp + 50) }
    if (p.role === 4) p.dash = 2
    this.ev.push(['skill', p.id, p.role, Math.round(p.x), Math.round(p.y)])
  }
  raise(q, part) { q.down = 0; q.rev = 0; q.hp = Math.round(this.maxHp(q) * part); this.ev.push(['raise', q.id]) }
  dmg(p) { return ROLES[p.role].dmg * (1 + 0.2 * this.up[0]) }

  shoot(x, y, a, v, range, dmg, team, own, kind) {
    this.shots.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: range / v, dmg, team, own })
    this.ev.push(['shot', Math.round(x), Math.round(y), +a.toFixed(2), v, +(range / v).toFixed(2), kind, own])
  }

  spawn(ty, x, y, camp) {
    if (this.mons.length >= MAX_MON) return
    const D = MONS[ty], n = Math.max(1, this.night)
    let hp = D.hp * (ty === 3 ? this.factor : 1 + 0.24 * (n - 1)); if (camp) hp *= 1.8
    const m = { id: this.nid++, ty, x, y, hp, max: hp, cd: 0.5, think: 0, tg: null, camp: camp || null, st: 5, su: 9, tt: 0 }
    this.mons.push(m); return m
  }

  hurtMon(m, d, own) {
    if (m.hp <= 0) return
    m.hp -= d; if (own) m.mad = 5
    this.ev.push(['hit', Math.round(m.x), Math.round(m.y), Math.round(d)])
    if (m.hp <= 0) {
      this.stats.kills++
      let g = 0
      if (this.r() < 0.16 || m.camp) { g = 1; this.gem++ }
      this.ev.push(['die', Math.round(m.x), Math.round(m.y), m.ty, g])
      if (m.ty === 3) this.finish(1)
    }
  }
  hurtPlayer(p, d) {
    if (p.down || !p.on) return
    if (p.shield > 0) d *= 0.5
    p.hp -= d; this.ev.push(['ouch', p.id])
    if (p.hp <= 0) { p.hp = 0; p.down = RESPAWN; p.rev = 0; p.dash = p.shield = 0; this.ev.push(['down', p.id]) }
  }
  hurtFire(d) { this.fire -= d; this.ev.push(['fire']); if (this.fire <= 0) { this.fire = 0; this.finish(2) } }
  hurtBuild(b, d) { b.hp -= d; this.buildsDirty = true; if (b.hp <= 0) this.ev.push(['crash', b.x, b.y]) }
  finish(how) { if (!this.over) { this.over = how; this.ev.push(['over', how]) } }

  step() {
    if (this.over) return
    const dt = STEP; this.time += dt; this.clock(dt)
    for (const p of this.players.values()) this.stepPlayer(p, dt)
    for (const m of this.mons) this.stepMon(m, dt)
    this.stepBuilds(dt); this.stepShots(dt)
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
      this.phase = 1; this.night++; this.left = NIGHT
      this.queue = Math.round((6 + this.night * 5) * this.factor); this.spawnT = 1
      this.dirs = [0, 1, 2].slice(0, 1 + (this.night > 1) + (this.night > 4)).map(() => this.r() * 6.283)
      this.gap = NIGHT * 0.65 / this.queue
      this.ev.push(['night', this.night])
      if (this.night === NIGHTS) { const p = this.edge(); this.spawn(3, p[0], p[1]); this.ev.push(['boss']) }
    } else if (this.phase === 1) {
      if (this.queue > 0 && (this.spawnT -= dt) <= 0) {
        this.spawnT = this.gap; this.queue--
        const p = this.edge(), q = this.r(), n = this.night
        this.spawn(n > 2 && q < 0.22 ? 2 : n > 1 && q < 0.52 ? 1 : 0, p[0], p[1])
      }
      if (this.night === NIGHTS) { this.left = Math.max(0, this.left); return } // đêm cuối chỉ kết thúc khi hạ trùm
      if (this.left <= 0) {
        this.phase = 0; this.left = DAY; this.queue = 0
        for (const m of this.mons) if (!m.camp) { m.hp = 0; this.ev.push(['die', Math.round(m.x), Math.round(m.y), m.ty, 0]) }
        for (const p of this.alive) if (p.down) this.raise(p, 0.6)
        this.regrow(); this.ev.push(['day', this.night])
      }
    }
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
    for (const k of ['cd', 'scd', 'shield', 'dash']) if (p[k] > 0) p[k] -= dt
    p.budget = Math.min(12, p.budget + (p.q.length > 4 ? 1.25 : 1)) // rút dần hàng chờ sau khi mạng khựng
    while (p.q.length && p.budget >= 1) {
      p.budget--
      const i = p.q.shift(); p.ack = i.s; p.aim = i.a; p.atk = i.k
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
    for (const q of this.alive) if (q.role === 3 && !q.down && hyp(q.x - p.x, q.y - p.y) < 140) { heal += 3; break }
    const mx = this.maxHp(p); if (heal && p.hp < mx) p.hp = Math.min(mx, p.hp + heal * dt)
    if (p.atk && p.cd <= 0) this.attack(p)
  }

  attack(p) {
    const R = ROLES[p.role]; p.cd = R.cd
    this.ev.push(['swing', p.id])
    if (R.shot) this.shoot(p.x, p.y, p.aim, R.shot, R.range, this.dmg(p), 0, p.id, p.role === 3 ? 1 : 0)
    else for (const m of this.mons) {
      const d = hyp(m.x - p.x, m.y - p.y) - MONS[m.ty].r
      if (d < R.reach && (d < 14 || angDiff(Math.atan2(m.y - p.y, m.x - p.x), p.aim) < R.arc)) {
        this.hurtMon(m, this.dmg(p), p)
        if (m.ty !== 3) { const l = hyp(m.x - p.x, m.y - p.y) || 1; m.x += (m.x - p.x) / l * 12; m.y += (m.y - p.y) / l * 12 }
      }
    }
    const n = nodeInReach(this.nodes, p.x, p.y, p.aim); if (!n) return
    n.hp--; const x = p.role === 4 ? 3 : 2
    if (n.ty === TREE) this.wood += x
    if (n.ty === ROCK) this.stone += x
    if (n.ty === CHEST) this.gem += p.role === 4 ? 4 : 3
    this.ev.push(['node', n.id, n.hp, n.ty === CHEST ? (p.role === 4 ? 4 : 3) : x])
  }

  stepMon(m, dt) {
    if (m.hp <= 0) return
    const D = MONS[m.ty]
    m.cd -= dt; m.think -= dt; if (m.tt > 0) m.tt -= dt; if (m.mad > 0) m.mad -= dt
    if (m.think <= 0) { m.think = 0.4 + this.r() * 0.2; m.tg = this.pick(m) }
    let t = m.tg
    if (t && t.on === false || t && t.down > 0) t = m.tg = this.pick(m)
    if (m.camp && !t) { if (hyp(m.x - m.camp[0], m.y - m.camp[1]) > 90) t = { x: m.camp[0], y: m.camp[1], home: 1 }; else return }
    const fx = t.x - m.x, fy = t.y - m.y, d = hyp(fx, fy) || 1
    const tr = t === FIRE ? 30 : t.k !== undefined ? 20 : 13, gap = d - tr - D.r
    if (m.ty === 3) this.boss(m, dt)
    const reach = D.range || 8
    if (gap > reach) {
      let vx = fx / d, vy = fy / d
      // bầy quái tự tách nhau ra
      for (const o of this.mons) if (o !== m) { const ax = m.x - o.x, ay = m.y - o.y; if (Math.abs(ax) < 26 && Math.abs(ay) < 26) { const l = hyp(ax, ay) || 1; if (l < 26) { vx += ax / l * 0.5; vy += ay / l * 0.5 } } }
      m.x += vx * D.spd * dt; m.y += vy * D.spd * dt
      for (const n of this.nodes) if (n.ty === POND) {
        const ax = m.x - n.x, ay = m.y - n.y, l = hyp(ax, ay), r = n.r + D.r
        if (l < r) { m.x = n.x + ax / l * r - ay / l * D.spd * dt; m.y = n.y + ay / l * r + ax / l * D.spd * dt }
      }
      for (const b of this.builds) {
        if (b.k === 2) continue
        const ax = m.x - b.x, ay = m.y - b.y, r = 18 + D.r
        if (Math.abs(ax) >= r || Math.abs(ay) >= r) continue
        const l = hyp(ax, ay) || 1
        if (l < r) { m.x = b.x + ax / l * r; m.y = b.y + ay / l * r; if (m.cd <= 0) { m.cd = 1; this.hurtBuild(b, D.dmg * 1.6) } }
      }
    } else if (m.cd <= 0 && !t.home) {
      m.cd = D.range ? 1.8 : 1
      if (D.range) this.shoot(m.x, m.y, Math.atan2(fy, fx), 260, D.range + 80, D.dmg * (1 + 0.08 * this.night), 1, 0, 2)
      else { const dm = D.dmg * (1 + 0.08 * this.night); t === FIRE ? this.hurtFire(m.ty === 3 ? dm * 0.4 : dm) : t.k !== undefined ? this.hurtBuild(t, dm * 1.6) : this.hurtPlayer(t, dm) }
    }
  }
  pick(m) {
    if (m.tt > 0) { const p = this.players.get(m.taunt); if (p && p.on && !p.down) return p }
    if (m.camp) {
      let best = null, bd = m.mad > 0 ? 420 : 190
      for (const p of this.alive) if (!p.down && hyp(p.x - m.camp[0], p.y - m.camp[1]) < 460) { const d = hyp(p.x - m.x, p.y - m.y); if (d < bd) { bd = d; best = p } }
      return best
    }
    let best = FIRE, bd = m.ty === 1 ? 460 : m.ty === 3 ? 130 : 170
    for (const p of this.alive) if (!p.down) { const d = hyp(p.x - m.x, p.y - m.y); if (d < bd) { bd = d; best = p } }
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
    const T = BUILDS[1]
    for (const b of this.builds) {
      if (b.k === 0 || (b.cd -= dt) > 0) continue
      if (b.k === 1) {
        let best = null, bd = T.range
        for (const m of this.mons) { const d = hyp(m.x - b.x, m.y - b.y); if (d < bd) { bd = d; best = m } }
        if (best) { b.cd = T.cd; this.shoot(b.x, b.y - 14, Math.atan2(best.y - b.y + 14, best.x - b.x), 620, T.range + 60, T.dmg * (1 + 0.25 * this.up[2]), 0, 0, 0) } else b.cd = 0.15
      } else {
        let any = false
        for (const m of this.mons) if (hyp(m.x - b.x, m.y - b.y) < 24 + MONS[m.ty].r) { this.hurtMon(m, 12); any = true }
        if (any) { b.cd = 0.6; this.hurtBuild(b, 5) }
      }
    }
  }
  stepShots(dt) {
    this.shots = this.shots.filter(s => {
      s.x += s.vx * dt; s.y += s.vy * dt; if ((s.life -= dt) <= 0) return false
      if (s.team === 0) { for (const m of this.mons) if (m.hp > 0 && hyp(m.x - s.x, m.y - s.y) < MONS[m.ty].r + 9) { this.hurtMon(m, s.dmg, s.own); return false } } else {
        for (const p of this.alive) if (!p.down && hyp(p.x - s.x, p.y - s.y) < 18) { this.hurtPlayer(p, s.dmg); return false }
        for (const b of this.builds) if (b.k !== 2 && b.hp > 0 && hyp(b.x - s.x, b.y - s.y) < 22) { this.hurtBuild(b, s.dmg * 1.6); return false }
        if (hyp(C - s.x, C - s.y) < 32) { this.hurtFire(s.dmg); return false }
      }
      return true
    })
  }

  snap(full) {
    const R = Math.round, o = {
      t: 's', T: R(this.time * 1000), ph: this.phase, n: this.night, l: +this.left.toFixed(1), f: R(this.fire), r: [this.wood, this.stone, this.gem], u: this.up, o: this.over,
      P: [...this.players.values()].map(p => [p.id, +p.x.toFixed(1), +p.y.toFixed(1), Math.ceil(p.hp), this.maxHp(p), +p.aim.toFixed(2), !p.on ? 2 : p.down ? 1 : 0, +Math.max(0, p.scd).toFixed(1), this.speed(p), p.down ? +(p.rev / REVIVE).toFixed(2) : 0, p.ack, p.shield > 0 ? 1 : 0, p.role, R(p.down)]),
      M: this.mons.map(m => [m.id, m.ty, R(m.x), R(m.y), Math.ceil(m.hp / m.max * 100)])
    }
    if (full || this.buildsDirty) o.B = this.builds.map(b => [b.k, b.x, b.y, Math.ceil(b.hp / b.max * 100)])
    if (full) { o.N = this.nodes.map(n => [n.ty, n.x, n.y, n.r, n.hp]); o.K = this.camps; o.kills = this.stats.kills } else o.E = this.ev
    if (this.over) o.kills = this.stats.kills
    return o
  }
  flush() { this.ev = []; this.buildsDirty = false }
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
