/* Điều khiển, bảng thông tin, âm thanh và lưu trận. */
(function () {
  'use strict';
  const G = window.Sim, V = window.View, $ = id => document.getElementById(id);
  const cv = $('cv'), KEY = 'thanhtri.v2';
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
    shoot: () => tone(700, 260, .07, 'triangle', .05), boom: () => tone(130, 38, .28, 'square', .07), frost: () => tone(1900, 900, .25, 'sine', .035), zap: () => tone(1500, 180, .14, 'sawtooth', .035),
    die: () => tone(330, 120, .12, 'square', .03), build: () => tone(240, 420, .12, 'triangle', .12), up: () => { tone(440, 660, .14, 'triangle', .1); tone(660, 990, .3, 'triangle', .07); }, sell: () => tone(520, 300, .14, 'triangle', .1),
    leak: () => tone(220, 70, .45, 'sawtooth', .09), wave: () => { tone(294, 294, .22, 'sawtooth', .05); tone(440, 440, .5, 'sawtooth', .04); }, roar: () => { tone(170, 60, .9, 'sawtooth', .11); tone(95, 40, 1.1, 'square', .06); },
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
  $('shop').innerHTML = Object.entries(G.TOWERS).map(([k, t]) => `<button data-k="${k}" aria-pressed="false">${t.name}<b>${t.lv[0].cost}</b></button>`).join('');
  const shop = [...$('shop').children];
  $('modes').innerHTML = Object.entries(G.MODES).map(([k, m]) => `<button data-m="${k}">${m.name}</button>`).join('');

  function preview(w) {
    const c = {}; for (const [k, n] of G.waveOf(w)) if (n > 0) c[k] = (c[k] || 0) + n;
    return Object.entries(c).map(([k, n]) => `${n} ${G.FOES[k].name}`).join(', ');
  }
  let infoKey = null;
  const put = (id, v) => { const e = $(id); if (e.textContent !== v) e.textContent = v; };
  function panel() {
    put('gold', String(S.gold)); put('lives', S.lives + '/' + S.maxLives); put('wave', S.endless ? String(S.wave) : S.wave + '/' + G.WIN_WAVE);
    $('lives').classList.toggle('low', S.lives <= S.maxLives * .3);
    for (const b of shop) { b.classList.toggle('poor', S.gold < G.TOWERS[b.dataset.k].lv[0].cost); b.setAttribute('aria-pressed', ui.pick === b.dataset.k); }
    const live = playing && !paused && !S.over, early = G.earlyBonus(S);
    $('call').disabled = !live || !G.canCall(S);
    put('call', S.queue.length ? 'Đang tràn vào' : early ? `Gọi sớm, thưởng ${early}` : `Gọi đợt ${S.wave + 1}`);
    $('power').disabled = !live || S.power > 0 || !S.foes.length; put('power', S.power > 0 ? `Bão tuyết, ${Math.ceil(S.power)} giây` : 'Bão tuyết');
    $('pause').disabled = !playing || !!S.over; put('pause', paused ? 'Tiếp tục' : 'Dừng'); $('pause').setAttribute('aria-pressed', paused);
    put('speed', 'x' + speed); $('auto').setAttribute('aria-pressed', auto); $('mute').setAttribute('aria-pressed', mute);

    put('next', ui.pick ? G.TOWERS[ui.pick].info : S.queue.length ? 'Đang tới: ' + preview(S.wave) : 'Đợt ' + (S.wave + 1) + ': ' + preview(S.wave + 1));
    const t = S.towers.find(q => q.id === ui.sel), key = t ? ['t', t.id, t.l, t.aim].join() : ui.pick ? 'p' + ui.pick : ui.cell ? 'c' : S.wave || S.towers.length ? '' : 'first';
    if (key === infoKey) return refresh(t); infoKey = key; $('info').className = t ? 'info t' : 'info';
    const had = document.activeElement && $('info').contains(document.activeElement) ? document.activeElement.id : '';
    if (t) {
      const D = G.TOWERS[t.k], n = D.lv[t.l + 1];
      $('info').innerHTML = `<h3>${D.name}, cấp ${t.l + 1}</h3><p class="st">${statLine(t.k, t.l)}. Đã hạ <span id="kills"></span>.</p><p>${n ? (t.l === 1 ? D.top : 'Lên cấp: ' + statLine(t.k, t.l + 1).toLowerCase()) : 'Đã đạt cấp cao nhất.'}</p>
        <div class="row">${n ? `<button class="go" id="up">Nâng cấp ${n.cost}</button>` : ''}<button id="sell">Bán ${G.sellValue(t)}</button>${t.k === 'bang' ? '' : `<button id="aim">Nhắm: ${G.AIMS[t.aim].toLowerCase()}</button>`}<button id="close">Đóng</button></div>`;
      refresh(t); if (had && $(had)) $(had).focus();
    } else if (ui.pick) { const D = G.TOWERS[ui.pick]; $('info').innerHTML = `<h3>${D.name}</h3><p class="st">${statLine(ui.pick, 0)}.</p><p>${D.info} Chạm vào ô sáng để xây.</p>`; }
    else $('info').innerHTML = key === 'c' ? '<h3>Ô trống</h3><p>Chọn một tháp bên dưới để xây ở đây.</p>' : key ? '<h3>Bắt đầu</h3><p>Chọn một tháp rồi chạm vào ô cỏ cạnh đường. Quái bay đi thẳng tới lâu đài, đại bác không bắn được chúng.</p>' : '';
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
    S = s; playing = true; paused = false; nextAt = 0; Object.assign(ui, { pick: null, cell: null, sel: null }); V.reset(); $('menu').hidden = true; document.body.classList.remove('menu'); infoKey = null; unlock();
  }
  function menu(end) {
    playing = false; $('menu').hidden = false; document.body.classList.add('menu'); $('start').hidden = !!end; $('end').hidden = !end;
    if (!end) {
      const sv = mem.get('.save', null); $('resume').hidden = !(sv && sv.v === 2 && G.MODES[sv.mode]); if (!$('resume').hidden) $('resume').textContent = 'Chơi tiếp đợt ' + (sv.wave + 1);
      const b = mem.get('.best', {}); $('best').textContent = Object.keys(b).length ? 'Kỷ lục: ' + Object.keys(G.MODES).filter(k => b[k]).map(k => `${G.MODES[k].name} đợt ${b[k]}`).join(', ') : '';
      for (const m of $('modes').children) m.setAttribute('aria-pressed', m.dataset.m === mode);
    }
  }
  function finish() {
    const win = S.over === 'thang', b = mem.get('.best', {}), done = win ? S.wave : S.wave - 1, rec = done > (b[S.mode] || 0);
    if (rec) { b[S.mode] = done; mem.set('.best', b); } mem.set('.save', null);
    $('endT').textContent = win ? 'Thành đứng vững' : 'Thành thất thủ';
    $('endP').textContent = `${win ? 'Rồng Đỏ đã bị hạ. Thành còn ' + S.lives + ' máu, bạn' : 'Bạn'} giữ được ${done} đợt ở mức ${G.MODES[S.mode].name} và hạ ${S.kills} con.${rec ? ' Đây là kỷ lục mới.' : ''}`;
    $('endless').hidden = !win; menu(true); ($(win ? 'endless' : 'again')).focus({ preventScroll: true });
  }

  $('shop').onclick = e => { const b = e.target.closest('button'); if (b) choose(b.dataset.k); };
  $('modes').onclick = e => { const b = e.target.closest('button'); if (b) { mode = b.dataset.m; mem.set('.mode', mode); menu(); } };
  $('info').onclick = e => { const id = e.target.id; if (id === 'up') doUp(); if (id === 'sell') doSell(); if (id === 'close') ui.sel = null; if (id === 'aim') { const t = selT(), a = Object.keys(G.AIMS); if (t) t.aim = a[(a.indexOf(t.aim) + 1) % a.length]; } };
  $('play').onclick = () => { begin(G.create(mode)); toast('Chọn tháp, rồi chạm vào ô cỏ cạnh đường'); };
  $('resume').onclick = () => { const s = mem.get('.save', null); if (s) begin(s); };
  $('again').onclick = () => { S = demo(); V.reset(); menu(); };
  $('endless').onclick = () => { G.goEndless(S); begin(S); };
  $('call').onclick = call; $('power').onclick = doPower; $('pause').onclick = () => setPause(!paused); $('speed').onclick = setSpeed;
  $('auto').onclick = () => { auto = !auto; nextAt = 0; };
  $('mute').onclick = () => { mute = !mute; mem.set('.mute', mute); unlock(); };

  // Chạm nhanh = chọn ô, kéo = xoay camera, chụm hai ngón hoặc lăn chuột = phóng to
  const pts = new Map(); let moved = 0, pinch = 0;
  cv.addEventListener('pointerdown', e => { pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 1) moved = 0; pinch = 0; try { cv.setPointerCapture(e.pointerId); } catch { /* con trỏ đã nhả */ } });
  cv.addEventListener('pointermove', e => {
    const p = pts.get(e.pointerId);
    if (!p) { if (playing && ui.pick && e.pointerType === 'mouse') ui.cell = V.pick(e.clientX, e.clientY); return; }
    const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; if (!playing) return;
    if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) V.zoom(pinch / d, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); pinch = d; moved = 99; return; }
    const was = moved; moved += Math.hypot(dx, dy); if (was > 9) V.turn(dx, dy);
  });
  const lift = e => { if (!pts.delete(e.pointerId)) return; pinch = 0; if (e.type === 'pointerup' && !pts.size && moved <= 9 && playing) { const c = V.pick(e.clientX, e.clientY, !ui.pick); if (c) tap(c.x, c.y); } };
  cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift);
  cv.addEventListener('pointerleave', () => { if (ui.pick && !pts.size) ui.cell = null; });
  cv.addEventListener('wheel', e => { e.preventDefault(); if (playing) V.zoom(Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * .0025), e.clientX, e.clientY); }, { passive: false });
  $('view').onclick = V.home;
  addEventListener('pointerdown', unlock, true);
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || !playing) return; unlock();
    const k = e.key.toLowerCase(), onCv = document.activeElement === cv, arr = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] }[k];
    const tw = Object.keys(G.TOWERS).find(q => G.TOWERS[q].key === k);
    if (tw) choose(tw);
    else if (arr && (onCv || document.activeElement === document.body)) { const t = selT(), c = ui.cell || t || { x: 5, y: 6 }, q = Math.round((V.orbit.home + V.orbit.az) / (Math.PI / 2)), mv = [[arr[0], arr[1]], [arr[1], -arr[0]], [-arr[0], -arr[1]], [-arr[1], arr[0]]][((q % 4) + 4) % 4]; ui.sel = null; ui.cell = { x: Math.max(0, Math.min(G.W - 1, c.x + mv[0])), y: Math.max(0, Math.min(G.H - 1, c.y + mv[1])), fixed: true }; }
    else if (k === 'enter' && onCv && ui.cell) { const { x, y } = ui.cell; if (ui.pick || G.towerAt(S, x, y)) tap(x, y); else toast('Bấm 1–4 để chọn tháp'); }
    else if (k === ' ' && document.activeElement.tagName !== 'BUTTON') call();
    else if (k === 'u') doUp(); else if (k === 'x') doSell(); else if (k === 'q') doPower(); else if (k === 'p') setPause(!paused); else if (k === 'f') setSpeed(); else if (k === 'v') V.home();
    else if (k === 'escape') ui.pick = ui.cell = ui.sel = null; else return;
    e.preventDefault();
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && S && G.busy(S)) setPause(true); });

  // cảnh nền của màn hình đầu: quái đã tới gần lâu đài
  function demo() {
    const s = G.create('de'); s.gold = 1e5;
    for (const [k, x, y, l] of [['cung', 10, 5, 2], ['phep', 12, 5, 2], ['bang', 8, 5, 1], ['phao', 11, 3, 2], ['cung', 8, 3, 1], ['phao', 8, 8, 1], ['cung', 14, 4, 2], ['phep', 6, 4, 1], ['bang', 3, 6, 1]]) { const t = G.build(s, k, x, y); if (t) t.l = l; }
    s.wave = 8; G.callWave(s); s.lives = 1e9; for (let i = 0; i < 60 * 12; i++) G.step(s, 1 / 60); s.foes.forEach((f, i) => { f.hp = f.max *= 6; if (!G.FOES[f.k].fly) f.d = Math.max(4, G.LEN - 5 - i * 1.1); }); s.ev = []; return s;
  }

  // phần màn hình không bị giao diện che, camera canh bàn chơi vào đúng khoảng này
  function free() {
    const w = innerWidth, h = innerHeight; if (!playing) return w > h ? { x: w * .36, y: 0, w: w * .64, h } : { x: 0, y: 0, w, h: h * .55 };
    const t = $('top').getBoundingClientRect().bottom, b = $('shop').getBoundingClientRect().top; return { x: 0, y: t, w, h: Math.max(120, b - t - 14) };
  }
  let prev = 0, acc = 0;
  function frame(now) {
    const ms = now - prev, dt = Math.min(.05, ms / 1000 || 0); prev = now; if (ms < 400) V.pace(ms);
    if (playing && !paused) {
      acc += dt * speed; while (acc >= 1 / 60) { acc -= 1 / 60; G.step(S, 1 / 60); }
      if (auto && !S.over && !G.busy(S)) { nextAt += dt; if (nextAt > 3) { nextAt = 0; call(); } } else nextAt = 0;
    } else if (!playing && !S.over && !matchMedia('(prefers-reduced-motion:reduce)').matches) { G.step(S, dt); if (!G.busy(S)) S = demo(); }
    for (const e of S.ev.splice(0)) {
      V.add(e, S); if (!playing) continue; sfx(e.e);
      if (e.e === 'wave') toast(e.boss ? 'Rồng Đỏ xuất hiện' : 'Đợt ' + e.w + (e.early ? ', thưởng gọi sớm ' + e.early : ''));
      if (e.e === 'clear') { toast(`Xong đợt ${e.w}, thưởng ${e.bonus} vàng`); save(); }
      if (e.e === 'win' || e.e === 'lose') finish();
    }
    V.draw(S, playing ? ui : {}, paused ? 0 : dt, { w: innerWidth, h: innerHeight, free: free(), menu: !playing, paused }); if (playing) panel(); requestAnimationFrame(frame);
  }

  // Giữ trận đang chơi khi trang được cập nhật (chỉ có trên claude.ai)
  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(() => ({ S: playing ? { ...S, ev: [] } : null, speed, auto }));
  function start(d) {
    try { V.init(cv, $('over')); } catch { $('play').textContent = 'Trình duyệt không hỗ trợ 3D'; $('best').textContent = 'Hãy bật tăng tốc phần cứng (WebGL) hoặc mở bằng trình duyệt khác.'; return; }
    for (const b of shop) { const c = V.icon(b.dataset.k); c.setAttribute('aria-hidden', 'true'); b.prepend(c); }
    $('play').disabled = false; $('play').textContent = 'Vào trận';
    S = demo(); menu();
    if (d && d.S && d.S.v === 2) { speed = d.speed || 1; auto = !!d.auto; begin(d.S); paused = G.busy(S); }
    requestAnimationFrame(frame);
  }
  window.Game = { get S() { return S; }, ui };
  if (hot && hot.ready) hot.ready(start); else start(hot && hot.data);
})();
