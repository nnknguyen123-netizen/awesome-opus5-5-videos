#!/usr/bin/env python3
"""Dựng toàn bộ tiếng động của game thành một tệp: python3 tools/sounds.py (cần numpy và ffmpeg).
Ra public/snd/fx.mp3 và public/snd/fx.json {tên: [[bắt đầu, dài], ...]}, mỗi tiếng có thể có nhiều biến thể."""
import json, os, subprocess, sys, zlib
import numpy as np
SR = 44100
rng = np.random.default_rng(1)
T = lambda d: np.arange(int(d * SR)) / SR
U = lambda a, b: float(rng.uniform(a, b))

# ---------- Công cụ ----------
def ad(t, a, d, p=1.0):
    """lên trong a giây rồi tắt dần, d là thời gian còn 1/e"""
    return np.minimum(1, t / max(a, 1e-4)) ** p * np.exp(-np.maximum(0, t - a) / d)
def fade(x, a=0.002, b=0.02):
    n, m = int(a * SR), min(len(x), int(b * SR)); x = x.copy()
    if n: x[:n] *= np.linspace(0, 1, n)
    if m: x[-m:] *= np.linspace(1, 0, m) ** 1.5
    return x
def spec(x, shape, N=1024):
    """lọc theo thời gian: shape(f, t) trả về độ lớn từng tần số tại từng lúc"""
    H = N // 4; w = np.hanning(N + 1)[:-1]; L = len(x); y = np.concatenate([np.zeros(N), x, np.zeros(N * 2)]); k = (len(y) - N) // H
    F = np.stack([y[i * H:i * H + N] * w for i in range(k)]); X = np.fft.rfft(F, axis=1)
    f = np.fft.rfftfreq(N, 1 / SR)[None, :]; t = np.clip((np.arange(k) * H + N / 2 - N) / SR, 0, L / SR)[:, None]
    X *= shape(np.maximum(f, 20), t); F = np.fft.irfft(X, N, axis=1) * w; o = np.zeros(len(y))
    for i in range(k): o[i * H:i * H + N] += F[i]
    return o[N:N + L] / 1.5
bump = lambda f, c, w: np.exp(-(np.log2(f / c) / w) ** 2)       # quanh tần số c, rộng w quãng tám
low = lambda f, c, s=2: 1 / (1 + (f / c) ** (2 * s))
high = lambda f, c, s=2: 1 - low(f, c, s)
def noise(d, shape, N=1024): return spec(rng.standard_normal(int(d * SR)), shape, N)
def sweep(d, f0, f1, k=1.0):
    t = T(d); f = f0 * (f1 / f0) ** ((t / d) ** k); return np.sin(2 * np.pi * np.cumsum(f) / SR)
def modal(d, f, dec, amp=None, spread=0.0):
    """vật rắn rung: mỗi tần số riêng tắt nhanh chậm khác nhau"""
    t = T(d); o = np.zeros(len(t))
    for i, q in enumerate(f):
        a = amp[i] if amp is not None else 1 / (1 + i * 0.35); g = dec[i] if hasattr(dec, '__len__') else dec / (1 + i * 0.28)
        for dt in ((1 - spread, 1 + spread) if spread else (1,)): o += a * np.sin(2 * np.pi * q * dt * t + U(0, 6)) * np.exp(-t / g)
    return o
def mix(d, *parts):
    """parts: (lúc bắt đầu, âm lượng, tiếng)"""
    o = np.zeros(int(d * SR))
    for at, v, x in parts:
        i = int(at * SR); n = min(len(x), len(o) - i)
        if n > 0: o[i:i + n] += x[:n] * v
    return o
unit = lambda x: x / (np.abs(x).max() + 1e-9)
def turb(d, rate, depth):
    """biên độ chập chờn như lửa, gió"""
    n = int(d * rate) + 4; p = rng.uniform(1 - depth, 1, n); return np.interp(T(d) * rate, np.arange(n), p)
def grains(d, n, make, env=lambda u: 1.0, skew=1.0):
    o = np.zeros(int(d * SR) + SR)
    for _ in range(n):
        u = U(0, 1) ** skew; g = make() * env(u) * U(0.25, 1); i = int(u * d * SR); o[i:i + len(g)] += g[:len(o) - i]
    return o[:int(d * SR)]
def room(x, d=0.35, v=0.18, bright=3500):
    """vang ngắn gắn sẵn cho đỡ khô"""
    n = int(d * SR); ir = rng.standard_normal(n) * np.exp(-np.arange(n) / (n / 5)); ir = spec(ir, lambda f, t: low(f, bright, 1)); L = len(x) + n
    M = 1 << int(np.ceil(np.log2(L))); w = np.fft.irfft(np.fft.rfft(x, M) * np.fft.rfft(ir, M), M)[:L]; o = np.zeros(L); o[:len(x)] = x; return o + unit(w) * np.abs(x).max() * v
sat = lambda x, k: np.tanh(unit(x) * k) / np.tanh(k)

# ---------- Vật liệu ----------
STEEL = [1.0, 1.62, 2.41, 2.93, 3.71, 4.55, 5.43, 6.79, 8.21]
def whoosh(d, f0, f1, w=0.8, at=0.45, N=512): # lưỡi xé gió: tần số lên rồi xuống theo cú vung
    return unit(noise(d, lambda f, t: bump(f, f0 + (f1 - f0) * np.exp(-((t / d - at) / 0.22) ** 2), w) * np.exp(-((t / d - at) / 0.24) ** 2), N))
def ring(f, d, dec, v=1.0): return unit(modal(d, [f * q * U(0.985, 1.015) for q in STEEL], dec, spread=0.0016)) * v
def clang(f, d=0.7, dec=0.22): return mix(d, (0, 1, ring(f, d, dec)), (0, 0.7, unit(noise(0.03, lambda q, t: high(q, 2500) * np.exp(-t / 0.006), 256))))
def spark_grain(): return noise(U(0.002, 0.007), lambda f, t: bump(f, U(1500, 6500), 0.7), 128) * 0.5
def crackle(d, n, env=lambda u: 1.0): # củi nổ lách tách
    def g():
        k = U(0.003, 0.014); t = T(k); return np.sin(2 * np.pi * U(700, 4200) * t) * np.exp(-t / (k / 4)) + rng.standard_normal(len(t)) * np.exp(-t / (k / 6)) * 0.8
    return unit(grains(d, n, g, env))
def fire(d, c=420, a=0.05, dec=0.6, w=1.5): # thân lửa: gió nóng gầm trầm, chập chờn
    t = T(d); x = noise(d, lambda f, q: bump(f, c * (1 + 0.5 * np.exp(-q / 0.15)), w) + 0.12 * bump(f, 2600, 1.2)); return unit(x * turb(d, 24, 0.75) * ad(t, a, dec))
def boom(d, f0=95, f1=34, dec=0.28): # sức ép của vụ nổ
    t = T(d); return unit(sweep(d, f0, f1, 0.5) * ad(t, 0.004, dec) + 0.7 * noise(d, lambda f, q: low(f, 900 * np.exp(-q / 0.16) + 70)) * ad(t, 0.003, dec))
