// Luật chơi. Chạy giống hệt nhau trên máy chủ và trong trình duyệt (chế độ một mình).
import { ROLES, ITEMS, WINGS, WING_MAX, WORN, wingCost, canMix, POT, WEAPON_COST, arms, emptyTree, emptyBag, canLearn, statsOf, xpNeed, calc, itemCost } from './skills.js'
export { ROLES }
export const SIZE = 2600, C = SIZE / 2, CELL = 40, STEP = 1 / 30
// Một ván: chuẩn bị, rồi 40 đợt quái. Cứ 5 đợt có trùm, hạ trùm xong trời sáng để cả nhóm nghỉ, mua đồ và gom vật liệu
export const PREP = 60, DAY = 42, WAVE = 30, WAVES = 40, FIRE_MAX = 1000, FIRE_REACH = 170, BUILD_REACH = 190
export const MAX_BUILD = 170, MAX_MON = 150
// Quái mạnh dần theo đợt
export const grow = n => 1 + 0.1 * (n - 1) + 0.0048 * (n - 1) ** 2, bite = n => 1 + 0.045 * (n - 1)
// Độ khó: num nhân số quái, hp nhân máu, dmg nhân sát thương quái
export const HARD = [{ name: 'Thường', num: 0.72, hp: 0.65, dmg: 0.65 }, { name: 'Khó', num: 0.92, hp: 0.88, dmg: 0.88 }, { name: 'Ác Mộng', num: 1.3, hp: 1.3, dmg: 1.35 }]

export const BUILDS = [
  { name: 'Tường', w: 3, s: 0, hp: 220, max: 3 },
  { name: 'Trụ tên', w: 12, s: 8, hp: 200, cd: 0.8, max: 4 },
  { name: 'Bẫy gai', w: 3, s: 6, hp: 130, max: 1 },
  { name: 'Lò lửa', w: 0, s: 0, hp: 160, range: 200, cd: 0.45, max: 1 }, // hai loại cuối chỉ dựng bằng chiêu của Thợ Rèn
  { name: 'Cột thu lôi', w: 0, s: 0, hp: 160, range: 230, cd: 0.7, max: 1 }
]
// Chỉ số theo cấp. cost: [gỗ, đá, ngọc] để lên cấp đó
export const TOWER = [, { range: 270, dmg: 12, n: 1, hp: 1 }, { range: 290, dmg: 21, n: 1, hp: 1.8, cost: [18, 16, 2] }, { range: 315, dmg: 21, n: 2, hp: 2.8, cost: [26, 30, 5] }, { range: 345, dmg: 30, n: 2, hp: 4, splash: 62, cost: [40, 48, 9] }]
export const WALL = [, { hp: 1 }, { hp: 2.4, cost: [0, 7, 0] }, { hp: 5, cost: [4, 12, 1] }]
export const TIER = [['', 'Tường gỗ', 'Tường đá', 'Tường sắt'], ['', 'Trụ đá', 'Trụ thép', 'Trụ lửa', 'Trụ quỷ']]
// look: [hình, cỡ, màu phủ]. boss: danh sách đòn đánh lần lượt
export const MONS = [
  { name: 'Thây Ma', hp: 30, spd: 58, dmg: 8, r: 15, xp: 1, gold: 1 },
  { name: 'Quỷ Khuyển', hp: 24, spd: 112, dmg: 7, r: 16, xp: 1.2, gold: 1 },
  { name: 'Tà Sư', xp: 2.2, hp: 42, spd: 46, dmg: 9, r: 16, range: 300, gold: 2 },
  { name: 'Chúa Tro', hp: 2300, spd: 36, dmg: 36, r: 46, xp: 0, gold: 40, boss: ['stomp', 'summon', 'donut', 'ring', 'meteor'], team: ['share', 'seal'] },
  { name: 'Đồ Tể', hp: 165, spd: 46, dmg: 20, r: 26, xp: 5, gold: 4 },
  { name: 'Thây Nổ', hp: 26, spd: 84, dmg: 30, r: 17, xp: 1.4, gold: 1, look: [0, 1.12, '140,255,90'], blow: 78 },
  { name: 'Thây Giáp', hp: 92, spd: 50, dmg: 12, r: 17, xp: 2.4, gold: 2, look: [0, 1.2, '150,170,215'], hard: 1 },
  { name: 'Đồ Tể Vương', hp: 1150, spd: 50, dmg: 30, r: 38, xp: 0, gold: 30, look: [4, 1.5, '255,170,150'], boss: ['charge', 'cone', 'stomp', 'summon'], team: ['cage', 'share'] },
  { name: 'Khuyển Chúa', hp: 1900, spd: 78, dmg: 26, r: 36, xp: 0, gold: 35, look: [1, 2.1, '255,150,120'], boss: ['leap', 'leap', 'cone', 'summon', 'charge'], team: ['spread', 'cage'] },
  { name: 'Đại Tà Sư', hp: 2100, spd: 42, dmg: 20, r: 30, xp: 0, gold: 35, range: 330, look: [2, 1.75, '205,150,255'], boss: ['ring', 'cross', 'aim', 'meteor', 'summon'], team: ['pillar', 'spread'] },
  { name: 'Ma Vương Diệt Hỏa', hp: 5600, spd: 40, dmg: 44, r: 54, xp: 0, gold: 0, look: [3, 1.22, '215,150,255'], boss: ['stomp', 'cross', 'ring', 'meteor', 'charge', 'donut', 'summon', 'cone', 'aim'], team: ['seal', 'share', 'pillar', 'spread', 'cage'] },
  // Vật do tuyệt kỹ của trùm gọi ra: đứng yên, phải đập vỡ
  { name: 'Cột Hồn', hp: 150, spd: 0, dmg: 0, r: 22, xp: 0, gold: 0, look: [0, 1, 0], fixed: 1 },
  { name: 'Lồng Xương', hp: 120, spd: 0, dmg: 0, r: 26, xp: 0, gold: 0, look: [0, 1, 0], fixed: 1 }
], PILLAR = 11, CAGE = 12
// Tuyệt kỹ của trùm, cả nhóm phải phối hợp mới qua được. t: số giây để làm
export const TEAM = {
  share: { name: 'Thiên Phạt', tip: 'Gộp lại! Đứng chung vòng xanh để chia nhỏ sát thương', t: 4.2, r: 115 },
  spread: { name: 'Lời Nguyền Lây', tip: 'Tách ra! Đừng để vòng của mình chạm vào đồng đội', t: 3.8, r: 105 },
  seal: { name: 'Phong Ấn', tip: 'Mỗi người đứng một vòng cùng lúc để phá thế trùm', t: 12, r: 64, hold: 2 },
  pillar: { name: 'Khiên Hồn', tip: 'Chia nhau đập hết Cột Hồn, trùm đang gần như bất tử', t: 20 },
  cage: { name: 'Lồng Xương', tip: 'Đập vỡ lồng để cứu đồng đội', t: 10 }
}
// Một điểm có nằm trong vùng đòn đánh không: tròn, quạt, vành khuyên (đứng sát trùm thì an toàn), vệt dài
export const inside = (s, x, y, pad = 0) => {
  const dx = x - s.x, dy = y - s.y, l = Math.hypot(dx, dy)
  if (s.k === 'cone') return l < s.r + pad && (l < 34 || Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - s.a), Math.cos(Math.atan2(dy, dx) - s.a))) < s.w + pad / Math.max(l, 1))
  if (s.k === 'donut') return l > s.r0 - pad && l < s.r + pad
  if (s.k === 'beam') { const u = dx * Math.cos(s.a) + dy * Math.sin(s.a); return u > -pad && u < s.r + pad && Math.abs(dy * Math.cos(s.a) - dx * Math.sin(s.a)) < s.w + pad }
  return l < s.r + pad
}
export const BOSS = { 5: [7], 10: [3], 15: [8, 7], 20: [9, 3], 25: [8, 8, 7], 30: [3, 9], 35: [7, 8, 9], 40: [10] }
export const KIND = ['Trùm', 'Đợt quái', 'Bầy khuyển', 'Thủy triều', 'Tinh nhuệ'], kindOf = n => n % 5
export const UPS = [{ name: 'Vũ khí', note: '+15% sát thương cả nhóm' }, { name: 'Áo giáp', note: '+15% máu tối đa cả nhóm' }, { name: 'Trụ', note: '+25% sát thương mọi trụ' }]
export const UP_MAX = 8
export const upCost = lv => 5 + lv * 6
// Mỗi trụ đang có làm trụ kế tiếp đắt thêm, để nhóm phải tự ra đánh chứ không chỉ xây
export const buildCost = (k, role, towers = 0, off = 0) => { const b = BUILDS[k], m = (role === 2 ? 0.7 : 1) - off, x = k === 1 ? towers : 0; return [Math.ceil((b.w + x * 4) * m), Math.ceil((b.s + x * 3) * m), 0] }
export const growCost = (k, lv, role, off = 0) => { const c = (k === 1 ? TOWER : WALL)[lv + 1]?.cost, m = (role === 2 ? 0.7 : 1) - off; return c && [Math.ceil(c[0] * m), Math.ceil(c[1] * m), c[2]] }
export const FEED_COST = 8, FEED_HP = 60
export const REVIVE = 2.5, RESPAWN = 20
// Sự kiện. wait: giây chờ có người tới, hết giờ thì biến mất
export const QUESTS = [
  { name: 'Rương Nguyền', note: 'Lại gần để mở, hạ hết quái canh rương', r: 70, wait: 50 },
  { name: 'Tế Đàn', note: 'Đứng trong vòng để nhận phép cho cả nhóm', r: 95, wait: 50 },
  { name: 'Đầu Lĩnh', note: 'Hạ nó để lấy ngọc và vật liệu', r: 0, wait: 0 },
  { name: 'Bầy Săn', note: 'Một bầy Quỷ Khuyển đang lao tới', r: 0, wait: 0 }
]
export const BLESS = 45, ORBIT = 4.4 // ORBIT: tốc độ búa bay vòng, máy người chơi vẽ theo cùng công thức

// Từ BARREL trở đi là vật tương tác. Thùng nổ thì đánh vào, còn lại thì bấm nút Dùng khi đứng gần
export const TREE = 0, ROCK = 1, CHEST = 2, POND = 3, BARREL = 4, WELL = 5, SHRINE = 6, GATE = 7, MORTAR = 8, USE_REACH = 62
export const THINGS = { 5: { name: 'Giếng Máu', use: 'Uống', cd: 60 }, 6: { name: 'Miếu Cổ', use: 'Cầu phép', cd: 85 }, 7: { name: 'Cổng Dịch Chuyển', use: 'Bước qua', cd: 0 }, 8: { name: 'Súng Cối', use: 'Khai hỏa', cd: 11 } }
export const GIFTS = ['Thần Lực: đánh mạnh và chạy nhanh hơn', 'Thần Hộ: cả nhóm có khiên', 'Thần Tài: cả nhóm nhận vàng'], SHELL = 5
const HITS = [4, 5, 1, 1, 1]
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

// Đạn đuổi mục tiêu: bẻ hướng dần về con gần nhất phía trước. Máy người chơi dùng cùng công thức để vẽ
export function steer(s, list, dt) {
  let best = null, bd = 330; const a = Math.atan2(s.vy, s.vx); for (const m of list) { const d = hyp(m[0] - s.x, m[1] - s.y) * (1 + angDiff(Math.atan2(m[1] - s.y, m[0] - s.x), a) * 0.6); if (d < bd) { bd = d; best = m } }
  if (!best) return; const w = Math.atan2(best[1] - s.y, best[0] - s.x), t = Math.atan2(Math.sin(w - a), Math.cos(w - a)), n = a + Math.max(-7 * dt, Math.min(7 * dt, t)), v = hyp(s.vx, s.vy); s.vx = Math.cos(n) * v; s.vy = Math.sin(n) * v
}

export class Game {
  constructor(seed = 1, hard = 1) {
    this.hard = HARD[hard] || HARD[1]; this.r = rng(seed); this.time = 0; this.wave = 0; this.phase = 0; this.left = PREP
    this.fire = FIRE_MAX; this.wood = 45; this.stone = 28; this.gem = 0; this.up = [0, 0, 0]
    this.players = new Map(); this.mons = []; this.builds = []; this.shots = []; this.nodes = []
    this.ev = []; this.nid = 1; this.over = 0; this.buildsDirty = true; this.queue = 0; this.spawnT = 0; this.stomps = []; this.ult = null; this.zones = []; this.pets = []; this.past = []; this.treeDirty = true
    this.stats = { kills: 0 }; this.quests = []; this.roamT = 9; this.questT = 14; this.lastQ = -1; this.bless = 0; this.timers = []; this.soft = 0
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
    // Vật tương tác: súng cối và cổng nhà gần lửa, giếng, miếu, cổng xa rải quanh bản đồ
    const spot = (ty, a, d, rad) => put(ty, C + Math.cos(a) * d, C + Math.sin(a) * d, rad)
    for (let i = 0; i < 4; i++) spot(MORTAR, i * Math.PI / 2, 330, 26)
    spot(GATE, -Math.PI / 4, 235, 26)
    const t0 = r() * 6.28; for (let i = 0; i < 3; i++) { spot(GATE, t0 + i * 2.09, 980, 26); spot(WELL, t0 + 1.05 + i * 2.09, i ? 620 : 420, 30); spot(SHRINE, t0 + 0.5 + i * 2.09, 640 + i * 40, 26) }
    for (let i = 0; i < 7; i++) spot(BARREL, i * 0.9 + 0.35, 420 + r() * 110, 14)
    scatter(POND, 9, 55, 420, 30); scatter(BARREL, 12, 14, 520, 24)
    scatter(CHEST, 7, 14, 480, 20)
    scatter(TREE, 185, 17, 230, 16); scatter(ROCK, 85, 18, 260, 18)
  }

