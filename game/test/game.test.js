import test from 'node:test'
import assert from 'node:assert/strict'
import WebSocket from 'ws'
import { Game, C, FIRE_MAX, NIGHTS, moveBody, buildCost } from '../public/sim.js'
import { ROLES, TREES, statsOf } from '../public/skills.js'
import { Room } from '../public/room.js'

const run = (g, sec) => { for (let i = 0; i < sec * 30; i++) { g.step(); g.flush() } }

test('đoán trước trên máy người chơi khớp với máy chủ', () => {
  const g = new Game(5), p = g.addPlayer(1, 4), me = { x: p.x, y: p.y }
  for (let s = 1; s <= 300; s++) { const x = +Math.cos(s / 40).toFixed(2), y = +Math.sin(s / 60).toFixed(2); g.input(1, { s, x, y, a: 0, k: 0 }); moveBody(me, x, y, g.speed(p), g.nodes); g.step() }
  assert.ok(Math.hypot(me.x - p.x, me.y - p.y) < 0.01)
})
test('gửi dồn input không giúp chạy nhanh hơn', () => {
  const g = new Game(5), p = g.addPlayer(1, 0), x = p.x; p.y = C + 90
  for (let t = 0, s = 0; t < 30; t++) { for (let i = 0; i < 10; i++) g.input(1, { s: ++s, x: 1, y: 0, a: 0, k: 0 }); g.step() }
  assert.ok(p.x - x < 160 * 1.7)
})
test('dữ liệu bậy không làm hỏng ván', () => {
  const g = new Game(2); g.addPlayer(1, 0)
  for (const v of [NaN, Infinity, 'x', null, {}, -5, 1e9]) { g.input(1, { s: v, x: v, y: v, a: v, k: v }); for (const t of ['build', 'up', 'skill', 'feed', 'learn']) g.action(1, { t, k: v, x: v, y: v, a: v, d: v }) }
  run(g, 1); const p = g.players.get(1); assert.ok(Number.isFinite(p.x + p.y + p.hp + g.wood + g.gem))
})
test('xây trừ tài nguyên, trụ sau đắt hơn trụ trước', () => {
  const g = new Game(2), p = g.addPlayer(1, 0); g.wood = 100; g.stone = 100
  g.build(p, 1, C + 100, C + 20); assert.equal(g.builds.length, 1); assert.deepEqual([g.wood, g.stone], [88, 92])
  assert.ok(buildCost(1, 0, 1)[0] > buildCost(1, 0, 0)[0])
  g.build(p, 1, C + 100, C + 20); assert.equal(g.builds.length, 1, 'không xây chồng lên nhau')
})
test('cây kỹ năng: cần điểm, mở lần lượt, không vượt cấp tối đa', () => {
  const g = new Game(2), p = g.addPlayer(1, 0), learn = k => g.action(1, { t: 'learn', k })
  learn(1); assert.equal(p.tree[1], 0, 'chưa mở ô trên'); learn(0); assert.deepEqual([p.tree[0], p.pts], [1, 0]); learn(0); assert.equal(p.tree[0], 1, 'hết điểm')
  p.pts = 99; for (let n = 0; n < 9; n++) for (let k = 0; k < 12; k++) learn(k); assert.deepEqual(p.tree, TREES[0].nodes.map(n => n.max)); assert.ok(g.maxHp(p) > ROLES[0].hp)
})
test('hạ quái được kinh nghiệm và lên cấp', () => { const g = new Game(2), p = g.addPlayer(1, 0); for (let i = 0; i < 8; i++) g.hurtMon(g.spawn(0, 100, 100), 999, p); assert.ok(p.lv > 1); assert.ok(p.pts > 1) })
for (let role = 0; role < 5; role++) test(`${ROLES[role].name}: khóa E R tới khi học, cả 3 chiêu đều có tác dụng`, () => {
  const g = new Game(9), p = g.addPlayer(1, role); g.mons = []; g.action(1, { t: 'skill', k: 1, a: 0 }); assert.equal(p.cds[1], 0)
  p.tree = TREES[role].nodes.map(n => n.max); p.s = statsOf(role, p.tree)
  for (let k = 0; k < 3; k++) {
    p.x = C + 300; p.y = C + 300; p.hp = 50; g.mons = []; g.shots = []; for (let i = 0; i < 3; i++) { const m = g.spawn(4, p.x + 60 + i * 12, p.y); m.hp = m.max = 900 }
    g.action(1, { t: 'skill', k, a: 0, d: 70 }); assert.ok(p.cds[k] > 0); const cast = p.shield > 0 || p.hide > 0 || p.dash > 0 || p.hp > 60 || role === 2 && k === 0
    for (let i = 0; i < 60; i++) { p.hp = Math.max(p.hp, 50); g.step(); g.flush() }
    assert.ok(cast || g.mons.some(m => m.hp < m.max), `chiêu ${k}`)
  }
})
test('đồng đội đứng cạnh thì cứu được người gục', () => {
  const g = new Game(3), a = g.addPlayer(1, 0), b = g.addPlayer(2, 1); a.x = b.x; a.y = b.y
  g.hurtPlayer(b, 999); assert.ok(b.down > 0); run(g, 3); assert.equal(b.down, 0); assert.ok(b.hp > 0)
})
test('không ai giữ lửa thì thua', () => { const g = new Game(4); run(g, 80 * 16); assert.equal(g.over, 2) })
test('hạ trùm ở đêm cuối thì thắng', () => {
  const g = new Game(4); g.addPlayer(1, 0); g.night = NIGHTS - 1; g.left = 0.01; g.step()
  const b = g.mons.find(m => m.ty === 3); assert.ok(b); g.hurtMon(b, 1e6); assert.equal(g.over, 1); assert.equal(g.fire, FIRE_MAX)
})
test('rớt mạng rồi vào lại vẫn giữ nhân vật, phòng tối đa 5 người', () => {
  const r = new Room('ABCD', 1), f = () => true; for (let i = 0; i < 5; i++) assert.ok(r.join('t' + i, 'P' + i, f)); assert.equal(r.join('t9', 'x', f), null)
  assert.equal(new Set([...r.members.values()].map(m => m.role)).size, 5)
  r.onMsg('t1', { t: 'start' }); assert.equal(r.game, null, 'chỉ chủ phòng được bắt đầu'); r.onMsg('t0', { t: 'start' })
  const id = r.members.get('t2').id; r.game.players.get(id).hp = 42; r.leave('t2'); assert.equal(r.game.players.get(id).on, false)
  r.join('t2', 'P2', f); assert.equal(r.members.get('t2').id, id); assert.equal(r.game.players.get(id).hp, 42)
})
test('5 người chơi chung qua WebSocket', async t => {
  process.env.PORT = '0'; const { server, wss } = await import('../server.js')
  if (!server.listening) await new Promise(r => server.once('listening', r))
  t.after(() => { for (const c of wss.clients) c.terminate(); server.close() })
  const base = `localhost:${server.address().port}`
  assert.equal((await fetch(`http://${base}/../server.js`)).status, 404)
  const mk = msg => new Promise(res => { const ws = new WebSocket(`ws://${base}/ws`), o = { ws, last: {}, count: 0 }; ws.on('open', () => ws.send(JSON.stringify(msg))); ws.on('message', d => { d = JSON.parse(d); o.last[d.t] = d; if (d.t === 's') o.count++; if (d.t === 'lobby') res(o) }) })
  const tok = i => 'token-token-token-' + i, host = await mk({ t: 'create', token: tok(0), name: 'A' }), code = host.last.you.code, all = [host]
  for (let i = 1; i < 5; i++) all.push(await mk({ t: 'join', code, token: tok(i), name: 'N' + i }))
  host.ws.send('{"t":"start"}'); host.ws.send('rác'); host.ws.send('null')
  await new Promise(r => setTimeout(r, 300)); const x0 = host.last.s.P[1][1]
  for (let s = 1; s <= 30; s++) { all[1].ws.send(JSON.stringify({ t: 'i', s, x: 1, y: 0, a: 0, k: 1 })); await new Promise(r => setTimeout(r, 33)) }
  await new Promise(r => setTimeout(r, 200))
  for (const c of all) { assert.ok(c.count > 14); assert.equal(c.last.s.P.length, 5) }
  assert.ok(host.last.s.P[1][1] > x0 + 60, 'người khác thấy mình di chuyển')
})

