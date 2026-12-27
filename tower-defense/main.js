/* Điều khiển, bảng thông tin, âm thanh và lưu trận. */
(function () {
  'use strict';
  const G = window.Sim, R = window.Render, $ = id => document.getElementById(id);
  const cv = $('cv'), KEY = 'coloa.v1';
  const mem = { get(k, d) { try { return JSON.parse(localStorage.getItem(KEY + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch { /* bộ nhớ bị chặn thì bỏ qua */ } } };
  let S, mode = mem.get('.mode', 'vua'), playing = false, paused = false, speed = 1, auto = false, nextAt = 0, mute = mem.get('.mute', false);
  const ui = { pick: null, cell: null, sel: null };
  if (!G.MODES[mode]) mode = 'vua';

  // ---------- âm thanh ----------
  let ac; const last = {};
  function unlock() { if (mute) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume().catch(() => {}); } catch { /* không có âm thanh */ } }
  function tone(f0, f1, T, type, v) {
    const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.type = type;
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + T);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0005, t + T); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + T);
  }
  const SFX = {
    shoot: () => tone(700, 260, .07, 'triangle', .05), boom: () => tone(130, 38, .28, 'square', .07), drum: () => tone(150, 62, .35, 'sine', .16), zap: () => tone(1500, 180, .14, 'sawtooth', .035),
    die: () => tone(620, 940, .09, 'square', .025), build: () => tone(240, 420, .12, 'triangle', .12), up: () => { tone(440, 660, .14, 'triangle', .1); tone(660, 990, .3, 'triangle', .07); }, sell: () => tone(520, 300, .14, 'triangle', .1),
    leak: () => tone(220, 70, .45, 'sawtooth', .09), wave: () => { tone(294, 294, .22, 'sawtooth', .05); tone(440, 440, .5, 'sawtooth', .04); }, crow: () => { tone(520, 880, .25, 'sawtooth', .07); tone(880, 420, .7, 'sawtooth', .05); },
    power: () => { tone(200, 1200, .7, 'sine', .12); }, clear: () => { tone(523, 523, .15, 'triangle', .08); tone(784, 784, .4, 'triangle', .07); }, win: () => { [523, 659, 784].forEach(f => tone(f, f, 1.2, 'triangle', .07)); }, lose: () => tone(300, 60, 1.1, 'sawtooth', .08)
  };
  function sfx(n) { if (mute || !ac || ac.state !== 'running' || !SFX[n]) return; const now = performance.now(); if (now - (last[n] || 0) < 60) return; last[n] = now; SFX[n](); }

  // ---------- bảng bên ----------
  let toastT; function toast(s) { const e = $('toast'); e.textContent = s; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 2200); }
  const num = x => String(Math.round(x * 100) / 100).replace('.', ',');
  function statLine(k, l) {
    const s = G.TOWERS[k].lv[l], o = [`Sát thương ${s.dmg}${s.shots ? ' x ' + s.shots : ''}`, `tầm ${num(s.range)}`, `mỗi ${num(s.cd)} giây`];
    if (s.splash) o.push(`nổ rộng ${num(s.splash)}`); if (s.slow) o.push(`chậm ${Math.round(s.slow * 100)}%`); if (s.chain) o.push(`chuyền ${s.chain} con`);
    return o.join(', ');
  }
  $('shop').innerHTML = Object.entries(G.TOWERS).map(([k, t]) => `<button data-k="${k}" aria-pressed="false"><canvas aria-hidden="true"></canvas>${t.name}<b>${t.lv[0].cost}</b></button>`).join('');
  const shop = [...$('shop').children]; shop.forEach(b => R.icon(b.firstChild, b.dataset.k));
  $('modes').innerHTML = Object.entries(G.MODES).map(([k, m]) => `<button data-m="${k}">${m.name}</button>`).join('');

  function preview(w) {
    const c = {}; for (const [k, n] of G.waveOf(w)) if (n > 0) c[k] = (c[k] || 0) + n;
    return Object.entries(c).map(([k, n]) => `${n} ${G.FOES[k].name}`).join(', ');
  }
  // màn hình đầu: hiện chỉ số khởi điểm của mức đang chọn, không hiện số của cảnh nền
  function blank() {
    const m = G.MODES[mode]; put('gold', String(m.gold)); put('lives', m.lives + '/' + m.lives); put('wave', '0/' + G.WIN_WAVE); $('lives').classList.remove('low');
    for (const id of ['call', 'power', 'pause']) $(id).disabled = true;
    put('call', 'Gọi đợt 1'); put('power', 'Thần Kim Quy'); put('speed', 'Tốc độ x' + speed); $('mute').setAttribute('aria-pressed', mute); $('auto').setAttribute('aria-pressed', auto);
    for (const b of shop) { b.classList.remove('poor'); b.setAttribute('aria-pressed', false); }
    if (infoKey !== 'blank') { infoKey = 'blank'; $('info').innerHTML = '<h3>Cách chơi</h3><p>Chọn một tháp, chạm vào ô ruộng để xây, rồi gọi đợt. Quạ bay thẳng tới thành nên cần nỏ, trống hoặc rùa. Giáp gà dày dần, lúc đó dùng đá và sét.</p>'; }
  }
  let infoKey = '';
  const put = (id, v) => { const e = $(id); if (e.textContent !== v) e.textContent = v; };
  function panel() {
    if (!playing && !S.over) return blank();
    put('gold', String(S.gold)); put('lives', S.lives + '/' + S.maxLives); put('wave', S.endless ? String(S.wave) : S.wave + '/' + G.WIN_WAVE);
    $('lives').classList.toggle('low', S.lives <= S.maxLives * .3);
    for (const b of shop) { b.classList.toggle('poor', S.gold < G.TOWERS[b.dataset.k].lv[0].cost); b.setAttribute('aria-pressed', ui.pick === b.dataset.k); }
    const live = playing && !paused && !S.over, early = G.earlyBonus(S);
    $('call').disabled = !live || !G.canCall(S);
    put('call', S.queue.length ? 'Đang tràn vào' : early ? `Gọi sớm, thưởng ${early}` : `Gọi đợt ${S.wave + 1}`);
    $('power').disabled = !live || S.power > 0 || !S.foes.length; put('power', S.power > 0 ? `Kim Quy, chờ ${Math.ceil(S.power)} giây` : 'Thần Kim Quy');
    $('pause').disabled = !playing || !!S.over; put('pause', paused ? 'Tiếp tục' : 'Dừng'); $('pause').setAttribute('aria-pressed', paused);
    put('speed', 'Tốc độ x' + speed); $('auto').setAttribute('aria-pressed', auto); $('mute').setAttribute('aria-pressed', mute);

    const t = S.towers.find(q => q.id === ui.sel), key = t ? ['t', t.id, t.l, t.aim].join() : ui.pick ? 'p' + ui.pick : 'w' + S.wave + S.queue.length + (ui.cell ? 'c' : '');
    if (key === infoKey) return refresh(t); infoKey = key;
    const had = document.activeElement && $('info').contains(document.activeElement) ? document.activeElement.id : '';
    if (t) {
      const D = G.TOWERS[t.k], n = D.lv[t.l + 1];
      $('info').innerHTML = `<h3>${D.name}, cấp ${t.l + 1}</h3><p class="st">${statLine(t.k, t.l)}. Đã hạ <span id="kills"></span>.</p><p>${n ? (t.l === 1 ? D.top : 'Lên cấp: ' + statLine(t.k, t.l + 1).toLowerCase()) : 'Đã đạt cấp cao nhất.'}</p>
        <div class="row">${n ? `<button class="go" id="up">Nâng cấp ${n.cost}</button>` : ''}<button id="sell">Bán ${G.sellValue(t)}</button>${t.k === 'tr' ? '' : `<button id="aim">Nhắm: ${G.AIMS[t.aim].toLowerCase()}</button>`}</div>`;
      refresh(t); if (had && $(had)) $(had).focus();
    } else if (ui.pick) { const D = G.TOWERS[ui.pick]; $('info').innerHTML = `<h3>${D.name}</h3><p class="st">${statLine(ui.pick, 0)}.</p><p>${D.info} Chạm vào ô ruộng sáng để xây.</p>`; }
    else { const cur = S.queue.length > 0; $('info').innerHTML = `<h3>${cur ? 'Đợt ' + S.wave + ' đang tới' : 'Đợt ' + (S.wave + 1) + ' sắp tới'}</h3><p class="st">${preview(cur ? S.wave : S.wave + 1)}.</p><p>${ui.cell ? 'Đã chọn ô trống, giờ chọn một tháp ở trên để xây.' : S.towers.length ? 'Chạm vào tháp để nâng cấp hoặc bán.' : 'Chọn một tháp rồi chạm vào ô ruộng cạnh đường đất.'}</p>`; }
  }

  // Phần đổi liên tục chỉ sửa tại chỗ: dựng lại nút giữa lúc đang bấm sẽ làm mất cú bấm
  function refresh(t) { if (!t) return; put('kills', String(t.kills)); if ($('up')) $('up').disabled = S.gold < G.TOWERS[t.k].lv[t.l + 1].cost; }

  // ---------- hành động ----------
  const selT = () => S.towers.find(t => t.id === ui.sel);
  function place(k, x, y) {
    if (!playing || S.over) return;
    if (!G.canBuild(S, x, y)) return toast('Ô này không xây được');
    if (S.gold < G.TOWERS[k].lv[0].cost) return toast('Chưa đủ vàng');
    G.build(S, k, x, y); if (S.gold < G.TOWERS[k].lv[0].cost) ui.pick = null; ui.cell = null;
  }
  function choose(k) {
    if (!playing) return; ui.sel = null;
    if (ui.cell && !ui.pick && ui.cell.fixed && G.canBuild(S, ui.cell.x, ui.cell.y)) return place(k, ui.cell.x, ui.cell.y);
    ui.pick = ui.pick === k ? null : k;
  }
  function tap(x, y) {
    if (!playing || S.over) return; const t = G.towerAt(S, x, y);
    if (t) { ui.sel = ui.sel === t.id ? null : t.id; ui.pick = ui.cell = null; }
    else if (ui.pick) place(ui.pick, x, y);
    else { ui.sel = null; ui.cell = G.canBuild(S, x, y) && !(ui.cell && ui.cell.fixed && ui.cell.x === x && ui.cell.y === y) ? { x, y, fixed: true } : null; }
  }
  const call = () => { if (playing && !paused && G.canCall(S)) { save(); G.callWave(S); } };
  const doUp = () => { const t = selT(); if (t && playing && !G.upgrade(S, t)) toast(t.l === 2 ? 'Tháp đã cấp cao nhất' : 'Chưa đủ vàng'); };
  const doSell = () => { const t = selT(); if (t && playing) { G.sell(S, t); ui.sel = null; } };
  const doPower = () => { if (playing && !paused) G.usePower(S); };
  const setPause = v => { if (playing && !S.over) paused = v; };
  const setSpeed = () => { speed = speed % 3 + 1; };

  // Chỉ lưu giữa hai đợt, để tải lại không né được đợt đang thua
  function save() { if (!G.busy(S) && !S.over) mem.set('.save', { ...S, ev: [] }); }
  function begin(s) {
    S = s; playing = true; paused = false; nextAt = 0; Object.assign(ui, { pick: null, cell: null, sel: null }); R.reset(); $('menu').hidden = true; infoKey = ''; unlock();
  }
  function menu(end) {
    playing = false; $('menu').hidden = false; $('start').hidden = !!end; $('end').hidden = !end;
    if (!end) {
      const sv = mem.get('.save', null); $('resume').hidden = !(sv && sv.v === 1 && G.MODES[sv.mode]); if (!$('resume').hidden) $('resume').textContent = 'Chơi tiếp đợt ' + (sv.wave + 1);
      const b = mem.get('.best', {}); $('best').textContent = Object.keys(b).length ? 'Kỷ lục: ' + Object.keys(G.MODES).filter(k => b[k]).map(k => `${G.MODES[k].name} đợt ${b[k]}`).join(', ') : '';
      for (const m of $('modes').children) m.setAttribute('aria-pressed', m.dataset.m === mode);
    }
  }
  function finish() {
    const win = S.over === 'thang', b = mem.get('.best', {}), done = win ? S.wave : S.wave - 1, rec = done > (b[S.mode] || 0);
    if (rec) { b[S.mode] = done; mem.set('.best', b); } mem.set('.save', null);
    $('endT').textContent = win ? 'Thành đứng vững' : 'Thành thất thủ';
    $('endP').textContent = `${win ? 'Bạch Kê Tinh đã bị hạ. Thành còn ' + S.lives + ' máu, bạn' : 'Bạn'} giữ được ${done} đợt ở mức ${G.MODES[S.mode].name} và hạ ${S.kills} con.${rec ? ' Đây là kỷ lục mới.' : ''}`;
    $('endless').hidden = !win; menu(true); ($(win ? 'endless' : 'again')).focus({ preventScroll: true });
  }

  $('shop').onclick = e => { const b = e.target.closest('button'); if (b) choose(b.dataset.k); };
  $('modes').onclick = e => { const b = e.target.closest('button'); if (b) { mode = b.dataset.m; mem.set('.mode', mode); menu(); } };
  $('info').onclick = e => { const id = e.target.id; if (id === 'up') doUp(); if (id === 'sell') doSell(); if (id === 'aim') { const t = selT(), a = Object.keys(G.AIMS); if (t) t.aim = a[(a.indexOf(t.aim) + 1) % a.length]; } };
  $('play').onclick = () => begin(G.create(mode));
  $('resume').onclick = () => { const s = mem.get('.save', null); if (s) begin(s); };
  $('again').onclick = () => { S = demo(); menu(); };
  $('endless').onclick = () => { G.goEndless(S); begin(S); };
  $('call').onclick = call; $('power').onclick = doPower; $('pause').onclick = () => setPause(!paused); $('speed').onclick = setSpeed;
  $('auto').onclick = () => { auto = !auto; nextAt = 0; };
  $('mute').onclick = () => { mute = !mute; mem.set('.mute', mute); unlock(); };

  const cellOf = e => { const r = cv.getBoundingClientRect(), k = G.N / r.width; return { x: Math.min(G.N - 1, Math.max(0, Math.floor((e.clientX - r.left) * k))), y: Math.min(G.N - 1, Math.max(0, Math.floor((e.clientY - r.top) * k))) }; };
  cv.addEventListener('click', e => { const c = cellOf(e); tap(c.x, c.y); });
  cv.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && ui.pick) ui.cell = cellOf(e); });
  cv.addEventListener('pointerleave', () => { if (ui.pick) ui.cell = null; });
  addEventListener('pointerdown', unlock, true);
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || !playing) return; unlock();
    const k = e.key.toLowerCase(), onCv = document.activeElement === cv, arr = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] }[k];
    const tw = Object.keys(G.TOWERS).find(q => G.TOWERS[q].key === k);
    if (tw) choose(tw);
    else if (arr && (onCv || document.activeElement === document.body)) { const t = selT(), c = ui.cell || t || { x: 5, y: 2 }; ui.sel = null; ui.cell = { x: Math.max(0, Math.min(G.N - 1, c.x + arr[0])), y: Math.max(0, Math.min(G.N - 1, c.y + arr[1])), fixed: true }; }
    else if (k === 'enter' && onCv && ui.cell) { const { x, y } = ui.cell; if (ui.pick || G.towerAt(S, x, y)) tap(x, y); else toast('Bấm 1–4 để chọn tháp'); }
    else if (k === ' ' && document.activeElement.tagName !== 'BUTTON') call();
    else if (k === 'u') doUp(); else if (k === 'x') doSell(); else if (k === 'q') doPower(); else if (k === 'p') setPause(!paused); else if (k === 'f') setSpeed();
    else if (k === 'escape') ui.pick = ui.cell = ui.sel = null; else return;
    e.preventDefault();
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && S && G.busy(S)) setPause(true); });

  // cảnh nền của màn hình đầu: vài tháp đang đánh đợt 9
  function demo() {
    const s = G.create('de'); s.gold = 1e5;
    for (const [k, x, y, l] of [['no', 2, 2, 2], ['da', 5, 2, 1], ['ru', 7, 3, 2], ['tr', 9, 2, 1], ['no', 10, 4, 1], ['ru', 3, 5, 1], ['da', 9, 9, 2], ['no', 5, 3, 0]]) { const t = G.build(s, k, x, y); if (t) t.l = l; }
    s.wave = 8; G.callWave(s); s.lives = 1e9; for (let i = 0; i < 60 * 7; i++) G.step(s, 1 / 60); s.ev = []; return s;
  }

  function fit() { const n = Math.max(1, Math.round(cv.clientWidth * Math.min(2, devicePixelRatio || 1))); if (n !== cv.width) cv.width = cv.height = n; }
  let prev = 0, acc = 0;
  function frame(now) {
    const dt = Math.min(.05, (now - prev) / 1000 || 0); prev = now; fit();
    if (playing && !paused) {
      acc += dt * speed; while (acc >= 1 / 60) { acc -= 1 / 60; G.step(S, 1 / 60); }
      if (auto && !S.over && !G.busy(S)) { nextAt += dt; if (nextAt > 3) { nextAt = 0; call(); } } else nextAt = 0;
    } else if (!playing && !S.over && !matchMedia('(prefers-reduced-motion:reduce)').matches) { G.step(S, dt); if (!G.busy(S)) S = demo(); }
    for (const e of S.ev.splice(0)) {
      R.add(e); if (!playing) continue; sfx(e.e);
      if (e.e === 'wave') toast(e.boss ? 'Bạch Kê Tinh xuất hiện' : 'Đợt ' + e.w + (e.early ? ', thưởng gọi sớm ' + e.early : ''));
      if (e.e === 'clear') { toast(`Xong đợt ${e.w}, thưởng ${e.bonus} vàng`); save(); }
      if (e.e === 'win' || e.e === 'lose') finish();
    }
    R.draw(cv, S, playing ? ui : {}, paused ? 0 : dt); panel(); requestAnimationFrame(frame);
  }

  // Giữ trận đang chơi khi trang được cập nhật (chỉ có trên claude.ai)
  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(() => ({ S: playing ? { ...S, ev: [] } : null, speed, auto }));
  function start(d) {
    S = demo(); menu();
    if (d && d.S && d.S.v === 1) { speed = d.speed || 1; auto = !!d.auto; begin(d.S); paused = G.busy(S); }
    requestAnimationFrame(frame);
  }
  window.Game = { get S() { return S; }, ui };
  if (hot && hot.ready) hot.ready(start); else start(hot && hot.data);
})();
