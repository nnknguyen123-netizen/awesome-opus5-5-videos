/* Luật triệu hồi. Không đụng tới giao diện, trạng thái là JSON thuần. Chỉ dùng ngọc kiếm trong game. */
(function (root) {
  'use strict';
  const RANKS = ['SSS', 'SS', 'S', 'A', 'B', 'C'];
  const RATE = { SSS: .005, SS: .025, S: .07, A: .15, B: .3, C: .45 };
  const COST = { 1: 100, 10: 900 };
  const PITY = { A: 10, SS: 50, SSS: 120 };            // chậm nhất sau bấy nhiêu lượt sẽ có tướng bậc này trở lên
  const SHARD = { SSS: 100, SS: 40, S: 15, A: 5, B: 2, C: 1 };
  const PRICE = { SSS: 1000, SS: 400, S: 150, A: 50, B: 20, C: 10 };
  const MAX_STAR = 5;
  const HEROES = {
    ignar: 'SSS', volkar: 'SS', seraphine: 'SS', yselda: 'S', vesna: 'S', torvald: 'A', borin: 'A', elara: 'B', roland: 'B', finn: 'C', mira: 'C', tobin: 'C'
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
    if (old < MAX_STAR) st.own[id]++;
    st.shards += SHARD[h];
    return { id, rank: h, isNew: false, star: st.own[id], cu: old, shards: SHARD[h] };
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
  // dữ liệu lưu có thể hỏng hoặc bị sửa tay
  function load(x) { const s = fresh(), n = (v, d) => Number.isFinite(v) && v >= 0 ? Math.floor(v) : d; if (!x || typeof x !== 'object') return s; s.gems = n(x.gems, s.gems); s.shards = n(x.shards, 0); s.total = n(x.total, 0); for (const k in s.miss) s.miss[k] = Math.min(PITY[k] - 1, n(x.miss && x.miss[k], 0)); for (const k in HEROES) { const v = n(x.own && x.own[k], 0); if (v) s.own[k] = Math.min(MAX_STAR, v); } return s; }
  const API = { RANKS, RATE, COST, PITY, SHARD, PRICE, MAX_STAR, HEROES, of, fresh, pull, redeem, load };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.TrieuHoi = API;
})(typeof window !== 'undefined' ? window : globalThis);
