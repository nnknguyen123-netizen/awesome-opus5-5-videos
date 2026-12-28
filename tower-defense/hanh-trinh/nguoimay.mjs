// người máy chơi khá, dùng chung cho kiểm tra luật và chơi thử trong trang
export const make = L => {
const order = () => L.PADS.map((p, i) => ({ i, v: (p.k ? 1.5 : 0) + 4 * Math.min(.72, p.s / L.LEN) + L.PATH.filter((q, j) => j % 6 === 0 && Math.hypot(q.x - p.x, q.z - p.z) < 5).length * .1 })).sort((a, b) => b.v - a.v).map(o => o.i);
return S => {
  const O = order(), L0 = S.team.filter(id => !L.find(S, id)).sort((a, b) => L.HERO[a].cost - L.HERO[b].cost); if (L0.length) L.deploy(S, L0[0], O.find(k => L.free(S, k)));
  if (S.heroes.length && (S.wave === 0 || S.rest < 6)) L.call(S);
  if (!L0.length || S.wave > 2) for (const h of [...S.heroes].sort((a, b) => a.lv - b.lv || L.HERO[b.id].cost - L.HERO[a.id].cost)) if (L.upgrade(S, h.id)) break;
  // né trùm và né đất phun
  const no = new Set(), esc = i => { const h = S.heroes.find(h => h.pad === i), j = O.find(k => L.free(S, k) && !no.has(k)); if (h && j != null) L.leap(S, h.id, j); }; if (S.nham) no.add(S.nham.i); for (const f of S.foes) if (f.hp > 0 && f.st === 'fire' && f.aim >= 0) no.add(f.aim);
  if (S.nham && S.nham.t < 1.7) esc(S.nham.i); for (const f of S.foes) if (f.hp > 0 && f.st === 'fire' && f.aim >= 0) { const K = f.k === 'chua' ? L.NEM : L.FIRE; if (f.a > K.lock + .05 && f.a < K.from + .2) esc(f.aim); }
  for (const h of S.heroes) { const D = L.HERO[h.id], P = L.PADS[h.pad], r = L.rangeOf(h.id, h.pad, h), see = f => f.hp > 0 && f.s > L.s0(f.ln) + 1 && (D.air || f.st === 'gate' || !(L.FOE[f.k].air || f.st === 'fly')), n = S.foes.filter(f => see(f) && Math.hypot(f.x - P.x, f.z - P.z) < r).length; if (n >= 2 || (n && S.foes.some(f => 'tuong chua bang rong'.includes(f.k) && f.hp > 0))) L.skill(S, h.id);
    if (!n && !h.act) { const t = S.foes.filter(see).sort((a, b) => b.s - a.s)[0]; if (t && t.s > P.s) { let b = -1, d = r - .5; L.PADS.forEach((p, i) => { const e = Math.hypot(p.x - t.x, p.z - t.z); if (L.free(S, i) && !no.has(i) && e < d) { d = e; b = i; } }); if (b >= 0) L.leap(S, h.id, b); } } }
};
};
export const cham = (bot, gap, t0 = 0) => { let n = t0; return S => { if (S.t < n) return; n = S.t + gap; bot(S); }; };
