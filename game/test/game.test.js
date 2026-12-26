import test from 'node:test'
import assert from 'node:assert/strict'
import WebSocket from 'ws'
import { inflateRawSync } from 'node:zlib'
import { Game, C, FIRE_MAX, WAVES, BOSS, MONS, MAX_MON, TOWER, BARREL, WELL, GATE, MORTAR, moveBody, buildCost, inside } from '../public/sim.js'
import { ROLES, TREES, ITEMS, WEAPON_COST, arms, itemCost, statsOf, WORN } from '../public/skills.js'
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
  for (const v of [NaN, Infinity, 'x', null, {}, -5, 1e9]) { g.input(1, { s: v, x: v, y: v, a: v, k: v }); for (const t of ['build', 'up', 'skill', 'feed', 'learn', 'buy', 'arm', 'grow', 'use', 'pot']) g.action(1, { t, k: v, x: v, y: v, a: v, d: v, w: v, o: v }) }
  run(g, 1); const p = g.players.get(1); assert.ok(Number.isFinite(p.x + p.y + p.hp + g.wood + g.gem + p.gold))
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
test('hạ quái được kinh nghiệm và lên cấp', () => { const g = new Game(2), p = g.addPlayer(1, 0); for (let i = 0; i < 14; i++) g.hurtMon(g.spawn(0, 100, 100), 999, p); assert.ok(p.lv > 1); assert.ok(p.pts > 1) })
for (let role = 0; role < 6; role++) for (let w = 0; w < 3; w++) test(`${ROLES[role].name}, ${arms(role, w).name}: đánh thường và cả 3 chiêu đều có tác dụng`, () => {
  const g = new Game(9), p = g.addPlayer(1, role, w), quiet = () => { g.mons = []; g.shots = []; g.zones = []; g.stomps = []; g.timers = []; g.roamT = g.questT = 99; g.left = 60; p.x = C + 300; p.y = C + 300 }
  quiet(); g.action(1, { t: 'skill', k: 1, a: 0 }); assert.equal(p.cds[1], 0, 'chưa học thì chưa dùng được')
  const foes = () => { for (let i = 0; i < 3; i++) { const m = g.spawn(4, p.x + 60 + i * 12, p.y); m.hp = m.max = 9000; m.stun = 99 } }, hurt = () => g.mons.some(m => m.hp < m.max)
  quiet(); foes(); p.atk = 1; p.aim = 0; for (let i = 0; i < 45; i++) { p.hp = 900; p.cd <= 0 && g.attack(p); g.step(); g.flush() } assert.ok(hurt(), 'đánh thường'); p.atk = 0
  p.tree = TREES[role].nodes.map(n => n.max); g.refresh(p)
  for (let k = 0; k < 3; k++) {
    quiet(); foes(); p.hp = 50; p.cds = [0, 0, 0]; g.builds = [{ id: 1, k: 1, x: p.x - 60, y: p.y, hp: 10, max: 100, base: 100, cd: 99, lv: 1 }]
    g.action(1, { t: 'skill', k, a: 0, d: 70 }); assert.ok(p.cds[k] > 0); const cast = p.shield > 0 || p.hide > 0 || p.dash > 0 || p.rage > 0 || p.fren > 0 || p.hp > 60 || g.builds[0].hp > 10
    let healed = false; for (let i = 0; i < 150; i++) { p.hp = Math.max(p.hp, 50); g.step(); g.flush(); healed ||= p.hp > 80 }
    assert.ok(cast || healed || hurt(), `chiêu ${k}`)
  }
})
test('đồng đội đứng cạnh thì cứu được người gục', () => {
  const g = new Game(3), a = g.addPlayer(1, 0), b = g.addPlayer(2, 1); a.x = b.x; a.y = b.y
  g.hurtPlayer(b, 999); assert.ok(b.down > 0); run(g, 3); assert.equal(b.down, 0); assert.ok(b.hp > 0)
})
test('không ai giữ lửa thì thua', () => { const g = new Game(4); run(g, 80 * 16); assert.equal(g.over, 2) })
test('40 đợt: cứ 5 đợt có trùm, chỉ qua khi hạ trùm, hạ trùm cuối thì thắng', () => {
  const g = new Game(4), p = g.addPlayer(1, 0), seen = []; let days = 0
  for (let i = 0; i < 60 * 60 * 30 && !g.over; i++) {
    p.hp = 1e5; g.fire = FIRE_MAX; const was = g.wave; g.step()
    if (g.wave !== was) { seen.push(g.wave); if (g.wave % 5 === 0) { const L = g.mons.filter(m => MONS[m.ty].boss).map(m => m.ty); assert.deepEqual([...L].sort(), [...BOSS[g.wave]].sort()); const w = g.wave; for (let j = 0; j < 60; j++) { p.hp = 1e5; g.fire = FIRE_MAX; g.step() } assert.equal(g.wave, w, 'còn trùm thì chưa qua đợt') } }
    for (const m of [...g.mons]) if (!m.camp) g.hurtMon(m, 1e9, p)
    days += g.ev.filter(e => e[0] === 'day').length; g.flush()
  }
  assert.equal(g.over, 1); assert.deepEqual(seen, Array.from({ length: WAVES }, (_, i) => i + 1)); assert.equal(days, WAVES / 5 - 1)
})
test('đợt sau đông và trâu hơn đợt trước, 5 người gặp nhiều quái hơn 1 người, không vượt giới hạn', () => {
  const size = (n, wave) => { const g = new Game(1); for (let i = 0; i < n; i++) g.addPlayer(i + 1, i); g.phase = 1; g.wave = wave - 1; g.nextWave(); return [g.queue, g.spawn(0, 100, 100).max] }
  assert.ok(size(5, 31)[0] > size(5, 11)[0] * 1.8); assert.ok(size(5, 31)[1] > size(5, 11)[1] * 2); assert.ok(size(5, 21)[0] > size(1, 21)[0] * 3)
  const g = new Game(1); for (let i = 0; i < 5; i++) g.addPlayer(i + 1, i); g.phase = 1; g.wave = 37; g.nextWave(); for (let i = 0; i < 900; i++) { for (const p of g.players.values()) p.hp = 1e5; g.fire = FIRE_MAX; g.step(); g.flush(); assert.ok(g.mons.length <= MAX_MON) } assert.ok(g.mons.length > 90)
})
test('mọi đòn của trùm đều chạy và gây sát thương được', () => {
  for (const [ty, D] of MONS.entries()) if (D.boss) for (const op of new Set(D.boss)) {
    const g = new Game(3), p = g.addPlayer(1, 0); g.mons = []; g.roamT = g.questT = 99; g.phase = 1; g.wave = 10; g.left = 99; g.dirs = [0]; p.x = 1650; p.y = 1300; const m = g.spawn(ty, 1850, 1300); m.mi = D.boss.indexOf(op); m.st = 0; m.cd = 99; let got = false
    for (let i = 0; i < 80; i++) { p.hp = 500; g.fire = FIRE_MAX; g.step(); g.flush(); got ||= p.hp < 500 || p.down > 0 } assert.ok(got || op === 'summon' && g.mons.length > 1 || op === 'meteor', `${D.name} ${op}`)
  }
})
test('tuyệt kỹ của trùm: phối hợp đúng thì phá thế, sai thì trả giá, chơi một mình vẫn làm được', () => {
  const at = (n, k) => { const g = new Game(5), P = []; g.hard = { num: 0.8, hp: 0.72, dmg: 0.75 }; for (let i = 0; i < n; i++) P.push(g.addPlayer(i + 1, i)); g.mons = []; g.nodes = []; g.roamT = g.questT = 99; g.phase = 1; g.wave = 10; g.left = 99; g.dirs = [0]; g.soft = 99; const m = g.spawn(10, 700, 700); m.st = 99; m.cd = 99; P.forEach((p, i) => { p.x = 620 + i * 60; p.y = 840; p.hp = g.maxHp(p) }); if (k) { m.tk = MONS[10].team.indexOf(k) - 1; assert.ok(g.team(m)); assert.equal(g.ult.k, k) } return [g, P, m] }
  const go = (g, t, f) => { for (let i = 0; i < t * 30 && g.ult; i++) { f?.(); g.step(); g.snap(); g.flush() } }, lost = (g, p) => 1 - p.hp / g.maxHp(p)
  { const [g, P, m] = at(3, 'share'); P.forEach(p => { p.x = g.ult.p.x; p.y = g.ult.p.y }); go(g, 5); assert.ok(m.broke > 0 && P.every(p => lost(g, p) > 0.1 && lost(g, p) < 0.4)) }
  { const [g, P, m] = at(3, 'share'), t = g.ult.p; P.forEach(p => { if (p !== t) p.y = 1200 }); go(g, 5); assert.ok(!(m.broke > 0) && (t.down > 0 || lost(g, t) > 0.6)); assert.ok(P.every(p => p === t || lost(g, p) < 0.05)) }
  { const [g, P] = at(3, 'spread'); P.forEach((p, i) => { p.x = 400 + i * 200 }); go(g, 5); assert.ok(P.every(p => lost(g, p) < 0.12)) } { const [g, P] = at(3, 'spread'); go(g, 5); assert.ok(P.every(p => lost(g, p) > 0.25)) }
  for (const n of [2, 5]) { const [g, P, m] = at(n, 'seal'); assert.equal(g.ult.S.length, Math.min(4, n)); g.ult.S.forEach((q, i) => { P[i].x = q[0]; P[i].y = q[1] }); go(g, 3); assert.ok(m.stun > 4 && m.broke > 4 && !m.chan) } { const [g, P, m] = at(2, 'seal'); go(g, 13); assert.ok(!(m.broke > 0) && !m.chan && P.every(p => lost(g, p) > 0.2)) }
  { const [g, P, m] = at(3, 'pillar'); const h = m.hp; g.hurtMon(m, 100, P[0]); assert.ok(h - m.hp < 20); const [c] = g.ult.L, x = c.x; g.shove(c, 0, 0, 90); g.step(); assert.equal(c.x, x); for (const o of g.ult.L) g.hurtMon(o, 1e6, P[0]); g.step(); assert.ok(m.broke > 4 && !m.ward && !g.mons.some(o => MONS[o.ty].fixed)) } { const [g, , m] = at(3, 'pillar'); m.hp = m.max / 2; go(g, 21); assert.ok(m.hp > m.max * 0.55 && !m.ward) }
  { const [g, P] = at(3, 'cage'), t = g.ult.p, o = P.find(p => p !== t), c = g.ult.L[0]; assert.equal(g.speed(t), 0); t.x += 300; g.step(); assert.ok(Math.abs(t.x - c.x) < 1); const h = c.hp; g.hurtMon(c, 40, t); assert.equal(h - c.hp, 10); g.hurtMon(c, 1e6, o); g.step(); assert.ok(!t.held && g.speed(t) > 0 && !g.ult) } { const [g] = at(3, 'cage'), t = g.ult.p; go(g, 11); assert.ok(!t.held && lost(g, t) > 0.5) }
  for (let i = 0; i < 2; i++) { const [g, P, m] = at(1); m.tk = i - 1; assert.ok(g.team(m)); assert.ok(['seal', 'pillar'].includes(g.ult.k)); if (g.ult.S) { [P[0].x, P[0].y] = g.ult.S[0]; go(g, 3); assert.ok(m.broke > 0) } else { assert.equal(g.ult.L.length, 2); g.hurtMon(m, 1e9, P[0]); g.hurtMon(m, 1e9, P[0]); g.step(); assert.ok(!g.ult && !g.mons.some(o => MONS[o.ty].fixed)) } }
  { const [g, , m] = at(3); m.st = 0; m.hp = m.max * 0.7; g.boss(m, 0.1); assert.ok(g.ult) ; const u = g.ult; m.st = 0; m.hp = m.max * 0.2; g.boss(m, 0.1); assert.equal(g.ult, u) }
})
test('vùng né: quạt, vành khuyên, chùm tia chỉ trúng người đứng trong', () => {
  const s = { x: 0, y: 0, a: 0, r: 300 }; assert.ok(inside({ ...s, k: 'cone', w: 0.6 }, 200, 50)); assert.ok(!inside({ ...s, k: 'cone', w: 0.6 }, 100, 200)); assert.ok(!inside({ ...s, k: 'cone', w: 0.6 }, -100, 0)); assert.ok(inside({ ...s, a: 3.1, k: 'cone', w: 0.6 }, -200, -20))
  assert.ok(!inside({ ...s, k: 'donut', r0: 140 }, 100, 0)); assert.ok(inside({ ...s, k: 'donut', r0: 140 }, 0, 200)); assert.ok(inside({ ...s, k: 'beam', w: 34 }, 200, 20)); assert.ok(!inside({ ...s, k: 'beam', w: 34 }, 200, 60)); assert.ok(!inside({ ...s, k: 'beam', w: 34 }, -60, 0))
})
test('cửa hàng: trừ vàng của riêng mình, tăng chỉ số, đổi vũ khí, uống máu', () => {
  const g = new Game(2), p = g.addPlayer(1, 1), q = g.addPlayer(2, 0), hp = g.maxHp(p); p.gold = 20; g.action(1, { t: 'buy', k: 1 }); assert.equal(p.bag[1], 0, 'thiếu vàng')
  p.gold = 1000; q.gold = 5; g.action(1, { t: 'buy', k: 1 }); assert.equal(p.gold, 1000 - itemCost(1, 0)); assert.equal(q.gold, 5); assert.ok(g.maxHp(p) > hp)
  p.gold = 1e6; for (let i = 0; i < 99; i++) for (let k = 0; k < 8; k++) g.action(1, { t: 'buy', k }); assert.deepEqual(p.bag.slice(0, 8), ITEMS.map(i => i.max))
  p.gold = WEAPON_COST; g.action(1, { t: 'arm', w: 2 }); assert.deepEqual([p.w, p.gold], [2, 0]); p.swap = 0; g.action(1, { t: 'arm', w: 0 }); assert.equal(p.w, 0, 'đã mua thì đổi miễn phí'); p.swap = 0; g.action(1, { t: 'arm', w: 1 }); assert.equal(p.w, 0, 'chưa mua thì không đổi được')
  p.hp = 10; p.pot = 1; g.action(1, { t: 'pot' }); assert.ok(p.hp > 50); assert.equal(p.pot, 0)
})
test('trụ và tường nâng cấp: tốn vật liệu, bền hơn, có cấp tối đa', () => {
  const g = new Game(2), p = g.addPlayer(1, 0); g.wood = g.stone = g.gem = 900; g.build(p, 1, C + 100, C + 20); g.build(p, 0, C + 20, C + 100, 1); const [t, w] = g.builds, hp = t.max
  assert.equal(w.o, 1); for (let i = 0; i < 9; i++) { g.action(1, { t: 'grow', x: t.x, y: t.y }); g.action(1, { t: 'grow', x: w.x, y: w.y }) }
  assert.deepEqual([t.lv, w.lv], [4, 3]); assert.ok(t.max > hp * 3 && t.hp === t.max); assert.ok(g.gem < 900); assert.ok(TOWER[4].dmg * TOWER[4].n > TOWER[1].dmg * 4)
})
test('vật trên bản đồ: giếng hồi máu, cổng đưa đi xa, súng cối và thùng nổ gây sát thương', () => {
  const g = new Game(7), p = g.addPlayer(1, 0), by = ty => g.nodes.find(n => n.ty === ty), at = n => { p.x = n.x; p.y = n.y + n.r + 20 }; g.mons = []; g.roamT = g.questT = 99
  at(by(WELL)); p.hp = 5; g.action(1, { t: 'use' }); assert.equal(p.hp, g.maxHp(p)); p.hp = 5; g.action(1, { t: 'use' }); assert.equal(p.hp, 5, 'phải chờ hồi')
  at(by(GATE)); const x = p.x, y = p.y; g.action(1, { t: 'use' }); assert.ok(Math.hypot(p.x - x, p.y - y) > 500)
  const c = by(MORTAR); at(c); g.stone = 50; const m = g.spawn(4, c.x + 300, c.y); m.hp = m.max = 999; m.stun = 9; g.action(1, { t: 'use' }); for (let i = 0; i < 40; i++) { m.x = c.x + 300; m.y = c.y; g.step() } assert.ok(m.hp < 999); assert.equal(g.stone, 45)
  const b = by(BARREL), k = g.spawn(4, b.x + 40, b.y); k.hp = k.max = 999; b.by = 1; g.blow(b); assert.ok(k.hp < 999); assert.equal(b.hp, 0)
})
test('Thây Nổ chết là nổ, hại người đứng gần', () => { const g = new Game(3), p = g.addPlayer(1, 0); p.x = p.y = 1500; const m = g.spawn(5, 1530, 1500), hp = p.hp; g.hurtMon(m, 1e4, p); assert.ok(p.hp < hp) })
test('rớt mạng rồi vào lại vẫn giữ nhân vật, phòng tối đa 5 người', () => {
  const r = new Room('ABCD', 1), f = () => true; for (let i = 0; i < 5; i++) assert.ok(r.join('t' + i, 'P' + i, f)); assert.equal(r.join('t9', 'x', f), null)
  assert.equal(new Set([...r.members.values()].map(m => m.role)).size, 5)
  r.onMsg('t1', { t: 'start' }); assert.equal(r.game, null, 'chỉ chủ phòng được bắt đầu'); r.onMsg('t0', { t: 'start' })
  const id = r.members.get('t2').id; r.game.players.get(id).hp = 42; r.leave('t2'); assert.equal(r.game.players.get(id).on, false)
  r.join('t2', 'P2', f); assert.equal(r.members.get('t2').id, id); assert.equal(r.game.players.get(id).hp, 42)
})
test('vào phòng khi trận đang chạy: chọn nhân vật xong mới vào trận, bằng cấp nhóm', () => {
  const r = new Room('ABCD', 1), got = [], f = () => true; r.join('a', 'A', f); r.onMsg('a', { t: 'start' }); const g = r.game; g.wave = 12; [...g.players.values()][0].lv = 9
  r.join('b', 'B', d => { got.push(d); return true }); const m = r.members.get('b'); assert.equal(g.players.has(m.id), false); assert.equal(got.at(-1).list.find(q => q.id === m.id).pick, true)
  r.onMsg('b', { t: 'i', s: 1, x: 1, y: 0, a: 0, k: 1 }); r.onMsg('b', { t: 'role', r: 5 }); r.onMsg('b', { t: 'role', w: 2 }); for (let i = 0; i < 4; i++) r.tick(); assert.ok(!got.some(d => d.t === 's'), 'chưa vào trận thì chưa nhận trạng thái')
  r.onMsg('b', { t: 'go' }); const p = g.players.get(m.id); assert.deepEqual([p.role, p.w, p.lv, p.pts], [5, 2, 9, 9]); assert.ok(p.gold > 100); r.onMsg('b', { t: 'role', r: 1 }); assert.equal(p.role, 5); assert.equal(m.role, 5, 'đã vào trận thì không đổi được nữa')
  for (let i = 0; i < 4; i++) r.tick(); assert.ok(got.some(d => d.t === 's')); r.leave('b'); r.join('b', 'B', f); assert.equal(m.pick, false, 'rớt mạng vào lại thì vào thẳng')
  r.join('c', 'C', f); g.over = 2; r.onMsg('a', { t: 'again' }); assert.equal(r.members.get('c').pick, false)
})
test('hạ Ma Vương bằng chiêu, giữa hai nhịp máy chủ: người chơi vẫn nhận đủ cảnh trùm chết và kết quả', () => {
  const r = new Room('ABCD', 1), got = []; r.join('a', 'A', d => { got.push(d); return true }); r.onMsg('a', { t: 'start' }); for (let i = 0; i < 7; i++) r.tick(); got.length = 0
  const g = r.game, m = g.spawn(10, 700, 700); m.hp = 1; g.hurtMon(m, 1e6, 1); assert.equal(g.over, 1); r.tick()
  const s = got.filter(d => d.t === 's'); assert.equal(s.length, 1); assert.equal(s[0].o, 1); assert.ok(s[0].E.some(e => e[0] === 'die' && e[3] === 10)); for (let i = 0; i < 20; i++) r.tick(); assert.ok(got.filter(d => d.t === 's').length < 4, 'hết ván thì gửi thưa')
})
test('5 người chơi chung qua WebSocket', async t => {
  process.env.PORT = '0'; const { server, wss } = await import('../server.js')
  if (!server.listening) await new Promise(r => server.once('listening', r))
  t.after(() => { for (const c of wss.clients) c.terminate(); server.close() })
  const base = `localhost:${server.address().port}`
  assert.equal((await fetch(`http://${base}/../server.js`)).status, 404); assert.equal((await fetch(`http://${base}/snd/fx.mp3?v=9`)).headers.get('content-type'), 'audio/mpeg')
  const mk = msg => new Promise(res => { const ws = new WebSocket(`ws://${base}/ws`), o = { ws, last: {}, count: 0 }; ws.on('open', () => ws.send(JSON.stringify(msg))); ws.on('message', (d, bin) => { if (bin) o.zip = 1; d = JSON.parse(bin ? inflateRawSync(d) : d); o.last[d.t] = d; if (d.t === 's') o.count++; if (d.t === 'lobby') res(o) }) })
  const tok = i => 'token-token-token-' + i, host = await mk({ t: 'create', token: tok(0), name: 'A' }), code = host.last.you.code, all = [host]
  for (let i = 1; i < 5; i++) all.push(await mk({ t: 'join', code, token: tok(i), name: 'N' + i, z: i > 1 ? 1 : 0 }))
  host.ws.send('{"t":"start"}'); host.ws.send('rác'); host.ws.send('null')
  await new Promise(r => setTimeout(r, 300)); const x0 = host.last.s.P[1][1]
  for (let s = 1; s <= 30; s++) { all[1].ws.send(JSON.stringify({ t: 'i', s, x: 1, y: 0, a: 0, k: 1 })); await new Promise(r => setTimeout(r, 33)) }
  await new Promise(r => setTimeout(r, 200))
  for (const c of all) { assert.equal(!!c.zip, all.indexOf(c) > 1, 'chỉ máy tự giải nén được mới nhận gói nén'); assert.ok(c.count > 14); assert.equal(c.last.s.P.length, 5) }
  assert.ok(host.last.s.P[1][1] > x0 + 60, 'người khác thấy mình di chuyển')
})

