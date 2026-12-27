// Chạy: node --test tower-defense/test/
const test = require('node:test'), assert = require('node:assert'), G = require('../sim.js');

// Ô trống xếp theo độ dài đường nằm trong tầm 2.6
const spots = [];
for (let x = 0; x < G.W; x++) for (let y = 0; y < G.H; y++) if (G.canBuild(G.create('vua'), x, y)) {
  let c = 0; for (let d = 0; d < G.LEN; d += .25) { const p = G.posAt(d); if (Math.hypot(p.x - x, p.y - y) <= 2.6) c++; }
  spots.push({ x, y, c });
}
spots.sort((a, b) => b.c - a.c);

// Bot: theo một thứ tự xây cố định, nâng cấp khi đủ vàng
function play(mode, order, { power = true, maxTowers = 22, until = G.WIN_WAVE } = {}) {
  const S = G.create(mode); let i = 0, log = [];
  while (!S.over && S.t < 5000) {
    for (;;) {
      const up = S.towers.filter(t => t.l < 2).sort((a, b) => a.l - b.l || a.id - b.id)[0];
      if (S.towers.length < maxTowers && (S.towers.length < 5 || i % 2 === 0 || !up)) {
        const k = order[S.towers.length % order.length], p = spots.find(p => G.canBuild(S, p.x, p.y));
        if (S.gold < G.TOWERS[k].lv[0].cost) break; G.build(S, k, p.x, p.y); i++;
      } else if (up && G.upgrade(S, up)) i++; else break;
    }
    if (!G.busy(S)) { log.push(S.lives); G.callWave(S); }
    if (power && S.foes.length > 7) G.usePower(S);
    for (let k = 0; k < 15; k++) G.step(S, 1 / 60);
    S.ev.length = 0;
    assert.ok(Number.isFinite(S.gold) && S.gold >= 0);
  }
  return { over: S.over, wave: S.wave, lives: S.lives, gold: S.gold, t: Math.round(S.t), log: log.join(' ') };
}
const MIX = ['cung', 'phao', 'phep', 'cung', 'bang', 'phep', 'cung'];
module.exports = { play, MIX };

test('đường đi không đè lên ô xây được', () => { for (const c of G.ROAD) { const [x, y] = c.split(',').map(Number); assert.ok(!G.canBuild(G.create('de'), x, y)); } });
test('mua, nâng, bán đúng số vàng', () => {
  const S = G.create('vua'), t = G.build(S, 'cung', 2, 2);
  assert.equal(S.gold, 160); assert.equal(G.build(S, 'cung', 2, 2), null);
  assert.ok(G.upgrade(S, t)); assert.equal(S.gold, 95); assert.ok(!G.upgrade(S, t));
  G.sell(S, t); assert.equal(S.gold, 95 + Math.floor(125 * .7)); assert.equal(S.towers.length, 0);
});
test('không xây gì thì thua', () => { const S = G.create('de'); while (!S.over && S.t < 3000) { if (!G.busy(S)) G.callWave(S); G.step(S, 1 / 30); } assert.equal(S.over, 'thua'); });
test('đại bác không bắn được quái bay', () => {
  const S = G.create('vua'); S.gold = 9e3; S.wave = 4; for (const p of spots.slice(0, 20)) G.build(S, 'phao', p.x, p.y);
  G.callWave(S); S.queue = S.queue.filter(q => q.k === 'doi'); const n = S.queue.length;
  while (G.busy(S) && !S.over) G.step(S, 1 / 60); assert.equal(S.lives, 20 - n);
});
test('trạng thái đi qua JSON vẫn chạy tiếp y hệt', () => {
  let a = G.create('vua'); G.build(a, 'cung', 2, 2); G.build(a, 'phep', 5, 2); G.callWave(a);
  for (let i = 0; i < 400; i++) G.step(a, 1 / 60); const b = JSON.parse(JSON.stringify(a));
  for (let i = 0; i < 900; i++) { G.step(a, 1 / 60); G.step(b, 1 / 60); } assert.deepEqual(JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(b)));
});
test('gọi sớm không thiệt hơn chờ hết đợt', () => {
  const S = G.create('vua'); G.callWave(S); while (S.queue.length) G.step(S, 1 / 60);
  const g = S.gold, b = G.earlyBonus(S); assert.ok(b > 24); G.callWave(S); assert.equal(S.gold, g + b); assert.equal(S.wave, 2);
});
test('đội hình pha trộn thắng được mức Dễ và Vừa', () => { for (const m of ['de', 'vua']) assert.equal(play(m, MIX).over, 'thang', m); });
test('chỉ dùng một loại tháp thì không thắng nổi mức Khó', () => { for (const k of ['cung', 'phao', 'bang']) assert.equal(play('kho', [k]).over, 'thua', k); });
