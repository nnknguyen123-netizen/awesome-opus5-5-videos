// Một phòng chơi: sảnh chờ, bắt đầu, vào lại khi rớt mạng. Máy chủ và chế độ một mình dùng chung.
import { Game, ROLES } from './sim.js'
import { WINGS, WORN } from './skills.js'
export const MAX_PLAYERS = 5
export const cleanName = s => (String(s ?? '').replace(/[\u0000-\u001f\u200b-\u200f\u2028-\u202e]/g, '').trim().slice(0, 14) || 'Người chơi')

export class Room {
  static lag = 0 // máy chủ trễ nhịp bao nhiêu ms, để máy chơi biết ping cao là do đâu
  constructor(code, seed, every = 2) { this.every = every; this.hard = 0; this.code = code; this.seed = seed; this.members = new Map(); this.game = null; this.tickN = 0; this.nextId = 1; this.idleAt = 0 }
  get online() { return [...this.members.values()].filter(m => m.send) }
  get host() { return this.online[0]?.id }

  // token là mã bí mật của từng máy, dùng để nhận lại đúng nhân vật sau khi rớt mạng
  join(token, name, send) {
    let m = this.members.get(token)
    if (!m) {
      if (this.members.size >= MAX_PLAYERS) {
        const gone = [...this.members].find(([, x]) => !x.send)
        if (!gone) return null
        this.members.delete(gone[0]); this.game?.players.delete(gone[1].id)
      }
      const used = new Set([...this.members.values()].map(x => x.role))
      m = { id: this.nextId++, role: Math.max(0, ROLES.findIndex((_, i) => !used.has(i))), w: 0, wing: 0 }
      this.members.set(token, m)
    }
    m.name = cleanName(name); m.send = send; m.full = true
    if (this.game) { const p = this.game.players.get(m.id); if (p) { p.on = true; p.q = []; p.ack = 0; p.atk = 0 } else m.pick = true } // trận đang chạy: người mới chọn nhân vật xong mới vào
    send({ t: 'you', id: m.id, code: this.code }); this.lobby(); return m
  }
  // Vào trận muộn thì bằng cấp người thấp nhất trong nhóm, kèm ít vàng để mua đồ
  enter(m) {
    const g = this.game, low = Math.min(...[...g.players.values()].map(q => q.lv)); m.pick = false; m.full = true; const p = this.game.addPlayer(m.id, m.role, m.w); if (m.wing) { p.bag[WORN] = m.wing; p.bag[WORN + m.wing] = 1; this.game.refresh(p) } // cánh giữ lại từ ván trước, vào ván ở bậc 1
    if (g.wave > 0) { if (low > 1 && low < 1e3) { p.lv = low; p.pts = low } p.gold += g.wave * 10; p.hp = g.maxHp(p) }
    return p
  }
  leave(token, forever) {
    const m = this.members.get(token); if (!m) return
    m.send = null; const p = this.game?.players.get(m.id); if (p) { p.on = false; p.atk = 0; p.q = [] }
    if (forever || !this.game) { this.members.delete(token); this.game?.players.delete(m.id) }
    this.lobby()
  }
  lobby() {
    const o = { t: 'lobby', code: this.code, host: this.host, playing: !!this.game, wave: this.game?.wave || 0, hard: this.hard, list: [...this.members.values()].map(m => ({ id: m.id, name: m.name, role: m.role, w: m.w, wing: m.wing, on: !!m.send, pick: !!m.pick })) }
    for (const m of this.online) m.send(o)
  }
  onMsg(token, d) {
    const m = this.members.get(token); if (!m || !d || typeof d !== 'object') return
    if (d.t === 'ping') return m.send?.({ t: 'pong', n: d.n, l: Room.lag })
    if (d.t === 'role' && (!this.game || m.pick)) { if (Number.isInteger(d.r) && ROLES[d.r] && m.role !== d.r) { m.w = 0; m.role = d.r } if ([0, 1, 2].includes(d.w)) m.w = d.w; if (d.wing === 0 || Number.isInteger(d.wing) && WINGS[d.wing - 1]) m.wing = d.wing; return this.lobby() }
    if (d.t === 'hard' && !this.game && m.id === this.host && [0, 1, 2].includes(d.v)) { this.hard = d.v; return this.lobby() }
    if (d.t === 'start' && !this.game && m.id === this.host) {
      for (const [k, x] of this.members) if (!x.send) this.members.delete(k)
      this.told = 0; this.game = new Game(this.seed = (this.seed * 1103515245 + 12345) >>> 0, this.hard)
      for (const x of this.members.values()) { this.enter(x) }
      return this.lobby()
    }
    if (d.t === 'again' && this.game?.over && m.id === this.host) { this.game = null; for (const x of this.members.values()) x.pick = false; return this.lobby() }
    if (m.pick) { if (d.t === 'go' && this.game && !this.game.over) { this.enter(m); this.lobby() } return }
    if (d.t === 'i') return this.game?.input(m.id, d)
    this.game?.action(m.id, d)
  }
  // Gọi 30 lần mỗi giây, gửi trạng thái 15 lần mỗi giây (chơi một mình thì 30)
  tick() {
    const g = this.game; if (!g || !this.online.length) return
    const was = this.told; g.step() // told: kết quả đã báo cho người chơi. Đòn kết liễu có thể tới giữa hai nhịp nên không so với g.over trước đó
    if (++this.tickN % this.every && was === g.over) return
    if (g.over && was && this.tickN % 30) { g.flush(); for (const m of this.online) if (m.full && !m.pick) { m.send(g.snap(true)); m.full = false } return }
    this.told = g.over; let part, full
    for (const m of this.online) {
      if (m.pick) continue
      if (m.full) { m.full = m.send(full ??= g.snap(true)) === false } else if (m.send(part ??= g.snap(false)) === false) m.full = true
    }
    g.flush()
  }
}
