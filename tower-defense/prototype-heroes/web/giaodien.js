// Giao diện: danh sách tướng, triệu hồi, đổi mảnh
import { Stage, goiTuong } from './tuong.js'; import { taoNghiLe } from './nghile.js'; import { get } from './goi.js'; import { T, R, cv } from './canh.js';
const { HERO, INK } = Stage, G = window.TrieuHoi, $ = i => document.getElementById(i), KEY = 'td-tuong-v1', vn = n => n.toLocaleString('vi-VN');
let st; try { const x = JSON.parse(localStorage.getItem(KEY)); st = G.load(x); if (!x) st.own = { elara: 1, finn: 1 }; } catch { st = G.load(null); st.own = { elara: 1, finn: 1 }; }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { } };
const ids = G.RANKS.flatMap(G.of), stars = n => '★'.repeat(n), rk = id => G.HEROES[id];
let cur = 'ignar', want = 0, xemSao = 1, close = true, busy = false;
const card = (id, extra = '', cls = '', tag = 'button', sao = 0) => `<${tag} class="card ${cls}" data-id="${id}" style="--k:${INK[rk(id)]}" ${tag === 'button' ? `aria-label="${HERO[id].name}, bậc ${rk(id)}${st.own[id] ? '' : ', chưa có'}"` : ''}><img src="anh/${id}${(sao || st.own[id]) >= 5 ? 5 : ''}.jpg" alt=""><b>${rk(id)}</b>${extra}</${tag}>`;
const TENHANG = { SSS: 'Huyền thoại', SS: 'Sử thi', S: 'Anh hùng', A: 'Tinh nhuệ', B: 'Dũng sĩ', C: 'Lính mới' };
function draw() {
  $('gems').textContent = vn(st.gems); $('shards').textContent = vn(st.shards);
  $('list').innerHTML = G.RANKS.map(r => `<h3 class="hang" style="--k:${INK[r]}"><b>${r}</b><strong>${TENHANG[r]}</strong><span>${G.of(r).filter(id => st.own[id]).length}/${G.of(r).length}</span></h3>` + G.of(r).map(id => card(id, `<i>${st.own[id] ? `<em>${stars(st.own[id])}</em>` : ''}${HERO[id].name}</i>`, (st.own[id] ? '' : 'no') + (id === cur ? ' on' : ''))).join('')).join('');
  const h = HERO[cur], own = st.own[cur], price = G.PRICE[rk(cur)]; $('flag').textContent = rk(cur); $('flag').className = 'flag rk' + (rk(cur).length > 2 ? ' l3' : ''); $('flag').style.setProperty('--k', INK[rk(cur)]); $('name').textContent = h.name; $('title').textContent = h.title + (own ? ' ' + stars(own) : ', chưa có');
  for (const b of $('dang').children) { const n = +b.dataset.s; b.setAttribute('aria-pressed', n === xemSao); b.classList.toggle('co', n <= Stage.dangSao(own || 1)); }
  $('sk').textContent = xemSao === 5 ? h.skill5 : h.skill + (xemSao === 3 ? ' cường hóa' : ''); $('meta').textContent = `${h.role}, hồi chiêu ${h.cd} giây`; $('desc').textContent = xemSao === 5 ? h.nam : xemSao === 3 ? h.desc + ' ' + h.ba : h.desc; { const p = own ? G.giaNang(st, cur) : price; $('get').hidden = !p; $('get').disabled = st.shards < p; $('get').textContent = own ? `Nâng ${h.name} lên ${own + 1} sao, ${vn(p || 0)} mảnh` : `Đổi ${vn(p)} mảnh lấy ${h.name}`; }
  $('rows').innerHTML = G.RANKS.map(r => `<div class="r" style="--k:${INK[r]}"><span class="rk">${r}</span><u><span style="width:${G.RATE[r] / .45 * 100}%"></span></u><s>${(G.RATE[r] * 100).toLocaleString('vi-VN')}%</s></div>`).join('');
  $('pity').innerHTML = [['SSS', 'SSS', 'SSS'], ['SS', 'SS', 'SS trở lên'], ['A', 'A', 'A trở lên']].map(([k, , t]) => `<span>Chắc chắn có bậc ${t} trong <b>${G.PITY[k] - st.miss[k]}</b> lượt nữa</span>`).join('');
  $('x1').disabled = busy || st.gems < 100; $('x10').disabled = busy || st.gems < 900;
}
const say = t => { $('msg').hidden = !t; $('msg').textContent = t; };
Stage.onload = (id, k) => { if (String(want).startsWith(id) && k < 1) say(`Đang tải ${HERO[id].name} ${Math.round(k * 100)}%`); };
async function pick(id, sao) { cur = id; xemSao = Stage.dangSao(sao || st.own[id] || 1); const w = want = id + xemSao; draw(); try { const stale = () => want !== w; await Stage.show(id, { stale, sao: xemSao }); if (!stale()) { say(''); Stage.mode(close ? 'view' : 'fight'); return true; } } catch (e) { if (want === w) say(`Không tải được ${HERO[id].name}. Bấm lại vào tướng để thử lại.`); } }
const setClose = v => { close = v; $('near').textContent = v ? 'Xem trận' : 'Xem gần'; Stage.mode(v ? 'view' : 'fight'); };
$('list').onclick = e => { const c = e.target.closest('.card'); if (c && !busy) { pick(c.dataset.id); $('list').querySelector(`[data-id=${c.dataset.id}]`)?.focus({ preventScroll: true }); } };
$('skill').onclick = () => { if (Stage.busy()) return; setClose(false); Stage.skill(); }; $('hit').onclick = () => { if (Stage.busy()) return; setClose(false); Stage.attack(); }; $('near').onclick = () => setClose(!close); $('dang').onclick = e => { const b = e.target.closest('button'); if (b && !busy) pick(cur, +b.dataset.s); };
const anhTranh = () => `anh/tranh-${cur}${xemSao === 5 ? 5 : ''}.jpg`;
function moTranh() { if (busy) return; const h = HERO[cur]; $('tranh').style.setProperty('--k', INK[rk(cur)]); $('tranh').style.setProperty('--ks', '#ffd45a'); $('trk').textContent = rk(cur); $('tten').textContent = `${h.name}, ${h.title}`; $('timg').alt = `Tranh ${h.name}`; $('timg').src = anhTranh(); $('tranh').hidden = false; $('dong').focus({ preventScroll: true }); }
const dongTranh = () => { if ($('tranh').hidden) return; $('tranh').hidden = true; $('xt').focus({ preventScroll: true }); };
$('xt').onclick = moTranh; $('dong').onclick = dongTranh; $('tranh').onclick = e => { if (e.target === $('tranh')) dongTranh(); }; addEventListener('keydown', e => { if (e.key === 'Escape') dongTranh(); });
const tab = n => { for (const i of [1, 2]) { $('t' + i).setAttribute('aria-selected', i === n); $('p' + i).hidden = i !== n; } }; $('t1').onclick = () => tab(1); $('t2').onclick = () => tab(2);
$('more').onclick = () => { st.gems += 3000; save(); draw(); };
$('get').onclick = () => { const g = st.own[cur] ? G.nang(st, cur) : G.redeem(st, cur); if (g) { save(); reveal([g]); } };
const wait = s => new Promise(r => setTimeout(r, s * 1000)), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const LE = taoNghiLe({ T, R, cv, get, lay: goiTuong, ten: id => ({ ten: HERO[id].name, hieu: HERO[id].title }) });
async function reveal(out) {
  busy = true; const best = [...out].sort((a, b) => G.RANKS.indexOf(a.rank) - G.RANKS.indexOf(b.rank) || b.isNew - a.isNew)[0], c = INK[best.rank]; draw(); $('act').hidden = $('who').hidden = true; say(''); want = best.id; xemSao = Stage.dangSao(best.star); Stage.hide(); Stage.mode('summon', true);
  if (!calm) await LE.chay(out);
  try { await Stage.show(best.id, { sao: best.star }); say(''); Stage.appear(c); cur = best.id; draw(); $('who').hidden = false; } catch { say('Tướng đã vào kho nhưng chưa tải được hình.'); }
  await wait(.6); say(''); $('cards').className = out.length === 1 ? 'one' : ''; $('cards').innerHTML = out.map(o => card(o.id, (o.isNew ? '<q>Mới</q>' : o.star > o.cu && o.star === 3 ? '<q>Vũ khí mới</q>' : o.star > o.cu && o.star === 5 ? '<q>Giáp mới</q>' : o.nang ? `<q>${o.star} sao</q>` : `<q>+${o.shards}</q>`) + `<i><em>${stars(o.star)}</em>${HERO[o.id].name}</i>`, '', 'div', o.star)).join(''); [...$('cards').children].forEach((e, i) => e.style.animationDelay = i * .07 + 's'); $('res').hidden = false; $('ok').focus({ preventScroll: true });
}
$('ok').onclick = () => { $('res').hidden = true; $('act').hidden = $('who').hidden = false; busy = false; close = false; draw(); setClose(true); if (!Stage.hero()) pick(cur); };
const spin = n => { if (busy) return; const out = G.pull(st, n); if (out) { save(); reveal(out); } }; $('x1').onclick = () => spin(1); $('x10').onclick = () => spin(10);
draw(); let last = 0; const loop = t => { const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; if (dt && !window.PAUSE) { if (LE.on) LE.khung(dt); else { Stage.update(dt); Stage.render(dt); } } requestAnimationFrame(loop); }; requestAnimationFrame(loop);
Stage.mode('view', true); pick(cur); window.Stage = Stage; window.LE = LE;