test('bù trễ mạng: chém trúng theo vị trí quái mà người chơi nhìn thấy', () => {
  const hit = lag => {
    const g = new Game(3); g.addPlayer(1, 0); g.start?.(); const p = g.players.get(1); p.x = 1500; p.y = 1300
    const m = g.spawn(0, 1545, 1300); m.hp = m.max = 1e5
    for (let i = 0; i < 9; i++) { m.x = 1545; m.y = 1300; m.stun = 9; g.step(1 / 30) }
    const seen = g.time
    for (let i = 0; i < 6; i++) { m.x = 1900; m.stun = 9; g.step(1 / 30) }
    p.aim = 0; p.cd = 0; p.seen = lag ? seen : g.time; const before = m.hp; g.attack(p); return m.hp < before
  }
  assert.equal(hit(true), true); assert.equal(hit(false), false)
})

test('ban ngày có quái đi săn và sự kiện, không im ắng', () => {
  let busy = 0, n = 0, quests = 0
  for (const seed of [1, 2, 3]) {
    const g = new Game(seed); g.addPlayer(1, 0)
    for (let i = 0; i < 75 * 30; i++) { const p = g.players.get(1); p.hp = 999; g.step(); n++; if (g.quests.length || g.mons.some(m => m.roam && Math.hypot(m.x - p.x, m.y - p.y) < 700)) busy++; quests += g.ev.filter(e => e[0] === 'quest' && e[2] === 0).length; g.flush() }
  }
  assert.ok(busy / n > 0.6, `chỉ bận ${busy / n}`); assert.ok(quests >= 3)
})
test('quái vung tay lấy đà nên lùi kịp thì né được', () => {
  const hit = dodge => {
    const g = new Game(4), p = g.addPlayer(1, 0); g.mons = []; p.x = 1600; p.y = 1300; const m = g.spawn(0, 1625, 1300); m.cd = 0; m.roam = 1; const hp = p.hp
    for (let i = 0; i < 25; i++) { g.step(); if (dodge && m.wind > 0) p.x = 1480; if (p.hp < hp) return true; if (dodge && m.wind <= 0 && m.wt) return false }
    return false
  }
  assert.equal(hit(false), true); assert.equal(hit(true), false)
})
test('Tế Đàn ban phép, Rương Nguyền trả thưởng sau khi hạ hết quái', () => {
  const g = new Game(6), p = g.addPlayer(1, 0); g.mons = []; p.x = 1700; p.y = 1500
  const base = g.dmg(p), q = { id: 1, k: 1, x: 1700, y: 1500, st: 0, prog: 0.99, wait: 50, mobs: [], t: 9 }; g.quests = [q]; for (let i = 0; i < 9; i++) g.step()
  assert.ok(g.bless > 0 && g.dmg(p) > base); assert.equal(g.quests.length, 0)
  g.mons = []; g.roamT = 99; g.quests = [{ id: 2, k: 0, x: 1700, y: 1500, st: 0, prog: 0, wait: 50, mobs: [], t: 0 }]; const gem = g.gem
  for (let i = 0; i < 90 && g.quests.length; i++) { p.hp = 500; g.step(); for (const m of g.quests[0]?.mobs || []) m.hp = 0 }
  assert.equal(g.quests.length, 0); assert.ok(g.gem > gem)
})