def glass(d, n, lo=2200, hi=9000, skew=1.6): # tinh thể băng vỡ
    def g(): f = U(lo, hi); k = U(0.03, 0.16); return modal(k, [f, f * 1.47, f * 2.09], k / 4)
    return unit(grains(d, n, g, lambda u: 1 - u * 0.6, skew))
def arc(d, rate=70, dens=0.6): # tia điện: xung dồn dập, đứt quãng
    t = T(d); ph = np.cumsum(rate * (1 + 0.5 * np.interp(t * 40, np.arange(int(d * 40) + 3), rng.standard_normal(int(d * 40) + 3)))) / SR; saw = (ph % 1) * 2 - 1
    gate = np.repeat(rng.random(int(d * 90) + 2) < dens, SR // 90)[:len(t)]; gate = np.convolve(gate, np.ones(60) / 60, 'same')
    x = np.sign(saw) * np.abs(saw) ** 6 + rng.standard_normal(len(t)) * (np.abs(saw) > 0.7) * 0.8; return unit(spec(x * gate, lambda f, q: high(f, 700, 1) * (0.35 + bump(f, 3200, 1.3)), 512))
def wet(d, n=26, lo=180, hi=900): # nhớp nháp: bọt vỡ
    def g(): k = U(0.012, 0.05); t = T(k); f = U(lo, hi); return np.sin(2 * np.pi * (f * t + f * 9 * t * t)) * np.exp(-t / (k / 3.5))
    return unit(grains(d, n, g))
def bell(f, d, dec): return unit(modal(d, [f, f * 2.0, f * 2.99, f * 4.17, f * 5.43], [dec, dec * .7, dec * .45, dec * .3, dec * .2], [1, .45, .3, .16, .1], 0.0012))
def choir(fs, d, a, dec): # dàn đồng ca xa
    t = T(d); x = sum(np.sin(2 * np.pi * np.cumsum(f * (1 + 0.006 * np.sin(2 * np.pi * U(4, 6) * t + U(0, 6)) + dt)) / SR + U(0, 6)) + 0.5 * (((np.cumsum(f * (1 + dt)) / SR) % 1) - 0.5) for f in fs for dt in (-0.004, 0.0, 0.005))
    return unit(spec(x, lambda f, q: 0.25 * low(f, 900) + bump(f, 720, 0.35) + 0.6 * bump(f, 1180, 0.3) + 0.2 * bump(f, 2700, 0.4)) * ad(t, a, dec, 1.4))
def pts(d, p): t = T(d); return np.interp(t / d, [q[0] for q in p], [q[1] for q in p])
VOW = {'a': (760, 1250, 2600), 'o': (480, 860, 2450), 'u': (330, 760, 2300), 'e': (520, 1800, 2550), 'i': (310, 2250, 3000), 'ơ': (560, 1220, 2450)}
def voice(d, f0, vow, env, size=1.0, rough=0.0, breath=0.12, drive=1.2, sub=0.0):
    """giọng: dây thanh rung, đi qua cổ họng. f0 và env là các mốc (vị trí, giá trị), vow là chuỗi nguyên âm nối nhau, size<1 là con to"""
    t = T(d); f = pts(d, f0) * (1 + 0.012 * np.interp(t * 60, np.arange(int(d * 60) + 3), rng.standard_normal(int(d * 60) + 3))); ph = np.cumsum(f) / SR
    p = ph % 1; x = np.where(p < 0.62, np.sin(np.pi * p / 0.62) ** 2, 0); x = np.diff(x, prepend=x[0]) * SR / np.maximum(f, 40) * 0.25
    if sub: x *= 1 + sub * np.sign(np.sin(np.pi * ph))              # rung nửa nhịp, giọng khàn đục
    if rough: m = np.interp(t * 95, np.arange(int(d * 95) + 3), rng.uniform(1 - rough, 1, int(d * 95) + 3)); x = x * m + rng.standard_normal(len(t)) * rough * 0.3 * (p < 0.6)
    x = x + rng.standard_normal(len(t)) * breath; V = [VOW[v] for v in vow]; n = len(V)
    def shape(q, s):
        u = np.clip(s / d, 0, 1) * (n - 1); o = 0.05 * low(q, 3000)
        for k, (amp, w) in enumerate(((1, 0.26), (0.62, 0.2), (0.28, 0.2))): o = o + amp * bump(q, np.interp(u, np.arange(n), [v[k] for v in V]) * size, w)
        return o + 0.25 * low(q, 260 * size)
    return unit(sat(spec(x, shape) * pts(d, env), drive))
E0 = [(0, 0), (.06, 1), (.35, .8), (1, 0)]

# ---------- Bảng tiếng: tên -> (âm lượng, số biến thể, hàm) ----------
B = {}
def snd(name, vol, n=1):
    def reg(fn): B[name] = (vol, n, fn); return fn
    return reg
# Vũ khí
@snd('sword', .5, 3)
def _(): return mix(.42, (0, 1, whoosh(.24, 900, U(3800, 4800), .75)), (.05, .16, ring(U(2300, 2700), .34, .1)))
@snd('dagger', .42, 3)
def _(): return mix(.26, (0, 1, whoosh(.14, 1900, U(5600, 7400), .6)), (.03, .13, ring(U(3700, 4500), .2, .05)))
@snd('axe', .62, 2)
def _(): return mix(.5, (0, 1, whoosh(.36, 260, U(1300, 1700), .95, .5, 1024)), (.1, .4, unit(sweep(.24, 150, 66) * ad(T(.24), .05, .08))))
@snd('scythe', .6, 2)
def _(): return mix(.62, (0, 1, whoosh(.4, 500, U(2600, 3300), .8, .5)), (.12, .22, ring(U(1500, 1750), .48, .16)))
@snd('thrust', .5, 2)
def _(): return mix(.3, (0, 1, whoosh(.16, 1200, U(3000, 3800), .6, .3)), (.02, .2, unit(sweep(.12, 420, 190) * ad(T(.12), .01, .04))))
@snd('hammer', .62, 2)
def _(): return mix(.44, (0, 1, whoosh(.32, 200, U(900, 1200), 1.0, .5, 1024)), (.1, .5, unit(sweep(.2, 130, 58) * ad(T(.2), .04, .07))))
def string(f, d): return unit(modal(d, [f, f * 2.01, f * 3.02, f * 4.05, f * 5.1], .055, [1, .7, .5, .3, .2]))
@snd('bow', .5, 3)
def _(): return mix(.34, (0, .8, string(U(170, 205), .2)), (0, .5, unit(noise(.02, lambda f, t: bump(f, 1900, 1), 256))), (.015, .55, whoosh(.24, 1600, U(4200, 5200), .5, .2)))
@snd('xbow', .4, 3)
def _(): return mix(.2, (0, 1, unit(modal(.09, [U(310, 360), 830, 1490, 2310], .02))), (.004, .5, unit(noise(.03, lambda f, t: bump(f, 2600, .9) * np.exp(-t / .008), 256))), (.02, .3, whoosh(.14, 2200, 5200, .5, .2)))
@snd('musket', .8, 2)
def _(): return room(mix(.6, (0, 1, unit(noise(.05, lambda f, t: high(f, 300, 1) * np.exp(-t / .012), 256))), (0, 1, boom(.5, 150, 42, .13)), (.03, .3, unit(noise(.5, lambda f, t: bump(f, 700 * np.exp(-t / .3), 1.5)) * ad(T(.5), .01, .14)))), .7, .35)
@snd('flame', .45, 3)
def _(): return fade(mix(.42, (0, 1, fire(.42, U(480, 620), .04, .16)), (0, .4, crackle(.36, 12)), (0, .35, unit(noise(.3, lambda f, t: bump(f, 2200, 1)) * ad(T(.3), .03, .08)))), .01, .1)
@snd('zap', .42, 3)
def _(): return mix(.34, (0, 1, arc(.22, U(90, 130), .75) * ad(T(.22), .002, .09)), (0, .5, unit(sweep(.12, 2600, 300, .5) * ad(T(.12), .002, .03))), (.1, .25, arc(.2, 60, .35)))
@snd('holy', .45, 3)
def _(): f = [784, 880, 988][int(U(0, 2.99))]; return room(mix(.6, (0, .8, bell(f, .55, .14)), (.03, .4, bell(f * 1.5, .5, .1)), (0, .35, whoosh(.2, 2400, 6500, .7, .3))), .4, .3, 6000)
@snd('dark', .5, 3)
def _(): t = T(.4); return mix(.5, (0, 1, unit(sweep(.4, U(210, 250), 70) * (1 + .7 * np.sin(2 * np.pi * 31 * t)) * ad(t, .02, .12))), (0, .7, unit(noise(.4, lambda f, q: bump(f, 900 * np.exp(-q / .2) + 200, .7)) * ad(t, .04, .1))), (.02, .3, voice(.36, [(0, 130), (1, 80)], 'uo', E0, .8, .5, .9)))
@snd('star', .4, 3)
def _(): d = .3; t = T(d); return mix(.34, (0, 1, unit(noise(d, lambda f, q: bump(f, 5200, .5), 256) * (.5 + .5 * np.sin(2 * np.pi * U(34, 42) * t)) * ad(t, .02, .09))), (0, .2, ring(U(4200, 5000), .28, .07)))
@snd('frostbolt', .45, 2)
def _(): return mix(.5, (0, .8, whoosh(.24, 2600, 7200, .6, .25)), (.02, .55, glass(.4, 12, 3200, 9000)), (0, .3, unit(sweep(.12, 900, 260) * ad(T(.12), .004, .04))))
@snd('ember', .5, 2)
def _(): return mix(.5, (0, 1, fire(.45, 560, .015, .13)), (0, .45, unit(sweep(.16, 320, 90) * ad(T(.16), .004, .05))), (.05, .35, crackle(.4, 10)))
# Trúng đòn theo loại vũ khí
@snd('cut', .5, 3)
def _(): return mix(.24, (0, 1, unit(noise(.1, lambda f, t: bump(f, U(2200, 3200), 1) * np.exp(-t / .02), 256))), (.004, .8, unit(noise(.14, lambda f, t: low(f, 700) * np.exp(-t / .035)))), (.02, .5, wet(.16, 9)))
@snd('blunt', .62, 3)
def _(): return mix(.26, (0, 1, unit(sweep(.16, U(170, 210), 55) * ad(T(.16), .002, .045))), (0, .7, unit(noise(.1, lambda f, t: low(f, 1300) * np.exp(-t / .022), 512))), (.01, .3, unit(modal(.08, [U(600, 760), 1130, 1720], .014))))
@snd('stick', .45, 3)
def _(): return mix(.18, (0, 1, unit(modal(.1, [U(420, 520), 910, 1530], .016))), (0, .7, unit(noise(.06, lambda f, t: low(f, 1800) * np.exp(-t / .014), 256))))
@snd('sizzle', .4, 3)
def _(): return mix(.34, (0, .8, fire(.3, 700, .004, .07)), (0, .6, unit(noise(.3, lambda f, t: high(f, 3500, 1), 256) * turb(.3, 60, .8) * ad(T(.3), .004, .08))), (0, .5, crackle(.24, 9)))
@snd('shock', .36, 3)
def _(): return mix(.22, (0, 1, arc(.18, U(140, 190), .8) * ad(T(.18), .001, .05)), (0, .4, unit(sweep(.06, 1900, 240) * ad(T(.06), .001, .02))))
@snd('smite', .36, 3)
def _(): return mix(.34, (0, .8, bell(U(1250, 1500), .32, .07)), (0, .8, unit(noise(.06, lambda f, t: bump(f, 1700, 1.2) * np.exp(-t / .014), 256))))
@snd('hex', .42, 3)
def _(): return mix(.3, (0, 1, unit(sweep(.2, U(260, 320), 80) * ad(T(.2), .003, .05))), (0, .6, unit(noise(.24, lambda f, t: bump(f, 620, .7)) * ad(T(.24), .02, .06))))
@snd('bone', .5, 3)
def _(): return grains(.2, 5, lambda: modal(.05, [U(900, 1500), U(1900, 2600), U(3200, 3900)], .009), skew=2) + mix(.2, (0, .8, unit(noise(.06, lambda f, t: low(f, 1600) * np.exp(-t / .013), 256))))
@snd('metal', .5, 3)
def _(): return clang(U(680, 980), .5, .11)
# Chiêu
@snd('fireball', .85)
def _(): return mix(1.0, (0, 1, fire(.95, 300, .05, .32)), (0, .7, unit(sweep(.45, 190, 60) * ad(T(.45), .03, .14))), (.05, .5, crackle(.8, 34, lambda u: 1 - u)))
@snd('fireboom', .95, 2)
def _(): return room(mix(1.3, (0, 1, boom(1.0, 110, 32, .24)), (0, .9, fire(1.25, 380, .012, .36)), (.04, .5, crackle(1.2, 46, lambda u: 1 - u * .8))), .7, .25)
@snd('burn', .6, 2)
def _(): return fade(mix(1.9, (0, 1, fire(1.9, 330, .12, 1.1)), (0, .7, crackle(1.8, 60, lambda u: 1 - u * .5))), .02, .5)
@snd('ice', .8, 2)
def _(): return room(mix(.9, (0, .9, unit(noise(.12, lambda f, t: high(f, 1500, 1) * np.exp(-t / .03), 256))), (0, 1, glass(.8, 46)), (0, .5, boom(.3, 160, 60, .07)), (.03, .4, unit(grains(.6, 40, spark_grain, skew=1.8)))), .5, .25, 8000)
@snd('frost', .7)
def _(): d = 1.0; return room(mix(d, (0, 1, unit(noise(d, lambda f, t: bump(f, 2500 + 4200 * t / d, .8)) * ad(T(d), .3, .3))), (.1, .7, glass(.85, 40, 2600, 8500, .7)), (0, .35, whoosh(.7, 500, 1500, .9, .3))), .5, .25, 8000)
@snd('thunder', .95, 2)
def _():
    d = 1.7; t = T(d); r = noise(d, lambda f, q: low(f, 420 * np.exp(-q / .5) + 60), 2048) * np.interp(t * 7, np.arange(16), rng.uniform(.25, 1, 16)) * ad(t, .03, .55)
    return room(mix(d, (0, 1, unit(noise(.12, lambda f, q: high(f, 500, 1) * np.exp(-q / .03), 256))), (.02, .45, arc(.25, 60, .6) * ad(T(.25), .002, .09)), (.02, 1, unit(r)), (0, .7, boom(.5, 90, 35, .16))), .8, .3)
@snd('charge2', .55)
def _(): d = .8; t = T(d); return mix(d, (0, 1, unit(np.sin(2 * np.pi * np.cumsum(180 + 900 * (t / d) ** 2) / SR) * (1 + .6 * np.sin(2 * np.pi * 47 * t)) * (t / d) ** 1.2 * np.minimum(1, (d - t) / .06))), (0, .8, arc(d, 80, .5) * (t / d)))
@snd('wind', .75, 2)
def _(): return mix(.9, (0, 1, whoosh(.85, 260, 1500, .9, .35, 1024)), (0, .5, whoosh(.7, 900, 3400, .5, .4)))
@snd('twister', .7)
def _(): d = 1.7; t = T(d); return fade(unit(noise(d, lambda f, q: bump(f, 620 + 330 * np.sin(2 * np.pi * 2.6 * q), .5) + .5 * bump(f, 190, .6)) * (.6 + .4 * np.sin(2 * np.pi * 2.6 * t)) * ad(t, .25, .9)), .02, .4)
@snd('slam', .95, 2)
def _():
    rock = lambda: modal(U(.03, .08), [U(180, 700), U(700, 1500)], .014)
    return room(mix(1.0, (0, 1, boom(.8, 105, 30, .2)), (0, .6, unit(noise(.12, lambda f, t: low(f, 2400) * np.exp(-t / .03), 512))), (.05, .5, unit(grains(.7, 34, rock, lambda u: 1 - u, 1.4)))), .5, .22)
@snd('crackrun', .85)
def _(): rock = lambda: modal(U(.03, .09), [U(140, 600), U(600, 1300)], .018); return mix(.95, (0, .9, boom(.4, 110, 40, .12)), (.05, 1, unit(grains(.8, 60, rock))), (.0, .5, unit(noise(.9, lambda f, t: low(f, 300)) * ad(T(.9), .05, .3))))
@snd('spin', .65)
def _(): return mix(.9, *[(i * .17, 1 - i * .1, whoosh(.26, 400, 2100, .85)) for i in range(4)], *[(i * .17 + .06, .14, ring(1900, .25, .07)) for i in range(4)])
@snd('shout', .8, 2)
def _(): return room(voice(.75, [(0, 120), (.2, U(200, 225)), (.6, 185), (1, 110)], 'oaa', [(0, 0), (.08, 1), (.6, .9), (1, 0)], .92, .45, .2, 2.6, .25), .6, .3)
@snd('taunt', .8)
def _(): return room(mix(.95, (0, .6, clang(620, .6, .17)), (.13, .7, clang(540, .7, .2)), (.2, .9, voice(.6, [(0, 125), (.25, 175), (1, 95)], 'ơa', E0, .88, .5, .2, 2.4, .3))), .5, .25)
@snd('dash', .55, 2)
def _(): return mix(.4, (0, 1, whoosh(.36, 400, 2300, .8, .3)), (0, .3, unit(sweep(.14, 200, 80) * ad(T(.14), .005, .04))))
@snd('leapup', .65)
def _(): return mix(.7, (0, .6, voice(.3, [(0, 140), (.4, 210), (1, 150)], 'ơa', E0, .92, .3, .2, 1.8)), (.1, 1, whoosh(.55, 300, 1500, .8, .5)))
@snd('chain', .7)
def _(): return mix(.75, (0, .8, whoosh(.4, 500, 2000, .7, .4)), (.02, .8, unit(grains(.55, 26, lambda: modal(.09, [U(1500, 2300), U(2900, 3700), U(4700, 5600)], .017)))), (.5, .6, clang(850, .25, .05)))
@snd('shieldhit', .75, 2)
def _(): return room(mix(.8, (0, 1, clang(U(390, 440), .8, .28)), (0, .6, boom(.2, 170, 70, .05))), .4, .2)
@snd('rain', .7)
def _(): return mix(1.4, (0, .8, unit(grains(1.1, 26, lambda: whoosh(U(.14, .24), 1900, U(3600, 5400), .4, .5)))), (.25, .7, unit(grains(1.05, 26, lambda: modal(.06, [U(380, 560), U(900, 1400)], .013)))))
@snd('homing', .55)
def _(): return mix(.6, (0, .8, string(190, .2)), (.02, .8, whoosh(.5, 1500, 4800, .4, .3)), (.05, .25, bell(1320, .45, .1)))
@snd('trap', .6)
def _(): return mix(.5, (0, .8, clang(1300, .2, .03)), (.09, 1, clang(760, .3, .05)), (.12, .5, glass(.35, 12)))
@snd('mark', .5)
def _(): return mix(.5, (0, 1, unit(sweep(.12, 1300, 1300) * ad(T(.12), .003, .03))), (.12, 1, unit(sweep(.3, 1950, 1900) * ad(T(.3), .003, .08))), (0, .3, whoosh(.3, 900, 2600, .5)))
@snd('cock', .55)
def _(): return mix(.5, (0, .8, clang(1700, .1, .015)), (.13, 1, clang(1150, .16, .025)), (.2, .4, unit(noise(.3, lambda f, t: bump(f, 3600, .6)) * turb(.3, 70, .9) * ad(T(.3), .1, .1))))
@snd('cannon', 1)
def _(): return room(mix(1.2, (0, 1, unit(noise(.06, lambda f, t: high(f, 200, 1) * np.exp(-t / .016), 256))), (0, 1, boom(1.0, 125, 28, .28)), (.04, .35, whoosh(.6, 700, 2600, .7, .15))), 1.0, .4)
@snd('oil', .6)
def _(): return mix(.8, (0, 1, wet(.7, 46, 120, 620)), (0, .7, unit(noise(.25, lambda f, t: low(f, 900) * np.exp(-t / .07)))))
@snd('gas', .7, 2)
def _(): return mix(.8, (0, .8, boom(.3, 130, 50, .08)), (0, 1, wet(.5, 40, 150, 900)), (.04, .45, unit(noise(.7, lambda f, t: bump(f, 2800, .9)) * ad(T(.7), .03, .2))))
@snd('forge', .65, 2)
def _(): return room(mix(.75, (0, 1, clang(U(980, 1100), .6, .19)), (.2, .7, clang(U(1080, 1220), .5, .15))), .4, .2)
@snd('turret', .75)
def _(): return mix(1.0, (0, .9, boom(.25, 140, 55, .06)), (.02, .6, clang(560, .4, .08)), (.2, .5, unit(grains(.4, 9, lambda: clang(U(1300, 1900), .06, .012)))), (.62, .9, clang(820, .36, .09)))
@snd('heal', .6)
def _(): return room(mix(1.3, *[(i * .085, .75, bell(f, .9, .24)) for i, f in enumerate((523, 659, 784, 1047))], (0, .55, choir((262, 330, 392), 1.2, .2, .4)), (.05, .2, unit(grains(1.0, 20, lambda: bell(U(2600, 5200), .12, .03))))), .8, .3, 6000)
@snd('ward', .6)
def _(): return room(mix(1.1, (0, .8, bell(392, 1.0, .3)), (.05, .5, bell(587, .9, .24)), (0, .5, whoosh(.6, 500, 2600, .8, .4)), (0, .4, choir((196, 294), 1.0, .15, .35))), .7, .3, 5000)
@snd('holywave', .75)
def _(): return room(mix(1.2, (0, .8, choir((294, 370, 440, 587), 1.1, .06, .38)), (0, .7, whoosh(.7, 500, 3600, .9, .25)), (0, .5, bell(880, .9, .2)), (0, .5, boom(.4, 120, 48, .1))), .8, .3, 6000)
@snd('drain', .7)
def _(): d = 1.1; t = T(d); return room(mix(d, (0, .8, unit(noise(d, lambda f, q: bump(f, 420 + 900 * (q / d), .4)) * (.6 + .4 * np.sin(2 * np.pi * 8 * t)) * ad(t, .25, .45))), (0, .6, voice(d, [(0, 95), (.5, 140), (1, 85)], 'uou', [(0, 0), (.4, 1), (1, 0)], .8, .4, .7)), (0, .5, unit(sweep(d, 70, 120) * ad(t, .3, .4)))), .8, .35)
@snd('curse', .65)
def _(): return room(mix(1.2, *[(i * .13, .6, voice(U(.45, .75), [(0, U(150, 260)), (1, U(100, 170))], ['iu', 'eo', 'ai', 'uơ'][i], E0, 1.05, .2, 2.6, 1.1)) for i in range(4)], (0, .7, unit(sweep(1.0, 95, 58) * ad(T(1.0), .1, .35)))), .9, .45)
@snd('raise', .75)
def _(): return room(mix(1.3, (0, .6, unit(noise(.9, lambda f, t: low(f, 380)) * turb(.9, 18, .8) * ad(T(.9), .1, .4))), (.15, .9, unit(grains(.95, 34, lambda: modal(.06, [U(700, 1500), U(1900, 2900), U(3300, 4200)], .011)))), (.35, .6, voice(.8, [(0, 85), (.4, 118), (1, 70)], 'uơo', E0, .82, .7, .5, 2, .4))), .6, .3)
@snd('vanish', .6)
def _(): return room(mix(.8, (0, 1, whoosh(.6, 3000, 380, 1, .15)), (0, .5, unit(noise(.7, lambda f, t: low(f, 600)) * ad(T(.7), .02, .16)))), .6, .35)
@snd('blink', .6)
def _(): return room(mix(.6, (0, 1, whoosh(.3, 3800, 500, .6, .7)), (.24, .8, boom(.3, 190, 60, .06)), (.2, .4, unit(sweep(.3, 300, 1500) * ad(T(.3), .02, .07)))), .5, .35)
@snd('reap', .8)
def _(): return room(mix(1.0, (0, 1, whoosh(.55, 300, 2300, 1, .5)), (.14, .35, ring(1250, .8, .26)), (.2, .5, voice(.6, [(0, 240), (.3, 190), (1, 90)], 'iu', E0, .85, .4, 1.2, 1.4))), .7, .35)
@snd('roots', .75)
def _(): d = 1.2; return mix(d, (0, .8, wet(1.1, 60, 90, 420)), (0, .7, unit(noise(d, lambda f, t: low(f, 240)) * turb(d, 14, .8) * ad(T(d), .08, .45))), (.05, .5, unit(grains(1.0, 22, lambda: modal(.05, [U(240, 520), U(700, 1100)], .012)))))
@snd('hole', .85)
def _(): d = 1.7; t = T(d); return room(mix(d, (0, 1, unit(sweep(d, 46, 92) * (1 + .5 * np.sin(2 * np.pi * (4 + 6 * t / d) * t)) * ad(t, .35, .8))), (0, .7, unit(noise(d, lambda f, q: bump(f, 300 + 1100 * (q / d) ** 2, .45)) * ad(t, .5, .6)))), .9, .35)
@snd('ray', .75)
def _(): d = 1.5; t = T(d); s = sum(np.sign(np.sin(2 * np.pi * f * t + U(0, 6))) for f in (88, 88.9, 132.6)); return fade(mix(d, (0, 1, unit(spec(s, lambda f, q: bump(f, 700 + 260 * np.sin(2 * np.pi * 5 * q), .9) + .4 * low(f, 200)) * ad(t, .06, 1.1))), (0, .35, arc(d, 110, .45))), .01, .3)
@snd('meteor', .8)
def _(): d = 1.1; t = T(d); return mix(d, (0, .55, unit(sweep(d, 1500, 330, 1.3) * ad(t, .25, .8) * (t / d) ** .7)), (0, 1, unit(noise(d, lambda f, q: bump(f, 1900 - 1500 * q / d, .8)) * (t / d) ** 1.4)), (0, .6, crackle(d, 30, lambda u: u)))
@snd('soulbell', .6)
def _(): return room(mix(.9, (0, .8, bell(311, .85, .26)), (0, .6, unit(sweep(.5, 120, 60) * ad(T(.5), .01, .14)))), .7, .35)
# Người chơi trúng đòn: mỗi nhân vật một giọng, một chất giáp
def grunt(f, size, vow, d=.26, rough=.35, breath=.3, sub=.15): return voice(d, [(0, f * 1.18), (.25, f * 1.3), (1, f * .72)], vow, [(0, 0), (.05, 1), (.3, .75), (1, 0)], size, rough, breath, 1.9, sub)
HURT = [
    lambda: mix(.42, (0, .5, clang(U(560, 680), .3, .06)), (.02, 1, grunt(U(105, 118), .88, 'ơu'))),
    lambda: mix(.36, (0, .6, unit(noise(.07, lambda f, t: low(f, 1500) * np.exp(-t / .018), 512))), (.01, 1, grunt(U(205, 228), 1.1, 'ae', .22, .2, .4, 0))),
    lambda: mix(.44, (0, .4, clang(U(380, 460), .28, .05)), (.02, 1, grunt(U(82, 94), .8, 'oo', .32, .6, .3, .4))),
    lambda: mix(.4, (0, .3, bell(U(1000, 1150), .3, .06)), (.01, 1, grunt(U(168, 186), 1.02, 'ơa', .28, .15, .5, 0))),
    lambda: mix(.3, (0, .5, unit(noise(.05, lambda f, t: low(f, 1900) * np.exp(-t / .013), 256))), (.01, 1, grunt(U(146, 162), 1.0, 'ei', .18, .3, 1.4, 0))),
    lambda: mix(.4, (0, .3, arc(.2, 120, .4) * ad(T(.2), .002, .05)), (.01, 1, grunt(U(130, 142), .96, 'aơ', .27, .25, .6, 0)))]
for i, h in enumerate(HURT): B[f'hurt{i}'] = (.62, 3, h)
FALL = [(112, .88, 'aơu', .4, .2), (215, 1.1, 'aeơ', .2, 0), (88, .8, 'oou', .6, .4), (176, 1.02, 'aơu', .2, 0), (154, 1.0, 'eơu', .35, 0), (136, .96, 'aou', .25, 0)]
for i, (f, s, v, r, b) in enumerate(FALL): B[f'fall{i}'] = (.75, 1, lambda f=f, s=s, v=v, r=r, b=b: room(mix(1.2, (0, 1, voice(.8, [(0, f * 1.35), (.2, f * 1.45), (1, f * .55)], v, [(0, 0), (.04, 1), (.4, .7), (1, 0)], s, r, .5, 2, b)), (.62, .8, boom(.3, 120, 48, .07)), (.64, .3, clang(700, .3, .05))), .5, .25))
# Quái: z thây ma, d quỷ khuyển, c tà sư, b đồ tể, p thây nổ, a thây giáp
@snd('z_say', .5, 3)
def _(): f = U(78, 105); return room(voice(U(.8, 1.1), [(0, f), (.3, f * 1.25), (.7, f), (1, f * .8)], ['uơo', 'ơou', 'oau'][int(U(0, 2.99))], [(0, 0), (.25, 1), (.6, .8), (1, 0)], .86, .75, .5, 2, .45), .4, .2)
@snd('z_atk', .5, 2)
def _(): f = U(120, 140); return mix(.45, (0, 1, voice(.38, [(0, f), (.3, f * 1.4), (1, f * .7)], 'ơa', E0, .88, .8, .4, 2.6, .5)), (.1, .4, whoosh(.25, 700, 2200, .8)))
@snd('z_die', .55, 3)
def _(): f = U(115, 140); return mix(.7, (0, 1, voice(.5, [(0, f * 1.3), (.2, f * 1.2), (1, f * .5)], 'aơu', E0, .86, .8, .5, 2.2, .5)), (.08, .5, wet(.4, 18)), (.4, .5, unit(sweep(.16, 130, 55) * ad(T(.16), .003, .05))))
@snd('d_say', .5, 3)
def _(): d = U(.5, .7); r = U(26, 34); t = T(d); x = voice(d, [(0, 95), (.5, 125), (1, 88)], 'ơa', [(0, 0), (.2, 1), (.8, .8), (1, 0)], 1.05, .7, .6, 2.8, .5); return unit(x * (.45 + .55 * (np.sin(2 * np.pi * r * t) > -.2)))
@snd('d_atk', .55, 2)
def _(): return mix(.3, (0, 1, voice(.2, [(0, 190), (.3, 280), (1, 130)], 'ơa', E0, 1.15, .8, .5, 3, .5)), (.13, .6, unit(modal(.05, [1500, 2700, 4100], .008))))
@snd('d_die', .5, 3)
def _(): f = U(560, 700); return mix(.45, (0, 1, voice(.36, [(0, f), (.2, f * 1.35), (1, f * .45)], 'ie', [(0, 0), (.06, 1), (.5, .5), (1, 0)], 1.35, .3, .3, 1.6)), (.2, .4, unit(sweep(.12, 120, 55) * ad(T(.12), .003, .04))))
@snd('c_say', .42, 3)
def _(): return room(mix(.9, *[(i * .17 + U(0, .05), 1, voice(U(.16, .26), [(0, U(120, 150)), (1, U(95, 120))], ['iơ', 'uo', 'ea', 'ơi'][int(U(0, 3.99))], E0, 1.0, .2, 1.8, 1.2)) for i in range(4)]), .6, .45)
@snd('c_atk', .5, 2)
def _(): return mix(.55, (0, 1, voice(.35, [(0, 130), (.5, 175), (1, 120)], 'ua', E0, .95, .35, .8, 1.8, .2)), (.12, .8, fire(.4, 600, .02, .11)))
@snd('c_die', .52, 2)
def _(): return room(voice(.7, [(0, 260), (.15, 330), (1, 90)], 'aiu', E0, .98, .4, 1, 1.8, .2), .6, .4)
@snd('b_say', .62, 2)
def _(): f = U(52, 62); return room(voice(1.0, [(0, f), (.3, f * 1.35), (1, f * .85)], 'uoo', [(0, 0), (.2, 1), (.7, .9), (1, 0)], .66, .7, .4, 2.6, .5), .5, .25)
@snd('b_atk', .68, 2)
def _(): return mix(.65, (0, 1, voice(.5, [(0, 74), (.3, 108), (1, 58)], 'oa', E0, .68, .7, .4, 3, .5)), (.16, .7, whoosh(.38, 220, 1200, 1, .5, 1024)))
@snd('b_die', .75, 2)
def _(): return room(mix(1.25, (0, 1, voice(.95, [(0, 96), (.2, 112), (1, 40)], 'aou', E0, .66, .75, .4, 3, .5)), (.75, .9, boom(.45, 100, 36, .12))), .5, .25)
@snd('p_say', .5, 2)
def _(): return mix(.8, (0, 1, wet(.75, 34, 130, 520)), (0, .8, voice(.7, [(0, 72), (.4, 96), (1, 62)], 'uơ', E0, .75, .7, .4, 2, .5)))
@snd('p_atk', .6)
def _(): return mix(.5, (0, 1, voice(.45, [(0, 110), (1, 330)], 'ơi', [(0, .2), (.8, 1), (1, 0)], .9, .5, .5, 2.4, .3)), (0, .6, wet(.4, 24, 300, 1100)))
@snd('a_say', .5, 2)
def _(): return mix(.9, (0, .5, unit(grains(.6, 7, lambda: clang(U(600, 1100), .14, .03)))), (.1, .9, voice(.75, [(0, 70), (.3, 88), (1, 60)], 'uo', E0, .74, .5, .4, 1.8, .4)))
@snd('a_atk', .55, 2)
def _(): return mix(.5, (0, .8, voice(.35, [(0, 92), (.3, 125), (1, 70)], 'ơo', E0, .76, .6, .3, 2.4, .4)), (.08, .6, whoosh(.3, 500, 2000, .8)), (.02, .35, clang(850, .2, .03)))
@snd('a_die', .65, 2)
def _(): return mix(.95, (0, .9, voice(.5, [(0, 120), (1, 48)], 'ou', E0, .74, .6, .4, 2.2, .4)), (.25, .8, unit(grains(.6, 11, lambda: clang(U(420, 1200), .3, .06), skew=1.5))))
# Trùm: mỗi con một tiếng gầm
def roar(d, f, vow, size, rough, sub=.5, extra=()): return room(mix(d + .1, (0, 1, voice(d, [(0, f * .8), (.2, f * 1.45), (.55, f * 1.3), (1, f * .6)], vow, [(0, 0), (.12, 1), (.65, .9), (1, 0)], size, rough, .45, 3.4, sub)), (0, .55, voice(d, [(0, f * .52), (.3, f * .8), (1, f * .4)], 'uou', E0, size * .7, rough, .3, 3, .5)), (0, .5, unit(noise(d, lambda q, t: low(q, 160)) * ad(T(d), .15, d * .5))), *extra), 1.1, .38)
@snd('roar3', .95)
def _(): return roar(1.6, 92, 'oao', .68, .6, extra=((.1, .55, fire(1.4, 380, .1, .6)), (.1, .4, crackle(1.4, 50))))
@snd('roar7', .95)
def _(): return roar(1.5, 66, 'uoa', .6, .75, extra=((.05, .3, wet(1.2, 30, 90, 400)),))
@snd('roar8', .95)
def _(): return roar(1.7, 150, 'oau', .85, .55, .45, ((1.0, .25, voice(.6, [(0, 420), (.4, 470), (1, 330)], 'uo', E0, 1, .1, .2)),))
@snd('roar9', .95)
def _(): return roar(1.6, 118, 'aeo', .84, .4, .3, ((0, .45, choir((110, 131, 156), 1.5, .2, .6)), (.1, .3, voice(1.2, [(0, 330), (1, 180)], 'iu', E0, 1.1, .3, 2))))
@snd('roar10', 1)
def _(): return roar(2.1, 58, 'oaao', .54, .8, .55, ((.05, .5, fire(1.9, 260, .15, .8)), (0, .5, boom(1.0, 70, 26, .4)), (.1, .3, voice(1.7, [(0, 122), (.3, 170), (1, 80)], 'aeo', E0, .8, .7, .3, 3, .4))))
for k, (f, s) in {3: (110, .7), 7: (76, .62), 8: (185, .88), 9: (140, .86), 10: (66, .56)}.items():
    B[f'boss{k}'] = (.72, 2, lambda f=f, s=s: room(voice(.6, [(0, f), (.25, f * 1.4), (1, f * .7)], 'ơa', E0, s, .7, .4, 3, .5), .6, .3))
@snd('bossdie', 1)
def _(): return room(mix(2.4, (0, 1, voice(1.9, [(0, 105), (.15, 130), (1, 28)], 'aoou', [(0, 0), (.05, 1), (.6, .7), (1, 0)], .6, .8, .4, 3.4, .5)), (1.3, 1, boom(1.0, 85, 26, .35)), (1.3, .5, unit(grains(.9, 30, lambda: modal(.08, [U(150, 600), U(600, 1300)], .018), skew=1.5)))), 1.2, .4)
@snd('campfire', .5)
def _(): d = 5.0; x = mix(d, (0, 1, unit(noise(d, lambda f, t: bump(f, 260, 1.4) + .1 * bump(f, 1800, 1)) * turb(d, 9, .6))), (0, .8, crackle(d, 60)), (0, .5, crackle(d, 150) * turb(d, 5, 1))); k = int(.5 * SR); u = np.linspace(0, 1, k); y = x[:-k].copy(); y[:k] = y[:k] * np.sqrt(u) + x[-k:] * np.sqrt(1 - u); return y # nối vòng liền mạch
@snd('cagehit', .55, 2)
def _(): return mix(.35, (0, 1, unit(modal(.25, [U(700, 860), 1540, 2480, 3390], .03))), (0, .6, unit(noise(.05, lambda f, t: low(f, 2000) * np.exp(-t / .012), 256))))
@snd('shatter', .9)
def _(): return room(mix(1.0, (0, .8, boom(.5, 130, 44, .12)), (0, 1, glass(.9, 40, 900, 4200)), (0, .6, unit(grains(.8, 30, lambda: modal(.06, [U(300, 900), U(1000, 2100)], .014), skew=1.5)))), .6, .25)

# ---------- Giọng tạo bằng ElevenLabs ----------
# tools/voices/<tên>.mp3, mỗi cặp số là một đoạn cắt (giây). Tên nào có ở đây thì thay tiếng tổng hợp ở trên
HERE = os.path.dirname(os.path.abspath(__file__))
REC = {
    'hurt0': [(.37, .55), (1.38, 1.58), (2.08, 2.3)], 'hurt1': [(0, .2), (1.29, 1.55), (2.52, 2.85)], 'hurt2': [(.12, .5), (2.59, 2.86)],
    'hurt3': [(1, 1.33), (2.71, 3.05)], 'hurt4': [(1.25, 1.75)], 'hurt5': [(.51, 1.05)],
    'fall0': [(0, 1.5)], 'fall1': [(.16, .9)], 'fall2': [(.26, 1.25)], 'fall3': [(.17, .7)],
    'z_say': [(.22, 1.5)], 'z_atk': [(.6, 1.15), (1.55, 2.1), (2.25, 2.85)], 'z_die': [(.95, 1.7), (2.05, 2.58), (2.62, 3.5)], 'd_die': [(.9, 1.8)], 'roar3': [(0, 2.1)]}
def cut(name, a, b):
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(HERE, 'voices', name + '.mp3'), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, '<f4').astype(float)
    x = fade(x[int(a * SR):int(b * SR)], .006, min(.16, (b - a) * .35)); e = np.sqrt(np.convolve(x * x, np.ones(1300) / 1300, 'same')); return x / (e / e.max() + .12) ** .35 # nén nhẹ cho rõ tiếng nhỏ
