# Trộn tiếng động từ kho tiếng CC0 và tiếng tự tổng hợp. python3 tieng.py <game-sound-effects/public/sounds> <fastmotion/sounds> <thư mục ra>
# Ra ba dải tiếng am-danh, am-quai, am-chieu (nhiều tiếng nối nhau), tám vòng thời tiết am-t-*.mp3 và web/amds.js ghi chỗ bắt đầu, độ dài từng tiếng
import sys, os, subprocess, json, functools, numpy as np
from concurrent.futures import ThreadPoolExecutor
KH, FM, RA = sys.argv[1:4]; SR = 32000; rg = np.random.default_rng(11)
O, F0, R, I = 'opengameart/', 'freesound/', 'rpg-audio/', 'impact-sounds/'
@functools.lru_cache(None)
def doc(f):
    p = f'{FM}/{f[3:]}.flac' if f.startswith('fm/') else f'{KH}/{f}.mp3'; x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32)
    k = np.nonzero(np.abs(x) > .02 * np.abs(x).max())[0]; x = x[max(0, k[0] - 60):k[-1] + 1]; return x / np.abs(x).max()
def cao(x, r): n = int(len(x) / r); return np.interp(np.arange(n) * r, np.arange(len(x)), x)  # đổi cao độ kèm độ dài
def loc(x, lo=0, hi=0):  # bỏ dưới lo Hz, bỏ trên hi Hz
    n = len(x); X = np.fft.rfft(x, n + 4000); f = np.fft.rfftfreq(n + 4000, 1 / SR)
    if lo: X = X * (f / lo) ** 3 / (1 + (f / lo) ** 3)
    if hi: X = X / (1 + (f / hi) ** 3)
    return np.fft.irfft(X, n + 4000)[:n]
def bien(x, vao=.004, ra=.05):
    x = x.copy(); a, b = min(len(x), int(vao * SR) + 1), min(len(x), int(ra * SR) + 1); x[:a] *= np.linspace(0, 1, a); x[-b:] *= np.linspace(1, 0, b); return x
def t_(d): return np.arange(int(d * SR)) / SR
def tieng(f, r=1, g=1, t=0, lo=0, hi=0, tu=0, dai=0, nguoc=0, ra=.05, vao=.002):
    x = cao(doc(f), r); x = x[int(tu * SR):]; x = x[:int(dai * SR)] if dai else x; x = loc(x, lo, hi) if lo or hi else x; x = x[::-1] if nguoc else x; return t, bien(x / (np.abs(x).max() + 1e-9), vao, ra) * g
# ---------- tiếng tự tổng hợp ----------
def kiem(d=.7, f=1900, g=1, t=0):  # thép ngân: các mode lệch hòa âm
    x = t_(d); y = sum(a * np.sin(2 * np.pi * f * k * x + rg.uniform(0, 6)) * np.exp(-x * c) for k, a, c in [(1, 1, 6), (1.47, .7, 8), (2.09, .8, 9), (2.56, .5, 12), (3.39, .45, 16), (4.08, .3, 22), (5.2, .25, 30)]); y[:200] += rg.normal(size=200) * np.linspace(2, 0, 200); return t, y / np.abs(y).max() * g
