"""Ảnh nền lát vô tận: cỏ (co) và tường đá xếp hàng (da). Chạy trong thư mục tran-dau."""
import numpy as np
from scipy.ndimage import gaussian_filter
from PIL import Image
c = lambda s: np.array([int(s[a:a + 2], 16) / 255 for a in (0, 2, 4)])
def luu(ten, col, H, k):
    gx = (np.roll(H, -1, 1) - np.roll(H, 1, 1)); gy = (np.roll(H, -1, 0) - np.roll(H, 1, 0)); n = np.stack([-gx * k, gy * k, np.ones_like(H)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
    ao = np.clip(1 - 1.1 * (gaussian_filter(H, 6, mode='wrap') - H), .35, 1.15)[..., None]
    Image.fromarray((np.clip(col * ao, 0, 1) * 255).astype('u1')).save(f'web/{ten}.jpg', quality=86); Image.fromarray(((n * .5 + .5) * 255).astype('u1')).save(f'web/{ten}_n.jpg', quality=88)
N = 1024
def nz(sig, seed, sh=(N, N)): g = gaussian_filter(np.random.default_rng(seed).normal(size=sh), sig, mode='wrap'); return g / g.std()
g = np.clip(.5 + .28 * nz(10, 15) + .2 * nz(2, 16), 0, 1)[..., None]; gh = .35 + .16 * nz(3, 9) + .18 * nz(14, 10)
gr = (c('3f5a22') * (1 - g) + c('86963c') * g) * (.8 + .45 * np.clip(gh, 0, 1)[..., None]); dry = np.clip(nz(40, 17) - .4, 0, 1)[..., None] * .5; luu('co', gr * (1 - dry) + c('a08f4c') * dry, gh, 2.2)
# tường: 8 hàng đá, mạch vữa lõm
M = 512; rng = np.random.default_rng(3); Y, X = np.mgrid[0:M, 0:M].astype(float); X += 3 * nz(9, 1, (M, M)); Y += 2.5 * nz(9, 2, (M, M)); X %= M; Y %= M; r = (Y // 64).astype(int) % 8; e = np.zeros((M, M)); tone = np.zeros((M, M))
for j in range(8):
    w = rng.uniform(.8, 1.3, 5); w = w / w.sum() * M; edge = np.concatenate([[0], np.cumsum(w)]); xs = (X + rng.uniform(0, M)) % M; i = np.clip(np.searchsorted(edge, xs, side='right') - 1, 0, 4); d = np.minimum(xs - edge[i], edge[i + 1] - xs); q = r == j; e[q] = np.minimum(d, np.minimum(Y % 64, 64 - Y % 64))[q]; tone[q] = rng.uniform(0, 1, 5)[i][q]
st = np.clip((e - 1.5) / 7, 0, 1); st = st * st * (3 - 2 * st); H = st * (.75 + .2 * tone) + .04 * nz(2, 7, (M, M)) * st + .05 * nz(7, 8, (M, M)); s = c('8f8675') * (1 - tone[..., None]) + c('bcae94') * tone[..., None]; s = s * (1 + .07 * nz(2, 5, (M, M))[..., None] + .07 * nz(20, 6, (M, M))[..., None])
luu('da', c('5b5142') * (1 - st[..., None]) + s * st[..., None], H, 2.4)