for k, L in REC.items(): it = iter(L); B[k] = (B[k][0], len(L), lambda k=k, it=it: cut(k, *next(it)))

# Quái chưa có giọng riêng thì mượn giọng trên: kéo trầm cho con to, đẩy cao cho con nhỏ, trộn thêm chất riêng.
# Khi có tệp riêng trong tools/voices thì thêm vào REC và bỏ dòng tương ứng ở đây
def v(name, a, b, rate): x = cut(name, a, b); return unit(np.interp(np.arange(0, len(x) - 1, rate), np.arange(len(x)), x))
def mock(name, *fs):
    it = iter(fs); B[name] = (B[name][0], len(fs), lambda: next(it)())
Z, D, R = 'z_atk', 'd_die', 'roar3'
mock('d_say', lambda: v(D, .45, 1.15, .95), lambda: v(D, .9, 1.75, 1.1), lambda: v(D, .6, 1.5, 1.25))
mock('d_atk', *[lambda a=a, r=r: mix(.36, (0, 1, v(D, a, a + .42, r)), (.16, .6, unit(modal(.05, [1500, 2700, 4100], .008)))) for a, r in ((1.0, 1.45), (1.2, 1.6))])
mock('b_say', lambda: room(v('z_say', .22, 1.3, .72), .5, .22), lambda: room(v('z_die', 2.62, 3.4, .66), .5, .22))
mock('b_atk', *[lambda a=a: mix(.85, (0, 1, v(Z, a, a + .55, .7)), (.16, .6, whoosh(.38, 220, 1200, 1, .5, 1024))) for a in (.6, 2.25)])
mock('b_die', *[lambda a=a, b=b: room(mix(1.45, (0, 1, v('z_die', a, b, .64)), (1.0, .9, boom(.45, 100, 36, .12))), .5, .22) for a, b in ((.95, 1.7), (2.62, 3.3))])
mock('p_say', *[lambda r=r: mix(1.1, (0, 1, v('z_say', .3, 1.15, r)), (0, .7, wet(.9, 34, 130, 520))) for r in (.84, .9)])
mock('p_atk', lambda: mix(.55, (0, 1, v(Z, 1.55, 2.1, 1.15)), (0, .7, wet(.45, 26, 300, 1100))))
mock('a_say', *[lambda r=r: mix(1.2, (0, 1, v('z_say', .22, 1.2, r)), (.1, .4, unit(grains(.6, 7, lambda: clang(U(600, 1100), .14, .03))))) for r in (.86, .92)])
mock('a_atk', *[lambda a=a: mix(.7, (0, 1, v(Z, a, a + .55, .85)), (.05, .45, clang(U(700, 900), .3, .06))) for a in (.6, 1.55)])
mock('a_die', *[lambda a=a, b=b: mix(1.15, (0, 1, v('z_die', a, b, .85)), (.35, .75, unit(grains(.6, 11, lambda: clang(U(420, 1200), .3, .06), skew=1.5)))) for a, b in ((.95, 1.7), (2.62, 3.4))])
mock('c_atk', *[lambda a=a: mix(.55, (0, 1, v(Z, a, a + .5, 1.3)), (.1, .7, fire(.4, 600, .02, .11))) for a in (.6, 2.25)])
mock('c_die', *[lambda a=a, b=b: room(v('z_die', a, b, 1.3), .6, .4) for a, b in ((.95, 1.7), (2.62, 3.5))])
mock('roar7', lambda: mix(2.7, (0, 1, v(R, 0, 2.1, .82)), (.05, .3, wet(1.6, 40, 90, 400))))
mock('roar8', lambda: mix(2.0, (0, 1, v(R, 0, 2.1, 1.28)), (.1, .7, v(D, .45, 1.8, .8))))
mock('roar9', lambda: room(mix(2.2, (0, 1, v(R, 0, 2.1, 1.08)), (.1, .5, choir((110, 131, 156), 1.7, .2, .7)), (.2, .4, v('z_die', .95, 1.7, .9))), 1.0, .35))
mock('roar10', lambda: mix(3.2, (0, 1, v(R, 0, 2.1, .68)), (.05, .5, v(R, 0, 2.1, .9)), (0, .5, boom(1.0, 70, 26, .4)), (.1, .35, fire(2.4, 260, .15, 1.0))))
for k, r in {3: 1.1, 7: .88, 8: 1.4, 9: 1.18, 10: .74}.items(): mock(f'boss{k}', *[lambda a=a, r=r: v(R, a, a + .62, r) for a in (.1, .8)])
mock('bossdie', lambda: room(mix(3.0, (0, 1, v(R, 0, 2.1, .78)), (.9, .7, v('z_die', 2.62, 3.5, .55)), (1.7, 1, boom(1.0, 85, 26, .35)), (1.7, .5, unit(grains(.9, 30, lambda: modal(.08, [U(150, 600), U(600, 1300)], .018), skew=1.5)))), 1.2, .35))
thud = lambda: mix(.4, (0, 1, boom(.3, 120, 48, .07)), (.02, .25, clang(700, .3, .05)))
mock('fall4', lambda: room(mix(1.2, (0, 1, v('hurt4', 1.25, 1.84, .78)), (.6, .7, thud())), .4, .2))
mock('fall5', lambda: room(mix(1.3, (0, 1, v('hurt5', .51, 1.14, .74)), (.7, .7, thud()), (.82, .25, unit(modal(.2, [420, 910, 1530], .03)))), .4, .2))