test('không vũ khí nào có hai chiêu trùng cơ chế, và mỗi cơ chế gần như chỉ dùng một lần', () => {
  const sig = [], ops = {}; for (const R of ROLES) for (const W of R.weapons) for (const S of W.skills) { sig.push(S.op + '/' + (S.v.look ?? '') + (S.v.b ?? '') + (S.v.curse ?? '')); ops[S.op] = (ops[S.op] || 0) + 1; assert.ok(S.note.length > 10) }
  assert.equal(sig.length, 54); assert.equal(new Set(sig).size, 54); assert.ok(Object.keys(ops).length >= 45)
})
test('chiêu đi đúng hướng ngắm', () => {
  for (const [role, w, k] of [[0, 1, 1], [0, 2, 1], [1, 2, 2], [3, 1, 1], [4, 2, 1], [5, 0, 1], [5, 1, 0], [5, 2, 2]]) for (const a of [0, 2.2]) {
    const g = new Game(9), p = g.addPlayer(1, role, w); g.mons = []; g.roamT = g.questT = 99; g.nodes = g.nodes.filter(n => Math.hypot(n.x - 1700, n.y - 1600) > 400); p.x = 1700; p.y = 1600; p.tree = TREES[role].nodes.map((n, i) => i % 4 ? 0 : 1); g.refresh(p)
    const put = b => { const m = g.spawn(4, 1700 + Math.cos(b) * 110, 1600 + Math.sin(b) * 110); m.hp = m.max = 9000; m.stun = 99; return m }, front = put(a), back = put(a + Math.PI); p.aim = a; g.action(1, { t: 'skill', k, a, d: 110 }); for (let i = 0; i < 30; i++) { p.aim = a; p.hp = 90; g.step(); g.flush() }
    assert.ok(front.hp < 9000 && back.hp === 9000, `${arms(role, w).skills[k].name} hướng ${a}`)
  }
})
test('đồ gọi ra: lính xương tự chém, bóng giả nhử quái, hố đen hút vào giữa, vũng dầu bén lửa', () => {
  const at = (role, w) => { const g = new Game(9), p = g.addPlayer(1, role, w); g.mons = []; g.roamT = g.questT = 99; p.x = 1700; p.y = 1600; p.tree = TREES[role].nodes.map((n, i) => i % 4 ? 0 : 1); g.refresh(p); return [g, p] }, foe = (g, x, y) => { const m = g.spawn(4, x, y); m.hp = m.max = 9000; m.roam = 1; return m }
  { const [g, p] = at(3, 2), m = foe(g, 1900, 1600); g.skill(p, 2, 0, 120); assert.equal(g.pets.length, 3); run(g, 3); assert.ok(m.hp < 9000); run(g, 14); assert.equal(g.pets.length, 0) }
  { const [g, p] = at(4, 1), m = foe(g, 1800, 1600), hp = p.hp; g.skill(p, 0, Math.PI, 0); run(g, 1); assert.ok(m.lure && Math.hypot(m.x - 1700, m.y - 1600) < 90); assert.equal(p.hp, hp); assert.ok(p.x < 1600); run(g, 3); assert.ok(m.hp < 9000 && !m.lure) }
  { const [g, p] = at(5, 2), m = foe(g, 1960, 1600); p.x = 1500; g.skill(p, 1, 0, 340); for (let i = 0; i < 40; i++) { m.cd = 9; m.stun = 1; g.step() } assert.ok(Math.hypot(m.x - 1840, m.y - 1600) < 40) }
  { const [g, p] = at(2, 1); g.skill(p, 1, 0, 100); run(g, 0.2); p.aim = 0; g.attack(p); run(g, 0.4); assert.ok(g.zones.some(z => z.kind === 'burn') && !g.zones.some(z => z.kind === 'oil')) }
})
test('cánh: hạ trùm thì cả nhóm nhận, cùng loại lên bậc, chỉ bộ đang đeo có tác dụng', () => {
  const g = new Game(4), a = g.addPlayer(1, 0), b = g.addPlayer(2, 5); g.mons = []; const kill = ty => { const m = g.spawn(ty, 900, 900); g.hurtMon(m, 1e9, a) }
  g.clean = false; const h0 = g.maxHp(b); kill(7); assert.equal(b.bag[WORN], 2); assert.equal(b.bag[WORN + 2], 1); assert.ok(g.maxHp(b) > h0 && g.maxHp(a) > ROLES[0].hp)
  const h1 = g.maxHp(b); kill(7); assert.equal(b.bag[WORN + 2], 2); assert.ok(g.maxHp(b) > h1); kill(7); const gold = b.gold; kill(7); assert.equal(b.bag[WORN + 2], 3); assert.ok(b.gold > gold + 40)
  kill(9); assert.equal(b.bag[WORN], 2); assert.equal(b.s.cdr, 0); g.action(2, { t: 'wear', k: 4 }); assert.ok(b.s.cdr > 0 && g.maxHp(b) === h0); g.action(2, { t: 'wear', k: 1 }); assert.equal(b.bag[WORN], 4); g.action(2, { t: 'wear', k: 0 }); assert.equal(b.s.cdr, 0)
  g.clean = true; kill(8); assert.equal(a.bag[WORN + 5], 1); a.shield = 0; g.hurtPlayer(a, 1e9); assert.equal(g.clean, false)
  const r = new Room('T', 1), out = []; r.join('x'.repeat(16), 'A', d => { out.push(d); return true }); r.onMsg('x'.repeat(16), { t: 'role', wing: 99 }); assert.equal(out.at(-1).list[0].wing, 0); r.onMsg('x'.repeat(16), { t: 'role', wing: 3 }); r.onMsg('x'.repeat(16), { t: 'start' }); assert.equal([...r.game.players.values()][0].bag[WORN + 3], 1)
})
test('ghép cánh: cần đủ hai bộ và vàng, không mất bộ cũ, nâng tối đa 3 bậc', () => {
  const g = new Game(4), p = g.addPlayer(1, 0); p.gold = 5000; const mix = k => g.action(1, { t: 'mix', k }), at = k => p.bag[WORN + 1 + k]
  for (const k of [6, 0, 99, -1, 'x', undefined]) mix(k); assert.equal(p.gold, 5000); g.wing(p, 1); mix(6); assert.equal(at(6), 0); g.wing(p, 0); p.gold = 89; mix(6); assert.equal(at(6), 0)
  p.gold = 5000; mix(6); assert.equal(p.gold, 4910); assert.equal(p.bag[WORN], 7); assert.deepEqual([at(0), at(1), at(6)], [1, 1, 1]); const a = p.s.aspd; mix(6); assert.equal(p.gold, 4730); assert.ok(p.s.aspd > a); mix(6); const left = p.gold; mix(6); assert.equal(at(6), 3); assert.equal(p.gold, left)
  g.wing(p, 2); g.wing(p, 3); mix(11); assert.equal(at(11), 0); mix(7); mix(8); mix(11); assert.equal(p.bag[WORN], 12)
})
test('ô cuối cây kỹ năng: 18 ô là 18 cơ chế khác nhau, và chạy với mọi vũ khí', () => {
  const ends = TREES.flatMap(t => [3, 7, 11].map(i => t.nodes[i])), names = ROLES.flatMap(r => r.weapons.flatMap(w => w.skills.map(s => s.name)))
  assert.equal(new Set(ends.flatMap(n => Object.keys(n.st))).size, 18); for (const n of ends) { assert.equal(n.max, 1); assert.ok(!names.includes(n.name), n.name) }
  const at = (role, w, i) => { const g = new Game(9), p = g.addPlayer(1, role, w); g.mons = []; g.roamT = g.questT = 99; g.nodes = g.nodes.filter(n => Math.hypot(n.x - 1700, n.y - 1600) > 400); p.x = 1700; p.y = 1600; p.tree[4] = p.tree[8] = 1; p.tree[i] = 1; g.refresh(p); return [g, p] }
  const foe = (g, x, hp = 9000) => { const m = g.spawn(4, x, 1600); m.hp = m.max = hp; m.stun = 99; return m }
  for (let w = 0; w < 3; w++) {
    { const [g, p] = at(0, w, 11); p.cds[2] = 9; g.hurtMon(foe(g, 1900, 5), 99, p); assert.equal(p.cds[2], 8) }
    { const [g, p] = at(1, w, 11); g.hurtMon(foe(g, 1900, 5), 99, p); assert.ok(g.shots.length >= 6) }
    { const [g, p] = at(3, w, 7), q = g.addPlayer(2, 0); q.x = 1750; q.y = 1600; q.cds = [9, 9, 9]; p.cds = [9, 0, 9]; g.skill(p, 1, 0, 50); assert.deepEqual(q.cds, [7, 7, 7]); assert.equal(p.cds[0], 7); assert.ok(p.cds[1] > 5) }
    { const [g, p] = at(4, w, 3), hp = p.hp; g.skill(p, 0, 0, 150); run(g, 0.5); g.hurtPlayer(p, 20); assert.equal(p.hp, hp) }
    { const [g, p] = at(4, w, 7); g.skill(p, 1, Math.PI, 0); const m = foe(g, 1900); g.hurtMon(m, 10, p); assert.equal(m.hp, 8980) }
    { const [g, p] = at(5, w, 11), hp = p.hp; g.skill(p, 2, 0, 100); g.skill(p, 2, 0, 100); assert.equal(p.hp, hp); run(g, 3.2); g.skill(p, 2, 0, 100); assert.ok(p.hp < hp * 0.7); p.hp = 20; run(g, 3.2); const now = p.hp; g.skill(p, 2, 0, 100); assert.equal(p.hp, now) }
  }
  for (let w = 0; w < 3; w++) { const seen = on => { const [g, p] = at(2, w, on ? 11 : 3); let boom = 0; const z = g.zone; g.zone = function (k, ...r) { if (k === 'bomb') boom++; return z.call(this, k, ...r) }; const st = g.stepZones; g.stepZones = function (dt) { st.call(this, dt); boom += this.ev.filter(e => e[0] === 'boom' && e[1] === 'bomb').length }; g.skill(p, 2, 0, 100); run(g, 18); return boom }; assert.ok(seen(1) > 0 && seen(0) === 0, 'Nổ Lò ' + w) }
  { const dmg = wait => { const [g, p] = at(5, 0, 7); p.last = g.time - wait; p.cds = [0, 0, 0]; const m = foe(g, 1760); g.hurtMon = (x, d) => { m.got = d }; g.skill(p, 0, 0, 0); return m.got ?? g.zones[0]?.dmg }; const a = dmg(0), b = dmg(20); assert.ok(a > 0 && Math.abs(b / a - 1.8) < 0.02) }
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

test('số liệu chiêu: có đủ cho mọi vũ khí, cấp cao không yếu đi, đặc điểm cấp 3 chạy thật', async () => {
  const { calc, facts, grown } = await import('../public/skills.js'), at = (r, w, e, k9) => { const t = Array(12).fill(0); t[4] = e; t[8] = k9; return statsOf(r, t, [], w) }
  for (let r = 0; r < 6; r++) for (let w = 0; w < 3; w++) for (let k = 0; k < 3; k++) {
    const S = arms(r, w).skills[k], a = calc(r, k, at(r, w, 1, 1), 10), b = calc(r, k, at(r, w, 3, 3), 10); assert.ok(facts(r, k, at(r, w, 1, 1), 10).length >= 2)
    for (const q in a) if (typeof a[q] === 'number') assert.ok(Number.isFinite(b[q]) && b[q] >= a[q], `${r} ${w} ${k} ${q}`)
    if (k) { assert.ok(b.top && !a.top) }
  }
  assert.equal(grown(TREES[0].nodes[0], 2), 'Giảm 12% sát thương nhận vào')
  const run = (role, k, rank, w = 0) => { const g = new Game(5), p = g.addPlayer(1, role, w); g.mons = []; p.x = 1700; p.y = 1500; p.tree[k === 1 ? 4 : 8] = rank; p.s = statsOf(role, p.tree, [], w); g.skill(p, k, 0, 60); return [g, p] }
  assert.equal(run(1, 1, 1)[0].shots.length, 1); assert.equal(run(1, 1, 3)[0].shots.length, 3); assert.equal(run(4, 1, 3)[0].shots.length, 18)
  for (const [rank, want] of [[1, false], [3, true]]) { const [g] = run(2, 1, rank); let burn = false; for (let i = 0; i < 30; i++) { g.step(); burn ||= g.zones.some(z => z.kind === 'burn') } assert.equal(burn, want) }
  const [g, p] = run(0, 2, 3, 1), m = g.spawn(4, p.x + 150, p.y); m.stun = 9; m.hp = m.max = 1e5; for (let i = 0; i < 30; i++) g.step(); assert.ok(Math.hypot(m.x - p.x, m.y - p.y) < 120)
})
