import test from 'node:test'
import assert from 'node:assert/strict'
import WebSocket from 'ws'
import { Game, C, FIRE_MAX, NIGHTS, moveBody, buildCost } from '../public/sim.js'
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
  for (const v of [NaN, Infinity, 'x', null, {}, -5, 1e9]) { g.input(1, { s: v, x: v, y: v, a: v, k: v }); for (const t of ['build', 'up', 'skill', 'feed']) g.action(1, { t, k: v, x: v, y: v, a: v }) }
  run(g, 1); const p = g.players.get(1); assert.ok(Number.isFinite(p.x + p.y + p.hp + g.wood + g.gem))
})
test('xây trừ tài nguyên, trụ sau đắt hơn trụ trước', () => {
  const g = new Game(2), p = g.addPlayer(1, 0); g.wood = 100; g.stone = 100
  g.build(p, 1, C + 100, C + 20); assert.equal(g.builds.length, 1); assert.deepEqual([g.wood, g.stone], [88, 92])
  assert.ok(buildCost(1, 0, 1)[0] > buildCost(1, 0, 0)[0])
  g.build(p, 1, C + 100, C + 20); assert.equal(g.builds.length, 1, 'không xây chồng lên nhau')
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