# ---------- Xuất ----------
def loud(x):
    """độ to cảm nhận: bớt trầm, lấy đoạn 80 ms to nhất"""
    y = spec(x, lambda f, t: high(f, 220, 1) * low(f, 9000, 1) * (1 + .5 * bump(f, 3000, 1))); n = int(.08 * SR); e = np.convolve(y * y, np.ones(n) / n, 'same'); return np.sqrt(e.max())
def make(only=None):
    out = {}
    for name, (vol, n, fn) in B.items():
        if only and name not in only: continue
        global rng; rng = np.random.default_rng(zlib.crc32(name.encode())); L = []; loop = name == 'campfire'
        for _ in range(n):
            x = np.nan_to_num(fn())
            if loop: L.append(x / loud(x) * .22 * vol); continue
            b = np.abs(x) > .06 * np.abs(x).max(); x = fade(x[max(0, int(np.argmax(b)) - 90):], .002, .03); x = x / loud(x) * .22 * vol; pk = np.abs(x).max()
            if pk > .95: x = np.tanh(x / pk * 1.5 * min(pk, 2)) * .95 / np.tanh(1.5 * min(pk, 2)) if pk < 4 else x / pk * .95
            e = np.abs(x) > .004; L.append(fade(x[:len(x) - np.argmax(e[::-1])], .001, .03))
        out[name] = L
    return out
