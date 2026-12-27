"""Giảm số tam giác của orc và rồng để cả bầy chạy được trên điện thoại.
Dùng: python giam.py <thư mục vào> <tên> <số tam giác> <thư mục ra>"""
import sys, json, numpy as np, fast_simplification as fs
from scipy.spatial import cKDTree
src, ten, dich, ra = sys.argv[1], sys.argv[2], int(sys.argv[3]), sys.argv[4]
m = json.load(open(f'{src}/{ten}.json')); b = open(f'{src}/{ten}.bin', 'rb').read(); I = m['info']
at = lambda k, t: np.frombuffer(b, t, I[k][1], I[k][0])
p = at('p', '<f4').reshape(-1, 3); n = at('n', 'i1').reshape(-1, 3); c = at('c', 'u1').reshape(-1, 4); mt = at('m', 'u1'); i = at('i', 'u1').reshape(-1, 4); w = at('w', 'u1').reshape(-1, 4); f = at('f', '<u4').reshape(-1, 3)
solid = m.get('solid', f.size) // 3
P, F, src_i, base, dem = [], [], [], 0, []
for ff in (f[:solid], f[solid:]):
    if not len(ff): continue
    u, v = np.unique(ff, return_inverse=True); v = v.reshape(-1, 3); q = p[u].astype('f4')
    # gộp đỉnh trùng để không hở mép khi rút gọn
    uq, inv = np.unique(np.round(q, 4), axis=0, return_inverse=True); g = inv.reshape(-1)[v]; g = g[(g[:, 0] != g[:, 1]) & (g[:, 1] != g[:, 2]) & (g[:, 0] != g[:, 2])]
    pp, gg = fs.simplify(uq.astype('f4'), g.astype('i4'), target_count=int(dich * len(ff) / len(f)), agg=4)
    # lấy màu, pháp tuyến, trọng số từ đỉnh gốc gần nhất có hướng mặt giống nhất
    nn = np.zeros_like(pp); fnm = np.cross(pp[gg[:, 1]] - pp[gg[:, 0]], pp[gg[:, 2]] - pp[gg[:, 0]])
    for k in range(3): np.add.at(nn, gg[:, k], fnm)
    nn /= np.linalg.norm(nn, axis=1, keepdims=True) + 1e-9
    d, j = cKDTree(q).query(pp, k=8); dot = np.einsum('ijk,ik->ij', n[u][j] / 127., nn); best = np.argmin(d + .02 * (1 - dot), 1); s = u[j[np.arange(len(pp)), best]]
    P.append(pp); F.append(gg + base); src_i.append(s); base += len(pp); dem.append(len(gg))
P = np.concatenate(P); F = np.concatenate(F); s = np.concatenate(src_i); out = b''; info = {}
for k, x in zip('pncmiwf', [P.astype('<f4'), n[s], c[s], mt[s], i[s], w[s], F.astype('<u4')]):
    out += b'\0' * (-len(out) % 4); info[k] = [len(out), int(x.size)]; out += x.tobytes()
m['info'] = info
if 'solid' in m: m['solid'] = dem[0] * 3
open(f'{ra}/{ten}.bin', 'wb').write(out); json.dump(m, open(f'{ra}/{ten}.json', 'w'))
print(ten, len(f), '->', len(F), 'tam giác', len(out) // 1024, 'KB')
