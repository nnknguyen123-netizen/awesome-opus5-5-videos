// người máy chơi khá, dùng chung cho kiểm tra luật và chơi thử trong trang
export const ORDER = [2, 3, 5, 4, 1, 0];
export const make = L => {
// người chơi khá: đặt tướng rẻ trước, gọi đợt, né lửa, dùng chiêu khi có quái, nâng tướng mạnh
const good = S => {
  const L0 = S.team.filter(id => !L.find(S, id)).sort((a, b) => L.HERO[a].cost - L.HERO[b].cost); if (L0.length) { const i = ORDER.find(k => L.free(S, k)); L.deploy(S, L0[0], i); }
  if (S.heroes.length && (S.wave === 0 || S.rest < 6)) L.call(S);
  if (!L0.length || S.wave > 2) for (const h of [...S.heroes].sort((a, b) => a.lv - b.lv || L.HERO[b.id].cost - L.HERO[a.id].cost)) if (L.upgrade(S, h.id)) break;
  const r = S.foes.find(f => f.k === 'rong' && f.hp > 0 && f.st === 'fire' && f.a > 2.05 && f.a < 3); if (r && r.aim >= 0) { const h = S.heroes.find(h => h.pad === r.aim); const i = ORDER.find(k => L.free(S, k)); if (h && i != null) L.leap(S, h.id, i); }
  for (const h of S.heroes) { const D = L.HERO[h.id], n = S.foes.filter(f => f.hp > 0 && f.s > 1 && Math.hypot(f.x - L.PADS[h.pad].x, f.z - L.PADS[h.pad].z) < D.range).length; if (n >= 2 || (n && S.foes.some(f => f.k !== 'orc' && f.hp > 0))) L.skill(S, h.id);
    // không còn việc thì nhảy theo đám quái
    if (!n && !h.act) { const t = S.foes.filter(f => f.hp > 0 && f.s > 1 && f.st !== 'fly').sort((a, b) => b.s - a.s)[0]; if (t && t.s > L.PADS[h.pad].s) { let b = -1, d = D.range - .5; L.PADS.forEach((p, i) => { const e = Math.hypot(p.x - t.x, p.z - t.z); if (L.free(S, i) && e < d) { d = e; b = i; } }); if (b >= 0) L.leap(S, h.id, b); } } }
};
return good; };