def phu(d, f0, f1, g=1, t=0, q=1.2, dinh=.3):  # luồng gió, luồng lửa: nhiễu quét tần số
    x = t_(d); n = len(x); z = rg.normal(size=n); y = np.zeros(n); W = 1024; w = np.hanning(W)
    for i in range(0, n - W, W // 2): k = i / n; fc = f0 * (f1 / f0) ** k; X = np.fft.rfft(z[i:i + W] * w); fr = np.fft.rfftfreq(W, 1 / SR); y[i:i + W] += np.fft.irfft(X * np.exp(-(np.log2((fr + 1) / fc) * q) ** 2), W)
    e = np.where(x < d * dinh, x / (d * dinh), np.exp(-(x - d * dinh) / (d * (1 - dinh)) * 4)); y *= e; return t, y / np.abs(y).max() * g
def lua(d, g=1, t=0, to=1, dinh=.12):  # lửa bùng: gầm trầm rung rinh cộng tiếng tí tách
    x = t_(d); n = len(x); z = loc(rg.normal(size=n), 60, 700); r = loc(rg.normal(size=n), 0, 14); y = z / z.std() * (1 + .8 * r / r.std()); h = loc(rg.normal(size=n), 900, 5000); y += h / h.std() * .3 * (1 + r / r.std())
    for i in rg.integers(0, n - 400, int(d * 22)): y[i:i + 300] += rg.normal(size=300) * np.exp(-np.arange(300) / 40) * rg.uniform(1, 5)
    e = np.minimum(1, x / (d * dinh)) * np.exp(-np.maximum(0, x - d * dinh) / d * 3.2); y = np.tanh(y * e * .5 * to); return t, bien(y / np.abs(y).max() * g, .004, .1)
def bang(d=1.2, n=9, f=2400, g=1, t=0, gian=.05):  # băng: chùm mảnh thủy tinh nhỏ vỡ rải rác
    y = np.zeros(int((d + .3) * SR))
    for i in range(n):
        s = i * gian * rg.uniform(.6, 1.4); u = t_(.5); k = f * 2 ** rg.uniform(-.6, .9); v = sum(a * np.sin(2 * np.pi * k * b * u) * np.exp(-u * c) for b, a, c in [(1, 1, 11), (2.32, .6, 17), (4.25, .35, 28)]); a = int(s * SR); v = v[:max(0, len(y) - a)]; y[a:a + len(v)] += v * rg.uniform(.4, 1)
    return t, bien(y / np.abs(y).max() * g, .001, .1)
def dien(d=.5, g=1, t=0, f=90):  # điện: răng cưa nhiễu loạn, ngắt quãng
    x = t_(d); n = len(x); j = np.cumsum(f * (1 + .5 * np.repeat(rg.uniform(-1, 1, n // 160 + 1), 160)[:n])) / SR; y = (2 * (j % 1) - 1) * np.repeat((rg.random(n // 320 + 1) > .28) * rg.uniform(.4, 1, n // 320 + 1), 320)[:n]; h = loc(rg.normal(size=n), 2500); y = loc(y, 500) + h / h.std() * .25 * np.repeat(rg.random(n // 200 + 1) > .4, 200)[:n]; y *= np.exp(-x / d * 3); return t, bien(y / np.abs(y).max() * g, .001, .04)
def no(d=1.8, g=1, t=0, f=62):  # nổ: cú dội trầm cộng nhiễu tối dần
    x = t_(d); y = np.sin(2 * np.pi * (f * x + 34 * (1 - np.exp(-x * 14)) / 14 * 2)) * np.exp(-x * 4.2) * 1.2; z = rg.normal(size=len(x)); a = loc(z, 0, 2600); b = loc(z, 0, 420); y += a / a.std() * .4 * np.exp(-x * 11) + b / b.std() * .42 * np.exp(-x * 2.8); y = np.tanh(y * 1.6); return t, bien(y / np.abs(y).max() * g, .001, .2)
def nhac(ds, d=.9, g=1, t=0, kieu='chuong', gian=.06):  # chùm nốt: chuông, đàn hạc, hợp xướng
    y = np.zeros(int((d + gian * len(ds) + .2) * SR))
    for i, k in enumerate(ds):
        f = 440 * 2 ** ((k - 69) / 12); u = t_(d); a = int(i * gian * SR)
        if kieu == 'chuong': v = sum(q * np.sin(2 * np.pi * f * b * u) * np.exp(-u * c) for b, q, c in [(1, 1, 4), (2, .5, 6), (3.01, .3, 9), (5.4, .12, 14)])
        elif kieu == 'dan': v = sum(np.sin(2 * np.pi * f * h * u) / h ** 1.3 * np.exp(-u * (3 + h * 1.6)) for h in range(1, 9))
        else: r = 1 + .004 * np.sin(2 * np.pi * 5.2 * u + i); v = sum(np.sin(2 * np.pi * np.cumsum(f * h * r * (1 + e * .004)) / SR) * np.exp(-((f * h - 700) / 900) ** 2) for h in range(1, 12) for e in (-1, 0, 1)) * np.sin(np.pi * u / d) ** .7
        y[a:a + len(v)] += v
    return t, bien(y / np.abs(y).max() * g, .003, .08)
def gam(d=1.6, f=70, g=1, t=0, rop=1, cuoi=.6, mieng=(520, 1100)):  # họng quái: xung thanh quản rung rè qua hai khoang miệng
    x = t_(d); n = len(x); k = x / d; r = loc(rg.normal(size=n), 0, 30); r /= r.std(); fo = f * (1 + .45 * np.sin(np.pi * np.minimum(1, k * 1.6)) - (1 - cuoi) * k) * (1 + .05 * r * rop); j = np.cumsum(fo) / SR
    y = ((j % 1) ** 3 - .25) * (1 + .5 * rop * np.sign(np.sin(2 * np.pi * j / 2))) + ((j * .5) % 1 - .5) * .4 * rop; z = loc(rg.normal(size=n), 300, 3000); y += z / z.std() * .16 * rop
    X = np.fft.rfft(y); fr = np.fft.rfftfreq(n, 1 / SR); H = .12 + sum(a * np.exp(-((fr - m) / w) ** 2) for m, w, a in [(mieng[0], 220, 1), (mieng[1], 320, .7), (2500, 600, .22), (160, 130, .6)]); y = np.fft.irfft(X * H, n); y /= np.abs(y).max(); y = np.tanh(y * 2.4) * np.minimum(1, x / .06) * np.minimum(1, (d - x) / (d * .35)); return t, y / np.abs(y).max() * g
def tron(*L, vang=.16, dai=1.1, to=1):  # cộng các lớp, thêm vang phòng, cân độ to theo đoạn to nhất
    n = max(int(t * SR) + len(x) for t, x in L); y = np.zeros(n + int(dai * SR * (vang > 0)))
    for t, x in L: a = int(t * SR); y[a:a + len(x)] += x
    if vang: m = int(dai * SR); ir = rg.normal(size=m) * np.exp(-np.arange(m) / m * 6.5); ir[:300] = 0; ir = loc(ir, 180, 4500); ir /= np.sqrt((ir ** 2).sum()); y += vang * np.fft.irfft(np.fft.rfft(y, len(y) + m) * np.fft.rfft(ir, len(y) + m), len(y) + m)[:len(y)]
    y = loc(y, 45); F = np.fft.rfft(y); fr = np.fft.rfftfreq(len(y), 1 / SR); y = np.fft.irfft(F * (1 - .55 / (1 + (fr / 170) ** 2)), len(y)); w = min(len(y), int(.12 * SR)); e = np.sqrt(np.convolve(y ** 2, np.ones(w) / w, 'same').max()); y = y / e * .26 * to; y = np.where(np.abs(y) > .6, np.sign(y) * (.6 + .38 * np.tanh((np.abs(y) - .6) / .38)), y)
    k = np.nonzero(np.abs(y) > .009)[0]; return bien(y[:k[-1] + 1], .001, .06)
T, N = tieng, None
# ---------- đánh nhau ----------
def danh():
    D = {}
    for i in range(4): D[f'kiem{i}'] = tron(kiem(.55, [1750, 2100, 1500, 2350][i], .5), T(I + f'impactMetal_light_00{i}', 1, .9), T(I + f'impactMetal_medium_00{i}', .9, .7), T(R + 'drawKnife2', 1.3, .25), vang=.14, dai=.5)
    for i in range(3): D[f'giap{i}'] = tron(kiem(.6, [820, 940, 700][i], .55), T(I + f'impactPlate_medium_00{i}', 1.25, .9, lo=120), T(I + f'impactMetal_heavy_00{i}', 1, .8), T(O + 'clang-4', .9, .35), vang=.16, dai=.5)
    for i in range(3): D[f'thit{i}'] = tron(T(I + f'impactPunch_heavy_00{i}', 1.1, .9), T(I + f'impactPunch_medium_00{i}', 1, .7), T(R + 'knifeSlice', 1.1, .3), T(O + f'squish-{i + 3}', .8, .28), vang=.06, dai=.3)
    for i in range(3): D[f'da{i}'] = tron(T(I + f'impactMining_00{i}', 1.3, 1, lo=90), T(I + f'impactPlank_medium_00{i}', .7, .5), vang=.1, dai=.4)
    for i in range(3): D[f'vut{i}'] = tron(T(['fm/whooshes/whoosh-fast-hard', 'fm/whooshes/whoosh-fast-medium', 'fm/whooshes/whoosh-medium-hard'][i], [1, .9, 1.3][i], 1), phu(.26, 900, 3200, .4), vang=0, to=.6)
    for i in range(2): D[f'riu{i}'] = tron(T('fm/whooshes/whoosh-medium-hard', .9 - i * .1, 1), T('fm/whooshes/whoosh-slow-hard', 1.5, .5), vang=0, to=.7)
    for i in range(2): D[f'cung{i}'] = tron(T(R + 'cloth1', 1.6, .3), T(O + 'spring-3', 1.5 + i * .2, .35, hi=2500), T('fm/whooshes/whoosh-fast-hard', 1.4, .9, .03), (0.0, bien(np.sin(2 * np.pi * (150 + i * 25) * t_(.16)) * np.exp(-t_(.16) * 26)) * .8), vang=.05, dai=.3, to=.7)
    D['no0'] = tron(T(O + 'lever-1', 1, .8), T(I + 'impactWood_medium_001', 1.2, .8), T('fm/whooshes/whoosh-fast-hard', 1.3, .8, .02), vang=.08, dai=.3, to=.75); D['no1'] = tron(T(O + 'lever-2', .9, .8), T(I + 'impactWood_medium_003', 1.1, .8), T('fm/whooshes/whoosh-fast-hard', 1.15, .8, .02), vang=.08, dai=.3, to=.75)
    for i in range(2): D[f'sung{i}'] = tron(no(.7, .9, f=80), T(O + 'gunshot-3', .85 + i * .1, .8, dai=.7, ra=.3), T('fm/impacts/impact-heavy-hard', .9, .6), vang=.2, dai=.8, to=.95)
    for i in range(2): D[f'set{i}'] = tron(dien(.42, .9, f=95 + i * 30), T(O + 'electric-1', 1.2, .5, dai=.35, tu=i), phu(.1, 5000, 1500, .6, dinh=.05), vang=.14, dai=.5, to=.7)
    for i in range(2): D[f'bangt{i}'] = tron(bang(.5, 5, 2600 + i * 500, .8, gian=.03), T(I + f'impactGlass_medium_00{i}', 1.2, .6), phu(.3, 5200, 2400, .3), vang=.18, dai=.6, to=.62)
    for i in range(2): D[f'luat{i}'] = tron(lua(.6, .9), phu(.4, 350, 1100, .5), vang=.08, dai=.4, to=.75)
    for i in range(2): D[f'toi{i}'] = tron(phu(.5, 900, 260, .6), T(O + 'magic-3', .7 - i * .06, .7, dai=.7, ra=.3), gam(.45, 62, .25, rop=.4), vang=.25, dai=.8, to=.65)
    for i in range(2): D[f'sang{i}'] = tron(nhac([79 + i * 3, 86 + i * 3], .6, .8, gian=.03), phu(.4, 2500, 6000, .22), vang=.3, dai=.9, to=.6)
    for i in range(2): D[f'gio{i}'] = tron(T(O + 'clock_tick-1', 1, .7, dai=.12), nhac([84 - i * 5], .5, .5), phu(.35, 2800, 900, .35), vang=.24, dai=.7, to=.6)
    for i, c in enumerate([[62, 69], [65, 72], [69, 74]]): D[f'dan{i}'] = tron(nhac(c, 1, .9, kieu='dan', gian=.07), vang=.22, dai=.8, to=.62)
    D['binh0'] = tron(T(I + 'impactGlass_light_001', 1, .9), T(O + 'bubbles-2', 1.1, .7, .04), T(O + 'squish-2', .9, .4), vang=.08, dai=.4, to=.75); D['binh1'] = tron(T(I + 'impactGlass_light_003', 1.1, .9), T(O + 'bubbles-5', 1, .7, .04), T(O + 'squish-2', .8, .4), vang=.08, dai=.4, to=.75)
    for i in range(3): D[f'cong{i}'] = tron(T(I + f'impactWood_heavy_00{i}', .7, 1), T(I + f'impactPlank_medium_00{i}', .8, .9), T('fm/impacts/impact-heavy-hard', .8, .7), T(R + f'creak{i + 1}', .8, .22, .08), vang=.18, dai=.7)
    D['nhay'] = tron(T('fm/whooshes/whoosh-slow-hard', 1.3, 1), T(R + 'cloth2', 1, .5), vang=0, to=.65); D['dap'] = tron(T('fm/impacts/impact-heavy-firm', .8, .9), T(I + 'impactSoft_heavy_001', .8, .8), T(I + 'impactPlate_light_001', 1, .4), T(R + 'handleSmallLeather', 1, .3), vang=.1, dai=.4, to=.9)
    D['goituong'] = tron(T('fm/impacts/impact-heavy-hard', .75, .9), T(I + 'impactSoft_heavy_002', .8, .8), kiem(.9, 1250, .4, .03), T(R + 'drawKnife1', .9, .5, .02), nhac([62, 69, 74], .9, .3, .05), vang=.25, dai=.9)
    D['xu'] = tron(T(R + 'handleCoins', 1.1, .8, dai=.4), T(R + 'handleCoins2', 1.2, .5, dai=.4), vang=.04, dai=.3, to=.5); D['cap'] = tron(nhac([62, 69, 74, 78, 81], .8, .8, gian=.075), T('fm/shimmers/shimmer-short-bright', 1, .3, .2), kiem(.6, 1400, .18), vang=.25, dai=.9, to=.75)
    D['nut'] = tron(T(I + 'impactWood_light_001', 1.2, .8), T(R + 'metalLatch', 1.2, .25), vang=0, to=.4); D['duyen'] = tron(nhac([74, 78, 81, 86], 1.1, .8, gian=.09), T('fm/shimmers/shimmer-medium-soft', 1, .4), vang=.35, dai=1.2, to=.65)
    D['tuva'] = tron(T(O + 'horse-1', .9, .1), T(F0 + 'trumpet-3', .62, .7), T('fm/cinematic-hits/cinematic-drum-big', 1.3, .7), vang=.3, dai=1.2, to=.95); D['khien'] = tron(kiem(1, 520, .6), nhac([69, 76], .9, .4), T(I + 'impactBell_heavy_001', 1.3, .5), vang=.25, dai=.8, to=.8)
    D['choang'] = tron(T('fm/impacts/impact-heavy-hard', .8, 1), nhac([91, 90, 91, 90], .3, .22, .06, gian=.09), vang=.12, dai=.5, to=.8); D['pha'] = tron(no(1.2, .9), bang(1.2, 14, 1800, .6, gian=.03), kiem(1.2, 640, .5), T('fm/cinematic-hits/cinematic-slam-big', 1.1, .9), vang=.25, dai=1.2, to=1.15)
    D['phepn'] = tron(T(O + 'magic-5', 1, .7), nhac([69, 74, 81], .9, .6, .06), vang=.3, dai=1, to=.7); D['congvo'] = tron(no(2, .9), T(O + 'wood_chop-1', .6, .9), T(I + 'impactWood_heavy_004', .5, 1), T(I + 'impactPlank_medium_004', .5, .9, .12), T(I + 'impactWood_heavy_002', .55, .8, .3), T(I + 'impactPlank_medium_002', .6, .6, .5), T('fm/cinematic-hits/cinematic-slam-massive', 1, .8), vang=.25, dai=1.4, to=1.1)
    D['chimloi'] = tron(T(O + 'thunder-1', 1.1, 1), phu(.14, 6000, 1200, .7, dinh=.04), T('fm/cinematic-hits/cinematic-thunder-big', 1, .7), vang=.2, dai=1.3, to=1.05); D['nham'] = tron(lua(1.8, 1, to=1.4), no(1.3, .8), T(O + 'bubbles-1', .5, .4, dai=1.2, ra=.4), vang=.18, dai=1, to=1.1)
    return D
# ---------- quái: r ra trận, d trúng đòn, c chết ----------
def quai():
    D = {}; Z = lambda i, r, g, t=0, **k: T(O + f'zombie-{i}', r, g, t, **k); H = lambda i, r, g, t=0, **k: T(F0 + f'pig-{i}', r, g, t, **k); G = lambda i, r, g, t=0, **k: T(O + f'roar-{i}', r, g, t, **k)
    D['orc-r'] = tron(gam(.75, 88, .8), Z(3, .72, .8), H(2, .62, .35), vang=.14, dai=.7); D['orc-d0'] = tron(gam(.28, 105, .8, rop=.8), Z(5, .85, .6, dai=.3, ra=.1), vang=.08, dai=.4, to=.75); D['orc-d1'] = tron(gam(.32, 92, .8, rop=.9, mieng=(620, 1250)), H(3, .7, .3, dai=.3, ra=.1), vang=.08, dai=.4, to=.75); D['orc-c'] = tron(gam(.95, 98, .8, cuoi=.35), Z(1, .8, .7, dai=1, ra=.4), vang=.16, dai=.8, to=.95); D['orc-c2'] = tron(gam(.7, 112, .8, cuoi=.3, mieng=(650, 1200)), Z(4, .9, .7), vang=.16, dai=.8, to=.95)
    D['soi-r'] = tron(H(2, 1.15, .7), gam(.5, 170, .7, mieng=(780, 1700)), T(O + 'dog-2', 1.1, .3), vang=.1, dai=.5, to=.8); D['soi-c'] = tron(gam(.55, 210, .8, cuoi=.4, mieng=(850, 1900)), H(3, 1.05, .6), vang=.12, dai=.6, to=.85)
    D['khien-r'] = tron(gam(.8, 74, .8), Z(2, .7, .6, dai=.9, ra=.3), T(I + 'impactPlate_medium_001', 1.1, .8, .05), kiem(.7, 620, .45, .05), T(I + 'impactPlate_medium_003', 1.1, .8, .42), kiem(.7, 660, .4, .42), vang=.16, dai=.7); D['khien-c'] = tron(gam(.9, 82, .8, cuoi=.35), kiem(.8, 480, .4, .35), T(I + 'impactPlate_heavy_002', 1.1, .9, .35), T(I + 'impactTin_medium_001', .8, .6, .5), T(I + 'impactTin_medium_003', .8, .4, .66), vang=.16, dai=.7)
    D['phap-r'] = tron(T(O + 'laugh-1', .78, .8), gam(1.3, 58, .35, rop=.5), phu(1.2, 500, 1400, .25), T(O + 'magic-1', .6, .3, .2), vang=.3, dai=1.1, to=.9); D['phap-h'] = tron(gam(.7, 66, .4, rop=.3, mieng=(420, 900)), nhac([57, 58, 64], .9, .5, .1, gian=.12), T(O + 'magic-4', .7, .5), vang=.3, dai=1, to=.65); D['phap-c'] = tron(gam(1.1, 96, .8, cuoi=.3, mieng=(700, 1500)), T(O + 'scream-1', .62, .5), T(O + 'chain-3', .8, .2, .3), vang=.3, dai=1.1, to=.9)
    D['bay-r'] = tron(gam(.7, 330, .7, rop=.7, mieng=(1200, 2600)), T(O + 'crow-1', .62, .7), T(O + 'wing_flap-2', .6, .7, .3), T(O + 'wing_flap-2', .6, .6, .62), vang=.2, dai=.9, to=.85); D['bay-c'] = tron(gam(.8, 420, .7, cuoi=.2, mieng=(1300, 2800)), T(O + 'crow-1', .75, .6), T('fm/risers-and-fallers/faller-1s-soft', 1.1, .4, .1), vang=.2, dai=.9, to=.85)
    D['tach-r'] = tron(gam(1, 62, .8), Z(2, .6, .6, dai=1.1, ra=.4), T(R + 'creak1', .8, .5, .15), T(O + 'chain-1', .8, .3), T(F0 + 'pig-4', 1.2, .22, .3), vang=.14, dai=.7); D['tach-c'] = tron(gam(.9, 70, .7, cuoi=.3), T(O + 'wood_chop-1', .8, .8, .2, dai=1, ra=.4), T(I + 'impactPlank_medium_002', .8, .9, .2), T(I + 'impactWood_heavy_001', .8, .8, .28), H(3, 1.1, .4, .45), H(2, 1.25, .35, .7), vang=.14, dai=.7)
    D['an-r'] = tron(phu(.8, 2600, 700, .7, q=1.6), T(O + 'breath-3', .8, .5, dai=.7, ra=.3), T(R + 'drawKnife2', 1.1, .6, .35), kiem(.5, 2600, .15, .42), vang=.25, dai=.9, to=.7); D['an-lo'] = tron(phu(.4, 600, 3500, .6, dinh=.7), T(R + 'drawKnife1', 1.1, .7, .12), gam(.4, 150, .4, .15, mieng=(700, 1800)), vang=.2, dai=.7, to=.75); D['an-c'] = tron(T(O + 'breath-3', .7, .7, dai=.7, ra=.4), gam(.6, 135, .6, cuoi=.3, mieng=(700, 1700)), phu(.8, 1800, 400, .5, .1), vang=.25, dai=.9, to=.8)
    D['tuong-r'] = tron(gam(1.4, 64, .9, mieng=(480, 1000)), G(1, .85, .8), H(1, .5, .3, .1, dai=1, ra=.4), T('fm/cinematic-hits/cinematic-drum-big', 1.4, .5), vang=.2, dai=1, to=1.05); D['tuong-c'] = tron(gam(1.5, 70, .9, cuoi=.3), G(4, .8, .8), T('fm/impacts/impact-deep-hard', 1.3, .8, .95), T(I + 'impactPlate_heavy_001', 1, .6, .95), vang=.2, dai=1, to=1.05)
    # trùm
    D['chua-r'] = tron(gam(2.1, 52, .9, mieng=(430, 900)), G(2, .8, .9), Z(1, .5, .4), T('fm/cinematic-hits/cinematic-drum-massive', 1.1, .7), vang=.3, dai=1.6, to=1.25); D['chua-c'] = tron(gam(2.4, 60, .9, cuoi=.25), G(3, .75, .9), T('fm/cinematic-hits/cinematic-slam-massive', 1, .9, 1.4), vang=.3, dai=1.6, to=1.2)
    D['golem-r'] = tron(T(O + 'turret-1', .4, .7, lo=60, hi=1800), gam(1.9, 38, .8, rop=1.4, mieng=(260, 620)), T(I + 'impactMining_000', .7, 1, .1), T(I + 'impactMining_002', .6, 1, .7), T(I + 'impactMining_004', .55, 1, 1.3), vang=.28, dai=1.4, to=1.2); D['golem-c'] = tron(*[T(I + f'impactMining_00{i % 5}', .5 + .07 * (i % 4), 1 - i * .08, i * .19) for i in range(9)], gam(1.6, 40, .7, cuoi=.3, mieng=(260, 620)), no(2, .7, .3), vang=.28, dai=1.5, to=1.2)
    D['moc-r'] = tron(T(R + 'creak2', .4, .9), T(R + 'creak1', .35, .9, .5), T(R + 'creak3', .3, .8, 1.1), gam(2, 44, .7, mieng=(330, 760)), T(O + 'leaves-4', .7, .5), vang=.3, dai=1.5, to=1.15); D['moc-c'] = tron(T(R + 'creak2', .32, 1), gam(1.9, 50, .7, cuoi=.25, mieng=(330, 760)), T(O + 'wood_chop-1', .45, 1, .9), T(I + 'impactWood_heavy_003', .4, 1, .9), T(O + 'leaves-2', .6, .6, 1), T('fm/cinematic-hits/cinematic-slam-big', .9, .7, 1.5), vang=.3, dai=1.5, to=1.15)
    D['tuky-r'] = tron(T(O + 'horse-1', .72, 1), gam(1.7, 60, .6, .5, rop=.5, mieng=(520, 1250)), kiem(1.6, 420, .4, .3), T(R + 'drawKnife2', .6, .7, .9), phu(1.8, 400, 1500, .4), vang=.4, dai=1.8, to=1.15); D['tuky-c'] = tron(T(O + 'horse-1', .6, .7), gam(2, 72, .8, .2, cuoi=.25, rop=.6, mieng=(560, 1300)), T(I + 'impactPlate_heavy_003', .9, .9, 1.3), kiem(1.2, 360, .5, 1.3), vang=.4, dai=1.8, to=1.15)
    D['quy-r'] = tron(gam(2.2, 48, 1, rop=1.4, mieng=(400, 1000)), G(2, .62, .8), T(O + 'laugh-1', .5, .55, .6), lua(2.2, .7, .1), T('fm/cinematic-hits/cinematic-metal-massive', 1, .7), vang=.32, dai=1.6, to=1.25); D['quy-c'] = tron(gam(2.4, 62, 1, rop=1.4, cuoi=.2), G(3, .7, .8), no(2, .9, 1.2), lua(1.8, .8, 1.2, 1.3), vang=.32, dai=1.6, to=1.25)
    D['bang-r'] = tron(gam(2.2, 92, .9, rop=1.2, mieng=(620, 1500)), G(1, .6, .9), bang(1.8, 16, 1900, .4, .5, .09), phu(2.2, 700, 2600, .35), vang=.42, dai=2, to=1.25); D['bang-c'] = tron(gam(2.4, 110, .9, cuoi=.2, mieng=(640, 1500)), G(2, .75, .7), bang(2, 24, 1500, .7, 1.2, .05), no(1.6, .8, 1.2), vang=.42, dai=2, to=1.2)
    D['rong-r'] = tron(gam(2.5, 76, 1, rop=1.3, mieng=(520, 1300)), G(1, .55, 1), G(3, .8, .7), T('fm/cinematic-hits/cinematic-thunder-massive', 1, .5), vang=.36, dai=1.9, to=1.3); D['rong-c'] = tron(gam(2.8, 88, 1, cuoi=.18, rop=1.3), G(2, .6, .9), T('fm/cinematic-hits/cinematic-slam-massive', .9, 1, 1.9), vang=.36, dai=1.9, to=1.25)
    # chiêu của trùm
    D['phunlua'] = tron(lua(2.4, 1, to=1.6, dinh=.2), phu(2.2, 260, 900, .7), gam(1.4, 58, .35), vang=.18, dai=1, to=1.15); D['phunbang'] = tron(phu(2.2, 900, 3600, .9, q=.9), bang(2, 26, 2600, .6, .2, .07), T(O + 'wind-3', 1.2, .5), vang=.3, dai=1.3, to=1.05); D['dapdat'] = tron(no(1.6, 1, f=50), T('fm/cinematic-hits/cinematic-slam-massive', 1, 1), T(I + 'impactMining_001', .6, .9), T(I + 'impactMining_003', .6, .6, .14), vang=.22, dai=1.2, to=1.2)
    D['tuluc'] = tron(gam(2.2, 46, .7, rop=1), T('fm/risers-and-fallers/riser-2s-strong', 1, .9), T('fm/booms-and-bass/bass-rumble-long', 1.4, .5), vang=.3, dai=1.2, to=1.1); D['ho'] = tron(G(5, .8, .9), gam(.8, 70, .8), vang=.2, dai=.9)
    return D
# ---------- chiêu: tên tướng là lúc ra chiêu, thêm -2 là lúc chiêu chạm ----------
def chieu():
    D = {}; S = lambda k, r=1, g=1, t=0, **o: T('fm/' + k, r, g, t, **o)
    D['ignar'] = tron(gam(1.3, 84, .7, mieng=(540, 1300)), T(O + 'roar-1', .7, .8), T(R + 'drawKnife1', .8, .5), lua(1.5, .8, .1, 1.2, .4), vang=.25, dai=1.2, to=1.05); D['ignar-2'] = tron(no(1.8, 1), lua(2.4, 1, 0, 1.6, .06), kiem(.9, 900, .3), S('cinematic-hits/cinematic-slam-big', 1, .8), vang=.22, dai=1.2, to=1.2)
    D['morwen'] = tron(nhac([50, 53, 57, 62], 1.9, .7, kieu='xuong', gian=.1), phu(1.8, 300, 1200, .4), T(O + 'laugh-2', .6, .18, .3), T(O + 'magic-3', .5, .4), vang=.45, dai=1.8, to=.95); D['morwen-2'] = tron(T(I + 'impactMining_001', .8, .9), *[T(O + f'twig_snap-{i % 2 + 1}', .5 + i * .06, .55, .08 + i * .11) for i in range(7)], Z_(2, .65, .7, .2), gam(1.2, 72, .5, .2, mieng=(420, 1000)), vang=.35, dai=1.4, to=1)
    D['volkar'] = tron(dien(1.1, .7), nhac([50, 57], 1.4, .4, kieu='xuong'), S('risers-and-fallers/riser-1s-strong', 1, .6), T(O + 'thunder-1', 1.3, .5, .2, dai=1.4, ra=.6), vang=.3, dai=1.2, to=1); D['volkar-2'] = tron(phu(.1, 7000, 1500, .9, dinh=.05), dien(.35, .7), T(O + 'thunder-1', 1.6, .9, tu=.35, dai=.9, ra=.5), no(.7, .7), vang=.2, dai=1, to=1); D['volkar-3'] = tron(T(O + 'roar-1', .65, .8), T(O + 'thunder-1', .8, 1, .1, tu=.4), no(2, 1, .1), dien(.8, .6), S('cinematic-hits/cinematic-thunder-massive', 1, .9), vang=.3, dai=1.6, to=1.25)
    D['seraphine'] = tron(nhac([62, 66, 69, 74], 2.1, .8, kieu='xuong', gian=.08), nhac([74, 78, 81, 86, 90], 1.2, .4, .5, gian=.11), T(O + 'wing_flap-2', .5, .6, .25), T(O + 'wing_flap-2', .5, .6, .6), S('shimmers/shimmer-long-soft', 1, .3), vang=.45, dai=1.8, to=.95); D['seraphine-2'] = tron(nhac([69, 74, 78, 81, 86], 1.4, .8, gian=.03), S('cinematic-hits/cinematic-drum-big', 1.3, .4), S('shimmers/shimmer-medium-bright', 1, .5), vang=.4, dai=1.6, to=.9)
    D['kaelis'] = tron(*[T(O + 'clock_tick-1', 1 + i * .03, .8, sum(.16 * .86 ** j for j in range(i)), dai=.12) for i in range(9)], S('reverse-whooshes/' + NG, 1, .7), nhac([74, 73, 71, 68, 66, 62], .8, .35, gian=.13), vang=.35, dai=1.4, to=.9); D['kaelis-2'] = tron(T(I + 'impactBell_heavy_000', .7, .9), nhac([50, 62, 69], 1.5, .6), S('booms-and-bass/boom-hit-strong', 1.3, .7), phu(.9, 4000, 500, .5, dinh=.05), vang=.4, dai=1.6, to=1)
    D['yselda'] = tron(phu(1.2, 600, 4200, .7, dinh=.8), bang(1.2, 10, 2200, .5, .2, .1), nhac([74, 81, 86], 1.2, .3, .1), T(O + 'wind-3', 1.4, .5), vang=.4, dai=1.5, to=.9); D['yselda-2'] = tron(T(O + 'ice-1', .9, .7, tu=.42), T(O + 'ice-2', .8, .6, tu=.5), T(I + 'impactGlass_heavy_002', .7, 1), T(I + 'impactGlass_medium_001', .7, .8), bang(1, 12, 1700, .5, 0, .04), vang=.35, dai=1.3, to=1.05); D['yselda-3'] = tron(T(I + 'impactGlass_heavy_000', .6, 1), T(I + 'impactGlass_heavy_003', .8, .9, .05), bang(1.5, 30, 2300, .9, 0, .03), no(.8, .5), T(O + 'ice-3', 1, .6), vang=.35, dai=1.3, to=1.1)
    D['vesna'] = tron(phu(.6, 3000, 500, .8), T(R + 'drawKnife2', 1.1, .7), T(R + 'drawKnife2', 1.25, .6, .12), gam(.7, 58, .2, rop=.4), vang=.35, dai=1.1, to=.8); D['vesna-2'] = tron(T(R + 'knifeSlice', .95, .9), T('fm/whooshes/whoosh-fast-hard', 1.2, .8), kiem(.6, 2700, .45, .05), T(I + 'impactPunch_medium_002', 1, .6, .05), vang=.25, dai=.8, to=.95)
    D['raiden'] = tron(T(R + 'drawKnife1', .8, .9), kiem(1.2, 1600, .5, .12), dien(.7, .6, .1), vang=.25, dai=1, to=.9); D['raiden-2'] = tron(T('fm/whooshes/whoosh-fast-hard', 1.1, .9), kiem(.7, 2000, .6, .03), dien(.35, .8, .03), T(I + 'impactMetal_light_002', 1, .6, .03), phu(.09, 6500, 1800, .5, .02, dinh=.05), vang=.2, dai=.8, to=1); D['raiden-3'] = tron(T(O + 'thunder-1', 1.2, .9, tu=.35), dien(.6, .7), kiem(1.3, 1100, .5), no(1.2, .8), vang=.3, dai=1.3, to=1.15)
    D['torvald'] = tron(gam(1.2, 98, .9, mieng=(640, 1250)), T(O + 'roar-4', 1, .7), T('fm/whooshes/whoosh-slow-hard', .9, .6, .3), vang=.2, dai=.9, to=1.05); D['torvald-2'] = tron(T('fm/whooshes/whoosh-medium-hard', 1, 1), T('fm/whooshes/whoosh-slow-hard', 1.8, .5), T(R + 'knifeSlice', .8, .3, .12), vang=.05, dai=.4, to=.8); D['torvald-3'] = tron(no(1.4, .9), S('cinematic-hits/cinematic-slam-big', 1.1, 1), kiem(1, 560, .4), T(I + 'impactMining_003', .7, .8), vang=.2, dai=1.1, to=1.2)
    D['borin'] = tron(T(F0 + 'matchstick-1', 1, .8), T(O + 'hiss-1', .7, .5, .3), T(I + 'impactWood_medium_002', .7, .7), T(O + 'laugh-1', 1, .5, .1, dai=.8, ra=.3), vang=.1, dai=.6, to=.85); D['borin-2'] = tron(no(2.2, 1, f=54), T(F0 + 'firework-1', .6, .8), lua(1.8, .6, .05, 1.3, .05), S('cinematic-hits/cinematic-slam-massive', 1, 1), *[T(I + f'impactPlank_medium_00{i}', .8 + i * .1, .4, .25 + i * .13) for i in range(5)], vang=.28, dai=1.5, to=1.35); D['borin-3'] = tron(no(.9, 1, f=78), T(F0 + 'firework-1', .9, .6, dai=.8, ra=.4), lua(.7, .4, .03), vang=.2, dai=.9, to=1.05)
    D['freya'] = tron(T(F0 + 'wolf_howl-2', 1.05, 1, dai=2, ra=.7), phu(1.8, 500, 1500, .22), vang=.45, dai=1.7, to=1); D['freya-2'] = tron(T(O + 'dog-1', .62, .8, dai=.5, ra=.15), gam(.45, 120, .8, mieng=(620, 1500)), T(I + 'impactPunch_medium_001', 1, .5, .08), vang=.12, dai=.5, to=.8); D['freya-3'] = tron(T(F0 + 'wolf_howl-1', .8, .9, tu=.8, dai=1.7, ra=.7), bang(1.2, 14, 2000, .5, .3), phu(1.4, 700, 3000, .5), vang=.4, dai=1.6, to=1.05)
    D['elara'] = tron(*[T('fm/whooshes/whoosh-fast-hard', 1.2 + i * .05, .55, .5 + i * .07) for i in range(6)], T(R + 'creak1', 1.6, .5), T(R + 'cloth1', 1.2, .4), nhac([74, 78, 81], .9, .25, .1, 'dan'), vang=.2, dai=.9, to=.8); D['elara-2'] = tron(*[T('fm/whooshes/whoosh-fast-medium', 1.3 + .1 * (i % 3), .7, i * .05) for i in range(3)], *[T(I + f'impactWood_light_00{i}', 1.1 + i * .06, .8, .1 + i * .045) for i in range(4)], T(I + 'impactSoft_medium_001', 1, .5, .1), vang=.08, dai=.4, to=.8); D['elara-3'] = tron(T('fm/whooshes/whoosh-slow-hard', 1, .8), no(1.1, .7, .3), nhac([62, 69, 74, 81], 1.4, .6, .3), T(I + 'impactWood_heavy_001', .8, .8, .3), vang=.35, dai=1.4, to=1.1)
    D['roland'] = tron(T(F0 + 'trumpet-3', .7, .5), T(R + 'drawKnife1', .8, .5), gam(.6, 120, .4, .05, rop=.3, mieng=(620, 1150)), vang=.3, dai=1, to=.9); D['roland-2'] = tron(kiem(1.4, 430, .7), T(I + 'impactPlate_heavy_000', 1.1, 1), T(I + 'impactBell_heavy_001', .9, .5), S('cinematic-hits/cinematic-metal-big', 1.2, .8), T(I + 'impactMetal_heavy_001', .8, .8), vang=.28, dai=1.2, to=1.15); D['roland-3'] = tron(T(O + 'roar-1', .85, 1), gam(1.4, 74, .7, mieng=(560, 1200)), nhac([62, 69], 1.3, .3), vang=.32, dai=1.3, to=1.1)
    D['gideon'] = tron(T(O + 'wrench-1', 1, .35, dai=.9, ra=.3), *[T(O + f'hammer-{3 + i % 3}', .9 + .05 * i, .8, .1 + i * .17) for i in range(4)], T(O + 'lever-1', .8, .7, .8), vang=.12, dai=.5, to=.8); D['gideon-2'] = tron(T(I + 'impactWood_heavy_003', .7, 1), T(I + 'impactMetal_heavy_003', .9, .8, .06), T(R + 'metalLatch', .8, .8, .2), T(O + 'chain-3', .7, .4, .1), S('impacts/impact-heavy-hard', .8, .7), vang=.15, dai=.7, to=1)
    D['finn'] = tron(gam(.5, 165, .5, rop=.25, mieng=(700, 1250)), T('fm/whooshes/whoosh-slow-hard', 1.2, .7), S('risers-and-fallers/riser-1s-soft', 1.8, .5), vang=.18, dai=.8, to=.85); D['finn-2'] = tron(T('fm/whooshes/whoosh-medium-hard', 1.1, 1), kiem(1, 1300, .6, .05), T(O + 'roar-5', 1.2, .5), T(I + 'impactMetal_medium_001', .9, .8, .05), S('impacts/impact-deep-hard', 1.4, .7, .05), vang=.25, dai=1, to=1.1)
    D['mira'] = tron(T(O + 'bubbles-2', 1, .8), T(R + 'metalPot3', 1.4, .25), T(I + 'impactGlass_light_000', 1.2, .5), T('fm/whooshes/whoosh-medium-medium', 1, .7, .4), vang=.12, dai=.6, to=.75); D['mira-2'] = tron(T(I + 'impactGlass_heavy_001', .9, 1), T(I + 'impactGlass_medium_004', .9, .8, .03), T(O + 'bubbles-1', .8, .7, .1, dai=1.6, ra=.6), T(O + 'hiss-2', .6, .5, .08), T(O + 'squish-5', .6, .6), vang=.18, dai=.9, to=1)
    D['tobin'] = tron(T(O + 'chain-1', .9, .6, dai=1, ra=.3), T(R + 'metalClick', 1, .8), T(R + 'metalClick', 1.15, .8, .28), T(R + 'metalClick', 1.3, .8, .52), T(O + 'spring-3', .8, .3, .4), vang=.1, dai=.5, to=.8); D['tobin-2'] = tron(T(R + 'metalLatch', .7, 1), kiem(.5, 1500, .6), T(I + 'impactMetal_medium_000', .9, .9), T(O + 'spring-4', .8, .4), T(I + 'impactPunch_medium_000', 1, .6, .02), vang=.12, dai=.6, to=1)
    D['lyra'] = tron(nhac([62, 66, 69, 74, 69, 74, 78, 81], 1.3, 1, kieu='dan', gian=.13), nhac([62, 69], 1.8, .22, .6, 'xuong'), T(F0 + 'tambourine-1', 1, .22, .52), vang=.35, dai=1.4, to=.9); D['lyra-2'] = tron(nhac([74, 78, 81, 86], 1.2, .8, kieu='dan', gian=.04), nhac([62, 66, 69, 74], 1.5, .4, 0, 'xuong', 0), S('shimmers/shimmer-short-soft', 1, .3), vang=.35, dai=1.3, to=.85)
    D['pyrra'] = tron(T(O + 'crow-1', .78, .7), T(O + 'wing_flap-2', .7, .7, .1), T(O + 'wing_flap-2', .65, .7, .5), lua(1.5, .7, .1, 1.1, .5), nhac([57, 62, 66, 69, 74], 1.9, .6, .1, 'xuong', .1), vang=.4, dai=1.6, to=1); D['pyrra-2'] = tron(lua(2.6, 1, 0, 1.5, .15), phu(2.2, 300, 1300, .7), T(O + 'crow-1', .6, .5, .15), *[T(O + 'wing_flap-2', .5, .5, .3 + i * .45) for i in range(4)], nhac([74, 78, 81, 86], 1.3, .35, .2), vang=.35, dai=1.5, to=1.1)
    D['pyrra-3'] = tron(no(2.2, .9), lua(3, 1, 0, 1.6, .1), T(O + 'crow-1', .5, .8, .2), S('cinematic-hits/cinematic-drum-massive', 1, .9), nhac([50, 57, 62, 66, 69, 74], 2.4, .9, .1, 'xuong', .06), nhac([74, 78, 81, 86, 90, 93], 1.2, .4, .5, gian=.1), vang=.45, dai=2, to=1.2)
    D['zaira'] = tron(dien(.9, .7, f=140), S('risers-and-fallers/riser-1s-strong', 1.25, .7), T(R + 'drawKnife1', 1.1, .5), nhac([74, 81, 86], .8, .25, .3, gian=.12), vang=.3, dai=1.1, to=.9); D['zaira-2'] = tron(phu(.1, 7500, 1600, .9, dinh=.05), dien(.8, .9, f=120), T(O + 'thunder-1', 1.25, .7, dai=1.4, ra=.6), S('reverse-whooshes/' + NG, 1.2, .7, .1), *[T(O + 'clock_tick-1', 1.2 + i * .08, .7, .35 + i * .09, dai=.12) for i in range(6)], vang=.3, dai=1.2, to=1)
    D['malrik'] = tron(nhac([45, 48, 52, 57], 2, .8, kieu='xuong', gian=.12), T(O + 'laugh-2', .7, .4, .2), gam(1.1, 60, .35, rop=.5), phu(1.6, 1600, 260, .4), vang=.45, dai=1.7, to=.95); D['malrik-2'] = tron(*[S('cinematic-hits/cinematic-drum-big', .8, a, t) for t, a in ((0, .9), (.28, .6), (1, .8), (1.28, .5), (2, .7), (2.28, .45))], nhac([33, 45, 48], 3, .5, kieu='xuong', gian=.05), phu(2.6, 220, 900, .45), vang=.4, dai=1.5, to=1)
    D['malrik-3'] = tron(no(2.4, 1, f=48), phu(.9, 200, 1800, .6, dinh=.2), S('cinematic-hits/cinematic-metal-massive', .9, .6), nhac([45, 48, 51], 1.8, .5, kieu='xuong', gian=.02), vang=.35, dai=1.5, to=1.15)
    D['halvar'] = tron(gam(1.1, 92, .9, mieng=(600, 1200)), T(O + 'roar-4', .9, .7), T(I + 'impactPlate_heavy_001', .9, .8, .35), T(I + 'impactPlate_heavy_002', .9, .9, .7), vang=.24, dai=1, to=1.05); D['halvar-2'] = tron(T(I + 'impactBell_heavy_002', .7, .8), T(I + 'impactPlate_heavy_000', .85, 1), kiem(1.3, 380, .6), bang(1.4, 14, 1900, .6, .05, .04), no(1, .5), vang=.32, dai=1.3, to=1.05)
    D['halvar-3'] = tron(bang(1.8, 26, 2100, .9, gian=.03), T(I + 'impactGlass_heavy_002', .7, 1), T(I + 'impactGlass_heavy_004', .6, .9, .05), no(1.5, .8), T(O + 'ice-2', .8, .6, tu=.5), vang=.35, dai=1.3, to=1.1)
    D['tt'] = tron(S('risers-and-fallers/riser-1s-strong', 1.5, .6), S('cinematic-hits/cinematic-drum-massive', 1, 1, .5), nhac([50, 57, 62, 69], 1.8, .6, .5, 'xuong', .02), vang=.4, dai=1.7, to=.9)
    return D
def Z_(i, r, g, t=0): return T(O + f'zombie-{i}', r, g, t)
NG = sorted(os.listdir(FM + '/reverse-whooshes'))[-1][:-5]
# ---------- thời tiết: vòng lặp nối mềm ----------
def vong(d, *L, to=1):  # mỗi lớp: (tệp hay mảng, cao độ, to, rải), rải > 0 là số lần vang lên rải rác
    n = int(d * SR); y = np.zeros(n)
    for f, r, g, rai in L:
        x = cao(doc(f), r) if isinstance(f, str) else f; x = loc(x, 40); x = x / (np.sqrt((x ** 2).mean()) + 1e-9)
        if rai:
            for k in range(rai): a = int((k + rg.uniform(.1, .8)) / rai * n); v = bien(cao(x, rg.uniform(.9, 1.12)), .02, .2) * g * rg.uniform(.5, 1); y[np.arange(a, a + len(v)) % n] += v
            continue
        c = int(1.2 * SR); x = x[int(.1 * SR):-int(.1 * SR)]; h = np.sin(np.linspace(0, np.pi / 2, c)); a = 0; tong = 0  # nối các đoạn gối nhau quanh vòng tròn
        m = max(1, round(n / max(1, len(x) - c))); b = n / m; v = x[:int(b) + c] if len(x) >= int(b) + c else np.interp(np.linspace(0, len(x) - 1, int(b) + c), np.arange(len(x)), x); v = v.copy(); v[:c] *= h; v[-c:] *= h[::-1]
        for k in range(m): y[np.arange(int(k * b), int(k * b) + len(v)) % n] += v * g
    y = y / np.sqrt((y ** 2).mean()) * .12 * to; return np.tanh(y * 1.1) / 1.1
def rai(d, lo, hi, nhip=.15):  # nền gió, nền dung nham tự tổng hợp, khép vòng nhờ phổ tuần hoàn
    n = int(d * SR); f = np.fft.rfftfreq(n, 1 / SR); X = np.fft.rfft(rg.normal(size=n)); y = np.fft.irfft(X * (f / lo) ** 2 / (1 + (f / lo) ** 2) / (1 + (f / hi) ** 2), n); u = np.fft.irfft(np.fft.rfft(rg.normal(size=n)) * (f < nhip), n); u /= u.std(); return y / y.std() * np.clip(1 + .45 * u, .15, 3)
def thoitiet():
    W = {}; d = 16
    W['gio'] = vong(d, (O + 'wind-4', 1, 1, 0), (rai(d, 150, 700), 1, .5, 0), (O + 'leaves-1', .8, .35, 5), (O + 'leaves-4', .8, .3, 3))
    W['rung'] = vong(d, (O + 'forest-1', 1, 1, 0), (rai(d, 150, 600), 1, .35, 0), (O + 'bird-1', .95, .35, 3), (O + 'bird-3', 1, .3, 2), (O + 'leaves-3', .8, .25, 4), to=.8)
    W['den'] = vong(d, (O + 'forest-2', 1, .8, 0), (O + 'crickets-2', 1, .35, 0), (O + 'frog-1', .8, .3, 2), (rai(d, 120, 500), 1, .4, 0), to=.8)
    W['tuyet'] = vong(d, (O + 'wind-4', .8, .8, 0), (rai(d, 400, 1600, .3), 1, .8, 0), (O + 'wind-1', .9, .7, 2))
    W['lua'] = vong(d, (rai(d, 50, 220, .5), 1, 1, 0), (F0 + 'frying_sizzle-4', .7, .35, 0), (O + 'campfire-1', .9, .7, 0), (O + 'bubbles-1', .45, .6, 3), (O + 'twig_snap-1', .7, .5, 9))
    W['mua'] = vong(d, (O + 'rain-1', 1, .8, 0), (O + 'rain-3', 1, .6, 0), (rai(d, 1500, 6000, .2), 1, .3, 0))
    W['suong'] = vong(d, (rai(d, 90, 320, .2), 1, 1, 0), (F0 + 'owl-2', .85, .35, 2), (O + 'breath-3', .5, .25, 3), to=.8)
    W['dem'] = vong(d, (O + 'crickets-2', .95, .6, 0), (rai(d, 120, 400), 1, .5, 0), (F0 + 'wolf_howl-1', .8, .55, 1), (F0 + 'owl-1', .9, .3, 1), to=.8)
    return W
def ghi(f, x, br): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', br, f], input=np.asarray(x, np.float32).tobytes(), check=True)
def dai_(ten, D):  # đầu dải có một tiếng tách làm mốc, trang tìm mốc để biết máy giải mã lệch bao nhiêu
    x = [np.zeros(int(.1 * SR))]; x[0] = np.concatenate([x[0], np.ones(8) * .9, np.zeros(int(.3 * SR) - 8)]); t = .4; M = {}
    for k, v in D.items(): v = v if len(v) else np.zeros(9); M[k] = [round(t, 4), round(len(v) / SR, 3)]; g = int(.08 * SR); x += [v, np.zeros(g)]; t += (len(v) + g) / SR
    y = np.concatenate(x); ghi(f'{RA}/am-{ten}.mp3', y, '80k'); print(ten, len(D), 'tiếng', round(len(y) / SR), 'giây', os.path.getsize(f'{RA}/am-{ten}.mp3') // 1024, 'KB'); return M
if __name__ == '__main__':
    M = {k: dai_(k, f()) for k, f in (('danh', danh), ('quai', quai), ('chieu', chieu))}
    for k, y in thoitiet().items(): e = int(.15 * SR); ghi(f'{RA}/am-t-{k}.mp3', np.concatenate([y[-e:], y, y[:2 * e]]), '56k')
    open(f'{RA}/amds.js', 'w').write('// chỗ bắt đầu và độ dài từng tiếng trong dải, do dung/amthanh/tieng.py ghi\nexport const DAI = ' + json.dumps(M, separators=(',', ':')) + ';\n')
