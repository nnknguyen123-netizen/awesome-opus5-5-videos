/* Luật triệu hồi. Không đụng tới giao diện, trạng thái là JSON thuần. Chỉ dùng ngọc kiếm trong game. */
(function (root) {
  'use strict';
  const RANKS = ['SSS', 'SS', 'S', 'A', 'B', 'C'];
  const RATE = { SSS: .01, SS: .025, S: .07, A: .15, B: .3, C: .445 };
  const COST = { 1: 100, 10: 900 };
  const PITY = { A: 10, SS: 40, SSS: 80 };            // chậm nhất sau bấy nhiêu lượt sẽ có tướng bậc này trở lên
  const SHARD = { SSS: 100, SS: 40, S: 15, A: 5, B: 2, C: 1 };
  const PRICE = { SSS: 1000, SS: 400, S: 150, A: 50, B: 20, C: 10 };
  // mảnh để nâng lên 2, 3, 4, 5 sao
  const NANG = { SSS: [250, 400, 800, 1400], SS: [150, 240, 400, 650], S: [60, 100, 150, 220], A: [20, 35, 55, 80], B: [10, 16, 25, 40], C: [5, 8, 12, 20] };
  const MAX_STAR = 5;
  const HEROES = {
    ignar: 'SSS', volkar: 'SS', seraphine: 'SS', yselda: 'S', vesna: 'S', torvald: 'A', borin: 'A', elara: 'B', roland: 'B', finn: 'C', mira: 'C', tobin: 'C',
    morwen: 'SSS', kaelis: 'SS', raiden: 'S', freya: 'A', gideon: 'B', lyra: 'C', pyrra: 'SS', zaira: 'S', malrik: 'A', halvar: 'B'
  };
  const of = r => Object.keys(HEROES).filter(k => HEROES[k] === r);
  const fresh = () => ({ gems: 3000, shards: 0, own: {}, miss: { A: 0, SS: 0, SSS: 0 }, total: 0 });
  function rollRank(st, rnd) {
    if (st.miss.SSS + 1 >= PITY.SSS) return 'SSS';
    let u = rnd(), r = 'C';
    for (const k of RANKS) { if (u < RATE[k]) { r = k; break; } u -= RATE[k]; }
    if (st.miss.SS + 1 >= PITY.SS && RANKS.indexOf(r) > 1) return 'SS';
    if (st.miss.A + 1 >= PITY.A && RANKS.indexOf(r) > 3) return 'A';
    return r;
  }
  function gain(st, id) {
    const h = HEROES[id], old = st.own[id];
    if (!old) { st.own[id] = 1; return { id, rank: h, isNew: true, star: 1, shards: 0 }; }
    const m = SHARD[h] * (old < MAX_STAR ? 1 : 2);     // đã đủ 5 sao thì trùng được gấp đôi mảnh
    if (old < MAX_STAR) st.own[id]++;
    st.shards += m;
    return { id, rank: h, isNew: false, star: st.own[id], cu: old, shards: m };
  }
  function pull(st, n, rnd = Math.random) {
    if (!COST[n] || st.gems < COST[n]) return null;
    st.gems -= COST[n]; const out = [];
    for (let i = 0; i < n; i++) {
      const r = rollRank(st, rnd), k = RANKS.indexOf(r), L = of(r); st.total++;
      st.miss.SSS = k <= 0 ? 0 : st.miss.SSS + 1; st.miss.SS = k <= 1 ? 0 : st.miss.SS + 1; st.miss.A = k <= 3 ? 0 : st.miss.A + 1;
      out.push(gain(st, L[Math.min(L.length - 1, Math.floor(rnd() * L.length))]));
    }
    return out;
  }
  function redeem(st, id) { const p = PRICE[HEROES[id]]; if (!p || st.own[id] || st.shards < p) return null; st.shards -= p; return gain(st, id); }
  const giaNang = (st, id) => (st.own[id] && NANG[HEROES[id]][st.own[id] - 1]) || null;
  function nang(st, id) { const p = giaNang(st, id); if (!p || st.shards < p) return null; const cu = st.own[id]; st.shards -= p; st.own[id]++; return { id, rank: HEROES[id], isNew: false, star: cu + 1, cu, shards: 0, nang: 1 }; }
  // quà phá đảo: tướng SSS, có rồi thì thêm một sao, đủ sao rồi thì ra mảnh
  function qua(st, id) { return gain(st, id); }
  // dữ liệu lưu có thể hỏng hoặc bị sửa tay
  function load(x) { const s = fresh(), n = (v, d) => Number.isFinite(v) && v >= 0 ? Math.floor(v) : d; if (!x || typeof x !== 'object') return s; s.gems = n(x.gems, s.gems); s.shards = n(x.shards, 0); s.total = n(x.total, 0); for (const k in s.miss) s.miss[k] = Math.min(PITY[k] - 1, n(x.miss && x.miss[k], 0)); for (const k in HEROES) { const v = n(x.own && x.own[k], 0); if (v) s.own[k] = Math.min(MAX_STAR, v); } return s; }
  const API = { RANKS, RATE, COST, PITY, SHARD, PRICE, NANG, MAX_STAR, HEROES, of, fresh, pull, redeem, giaNang, nang, qua, load };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.TrieuHoi = API;
})(typeof window !== 'undefined' ? window : globalThis);