if __name__ == '__main__':
    here = os.path.dirname(os.path.abspath(__file__)); dst = os.path.join(here, '../public/snd'); os.makedirs(dst, exist_ok=True); S = make(); gap = np.zeros(int(.06 * SR))
    # tiếng tách ở đầu tệp để máy chơi tự dò điểm bắt đầu, vì mỗi trình duyệt chèn khoảng lặng MP3 khác nhau
    beep = np.zeros(int(.2 * SR)); beep[int(.1 * SR):int(.1 * SR) + 200] = .9 * np.sign(np.sin(np.arange(200) * .5)); parts, at, idx = [beep], .1, {}
    for k, L in S.items():
        idx[k] = []
        for x in L: idx[k].append([round(at, 4), round(len(x) / SR, 3)]); parts += [x, gap]; at += (len(x) + len(gap)) / SR
    y = np.concatenate(parts); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '80k', os.path.join(dst, 'fx.mp3')], input=y.astype('<f4').tobytes(), check=True)
    json.dump(idx, open(os.path.join(dst, 'fx.json'), 'w'), separators=(',', ':')); print(len(S), 'tiếng,', sum(map(len, S.values())), 'biến thể,', round(len(y) / SR, 1), 'giây,', os.path.getsize(os.path.join(dst, 'fx.mp3')) // 1024, 'KB')