  get alive() { return [...this.players.values()].filter(p => p.on) }
  get factor() { return 0.5 + 0.5 * Math.max(1, this.alive.length) }
  // Đông người thì trụ, nâng cấp và chiêu cộng hưởng nhau nên quái phải đông và trâu hơn hẳn
  get crowd() { const n = Math.max(1, this.alive.length); return [0, 0.9, 1.7, 2.7, 3.7, 4.7][n] || 4.7 }
  get tough() { return [0, 0.95, 1.15, 1.5, 2, 2.45][Math.max(1, this.alive.length)] || 2.45 }
  maxHp(p) { return Math.round(ROLES[p.role].hp * (arms(p.role, p.w).hpx || 1) * (1 + 0.15 * this.up[1] + p.s.hp)) }

  addPlayer(id, role, w = 0) {
    const a = id * 1.257, p = { id, role, w, x: C + Math.cos(a) * 80, y: C + Math.sin(a) * 80, aim: 0, atk: 0, hp: 1, down: 0, rev: 0, cd: 0, cds: [0, 0, 0], shield: 0, dash: 0, whirl: 0, trail: 0, ray: null, orb: null, leap: null, hide: 0, und: 0, beat: 0, lv: 1, xp: 0, pts: 1, gold: 20, bag: emptyBag(), own: [0, 1, 2].map(i => i === w ? 1 : 0), pot: 1, rage: 0, fren: 0, star: 0, chg: null, swap: 0, tp: 0, gate: 0, tree: emptyTree(), s: statsOf(role, emptyTree(), emptyBag(), w), on: true, q: [], ack: 0, budget: 0 }
    p.hp = this.maxHp(p); this.players.set(id, p); this.treeDirty = true; return p
  }
  // Thưởng cánh: chưa có thì nhận và đeo luôn nếu lưng đang trống, có rồi thì lên bậc, đủ bậc thì đổi ra vàng
  wing(p, k) {
    const i = WORN + 1 + k; if (p.bag[i] >= WING_MAX) { p.gold += 40; this.treeDirty = true; return }
    p.bag[i]++; if (!p.bag[WORN]) p.bag[WORN] = k + 1; this.ev.push(['wing', p.id, k, p.bag[i]]); this.refresh(p)
  }
  refresh(p) { const was = this.maxHp(p); p.s = statsOf(p.role, p.tree, p.bag, p.w); if (!p.down) p.hp = Math.min(this.maxHp(p), p.hp + Math.max(0, this.maxHp(p) - was)); this.treeDirty = true }
  speed(p) { return p.chg || p.leap || p.held ? 0 : ROLES[p.role].spd * (arms(p.role, p.w).spdx || 1) * (1 + p.s.spd + (this.bless > 0 ? 0.12 : 0)) * (p.dash > 0 || p.trail > 0 ? 1.9 : 1) * (p.ray ? 0.35 : 1) }
  gainXp(n) {
    n /= this.factor
    for (const p of this.players.values()) { p.xp += n; while (p.xp >= xpNeed(p.lv)) { p.xp -= xpNeed(p.lv); p.lv++; p.pts++;  p.hp = p.down ? p.hp : Math.min(this.maxHp(p), p.hp + 30); this.ev.push(['lv', p.id, p.lv]) } }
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
      p.pts--; p.tree[m.k]++; return this.refresh(p)
    }
    if (m.t === 'buy') { // cửa hàng cá nhân: 0-7 là đồ, 9 là bình máu
      const k = m.k; if (k === 9) { if (p.pot >= POT.max) return; if (p.gold < POT.cost) return this.no(p, 'Chưa đủ vàng'); p.gold -= POT.cost; p.pot++; this.treeDirty = true; return this.ev.push(['buy', p.id, 9]) }
      if (!Number.isInteger(k) || !ITEMS[k] || p.bag[k] >= ITEMS[k].max) return
      const c = itemCost(k, p.bag[k]); if (p.gold < c) return this.no(p, 'Chưa đủ vàng')
      p.gold -= c; p.bag[k]++; this.ev.push(['buy', p.id, k]); return this.refresh(p)
    }
    if (m.t === 'wear') { // đeo hoặc cởi cánh
      const k = m.k; if (!Number.isInteger(k) || k < 0 || k > WINGS.length || k && !p.bag[WORN + k] || k === p.bag[WORN]) return
      p.bag[WORN] = k; this.refresh(p); p.hp = Math.min(p.hp, this.maxHp(p)); return this.ev.push(['wear', p.id, k])
    }
    if (m.t === 'mix') { // ghép cánh mới từ hai bộ đang có, hoặc nâng bậc bộ đã ghép
      const k = m.k; if (!Number.isInteger(k) || !canMix(p.bag, k)) return
      const c = wingCost(k, p.bag[WORN + 1 + k]); if (p.gold < c) return this.no(p, 'Chưa đủ vàng')
      p.gold -= c; p.bag[WORN] = k + 1; return this.wing(p, k)
    }
    if (m.t === 'arm') { // đổi vũ khí, chưa có thì mua
      const w = m.w; if (![0, 1, 2].includes(w) || w === p.w || p.swap > 0) return
      if (!p.own[w]) { if (p.gold < WEAPON_COST) return this.no(p, 'Chưa đủ vàng'); p.gold -= WEAPON_COST; p.own[w] = 1 }
      const part = p.hp / this.maxHp(p); p.w = w; p.swap = 1; p.whirl = p.fren = p.star = p.hide = p.trail = 0; p.ray = p.orb = null; p.cds = p.cds.map(c => Math.max(c, 2)); this.refresh(p); if (!p.down) p.hp = Math.max(1, Math.round(this.maxHp(p) * part)); return this.ev.push(['arm', p.id, w])
    }
    if (p.down) return
    if (m.t === 'skill') this.skill(p, m.k ?? 0, Number.isFinite(m.a) ? m.a : p.aim, Number.isFinite(m.d) ? Math.max(0, m.d) : 0)
    else if (m.t === 'build') this.build(p, m.k, m.x, m.y, m.o ? 1 : 0)
    else if (m.t === 'grow') this.growBuild(p, m.x, m.y)
    else if (m.t === 'use') this.use(p)
    else if (m.t === 'pot') { if (p.pot < 1 || p.hp >= this.maxHp(p) || p.potT > this.time) return; p.pot--; p.potT = this.time + 6; p.hp = Math.min(this.maxHp(p), p.hp + this.maxHp(p) * 0.6); this.treeDirty = true; this.ev.push(['pot', p.id]) }
    else if (m.t === 'feed') {
      if (hyp(p.x - C, p.y - C) > FIRE_REACH || this.fire >= FIRE_MAX) return
      if (this.wood < FEED_COST) return this.no(p, 'Chưa đủ gỗ')
      this.wood -= FEED_COST; this.fire = Math.min(FIRE_MAX, this.fire + FEED_HP); this.ev.push(['feed'])
    } else if (m.t === 'up') {
      const k = m.k; if (![0, 1, 2].includes(k) || this.up[k] >= UP_MAX) return
      if (this.gem < upCost(this.up[k])) return this.no(p, 'Chưa đủ ngọc')
      this.gem -= upCost(this.up[k]); this.up[k]++
      if (k === 1) for (const q of this.players.values()) if (!q.down) q.hp += Math.round(ROLES[q.role].hp * 0.15)
      this.ev.push(['up', p.id, k])
    }
  }
  no(p, why) { this.ev.push(['no', p.id, why]) }

  build(p, k, x, y, o) {
    if (![0, 1, 2].includes(k) || !Number.isFinite(x) || !Number.isFinite(y)) return
    x = Math.floor(x / CELL) * CELL + CELL / 2; y = Math.floor(y / CELL) * CELL + CELL / 2
    const [w, s] = buildCost(k, p.role, this.builds.filter(b => b.k === 1).length, p.s.bcost)
    if (hyp(p.x - x, p.y - y) > BUILD_REACH) return this.no(p, 'Xa quá, lại gần hơn')
    if (!canBuild(this, x, y)) return this.no(p, 'Chỗ này không xây được')
    if (this.builds.length >= MAX_BUILD) return this.no(p, 'Đã đạt giới hạn công trình')
    if (this.wood < w || this.stone < s) return this.no(p, this.wood < w ? 'Chưa đủ gỗ' : 'Chưa đủ đá')
    this.wood -= w; this.stone -= s
    const hp = BUILDS[k].hp * ((p.role === 2 ? 1.4 : 1) + p.s.bhp)
    this.builds.push({ id: this.nid++, k, x, y, hp, max: hp, base: hp, cd: 0, lv: 1, o }); this.buildsDirty = true
    this.ev.push(['built', x, y])
  }
  growBuild(p, x, y) { // nâng cấp một trụ hoặc một đoạn tường
    if (!Number.isFinite(x) || !Number.isFinite(y)) return
    const b = this.builds.find(b => b.k < 2 && Math.abs(b.x - x) <= CELL / 2 && Math.abs(b.y - y) <= CELL / 2); if (!b) return
    if (hyp(p.x - b.x, p.y - b.y) > BUILD_REACH) return this.no(p, 'Xa quá, lại gần hơn')
    const c = growCost(b.k, b.lv, p.role, p.s.bcost); if (!c) return this.no(p, 'Đã cấp cao nhất')
    if (this.wood < c[0] || this.stone < c[1] || this.gem < c[2]) return this.no(p, this.wood < c[0] ? 'Chưa đủ gỗ' : this.stone < c[1] ? 'Chưa đủ đá' : 'Chưa đủ ngọc')
    this.wood -= c[0]; this.stone -= c[1]; this.gem -= c[2]; b.lv++; b.max = b.base * (b.k === 1 ? TOWER : WALL)[b.lv].hp; b.hp = b.max; this.buildsDirty = true; this.ev.push(['grow', b.x, b.y, b.k, b.lv])
  }
  // Dùng vật ở gần: giếng, miếu, cổng, súng cối
  use(p) {
    let n = null, bd = USE_REACH; for (const q of this.nodes) if (q.ty >= WELL) { const d = hyp(q.x - p.x, q.y - p.y) - q.r; if (d < bd) { bd = d; n = q } }
    if (!n) return; const T = THINGS[n.ty]; if (n.cd > this.time) return this.no(p, `${T.name} còn ${Math.ceil(n.cd - this.time)} giây`)
    let x = 0, y = 0
    if (n.ty === WELL) for (const q of this.alive) if (hyp(q.x - n.x, q.y - n.y) < 320) { if (q.down) this.raise(q, 0.5); q.hp = this.maxHp(q) }
    if (n.ty === SHRINE) { x = n.id % 3; if (x === 0) this.bless = Math.max(this.bless, 30); if (x === 1) for (const q of this.alive) q.shield = Math.max(q.shield, 14); if (x === 2) { for (const q of this.alive) q.gold += 25 + this.wave; this.treeDirty = true } }
    if (n.ty === GATE) {
      if (p.tp > 0) return; const G = this.nodes.filter(q => q.ty === GATE), home = G[0], out = G.slice(1), Q = this.quests[0]
      const to = n !== home ? home : Q ? out.reduce((a, b) => hyp(a.x - Q.x, a.y - Q.y) < hyp(b.x - Q.x, b.y - Q.y) ? a : b) : out[p.gate++ % out.length]
      this.ev.push(['gate', p.id, n.x, n.y, to.x, to.y]); p.x = to.x; p.y = to.y + to.r + 18; p.tp = 1.5; return
    }
    if (n.ty === MORTAR) {
      if (this.stone < SHELL) return this.no(p, `Cần ${SHELL} đá để bắn`)
      let best = null, bs = 0; for (const m of this.mons) if (m.hp > 0 && !m.camp && hyp(m.x - n.x, m.y - n.y) < 780) { let c = MONS[m.ty].boss ? 6 : 0; for (const o of this.mons) if (Math.abs(o.x - m.x) < 110 && Math.abs(o.y - m.y) < 110) c++; if (c > bs) { bs = c; best = m } }
      if (!best) return this.no(p, 'Chưa có quái trong tầm'); this.stone -= SHELL; x = Math.round(best.x); y = Math.round(best.y)
      this.zone('shell', x, y, 135, 0.95, { dmg: 85 * grow(Math.max(1, this.wave)), stun: 0.8, own: p.id, fx: n.x, fy: n.y })
    }
    n.cd = this.time + T.cd; this.ev.push(['use', n.id, T.cd, p.id, x, y])
  }
  blow(n) { // thùng thuốc nổ
    if (n.hp <= 0) return; n.hp = 0; this.ev.push(['node', n.id, 0]); this.ev.push(['boom', 'barrel', n.x, n.y, 125])
    const d = 70 * grow(Math.max(1, this.wave)); for (const m of this.mons) if (m.hp > 0 && hyp(m.x - n.x, m.y - n.y) < 125 + MONS[m.ty].r) this.hurtMon(m, d, n.by)
    for (const p of this.alive) if (hyp(p.x - n.x, p.y - n.y) < 90) this.hurtPlayer(p, 14)
    for (const o of this.nodes) if (o.ty === BARREL && o.hp > 0 && hyp(o.x - n.x, o.y - n.y) < 130) { o.by = n.by; this.later(0.18, () => this.blow(o)) }
  }
  later(t, f) { this.timers.push([this.time + t, f]) }

  skill(p, k, a, d) {
    const S = arms(p.role, p.w).skills[k], s = p.s
    if (!S || !([1, s.e, s.r][k]) || p.chg || p.leap) return
    if (p.cds[k] > 0) { // Huyết Chú: trả máu để tung chiêu R khi chưa hồi, cách nhau ít nhất 3 giây
      const cost = this.maxHp(p) * s.blood; if (k !== 2 || !s.blood || p.hp <= cost + 1 || p.blood > this.time) return
      p.hp -= cost; this.ev.push(['blood', p.id])
    }
    if (k === 2) p.blood = this.time + 3
    const pw = this.power(p) * (1 + Math.min(0.8, s.hoard * (this.time - (p.last ?? this.time)))); p.last = this.time; const c = calc(p.role, k, s, pw), id = (p.role * 3 + p.w) * 3 + k, x = p.x, y = p.y, own = p.id
    d = Math.min(d, S.aim || 0); const tx = x + Math.cos(a) * d, ty = y + Math.sin(a) * d, op = c.op
    const near = r => this.mons.filter(m => m.hp > 0 && hyp(m.x - x, m.y - y) < r + MONS[m.ty].r)
    p.cds[k] = s.echo && this.r() < s.echo ? 0.5 : c.cd; p.hide = 0
    const cone = (r, w) => near(r).filter(m => { const l = hyp(m.x - x, m.y - y); return l < MONS[m.ty].r + 22 || angDiff(Math.atan2(m.y - y, m.x - x), a) < w + MONS[m.ty].r / l })
    const tie = (kind, m, n) => this.ev.push(['tie', kind, Math.round(m.x), Math.round(m.y), Math.round(n.x), Math.round(n.y)])
    if (op === 'taunt') { p.shield = c.t; for (const m of near(c.r)) { m.taunt = own; m.tt = p.shield; m.think = 0 } }
    if (op === 'slam') { const z = { stun: c.stun, knock: c.knock, own }; this.zone('slam', x, y, c.r, 0, { dmg: c.dmg, ...z }); if (c.again) this.zone('slam', x, y, c.r, 0.6, { dmg: c.again, ...z }) }
    if (op === 'line') for (let j = 0; j < (c.again ? 2 : 1); j++) for (let i = 0; i < c.n; i++) { const e = 60 + i * c.r * 1.05; this.zone('slam', x + Math.cos(a) * e, y + Math.sin(a) * e, c.r, 0.02 + i * 0.09 + j * 0.6, { dmg: j ? c.again : c.dmg, stun: c.stun, own }) }
    if (op === 'whirl') p.whirl = c.t
    if (op === 'starstorm') p.star = c.t
    if (op === 'frenzy') p.fren = c.t
    if (op === 'rage') for (const q of this.alive) if (hyp(q.x - x, q.y - y) < c.r) q.rage = c.t
    if (op === 'charge') { p.chg = { t: 0.32, a, hit: [], c }; p.shield = Math.max(p.shield, c.t) }
    if (op === 'dash') p.dash = c.t
    if (op === 'blink') { const q = { x: tx, y: ty }; moveBody(q, 0, 0, 0, this.nodes); this.ev.push(['gate', own, Math.round(x), Math.round(y), Math.round(q.x), Math.round(q.y), 1]); p.x = q.x; p.y = q.y; p.dash = 0.25; this.zone('cut', q.x, q.y, c.r, 0, { dmg: c.dmg, own }) }
    if (op === 'bounce') this.bounce(p, x, y, a, c)
    if (op === 'hook') { const L = cone(c.r, c.arc); for (const m of L) { tie(0, p, m); this.hurtMon(m, c.dmg, p); this.stun(m, c.stun); if (!MONS[m.ty].boss) { const l = hyp(m.x - x, m.y - y) || 1, e = Math.min(l, 46 + (L.indexOf(m) % 3) * 16); m.x = x + (m.x - x) / l * e; m.y = y + (m.y - y) / l * e } } if (c.again) this.zone('slam', x, y, 110, 0.6, { dmg: c.again, stun: c.stun, own }) }
    if (op === 'leap') this.jump(p, tx, ty, 0.5, () => { this.zone('slam', p.x, p.y, c.r, 0, { dmg: c.dmg, stun: c.stun, own }); this.zone('spear', p.x, p.y, c.r, c.long ? 2.6 : 1.3, { dmg: c.dmg * c.after, every: 0.32, stun: s.shock, own }) })
    if (op === 'rescue') this.jump(p, tx, ty, 0.45, () => { for (const m of this.mons) if (m.hp > 0 && hyp(m.x - p.x, m.y - p.y) < c.r) { this.shove(m, p.x, p.y, c.knock); this.stun(m, 0.6) } this.mend(p.x, p.y, c); this.ev.push(['boom', 'heal', Math.round(p.x), Math.round(p.y), Math.round(c.r)]) })
    if (op === 'homing') this.volley(p, a, c)
    if (op === 'vault') { this.volley(p, a, c); this.jump(p, x - Math.cos(a) * 150, y - Math.sin(a) * 150, 0.32) }
    if (op === 'snare') for (let i = 0; i < c.n; i++) { const e = a + 1.57 + i * 6.283 / Math.max(1, c.n - 1), q = i ? 74 : 0; this.zone('snare', tx + Math.cos(e) * q, ty + Math.sin(e) * q, c.r, c.t + i * 0.01, { dmg: c.dmg, chill: c.chill, stun: c.stun, trig: 1, own }) }
    if (op === 'mark') { const L = this.mons.filter(m => m.hp > 0 && hyp(m.x - tx, m.y - ty) < c.r + MONS[m.ty].r).sort((m, n) => n.hp - m.hp).slice(0, c.n); if (!L.length) { p.cds[k] = 0; return this.no(p, 'Chưa có quái ở chỗ ngắm') } for (const m of L) { tie(3, p, m); m.mark = c.t; m.markD = c.boom; m.chill = Math.max(m.chill || 0, c.chill); this.hurtMon(m, c.dmg, p) } }
    if (op === 'snipe') for (let i = 0; i < c.n; i++) this.later(0.5 + i * 0.45, () => { if (!p.on || p.down) return; for (const m of this.along(p.x, p.y, i ? p.aim : a, c.r, c.wide)) { this.hurtMon(m, c.dmg, p); if (c.stun) this.stun(m, c.stun) } this.ev.push(['rail', p.id, Math.round(p.x), Math.round(p.y), +(i ? p.aim : a).toFixed(2), Math.round(c.r), Math.round(c.wide)]) })
    if (op === 'trail') { p.trail = c.t; p.beat = 0 }
    if (op === 'oil') for (let i = 0; i < (c.n || 1); i++) { const e = c.n > 1 ? (i - 1) * c.r * 1.5 : 0; this.zone('oil', tx - Math.sin(a) * e, ty + Math.cos(a) * e, c.r, c.t, { dmg: 0, every: 0.3, chill: c.chill, fin: 'bomb', boom: c.dmg, burn: c.burn, own }) }
    if (op === 'ball' || op === 'twister') for (let i = 0; i < c.n; i++) { const e = a + (i - (c.n - 1) / 2) * 0.55; this.zone(op, x + Math.cos(e) * 40, y + Math.sin(e) * 40, c.r, c.t, { dmg: c.dmg, every: c.every, stun: c.stun, zap: c.chain, pull: c.pull, vx: Math.cos(e) * c.v, vy: Math.sin(e) * c.v, own }) }
    if (op === 'wave') this.shoot(x, y, a, c.v, c.r, c.dmg, 0, own, 18, { pierce: 999, wide: c.wide, knock: c.knock, heal: c.heal })
    if (op === 'orbit') p.orb = { t: c.t, c, hit: new Map() }
    if (op === 'drain') { const L = cone(c.r, c.arc).sort((m, n) => hyp(m.x - x, m.y - y) - hyp(n.x - x, n.y - y)).slice(0, c.n); for (const m of L) { tie(1, m, p); this.hurtMon(m, c.dmg, p) } if (L.length) this.mend(x, y, { r: 280, heal: c.heal * Math.min(1, 0.4 + L.length * 0.2), ward: c.ward, only: 1 }) }
    if (op === 'raise') { const mine = this.pets.filter(q => q.own === own && !q.k); for (const q of mine) q.t = 0; for (let i = 0; i < c.n; i++) { const e = i * 6.283 / c.n, q = { id: this.nid++, k: 0, own, x: tx + Math.cos(e) * 46, y: ty + Math.sin(e) * 46, f: a, t: c.t, cd: 0.6 + i * 0.1, dmg: c.dmg, stun: c.stun, at: 0 }; this.pets.push(q); this.ev.push(['rise', Math.round(q.x), Math.round(q.y)]) } }
    if (op === 'decoy') { const q = { id: this.nid++, k: 1, own, x, y, f: a, t: c.t, on: true, down: 0, hide: 0, dmg: c.dmg, r: c.r, w: c, at: 0 }; this.pets.push(q); for (const m of near(330)) { m.lure = q; m.think = 0 } p.dash = 0.5; this.jump(p, x + Math.cos(a) * c.far, y + Math.sin(a) * c.far, 0.24) }
    if (op === 'combo') for (let i = 0; i < c.n; i++) this.later(i * 0.19, () => { if (!p.on || p.down) return; for (let j = 0; j < 5; j++) moveBody(p, Math.cos(a), Math.sin(a), 230, this.nodes); const r = c.r * (0.75 + i * 0.16), w = 0.95 + i * 0.3; for (const m of this.mons) if (m.hp > 0) { const l = hyp(m.x - p.x, m.y - p.y) - MONS[m.ty].r; if (l < r && (l < 20 || angDiff(Math.atan2(m.y - p.y, m.x - p.x), a) < w)) this.hurtMon(m, c.dmg * (1 + i * 0.2), p) } this.ev.push(['cut', own, Math.round(p.x), Math.round(p.y), +a.toFixed(2), Math.round(r), i]) })
    if (op === 'reap') this.zone('reap', x, y, c.r, 0.45, { dmg: c.dmg, exec: c.exec, sip: c.heal, follow: 1, own })
    if (op === 'nova') this.zone('ice', x, y, c.r, 0, { dmg: c.dmg, stun: c.stun, chill: c.chill, own })
    if (op === 'meteor') { const L = this.mons.filter(m => m.hp > 0 && hyp(m.x - tx, m.y - ty) < c.area + MONS[m.ty].r).sort((m, n) => n.hp - m.hp); for (let i = 0; i < c.n; i++) { const m = L[i % Math.max(1, L.length)], e = this.r() * 6.28, q = m ? i < L.length ? 8 : 60 : Math.sqrt(this.r()) * c.area; this.zone('meteor', (m ? m.x : tx) + Math.cos(e) * q, (m ? m.y : ty) + Math.sin(e) * q, c.r, 0.7 + i * 0.24, { dmg: c.dmg, own }) } }
    if (op === 'gust') for (const m of cone(c.r, c.arc)) { m.chill = Math.max(m.chill || 0, c.chill); this.shove(m, x, y, c.knock); this.hurtMon(m, c.dmg, p) }
    if (op === 'storm') this.zone('storm', x, y, c.r, c.t, { dmg: c.dmg, every: c.every, strike: Math.round(c.n), follow: 1, own })
    if (op === 'roots') this.zone('roots', tx, ty, c.r, c.t, { dmg: c.dmg, every: c.every, stun: c.stun, own })
    if (op === 'hole') this.zone('hole', tx, ty, c.r, c.t, { dmg: c.dmg, every: c.every, pull: c.pull, fin: 'void', boom: c.boom, own })
    if (op === 'ray') { p.ray = { t: c.t, c, b: 0 } }
    if (op === 'hide') { p.hide = c.t; p.hp = Math.min(this.maxHp(p), p.hp + (c.heal || 0)); for (const m of this.mons) if (m.tg === p) m.think = 0 }
    if (op === 'shots') { this.volley(p, a, c) }
    if (op === 'rain') this.zone(c.look, tx, ty, c.r, c.t, { dmg: c.dmg, every: c.every, chill: c.chill, own })
    if (op === 'holy') this.zone(c.curse ? 'curse' : 'holy', tx, ty, c.r, c.t, { dmg: c.dmg, heal: c.heal, every: c.every, chill: c.chill, curse: c.curse, follow: c.follow, own })
    if (op === 'firewall') for (let i = 0; i < c.n; i++) { const e = (i - (c.n - 1) / 2) * c.r * 1.5; this.zone('burn', tx - Math.sin(a) * e, ty + Math.cos(a) * e, c.r, c.t, { fin: c.last ? 'bomb' : undefined, boom: c.last, dmg: c.dmg, every: c.every, chill: c.chill, own }) }
    if (op === 'bomb') for (let i = 0; i < (c.n || 1); i++) this.zone(c.look, tx + (i ? Math.cos(a + i * 3 - 4.5) * 85 : 0), ty + (i ? Math.sin(a + i * 3 - 4.5) * 85 : 0), c.r, 0.65 + i * 0.15, { dmg: c.dmg, burn: c.burn, stun: c.stun, chill: c.chill, own })
    if (op === 'repair' || op === 'overcharge') { for (const b of this.builds) if (hyp(b.x - x, b.y - y) < c.r) { b.hp = Math.min(b.max, b.hp + b.max * c.fix); if (op === 'overcharge') b.fast = c.t } this.buildsDirty = true }
    if (op === 'turret') for (let i = 0; i < c.n; i++) this.forge(p, tx + i * CELL * 1.5, ty, c)
    if (op === 'heal') this.mend(x, y, c)
    if (op === 'bolts') { const L = near(c.r).sort((m, n) => hyp(m.x - x, m.y - y) - hyp(n.x - x, n.y - y)); for (const m of L.slice(0, c.n)) this.strike(m, c, p) }
    if (k === 0 && s.ghost) p.dash = Math.max(p.dash, 1.2)
    if (k === 1 && s.sure) p.sure = this.time + s.sure
    if (k === 1 && s.lend) for (const q of this.alive) if (!q.down && hyp(q.x - x, q.y - y) < 320) { q.cds = q.cds.map((v, i) => q === p && i === 1 ? v : Math.max(0, v - s.lend)); if (q !== p) this.ev.push(['mend', q.id]) }
    this.ev.push(['skill', p.id, id, Math.round(x), Math.round(y), +a.toFixed(2)])
  }
  strike(m, c, p) { this.ev.push(['bolt', Math.round(m.x), Math.round(m.y)]); if (c.stun) this.stun(m, c.stun); this.hurtMon(m, c.dmg, p); if (c.splash) for (const q of this.mons) if (q !== m && q.hp > 0 && hyp(q.x - m.x, q.y - m.y) < 80) this.hurtMon(q, c.splash, p) }
  mend(x, y, c) { for (const q of this.alive) if (hyp(q.x - x, q.y - y) < c.r) { if (q.down) { if (c.only) continue; this.raise(q, 0.5) } q.hp = Math.min(this.maxHp(q), q.hp + c.heal); if (c.ward) q.shield = Math.max(q.shield, c.ward) } }
  jump(p, x, y, t, then) { const q = { x, y }; moveBody(q, 0, 0, 0, this.nodes); p.leap = { t, d: t, x0: p.x, y0: p.y, x1: q.x, y1: q.y, then }; this.ev.push(['hop', p.id, t]) }
  // Quái nằm trên một đường thẳng từ (x, y) theo hướng a
  along(x, y, a, len, w) { const ux = Math.cos(a), uy = Math.sin(a); return this.mons.filter(m => { if (m.hp <= 0) return false; const dx = m.x - x, dy = m.y - y, f = dx * ux + dy * uy, r = MONS[m.ty].r; return f > -r && f < len + r && Math.abs(dx * uy - dy * ux) < w + r }) }
  bounce(p, x, y, a, c, left = c.n, last = null) { // khiên nảy: mỗi lần tìm con gần nhất chưa vừa bị trúng
    let best = null, bd = last ? 210 : c.r; for (const m of this.mons) if (m.hp > 0 && m !== last) { const d = hyp(m.x - x, m.y - y) - MONS[m.ty].r; if (d < bd && (last || d < 20 || angDiff(Math.atan2(m.y - y, m.x - x), a) < 0.7)) { bd = d; best = m } }
    const t = best ? Math.max(0.07, bd / 900) : 0.25, X = best ? best.x : last ? p.x : x + Math.cos(a) * c.r, Y = best ? best.y : last ? p.y : y + Math.sin(a) * c.r; this.ev.push(['toss', Math.round(x), Math.round(y), Math.round(X), Math.round(Y), +t.toFixed(2)])
    if (best) this.later(t, () => { if (best.hp > 0) { this.hurtMon(best, c.dmg, p); this.stun(best, c.stun) } if (left > 1) this.bounce(p, best.x, best.y, a, c, left - 1, best) })
  }
  volley(p, a, c) { const op = c.op; for (let i = 0; i < c.n; i++) this.shoot(p.x, p.y, a + (c.ring ? i * 2 * Math.PI / c.n : (i - (c.n - 1) / 2) * c.gap), c.v, c.r, c.dmg, 0, p.id, c.look, { pierce: c.pierce || 0, chill: c.chill, knock: c.knock, blast: c.blast, boom: c.boom, burn: c.burn, wide: c.wide, home: op === 'homing' ? 1 : 0, ret: c.ret, slot: i }) }
  stun(m, t) { const b = MONS[m.ty].boss; if (b && (m.ston || 0) > this.time) return; if (b) m.ston = this.time + 7; m.stun = Math.max(m.stun || 0, b ? t * 0.3 : t) }
  shove(m, x, y, d) { if (MONS[m.ty].boss || MONS[m.ty].fixed || m.elite) return; if (m.ty === 4) d *= 0.4; const l = hyp(m.x - x, m.y - y) || 1; m.x += (m.x - x) / l * d; m.y += (m.y - y) / l * d }
  forge(p, x, y, c) {
    let best = null, bd = 1e9
    for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { const cx = (Math.floor(x / CELL) + i + 0.5) * CELL, cy = (Math.floor(y / CELL) + j + 0.5) * CELL, d = hyp(cx - x, cy - y); if (d < bd && canBuild(this, cx, cy)) { bd = d; best = [cx, cy] } }
    if (!best) return
    const hp = BUILDS[c.b].hp * bite(Math.max(1, this.wave)); this.builds.push({ id: this.nid++, k: c.b, x: best[0], y: best[1], hp, max: hp, cd: 0, lv: 1, ttl: c.t, last: c.last, dmg: c.dmg, balls: c.balls, chain: c.chain, own: p.id }); this.buildsDirty = true
  }
  // Vùng tác dụng. every: đánh nhiều nhịp. Không có every: nổ một lần khi hết giờ
  zone(kind, x, y, r, t, o) { this.zones.push({ kind, x, y, r, t, beat: 0, ...o }); const e = ['zone', kind, Math.round(x), Math.round(y), Math.round(r), +t.toFixed(2)]; if (o.follow) e.push(o.own); if (o.fx) e.push(0, o.fx, o.fy); if (o.vx !== undefined) e.push(0, 0, 0, Math.round(o.vx), Math.round(o.vy)); this.ev.push(e) }
  stepZones(dt) {
    const on = z => this.mons.filter(m => m.hp > 0 && hyp(m.x - z.x, m.y - z.y) < z.r + MONS[m.ty].r)
    const hit = z => {
      if (z.zap) { if (this.arc(z.x, z.y, z.r, z.zap, z.dmg, z.own, undefined, z.stun)) return; return }
      if (z.strike) { const L = on(z); for (let i = 0; i < z.strike && L.length; i++) this.strike(L.splice(Math.floor(this.r() * L.length), 1)[0], { dmg: z.dmg }, z.own); return }
      for (const m of on(z)) { if (z.stun) this.stun(m, z.stun); if (z.chill) m.chill = Math.max(m.chill || 0, z.chill); if (z.curse) m.curse = 1.2; if (z.knock) this.shove(m, z.x, z.y, z.knock); if (z.sip) { const p = this.players.get(z.own); if (p && !p.down) p.hp = Math.min(this.maxHp(p), p.hp + z.sip) } if (z.dmg) this.hurtMon(m, z.exec && !MONS[m.ty].boss && !MONS[m.ty].fixed && !m.elite && m.hp < m.max * z.exec ? m.hp * 3 : z.dmg, z.own) }
      if (z.kind === 'shell' || z.kind === 'bomb' || z.kind === 'meteor') for (const n of this.nodes) if (n.ty === BARREL && n.hp > 0 && hyp(n.x - z.x, n.y - z.y) < z.r) this.blow(n)
      if (z.heal) for (const q of this.alive) if (!q.down && hyp(q.x - z.x, q.y - z.y) < z.r) q.hp = Math.min(this.maxHp(q), q.hp + z.heal)
    }
    const all = this.zones; this.zones = []
    for (const z of all) {
      z.t -= dt; if (z.follow) { const p = this.players.get(z.own); if (p?.on && !p.down) { z.x = p.x; z.y = p.y } }
      if (z.vx !== undefined) { z.x += z.vx * dt; z.y += z.vy * dt }
      if (z.pull) for (const m of on(z)) if (!MONS[m.ty].boss) { const l = hyp(m.x - z.x, m.y - z.y), e = Math.min(l, z.pull * (m.ty === 4 || m.elite ? 0.5 : 1) * dt); if (l > 10) { m.x += (z.x - m.x) / l * e; m.y += (z.y - m.y) / l * e } if (z.vx !== undefined) { m.x += z.vx * dt * 0.8; m.y += z.vy * dt * 0.8 } }
      if (z.trig && (z.arm = (z.arm || 0) + dt) > 0.4 && this.mons.some(m => m.hp > 0 && hyp(m.x - z.x, m.y - z.y) < 20 + MONS[m.ty].r)) { z.trig = 0; z.t = 0; z.kind = 'ice' } else if (z.trig && z.t <= 0) continue
      if (z.lit) z.t = 0
      if (z.every) { if ((z.beat -= dt) <= 0) { z.beat = z.every; hit(z) } }
      if (z.t <= 0 && (!z.every || z.fin)) { if (z.fin) { z.kind = z.fin; z.dmg = z.boom; z.chill = 0 } hit(z); this.ev.push(['boom', z.kind, Math.round(z.x), Math.round(z.y), Math.round(z.r)]); if (z.burn) this.zone('burn', z.x, z.y, z.r * 0.85, 3, { dmg: z.burn, every: 0.5, own: z.own }) }
      if (z.t > 0) this.zones.push(z)
    }
  }
  stepPets(dt) { // lính xương tự tìm quái để chém, bóng giả đứng yên nhử quái
    for (const q of this.pets) {
      q.t -= dt; const p = this.players.get(q.own); if (!p?.on) q.t = 0
      if (q.k) { if (q.t <= 0) { q.on = false; this.zone('decoy', q.x, q.y, q.r, 0, { dmg: q.dmg, own: q.own }) } continue }
      if (q.t <= 0) { this.ev.push(['boom', 'dust', Math.round(q.x), Math.round(q.y), 30]); continue }
      let best = null, bd = 430; for (const m of this.mons) if (m.hp > 0) { const d = hyp(m.x - q.x, m.y - q.y) - MONS[m.ty].r; if (d < bd) { bd = d; best = m } }
      const tx = best ? best.x : p.x, ty = best ? best.y : p.y, d = hyp(tx - q.x, ty - q.y) || 1, gap = best ? bd : d - 70; q.f = Math.atan2(ty - q.y, tx - q.x); q.cd -= dt
      if (gap > 18) { let vx = (tx - q.x) / d, vy = (ty - q.y) / d; for (const o of this.pets) if (o !== q) { const ax = q.x - o.x, ay = q.y - o.y, l = hyp(ax, ay) || 1; if (l < 30) { vx += ax / l * 0.6; vy += ay / l * 0.6 } } q.x += vx * 175 * dt; q.y += vy * 175 * dt } else if (best && q.cd <= 0) { q.cd = 0.7; q.at = (q.at + 1) % 100; this.hurtMon(best, q.dmg, q.own); if (q.stun) this.stun(best, q.stun) }
    }
    this.pets = this.pets.filter(q => q.t > 0)
  }
  raise(q, part) { q.down = 0; q.rev = 0; q.hp = Math.round(this.maxHp(q) * part); this.ev.push(['raise', q.id]) }
  boost(p) { return (1 + 0.15 * this.up[0] + p.s.dmg + (this.bless > 0 ? 0.35 : 0)) * (p.rage > 0 ? 1.3 : 1) }
  dmg(p) { return arms(p.role, p.w).dmg * this.boost(p) }
  power(p) { const W = arms(p.role, p.w); return (W.pow || W.dmg) * this.boost(p) } // sức mạnh của chiêu

  shoot(x, y, a, v, range, dmg, team, own, kind, more) {
    const L = range / v * (more?.ret ? 2 : 1); this.shots.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: L, half: L / 2, dmg, team, own, pierce: 0, ...more })
    this.ev.push(['shot', Math.round(x), Math.round(y), +a.toFixed(2), v, +L.toFixed(2), kind, own, more?.pierce || 0, more?.main || 0, more?.home || 0, more?.ret || 0, more?.wide || 0])
  }

  spawn(ty, x, y, camp) {
    if (this.mons.length >= MAX_MON) return
    const D = MONS[ty], n = Math.max(1, this.wave)
    let hp = D.hp * (D.boss ? (this.factor * 1.4 - 0.75) * (1 + 0.045 * n) : grow(n) * this.tough) * this.hard.hp; if (camp) hp *= 1.8
    const m = { id: this.nid++, ty, x, y, hp, max: hp, cd: 0.5, think: 0, tg: null, camp: camp || null, st: 4, mi: 0, tt: 0 }
    this.mons.push(m); return m
  }

  hurtMon(m, d, own) {
    if (m.hp <= 0) return
    const p = typeof own === 'number' ? this.players.get(own) : own; let crit = 0
    if (p) {
      const s = p.s; m.mad = 5
      if (p.whirl > 0) { const v = arms(p.role, p.w).skills[2].v; if (v.leech && !p.down) p.hp = Math.min(this.maxHp(p), p.hp + Math.min(d, m.hp) * v.leech) }
      if (p.sure > this.time || s.crit && this.r() < s.crit) { d *= 2; crit = 1 }
      if (s.shatter && m.chill > 0) d *= 1 + s.shatter
      if (s.exec && m.hp < m.max * 0.3) d *= 2
      if (s.leech && !p.down) p.hp = Math.min(this.maxHp(p), p.hp + Math.min(d, m.hp) * s.leech)
    }
    if (m.curse > 0) d *= 1.2
    if (m.mark > 0) d *= 1.35
    if (MONS[m.ty].hard && d < m.max * 0.3) d *= 0.75 // giáp chặn bớt các đòn nhẹ
    if (m.ward) d *= 0.12 // Khiên Hồn còn cột thì trùm gần như bất tử
    if (m.broke > 0) d *= 1.3 // đang bị phá thế
    if (p && p.held === m.id) d *= 0.25 // người trong lồng tự phá rất chậm, cần đồng đội
    m.hp -= d
    this.ev.push(['hit', Math.round(m.x), Math.round(m.y), Math.round(d), crit, m.id, p?.id || 0])
    if (m.hp <= 0 && MONS[m.ty].fixed) return this.ev.push(['smash', Math.round(m.x), Math.round(m.y), m.ty, m.id])
    if (m.hp <= 0) {
      this.stats.kills++
      if (p?.s.rush) p.cds[2] = Math.max(0, p.cds[2] - 1)
      if (p?.s.shrap && !(p.shr > this.time)) { p.shr = this.time + 0.2; for (let i = 0; i < 6; i++) this.shoot(m.x, m.y, i * 1.047 + 0.3, 520, 200, this.power(p) * 0.7, 0, p.id, 6, { pierce: 1 }) }
      const D = MONS[m.ty]; let g = 0
      if (D.boss) { g = 1; this.gem += 5 + this.alive.length } else if (this.r() < (m.roam ? 0.06 : 0.1 / Math.sqrt(this.factor)) || m.camp) { g = 1; this.gem++ }
      const v = D.gold * (m.elite ? 6 : m.camp ? 3 : 1) * (D.boss ? 1 : 1 / this.factor); for (const q of this.players.values()) q.gold += v
      this.ev.push(['die', Math.round(m.x), Math.round(m.y), m.ty, g, m.id])
      this.gainXp(D.boss ? 20 * this.factor : D.xp * (m.camp ? 2 : m.elite ? 4 : m.roam ? 0.5 : 1))
      if (m.mark > 0) this.zone('bomb', m.x, m.y, 130, 0, { dmg: m.markD, own: p?.id })
      if (D.blow) this.burst(m)
      const wk = { 3: 0, 7: 1, 8: 2, 9: 3, 10: 5 }[m.ty]; if (wk !== undefined) for (const q of this.players.values()) { this.wing(q, wk); if (this.clean && !this.mons.some(o => o !== m && o.hp > 0 && MONS[o.ty].boss)) this.wing(q, 4) }
      if (m.ty === 10) this.finish(1)
    }
  }
  burst(m) { // Thây Nổ: chết là nổ, hại cả người lẫn tường
    const D = MONS[m.ty], d = this.bite(m); this.ev.push(['boom', 'gas', Math.round(m.x), Math.round(m.y), D.blow])
    for (const p of this.alive) if (hyp(p.x - m.x, p.y - m.y) < D.blow) this.hurtPlayer(p, d * 0.8)
    for (const b of this.builds) if (hyp(b.x - m.x, b.y - m.y) < D.blow) this.hurtBuild(b, d)
    if (hyp(C - m.x, C - m.y) < D.blow) this.hurtFire(d * 0.6)
  }
  hurtPlayer(p, d) {
    if (p.down || !p.on || p.chg || p.leap) return
    if (p.dash > 0 && p.s.ghost) return
    d *= (1 - p.s.arm) * (p.shield > 0 ? 0.5 : 1)
    if (d >= p.hp && p.s.undying && p.und <= 0) { p.und = 60; p.hp = 1; p.shield = 3; this.ev.push(['undying', p.id]); return }
    p.hp -= d; this.ev.push(['ouch', p.id])
    if (p.hp <= 0) { this.clean = false; p.hp = 0; p.down = RESPAWN; p.rev = 0; p.dash = p.shield = p.whirl = p.hide = p.rage = p.fren = p.star = p.trail = 0; p.ray = p.orb = p.leap = p.chg = null; this.ev.push(['down', p.id]) }
  }
  hurtFire(d) { this.fire -= d; this.ev.push(['fire']); if (this.fire <= 0) { this.fire = 0; this.finish(2) } }
  hurtBuild(b, d) { b.hp -= d; this.buildsDirty = true; if (b.hp <= 0) this.ev.push(['crash', b.x, b.y]) }
  finish(how) { if (!this.over) { if (this.ult) { this.endUlt(0); this.mons = this.mons.filter(m => m.hp > 0) } this.over = how; this.ev.push(['over', how]) } }

  step() {
    if (this.over) return
    const dt = STEP; this.time += dt; this.clock(dt); this.day(dt); if (this.timers.length) { const due = this.timers.filter(t => t[0] <= this.time); if (due.length) { this.timers = this.timers.filter(t => t[0] > this.time); for (const t of due) t[1]() } }
    this.sort(); this.past.push([this.time, new Map(this.mons.map(m => [m.id, [m.x, m.y]]))]); if (this.past.length > 18) this.past.shift()
    for (const p of this.players.values()) this.stepPlayer(p, dt)
    for (const m of this.mons) this.stepMon(m, dt)
    this.stepBuilds(dt); this.stepShots(dt); this.stepZones(dt); if (this.pets.length) this.stepPets(dt)
    this.stomps = this.stomps.filter(s => {
      if ((s.t -= dt) > 0) return true
      for (const p of this.alive) if (inside(s, p.x, p.y)) this.hurtPlayer(p, s.d)
      for (const b of this.builds) if (inside(s, b.x, b.y)) this.hurtBuild(b, s.d * (s.k ? 0.9 : 2.2))
      if (inside(s, C, C, 20)) this.hurtFire(s.d * (s.k ? 0.5 : 1))
      s.then?.()
      return false
    })
    if (this.ult) this.stepUlt(dt)
    this.mons = this.mons.filter(m => m.hp > 0)
    const n = this.builds.length; this.builds = this.builds.filter(b => b.hp > 0); if (n !== this.builds.length) this.buildsDirty = true
  }

  // Chia quái vào ô lưới để tìm hàng xóm nhanh, vì đợt cuối có hơn trăm con
  sort() { const g = this.grid = new Map(); for (const m of this.mons) { const k = (m.x / 52 | 0) * 1000 + (m.y / 52 | 0), l = g.get(k); l ? l.push(m) : g.set(k, [m]) } }

  clock(dt) {
    this.left -= dt; const wild = () => this.mons.some(m => !m.camp && !m.roam)
    if (this.phase === 0) { if (this.left <= 0) { this.phase = 1; this.quests = this.quests.filter(q => q.st); this.nextWave() } return }
    const n = this.wave, k = kindOf(n), boss = !k
    if (this.queue > 0 && (this.spawnT -= dt) <= 0 && this.mons.length < MAX_MON - 6) {
      this.spawnT = this.gap; const c = Math.min(this.queue, this.clump); this.queue -= c; const p = this.edge()
      for (let i = 0; i < c; i++) this.spawn(this.pickMon(n, k), p[0] + (this.r() - 0.5) * 90, p[1] + (this.r() - 0.5) * 90)
    }
    if (boss) { // đợt trùm chỉ kết thúc khi hạ trùm. Kéo dài quá thì trùm nổi điên
      this.left = Math.max(0, this.left); this.bossT += dt
      if (this.queue <= 0 && (this.soft -= dt) <= 0) { this.soft = 5.5; this.queue = Math.round(1 + this.factor * (1 + n * 0.03)) }
      if (this.bossT > 100 && !this.mad) { this.mad = 1; this.ev.push(['mad']) }
      if (this.mons.some(m => MONS[m.ty].boss)) return
      this.phase = 0; this.left = DAY; this.queue = 0; this.quests = []; this.roamT = 7; this.questT = 5
      for (const m of this.mons) if (!m.camp) { m.hp = 0; this.ev.push(['die', Math.round(m.x), Math.round(m.y), m.ty, 0, m.id]) }
      for (const p of this.alive) if (p.down) this.raise(p, 0.6)
      this.fire = Math.min(FIRE_MAX, this.fire + 150); this.regrow(); this.reward(2); this.ev.push(['day', n]); return
    }
    if (this.queue <= 0 && this.left > 4 && !wild()) this.left = 4 // dọn sạch sớm thì đợt sau tới sớm
    if (this.left <= 0) { this.reward(1); this.nextWave() }
  }
  reward(k) { const n = this.wave; this.gainXp((2 + n * 0.25) * this.factor * k); this.wood += 4 + Math.round(this.alive.length * 2 * k); this.stone += 3 + Math.round(this.alive.length * 1.5 * k); for (const p of this.players.values()) p.gold += (5 + n * 0.5) * k; this.treeDirty = true }
  nextWave() {
    const n = ++this.wave, k = kindOf(n), f = this.crowd; this.left = WAVE; this.spawnT = 0.6; this.bossT = this.mad = 0; this.soft = 9
    this.queue = Math.round((10 + n * 1.6) * f * this.hard.num * [0.6, 1, 1.1, 1.7, 0.85][k]); if (n < 4) this.queue = Math.round(this.queue * (0.6 + n * 0.1))
    const D = k === 3 ? 6 : Math.min(4, 1 + (n > 2) + (n > 11) + (n > 21)), a = this.r() * 6.283; this.dirs = Array.from({ length: D }, (_, i) => k === 3 ? a + i * 1.047 : this.r() * 6.283)
    this.clump = Math.max(1, Math.round(this.queue / 11)); this.gap = WAVE * 0.6 / Math.ceil(this.queue / this.clump)
    this.ev.push(['wave', n, k])
    this.clean = !k // đợt trùm: còn đúng là chưa ai gục
    if (!k) { const L = BOSS[n]; L.forEach((ty, i) => { const p = this.edge(); const m = this.spawn(ty, p[0], p[1]) || (this.mons.splice(this.mons.findIndex(m => !MONS[m.ty].boss), 1), this.spawn(ty, p[0], p[1])); m.st = 3 + i * 1.6 }); this.ev.push(['boss', ...L]) }
  }
  pickMon(n, k) {
    const q = this.r()
    if (k === 2) return q < 0.72 ? 1 : n > 6 && q < 0.86 ? 5 : 0
    if (k === 3) return q < 0.7 ? 0 : q < 0.85 ? 1 : n > 7 ? 5 : 0
    if (k === 4) return q < 0.16 + n * 0.003 ? 4 : q < 0.36 ? 2 : n > 7 && q < 0.68 ? 6 : q < 0.8 ? 1 : 0
    return n > 8 && q > 0.93 ? 4 : n > 3 && q < 0.13 ? 2 : n > 7 && q < 0.24 ? 5 : n > 11 && q < 0.4 ? 6 : n > 1 && q < 0.6 ? 1 : 0
  }
  // ---------- Ban ngày: quái đi săn và sự kiện ----------
  day(dt) {
    if (this.bless > 0) this.bless -= dt
    const n = this.wave, rest = this.phase === 0
    if (rest && this.left > 7) {
      const busy = this.quests.some(q => q.st) || this.mons.some(m => m.roam && this.alive.some(p => hyp(p.x - m.x, p.y - m.y) < 700))
      this.calm = busy ? 0 : (this.calm || 0) + dt; if (this.calm > 6) this.roamT = Math.min(this.roamT, 0) // yên quá 6 giây thì thả tốp mới
      if ((this.roamT -= dt) <= 0) { // tốp nhỏ lần theo người chơi, luân phiên từng người
        this.roamT = (12 - Math.min(5, n / 6)) * (0.8 + this.r() * 0.5)
        const who = this.alive.filter(p => !p.down), roam = this.mons.filter(m => m.roam).length
        if (who.length && roam < 4 + this.factor * 4) { const n = 1 + Math.round(this.r() * 1.5 + this.factor * 0.7); this.pack(who[Math.floor(this.r() * who.length)], n, () => { const q = this.r(); return n > 9 && q > 0.93 ? 4 : n > 4 && q < 0.18 ? 2 : q < 0.45 && n ? 1 : 0 }) }
      }
    }
    if (!this.quests.length && (rest ? this.left > 20 : kindOf(n) && n < WAVES) && (this.questT -= dt) <= 0) { this.newQuest(); if (!rest) this.questT += 26 } // trong đợt cũng có sự kiện, ai dư sức thì ra lấy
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
    let k; do k = Math.floor(this.r() * (this.wave ? 4 : 3)); while (k === this.lastQ); this.lastQ = k
    const who = this.alive.filter(p => !p.down), p = who[Math.floor(this.r() * who.length)]; if (!p) return
    this.questT = 12 + this.r() * 8; let x = 0, y = 0
    for (let i = 0; i < 40; i++) { const a = this.r() * 6.283, d = 330 + this.r() * 200; x = Math.round(p.x + Math.cos(a) * d); y = Math.round(p.y + Math.sin(a) * d); if (x > 120 && y > 120 && x < SIZE - 120 && y < SIZE - 120 && hyp(x - C, y - C) > 260 && this.nodes.every(n => n.hp <= 0 && n.ty !== POND || hyp(n.x - x, n.y - y) > n.r + 34)) break; if (i === 39) return }
    const q = { id: this.nid++, k, x, y, st: 0, prog: 0, wait: QUESTS[k].wait, mobs: [], t: 0 }
    if (k === 2) { const n = Math.max(1, this.wave), m = this.spawn(n > 5 ? 4 : this.r() < 0.5 ? 0 : 1, x, y); if (!m) return; m.elite = m.roam = 1; m.hp = m.max = m.hp * (n > 5 ? 2.2 : 6) * (0.6 + 0.4 * this.factor); q.mobs = [m, this.spawn(0, x + 40, y), this.spawn(n > 1 ? 1 : 0, x - 40, y)].filter(Boolean); for (const o of q.mobs) o.roam = 1; q.st = 1 }
    if (k === 3) { q.mobs = this.pack(p, Math.round(2 + this.factor * 1.6 + this.wave * 0.1), () => 1, 700); if (!q.mobs.length) return; q.x = Math.round(q.mobs[0].x); q.y = Math.round(q.mobs[0].y); q.st = 1 }
    this.quests.push(q); this.ev.push(['quest', k, 0, q.x, q.y])
  }
  ringMobs(q, n, ty) { for (let i = 0, a = this.r() * 6.283; i < n; i++) { const x = q.x + Math.cos(a + i * 6.283 / n) * 190, y = q.y + Math.sin(a + i * 6.283 / n) * 190, m = this.spawn(ty(i), x, y); if (m) { m.roam = 1; q.mobs.push(m); this.ev.push(['rise', Math.round(x), Math.round(y)]) } } }
  stepQuest(q, dt) {
    const near = q.k < 2 ? this.alive.filter(p => !p.down && hyp(p.x - q.x, p.y - q.y) < QUESTS[q.k].r) : [], n = 1 + this.wave / 5, dead = q.mobs.every(m => m.hp <= 0)
    const end = ok => { this.ev.push(['quest', q.k, ok ? 1 : 2, q.x, q.y]); if (ok) { this.gainXp((3 + n) * this.factor); for (const p of this.alive) { if (!p.down) p.hp = Math.min(this.maxHp(p), p.hp + 25); p.gold += 8 + this.wave * 0.6 } } return false }
    if (q.st === 0 && !near.length) { q.wait -= dt; return q.wait > 0 || end(0) }
    if (q.k === 0) {
      if (q.st === 0) { q.st = 1; this.ringMobs(q, Math.round(2 + this.factor), () => 0); this.ev.push(['quest', 0, 3, q.x, q.y]) }
      else if (dead) { if (q.st === 1) { q.st = 2; this.ringMobs(q, Math.round(2 + this.factor * 1.3), i => n > 2.4 && !i ? 4 : i % 2) } else { this.gem += 2 + this.alive.length; this.wood += 6; return end(1) } }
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
    const a = this.dirs[Math.floor(this.r() * this.dirs.length)] + (this.r() - 0.5) * 0.7, d = 720 + this.r() * 110
    return [C + Math.cos(a) * d, C + Math.sin(a) * d]
  }
  regrow() {
    for (const [ty, k] of [[TREE, 34], [ROCK, 16], [CHEST, 4], [BARREL, 9]]) {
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
    if (p.held) { p.x = p.hx; p.y = p.hy; p.chg = p.leap = null }
    for (const k of ['cd', 'shield', 'dash', 'whirl', 'hide', 'und', 'rage', 'fren', 'star', 'swap', 'tp', 'trail']) if (p[k] > 0) p[k] -= dt
    for (let k = 0; k < 3; k++) if (p.cds[k] > 0) p.cds[k] -= dt
    const W = arms(p.role, p.w)
    if (p.chg) { // lao tới húc văng quái
      const g = p.chg; for (let i = 0; i < 2; i++) moveBody(p, Math.cos(g.a), Math.sin(g.a), 420, this.nodes)
      for (const m of this.mons) if (m.hp > 0 && !g.hit.includes(m.id) && hyp(m.x - p.x, m.y - p.y) < g.c.r + MONS[m.ty].r) { g.hit.push(m.id); this.hurtMon(m, g.c.dmg, p); this.shove(m, p.x, p.y, 60); this.stun(m, 0.6) }
      if ((g.t -= dt) <= 0) p.chg = null
    }
    if (p.leap) { const g = p.leap; g.t -= dt; const u = Math.min(1, 1 - g.t / g.d); p.x = g.x0 + (g.x1 - g.x0) * u; p.y = g.y0 + (g.y1 - g.y0) * u; if (g.t <= 0) { p.leap = null; g.then?.() } }
    if (p.s.regen && !p.down) p.hp = Math.min(this.maxHp(p), p.hp + p.s.regen * dt)
    if (p.trail > 0 && (p.beat -= dt) <= 0) { p.beat = 0.16; const c = calc(p.role, 0, p.s, this.power(p)); this.zone('burn', p.x, p.y, c.r, 3, { dmg: c.dmg, every: 0.5, own: p.id }) }
    if (p.ray) { const g = p.ray; if ((g.b -= dt) <= 0) { g.b = g.c.every; for (const m of this.along(p.x, p.y, p.aim, g.c.r, g.c.wide)) this.hurtMon(m, g.c.dmg, p) } if ((g.t -= dt) <= 0) p.ray = null }
    if (p.orb) { const g = p.orb, c = g.c; for (let i = 0; i < c.n; i++) { const b = this.time * ORBIT + i * 6.283 / c.n, x = p.x + Math.cos(b) * c.r, y = p.y + Math.sin(b) * c.r; for (const m of this.mons) if (m.hp > 0 && !(g.hit.get(m.id) > this.time) && hyp(m.x - x, m.y - y) < 34 + MONS[m.ty].r) { g.hit.set(m.id, this.time + 0.35); this.shove(m, p.x, p.y, 16); if (c.stun) this.stun(m, c.stun); this.hurtMon(m, c.dmg, p) } } if ((g.t -= dt) <= 0) p.orb = null }
    if ((p.whirl > 0 || p.star > 0 || p.dash > 0 && p.s.ghost) && (p.beat -= dt) <= 0) {
      p.beat = 0.3; const w = p.whirl > 0, c = (w || p.star > 0) && calc(p.role, 2, p.s, this.power(p)); if (c) p.beat = c.every
      if (p.star > 0) this.volley(p, this.r() * 6, { ...c, ring: 1, v: 480, look: 4 })
      else {
        const r = w ? c.r : 48, dm = w ? c.dmg : this.dmg(p) * 1.2
        if (w && c.pull) for (const m of this.mons) { const d = hyp(m.x - p.x, m.y - p.y); if (!MONS[m.ty].boss && d < c.r + 95 && d > 46) { m.x += (p.x - m.x) / d * 16; m.y += (p.y - m.y) / d * 16 } }
        for (const m of this.mons) if (m.hp > 0 && hyp(m.x - p.x, m.y - p.y) < r + MONS[m.ty].r) this.hurtMon(m, dm, p)
      }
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
    if (p.want > 0 && !p.ray) { if (p.cd <= 0) { p.want = 0; this.attack(p) } else p.want -= dt } // nhớ cú bấm một thoáng để không bị nuốt
  }

  // Bù trễ mạng: xét trúng theo vị trí quái ở thời điểm người chơi nhìn thấy, tối đa 0,45 giây trước
  back(p) { return Math.max(0, Math.min(0.45, this.time - (p.seen ?? this.time))) }
  at(m, ago) { return ago > 0.02 && this.past[Math.max(0, this.past.length - 1 - Math.round(ago / STEP))]?.[1].get(m.id) || [m.x, m.y] }
  attack(p) {
    const W = arms(p.role, p.w), s = p.s, ago = this.back(p), fr = p.fren > 0; p.cd = W.cd / (1 + s.aspd) / (fr ? 2 : 1)
    let dm = this.dmg(p); if (p.hide > 0) { dm *= 2 + s.r; p.hide = 0 }
    this.ev.push(['swing', p.id])
    if (W.shot) for (const o of s.multi ? [-0.13, 0, 0.13] : [0]) this.shoot(p.x, p.y, p.aim + o + (W.spread ? (this.r() - 0.5) * 2 * W.spread : 0), W.shot, W.range * (1 + s.rng), dm * (o ? 0.6 : 1), 0, p.id, W.look || 0, { pierce: s.pierce + (W.pierce || 0) + (fr && s.r >= 3 ? 1 : 0), ago, main: 1, blast: W.blast, boom: dm * (W.bm || 0), wide: W.wide, home: W.home, fire: W.look === 9 })
    else if (W.chain) this.arc(p.x, p.y, W.range, W.chain, dm, p, p.aim)
    else { let n = 0; for (const m of this.mons) {
      const [qx, qy] = this.at(m, ago), d = hyp(qx - p.x, qy - p.y) - MONS[m.ty].r
      if (d < W.reach && (d < 14 || angDiff(Math.atan2(qy - p.y, qx - p.x), p.aim) < W.arc)) {
        n++; this.hurtMon(m, dm, p); if (s.poison) { m.pois = 4; m.poisD = s.poison * (1 + this.wave * 0.03); m.poisBy = p.id }
        this.shove(m, p.x, p.y, W.dmg > 20 ? 18 : 12)
      }
    } if (n && W.mend) for (const q of this.alive) if (!q.down && hyp(q.x - p.x, q.y - p.y) < 170) q.hp = Math.min(this.maxHp(q), q.hp + W.mend * Math.min(n, 4)) }
    const n = nodeInReach(this.nodes, p.x, p.y, p.aim); if (!n) return
    if (n.ty === BARREL) { n.by = p.id; return this.blow(n) }
    if (W.cd < 0.3 && (p.dig = (p.dig || 0) + W.cd) < 0.45) return; p.dig = 0 // vũ khí bắn nhanh không được gom đồ nhanh hơn
    n.hp--; const x = (p.role === 4 ? 3 : 2) + s.gath
    if (n.ty === TREE) this.wood += x
    if (n.ty === ROCK) this.stone += x
    if (n.ty === CHEST) this.gem += p.role === 4 ? 4 : 3
    this.ev.push(['node', n.id, n.hp, n.ty === CHEST ? (p.role === 4 ? 4 : 3) : x])
  }
  arc(x, y, r, n, dm, own, aim, stun) { // sét lan từ con này sang con kia
    const path = [Math.round(x), Math.round(y)], hit = []; let cx = x, cy = y, reach = r
    while (hit.length < n) { let best = null, bd = reach; for (const m of this.mons) { if (m.hp <= 0 || hit.includes(m)) continue; const d = hyp(m.x - cx, m.y - cy) - MONS[m.ty].r; if (d < bd && (hit.length || aim === undefined || d < 30 || angDiff(Math.atan2(m.y - cy, m.x - cx), aim) < 0.8)) { bd = d; best = m } } if (!best) break; hit.push(best); cx = best.x; cy = best.y; path.push(Math.round(cx), Math.round(cy)); reach = 135 }
    if (hit.length) this.ev.push(['arc', ...path]); for (const m of hit) { if (stun) this.stun(m, stun); this.hurtMon(m, dm, own) } return hit.length
  }

  stepMon(m, dt) {
    if (m.hp <= 0) return
    const D = MONS[m.ty]
    if (m.pois > 0) { m.pois -= dt; m.poisT = (m.poisT || 0) - dt; if (m.poisT <= 0) { m.poisT = 1; this.hurtMon(m, m.poisD, m.poisBy); if (m.hp <= 0) return } }
    if (m.curse > 0) m.curse -= dt
    if (m.mark > 0) m.mark -= dt
    if (m.broke > 0) m.broke -= dt
    if (D.fixed) { m.x = m.hx; m.y = m.hy; return }
    if (m.stun > 0) { m.stun -= dt; return }
    if (m.run) return this.rush(m, dt)
    if (m.chan) return // trùm đứng yên vận tuyệt kỹ
    const slow = m.chill > 0 ? (m.chill -= dt, D.boss ? 0.8 : 0.45) : 1
    if (m.wind > 0) { // đang vung tay: đứng lại, hết đà mới tính trúng nên né được
      if ((m.wind -= dt * slow) > 0) return
      const t = m.wt, dm = this.bite(m)
      if (D.blow) { m.hp = 0; this.ev.push(['die', Math.round(m.x), Math.round(m.y), m.ty, 0, m.id]); return this.burst(m) }
      if (D.range) { if (t) this.shoot(m.x, m.y, Math.atan2(t.y - m.y, t.x - m.x), 260, D.range + 80, dm, 1, 0, 2) }
      else if (t === FIRE) this.hurtFire(D.boss ? dm * 0.5 : dm)
      else if (t?.k !== undefined) { if (t.hp > 0) this.hurtBuild(t, dm * 1.6) }
      else if (t && t.on && !t.down && t.role !== undefined && hyp(t.x - m.x, t.y - m.y) < D.r + 13 + 24) { this.hurtPlayer(t, dm); if (t.s.thorn) this.hurtMon(m, t.s.thorn, t) }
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
    if (D.boss) this.boss(m, dt)
    const reach = D.range || 8
    if (gap > reach) {
      let vx = fx / d, vy = fy / d
      // bầy quái tự tách nhau ra
      const gx = m.x / 52 | 0, gy = m.y / 52 | 0; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const l = this.grid.get((gx + i) * 1000 + gy + j); if (l) for (const o of l) if (o !== m) { const ax = m.x - o.x, ay = m.y - o.y; const w = Math.min(50, (D.r + MONS[o.ty].r) * 0.85); if (Math.abs(ax) < w && Math.abs(ay) < w) { const l = hyp(ax, ay) || 1; if (l < w) { vx += ax / l * 0.5; vy += ay / l * 0.5 } } } }
      const sp = D.spd * slow * (D.boss ? 1 + 0.35 * (this.mad || 0) : 1 + Math.min(0.25, this.wave * 0.006)); m.x += vx * sp * dt; m.y += vy * sp * dt
      for (const n of this.nodes) if (n.ty === POND) {
        const ax = m.x - n.x, ay = m.y - n.y, l = hyp(ax, ay), r = n.r + D.r
        if (l < r) { m.x = n.x + ax / l * r - ay / l * D.spd * dt; m.y = n.y + ay / l * r + ax / l * D.spd * dt }
      }
      for (const b of this.builds) {
        if (b.k === 2) continue
        const ax = m.x - b.x, ay = m.y - b.y, r = 18 + D.r
        if (Math.abs(ax) >= r || Math.abs(ay) >= r) continue
        const l = hyp(ax, ay) || 1
        if (l < r) { m.x = b.x + ax / l * r; m.y = b.y + ay / l * r; if (m.cd <= 0) { m.cd = 1; this.ev.push(['atk', m.id]); if (D.blow) { m.wind = 0.3; m.wt = b } else this.hurtBuild(b, this.bite(m) * 1.5) } }
      }
    } else if (m.cd <= 0 && !t.home) {
      m.cd = D.range ? 1.8 : m.ty === 4 || D.boss ? 1.4 : 1; this.ev.push(['atk', m.id])
      m.wind = D.boss || D.blow ? 0.42 : m.ty === 4 ? 0.38 : m.ty === 1 ? 0.2 : 0.28; m.wt = t; m.cd -= m.wind
    }
  }
  pick(m) {
    if (m.lure) { if (m.lure.t > 0) return m.lure; m.lure = null }
    if (m.tt > 0) { const p = this.players.get(m.taunt); if (p && p.on && !p.down && !(p.hide > 0)) return p }
    if (m.camp) {
      let best = null, bd = m.mad > 0 ? 420 : 190
      for (const p of this.alive) if (!p.down && !(p.hide > 0) && hyp(p.x - m.camp[0], p.y - m.camp[1]) < 460) { const d = hyp(p.x - m.x, p.y - m.y); if (d < bd) { bd = d; best = p } }
      return best
    }
    if (m.roam) { let best = null, bd = 1300; for (const p of this.alive) if (!p.down && !(p.hide > 0)) { const d = hyp(p.x - m.x, p.y - m.y); if (d < bd) { bd = d; best = p } } return best }
    let best = FIRE, bd = m.ty === 1 ? 460 : MONS[m.ty].boss ? 210 : 170
    for (const p of this.alive) if (!p.down && !(p.hide > 0)) { const d = hyp(p.x - m.x, p.y - m.y); if (d < bd) { bd = d; best = p } }
    if (m.ty === 2 && best === FIRE) { bd = 380; for (const b of this.builds) if (b.k !== 2) { const d = hyp(b.x - m.x, b.y - m.y); if (d < bd) { bd = d; best = b } } }
    if (best.k !== undefined && best.hp <= 0) return FIRE
    return best
  }
  bite(m) { return MONS[m.ty].dmg * this.hard.dmg * bite(Math.max(1, this.wave)) * (m.elite ? 1.5 : 1) * (this.mad && MONS[m.ty].boss ? 1.5 : 1) }
  circle(x, y, r, t, d, then) { this.stomps.push({ x, y, r, t, d, then }); this.ev.push(['stomp', Math.round(x), Math.round(y), r, t]) }
  // Mỗi trùm lần lượt tung các đòn trong danh sách. Dưới nửa máu thì ra đòn nhanh hơn
  haz(k, x, y, a, w, r, r0, t, d) { this.stomps.push({ k, x, y, a, w, r, r0, t, d }); this.ev.push(['haz', k, Math.round(x), Math.round(y), +a.toFixed(2), w, r, r0, t]) }
  // ---------- Tuyệt kỹ phối hợp ----------
  team(m) { // mở một tuyệt kỹ. Trả về false nếu lúc này không hợp
    const up = this.alive.filter(p => !p.down); if (this.ult || !up.some(p => hyp(p.x - m.x, p.y - m.y) < 640)) return false
    const L = up.length > 1 ? MONS[m.ty].team : ['seal', 'pillar'], k = L[(m.tk = (m.tk ?? -1) + 1) % L.length], T = TEAM[k], u = { k, m, t: T.t, max: T.t, n: up.length, prog: 0, beat: 1 }
    const spots = (n, R) => { const a0 = this.r() * 6.283, out = []; for (let i = 0; i < n; i++) { let best = null; for (let j = 0; j < 14 && !best; j++) { const a = a0 + i * 6.283 / n + (j % 2 ? -1 : 1) * j * 0.06, q = R + (j % 5) * 22, x = Math.max(70, Math.min(SIZE - 70, m.x + Math.cos(a) * q)), y = Math.max(70, Math.min(SIZE - 70, m.y + Math.sin(a) * q)); if (hyp(x - C, y - C) > 85 && !this.builds.some(b => b.k !== 2 && hyp(b.x - x, b.y - y) < 50) && !this.nodes.some(o => o.hp > 0 && hyp(o.x - x, o.y - y) < o.r + 34) && !out.some(o => hyp(o[0] - x, o[1] - y) < 135)) best = [Math.round(x), Math.round(y)] } out.push(best || [Math.round(Math.max(70, Math.min(SIZE - 70, m.x + Math.cos(a0 + i * 6.283 / n) * R))), Math.round(Math.max(70, Math.min(SIZE - 70, m.y + Math.sin(a0 + i * 6.283 / n) * R)))]) } return out }
    const put = (ty, x, y) => { let o = this.spawn(ty, x, y); if (!o) { this.mons.splice(this.mons.findIndex(q => !MONS[q.ty].boss && !MONS[q.ty].fixed), 1); o = this.spawn(ty, x, y) } o.hx = x; o.hy = y; return o }
    if (k === 'share' || k === 'cage') { u.p = up[this.r() * up.length | 0]; if (k === 'cage') { u.L = [put(CAGE, u.p.x, u.p.y)]; u.p.held = u.L[0].id; u.p.hx = u.p.x; u.p.hy = u.p.y; u.p.dash = 0 } }
    if (k === 'seal') { u.S = spots(Math.min(4, up.length), 190); m.chan = 1 }
    if (k === 'pillar') { u.L = spots(Math.max(2, Math.min(4, up.length)), 250).map(q => put(PILLAR, q[0], q[1])); m.ward = m.chan = 1 }
    this.ult = u; this.ev.push(['ult', k, m.id, Math.round(m.x), Math.round(m.y)]); return true
  }
  endUlt(ok, rest = 0) { // rest: số giây trùm bị phá thế, choáng và chịu thêm 30% sát thương
    const u = this.ult, m = u.m; this.ult = null; m.chan = m.ward = 0; if (u.p) u.p.held = 0; for (const o of u.L || []) o.hp = 0
    if (m.hp > 0 && rest) { m.stun = m.broke = rest; m.run = null }
    this.ev.push(['ultend', u.k, ok ? 1 : 0, Math.round(m.x), Math.round(m.y), rest])
  }
  stepUlt(dt) {
    const u = this.ult, m = u.m, T = TEAM[u.k], up = this.alive.filter(p => !p.down), hit = (p, f) => this.hurtPlayer(p, f * this.maxHp(p) * this.hard.dmg)
    if (m.hp <= 0 || !up.length || u.p && (u.p.down || !u.p.on)) return this.endUlt(0)
    const over = (u.t -= dt) <= 0
    if (u.k === 'share' && over) { const L = up.filter(p => hyp(p.x - u.p.x, p.y - u.p.y) < T.r), ok = L.length >= Math.min(u.n, up.length); for (const p of L) hit(p, (0.1 + 0.26 * u.n) / L.length); this.ev.push(['nova', Math.round(u.p.x), Math.round(u.p.y), T.r]); return this.endUlt(ok, ok ? 3 : 0) }
    if (u.k === 'spread' && over) { let ok = 1; const P = up.map(p => [p, p.x, p.y]); for (const [p, x, y] of P) { this.ev.push(['nova', Math.round(x), Math.round(y), T.r, 1]); for (const [q, X, Y] of P) if (q === p) hit(q, 0.08); else if (hyp(X - x, Y - y) < T.r) { ok = 0; hit(q, 0.32) } } return this.endUlt(ok) }
    if (u.k === 'seal') {
      u.on = u.S.map(q => up.some(p => hyp(p.x - q[0], p.y - q[1]) < T.r)); u.prog = u.on.filter(Boolean).length >= Math.min(u.S.length, up.length) ? u.prog + dt : Math.max(0, u.prog - dt * 0.6)
      if (u.prog >= T.hold) return this.endUlt(1, 5)
      if (over) { for (const p of up) hit(p, 0.45); this.hurtFire(60); this.ev.push(['nova', Math.round(m.x), Math.round(m.y), 420]); return this.endUlt(0) }
    }
    if (u.k === 'pillar') {
      if (!u.L.some(o => o.hp > 0)) return this.endUlt(1, 5)
      if (over) { m.hp = Math.min(m.max, m.hp + m.max * 0.08); for (const p of up) hit(p, 0.35); this.ev.push(['nova', Math.round(m.x), Math.round(m.y), 420]); return this.endUlt(0) }
    }
    if (u.k === 'cage') {
      if (u.L[0].hp <= 0) return this.endUlt(1)
      if ((u.beat -= dt) <= 0) { u.beat = 1; hit(u.p, 0.05) }
      if (this.ult && over) { hit(u.p, 0.4); this.endUlt(0) }
    }
  }
  boss(m, dt) {
    if ((m.st -= dt) > 0) return
    let due = 0; const F = m.hp / m.max; while (due < 4 && F < [0.8, 0.55, 0.3, 0.12][due]) due++ // mỗi mốc máu tung một tuyệt kỹ
    if (due > (m.did || 0) && this.team(m)) { m.did = due; m.st = 3.5; return }
    const D = MONS[m.ty], d = this.bite(m) * 1.05, low = m.hp < m.max / 2, who = this.alive.filter(p => !p.down).sort((a, b) => hyp(a.x - m.x, a.y - m.y) - hyp(b.x - m.x, b.y - m.y)), p = who[0], near = p && hyp(p.x - m.x, p.y - m.y) < 480 ? p : null, X = near ? near.x : m.x + (C - m.x) * 0.3, Y = near ? near.y : m.y + (C - m.y) * 0.3
    let op = D.boss[m.mi++ % D.boss.length]; m.st = (low ? 3.1 : 4.6) * (this.mad ? 0.7 : 1); this.ev.push(['atk', m.id])
    if (op === 'stomp') { this.circle(X, Y, 118, 1.25, d); if (low) for (let i = 0; i < 4; i++) this.circle(X + Math.cos(i * 1.57 + 0.8) * 185, Y + Math.sin(i * 1.57 + 0.8) * 185, 80, 1.6, d * 0.8) }
    if (op === 'ring') for (let j = 0; j < (low ? 2 : 1); j++) this.later(j * 0.55, () => { if (m.hp > 0) for (let i = 0, n = 14; i < n; i++) this.shoot(m.x, m.y, (i + j / 2) * 6.283 / n, 210, 520, d * 0.6, 1, 0, 2) })
    if (op === 'aim') for (let j = 0; j < (low ? 5 : 3); j++) this.later(0.25 + j * 0.28, () => { if (m.hp > 0) { const q = who.find(q => !q.down) || { x: C, y: C }, a = Math.atan2(q.y - m.y, q.x - m.x); for (const o of [-0.18, 0, 0.18]) this.shoot(m.x, m.y, a + o, 330, 560, d * 0.6, 1, 0, 2) } })
    if (op === 'meteor') { for (const q of who) this.circle(q.x, q.y, 92, 1.5, d); for (let i = 0; i < 3 + this.factor * (low ? 3 : 1.5); i++) this.circle(X + (this.r() - 0.5) * 620, Y + (this.r() - 0.5) * 620, 92, 1.4 + this.r() * 0.9, d) }
    if (op === 'summon') for (let i = 0; i < 2 + Math.round(this.factor * (low ? 2 : 1.3)); i++) { const x = m.x + Math.cos(i * 2) * 75, y = m.y + Math.sin(i * 2) * 75; if (this.spawn(m.ty === 8 ? 1 : m.ty === 9 ? (i % 3 ? 0 : 2) : i % 2, x, y)) this.ev.push(['rise', Math.round(x), Math.round(y)]) }
    if (op === 'charge') { const a = Math.atan2(Y - m.y, X - m.x), l = Math.min(520, hyp(X - m.x, Y - m.y) + 130); m.run = { w: 0.85, t: l / 620, a, hit: [], d }; this.ev.push(['line', Math.round(m.x), Math.round(m.y), +a.toFixed(2), Math.round(l), MONS[m.ty].r + 12, 0.85]) }
    const face = Math.atan2(Y - m.y, X - m.x)
    if (op === 'cone') for (let j = 0; j < (low ? 3 : 1); j++) this.later(j * 0.5, () => { if (m.hp > 0) this.haz('cone', m.x, m.y, face + [0, 0.8, -0.8][j], 0.6, 330, 0, 1.15, d) })
    if (op === 'donut') { this.haz('donut', m.x, m.y, 0, 0, 400, 140, 1.9, d); if (low) this.later(1.9, () => { if (m.hp > 0) this.circle(m.x, m.y, 165, 1.1, d) }) }
    if (op === 'cross') for (let j = 0; j < (low ? 2 : 1); j++) this.later(j * 0.75, () => { if (m.hp > 0) for (let i = 0; i < 4; i++) this.haz('beam', m.x, m.y, face + i * 1.571 + j * 0.785, 34, 560, 0, 1.3, d) })
    if (op === 'leap') { this.circle(X, Y, 112, 0.95, d, () => { if (m.hp > 0) { m.x = X; m.y = Y } }); m.run = { w: 0.95, t: 0, up: 1, hit: [] }; this.ev.push(['jump', m.id, 0.95, Math.round(X), Math.round(Y)]) }
  }
  rush(m, dt) { // trùm lấy đà rồi lao thẳng, húc mọi thứ trên đường
    const g = m.run; if ((g.w -= dt) > 0) return
    if ((g.t -= dt) <= 0) { m.run = null; return }
    m.x += Math.cos(g.a) * 620 * dt; m.y += Math.sin(g.a) * 620 * dt; const r = MONS[m.ty].r + 18
    for (const p of this.alive) if (!g.hit.includes(p) && hyp(p.x - m.x, p.y - m.y) < r) { g.hit.push(p); this.hurtPlayer(p, g.d) }
    for (const b of this.builds) if (!g.hit.includes(b) && hyp(b.x - m.x, b.y - m.y) < r + 10) { g.hit.push(b); this.hurtBuild(b, g.d * 3) }
    if (!g.fire && hyp(C - m.x, C - m.y) < r + 20) { g.fire = 1; this.hurtFire(g.d) }
  }

  stepBuilds(dt) {
    for (const b of this.builds) {
      if (b.ttl && (b.ttl -= dt) <= 0) { if (b.last) this.zone('bomb', b.x, b.y, 130, 0, { dmg: b.last, own: b.own }); b.hp = 0; continue }
      if (b.fast > 0) b.fast -= dt
      if (b.k === 0 || (b.cd -= dt) > 0) continue
      if (b.k !== 2) {
        const B = BUILDS[b.k], T = b.k === 1 ? TOWER[b.lv] : B, y = b.y - 14
        let best = null, bd = T.range
        for (const m of this.mons) if (m.hp > 0) { const d = hyp(m.x - b.x, m.y - b.y); if (d < bd) { bd = d; best = m } }
        if (!best) { b.cd = 0.15; continue }
        const fort = b.k === 1 && this.alive.some(p => p.s.fort && !p.down && hyp(p.x - b.x, p.y - b.y) < 280)
        b.cd = B.cd / (fort ? 1.5 : 1) / (b.fast > 0 ? 2 : 1)
        if (b.k === 4) { this.arc(b.x, b.y - 10, T.range, b.chain, b.dmg, b.own); for (const o of this.builds) if (o.k === 1 && hyp(o.x - b.x, o.y - b.y) < 330) this.arc(o.x, o.y - 20, 250, 2, b.dmg * 0.55, b.own); continue }
        const n = b.k === 1 ? T.n : b.balls || 1, a = Math.atan2(best.y - y, best.x - b.x)
        for (let i = 0; i < n; i++) this.shoot(b.x, y, a + (i - (n - 1) / 2) * (b.k === 1 ? 0.1 : 0.24), b.k === 1 ? 620 : 420, T.range + 60, b.k === 1 ? T.dmg * (1 + 0.25 * this.up[2]) : b.dmg, 0, b.k === 1 ? 0 : b.own, b.k === 1 ? (b.lv > 3 ? 13 : b.lv > 2 ? 12 : 0) : 5, T.splash && { blast: T.splash, boom: T.dmg * 0.5 * (1 + 0.25 * this.up[2]) })
      } else {
        let any = false
        for (const m of this.mons) if (hyp(m.x - b.x, m.y - b.y) < 24 + MONS[m.ty].r) { this.hurtMon(m, 12 * (1 + this.wave * 0.06)); any = true }
        if (any) { b.cd = 0.6; this.hurtBuild(b, 5) }
      }
    }
  }
  stepShots(dt) {
    const oils = this.zones.filter(z => z.kind === 'oil')
    const fly = s => {
      if (s.home) steer(s, this.mons.filter(m => m.hp > 0).map(m => [m.x, m.y]), dt)
      if (s.ret && s.life < s.half) { if (!s.back) { s.back = 1; s.hit = [] } const p = this.players.get(s.own); if (p) { const a = Math.atan2(p.y - s.y, p.x - s.x), v = hyp(s.vx, s.vy); s.vx = Math.cos(a) * v; s.vy = Math.sin(a) * v; if (hyp(p.x - s.x, p.y - s.y) < 26) return false } }
      s.x += s.vx * dt; s.y += s.vy * dt; if ((s.life -= dt) <= 0) return false
      if (s.team === 0) {
        for (const n of this.nodes) if (n.ty === BARREL && n.hp > 0 && Math.abs(n.x - s.x) < 20 && Math.abs(n.y - s.y) < 20) { n.by = s.own; this.blow(n); return false }
        if (s.fire) for (const z of oils) if (hyp(z.x - s.x, z.y - s.y) < z.r) z.lit = 1
        if (s.heal) for (const q of this.alive) if (!q.down && !(s.fed ??= [s.own]).includes(q.id) && hyp(q.x - s.x, q.y - s.y) < s.wide + 14) { s.fed.push(q.id); q.hp = Math.min(this.maxHp(q), q.hp + s.heal); this.ev.push(['mend', q.id]) }
        const w = s.wide || 9; for (const m of this.mons) { const D = MONS[m.ty]; if (m.hp <= 0 || Math.abs(m.x - s.x) > 170 || Math.abs(m.y - s.y) > 170) continue; const q = s.ago ? this.at(m, s.ago) : [m.x, m.y]; if (hyp(q[0] - s.x, q[1] - s.y) < D.r + w && !s.hit?.includes(m.id)) {
          if (s.chill) m.chill = s.chill; if (s.knock) this.shove(m, s.x - s.vx, s.y - s.vy, s.knock); this.hurtMon(m, s.dmg, s.own)
          if (s.blast) { this.ev.push(['boom', s.burn ? 'bomb' : 'pop', Math.round(s.x), Math.round(s.y), s.blast]); for (const o of this.mons) if (o.hp > 0 && o !== m && hyp(o.x - s.x, o.y - s.y) < s.blast + MONS[o.ty].r) { this.hurtMon(o, s.boom, s.own) } if (s.burn) this.zone('burn', s.x, s.y, s.blast * 0.7, 3, { dmg: s.burn, every: 0.5, own: s.own }); return false }
          if (s.pierce-- > 0) { (s.hit ??= []).push(m.id); continue } return false } }
      } else {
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
      t: 's', T: R(this.time * 1000), ph: this.phase, n: this.wave, q: this.queue, l: +this.left.toFixed(1), f: R(this.fire), r: [this.wood, this.stone, this.gem], u: this.up, o: this.over,
      P: [...this.players.values()].map(p => [p.id, +p.x.toFixed(1), +p.y.toFixed(1), Math.ceil(p.hp), this.maxHp(p), +p.aim.toFixed(2), !p.on ? 2 : p.down ? 1 : 0, p.cds.map(c => +Math.max(0, c).toFixed(1)), Math.round(this.speed(p) * 100) / 100, p.down ? +(p.rev / REVIVE).toFixed(2) : 0, p.ack, (p.shield > 0 ? 1 : 0) | (p.whirl > 0 ? 2 : 0) | (p.hide > 0 ? 4 : 0) | (p.dash > 0 || p.chg ? 8 : 0) | (p.rage > 0 ? 16 : 0) | (p.fren > 0 ? 32 : 0) | (p.star > 0 ? 64 : 0) | (p.ray ? 128 : 0) | (p.orb ? 256 : 0) | (p.trail > 0 ? 512 : 0), p.role, R(p.down), p.w]),
      M: this.mons.map(m => [m.id, m.ty, +m.x.toFixed(1), +m.y.toFixed(1), Math.ceil(m.hp / m.max * 100), (m.chill > 0 ? 1 : 0) | (m.stun > 0 ? 2 : 0) | (m.pois > 0 ? 4 : 0) | (m.elite ? 8 : 0) | (m.curse > 0 ? 16 : 0) | (m.mark > 0 ? 32 : 0) | (m.ward ? 64 : 0) | (m.broke > 0 ? 128 : 0)])
    }
    if (this.ult) { const u = this.ult; o.U = [u.k, +Math.max(0, u.t).toFixed(1), u.m.id, u.p?.id || 0, u.S ? u.S.map((q, i) => [q[0], q[1], u.on?.[i] ? 1 : 0]) : 0, u.S ? +(u.prog / TEAM.seal.hold).toFixed(2) : u.L ? u.L.filter(o => o.hp > 0).length : 0] }
    if (this.quests.length) o.Q = this.quests.map(q => [q.id, q.k, q.x, q.y, q.st, q.k === 1 ? +q.prog.toFixed(2) : Math.ceil(q.wait), q.mobs.filter(m => m.hp > 0).length])
    if (this.pets.length) o.Z = this.pets.map(q => [q.id, q.k, +q.x.toFixed(1), +q.y.toFixed(1), +q.f.toFixed(2), q.own, q.at])
    if (this.bless > 0) o.b = Math.ceil(this.bless)
    if (full || this.treeDirty) o.X = [...this.players.values()].map(p => [p.id, p.lv, +(p.xp / xpNeed(p.lv)).toFixed(2), p.pts, p.tree, Math.floor(p.gold), p.bag, p.own, p.pot])
    if (full || this.buildsDirty) o.B = this.builds.map(b => [b.k, b.x, b.y, Math.ceil(b.hp / b.max * 100), b.lv, b.o || 0])
    if (full) { o.N = this.nodes.map(n => [n.ty, n.x, n.y, n.r, n.hp, Math.max(0, R((n.cd || 0) - this.time))]); o.K = this.camps; o.kills = this.stats.kills } else o.E = this.ev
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
    if (n.hp <= 0 || n.ty === POND || n.ty > BARREL) continue
    const d = hyp(n.x - x, n.y - y) - n.r
    if (d < bd && angDiff(Math.atan2(n.y - y, n.x - x), aim) < 1) { bd = d; best = n }
  }
  return best
}
