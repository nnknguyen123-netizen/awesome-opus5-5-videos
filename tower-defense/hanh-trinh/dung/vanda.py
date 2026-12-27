"""Biến ảnh vẽ thành hoa văn lát liền mép và bản đồ pháp tuyến.
Dùng: python vanda.py <thư mục ảnh> <thư mục web>. Ảnh vào tên <tên>_1.png"""
import sys, os, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as gf
src, web = sys.argv[1:3]
MANH = dict(g_co=1.6, g_rung=2.2, g_tuyet=1.2, g_lua=3, d_co=3, d_rung=3.2, d_tuyet=2.6, d_lua=3.2, da_vach=3.6, vo_cay=3.6)
def lien(a):
    # san phẳng độ sáng vùng lớn, rồi trộn với bản dịch nửa ảnh ở quanh mép
    n = a.shape[0]; low = np.stack([gf(a[..., k], n / 7, mode='reflect') for k in range(3)], -1); a = np.clip(a * (.35 + .65 * low.mean((0, 1)) / (low + 1e-3)), 0, 1)
    r = np.linspace(-1, 1, n); d = np.maximum(*np.meshgrid(abs(r), abs(r))); rng = np.random.default_rng(3); nh = gf(rng.random((n, n)), 9, mode='wrap'); nh = (nh - nh.mean()) / nh.std() * .035
    m = np.clip((d + nh * (1 - d) * 4 - .74) / .16, 0, 1); m = (m * m * (3 - 2 * m))[..., None]; b = np.roll(a, (n // 2, n // 2), (0, 1))
    return a * (1 - m) + b * m
for t, k in MANH.items():
    f = f'{src}/{t}_1.png'
    if not os.path.exists(f): print('thiếu', t); continue
    a = lien(np.asarray(Image.open(f).convert('RGB').resize((768, 768), 3)).astype('f4') / 255)
    Image.fromarray((a * 255).astype('u1')).save(f'{web}/{t}.jpg', quality=88)
    l = a.mean(-1); h = l - gf(l, 26, mode='wrap'); h = gf(h, .8, mode='wrap') * .5 + gf(h, 2.4, mode='wrap') * 1.2 + gf(h, 7, mode='wrap') * 1.5
    x = (np.roll(h, 1, 1) - np.roll(h, -1, 1)) * k * 4; y = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k * 4; n = np.stack([x, y, np.ones_like(x)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
    Image.fromarray(((n * .5 + .5) * 255).astype('u1')).save(f'{web}/{t}_n.jpg', quality=86); print(t)