test('số liệu chiêu: có đủ cho mọi vai, cấp cao không yếu đi, đặc điểm cấp 3 chạy thật', async () => {
  const { ROLES, TREES, PERK, calc, facts, grown, statsOf } = await import('../public/skills.js'), at = (r, e, k9) => { const t = Array(12).fill(0); t[4] = e; t[8] = k9; return statsOf(r, t) }
  for (let r = 0; r < 5; r++) for (let k = 0; k < 3; k++) {
    const a = calc(r, k, at(r, 1, 1), 10), b = calc(r, k, at(r, 3, 3), 10); assert.ok(facts(r, k, at(r, 1, 1), 10).length >= 3)
    for (const q in a) if (typeof a[q] === 'number') assert.ok(Number.isFinite(b[q]) && b[q] >= a[q], `${r} ${k} ${q}`)
    if (k) { assert.ok(PERK[r][k]); assert.ok(b.top && !a.top) }
  }
  assert.equal(grown(TREES[0].nodes[0], 2), 'Giảm 12% sát thương nhận vào'); assert.equal(grown(TREES[0].nodes[5], 2), 'Choáng lâu thêm 0,8 giây')
  const run = (role, k, rank) => { const g = new Game(5), p = g.addPlayer(1, role); g.mons = []; p.x = 1700; p.y = 1500; p.tree[k === 1 ? 4 : 8] = rank; p.s = statsOf(role, p.tree); g.skill(p, k, 0, 60); return [g, p] }
  assert.equal(run(1, 1, 1)[0].shots.length, 1); assert.equal(run(1, 1, 3)[0].shots.length, 3); assert.equal(run(4, 1, 3)[0].shots.length, 18)
  for (const [rank, want] of [[1, false], [3, true]]) { const [g] = run(2, 1, rank); let burn = false; for (let i = 0; i < 30; i++) { g.step(); burn ||= g.zones.some(z => z.kind === 'burn') } assert.equal(burn, want) }
  const [g, p] = run(0, 2, 3), m = g.spawn(4, p.x + 150, p.y); m.stun = 9; m.hp = m.max = 1e5; for (let i = 0; i < 30; i++) g.step(); assert.ok(Math.hypot(m.x - p.x, m.y - p.y) < 120)
})
