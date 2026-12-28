"""Dựng cảnh vật bằng Blender (gói bpy), nướng bóng khe vào màu đỉnh, ghi web/vat.json và web/vat.bin
python canhvat.py <thư mục web> [tên,tên để dựng thử] ; vật liệu: 0 đá, 1 gỗ, 2 phát sáng, 3 màu trơn, 4 kim loại, 5 băng"""
import bpy, bmesh, numpy as np, json, sys, math, time
from mathutils import Vector, Matrix, noise
W = sys.argv[1]; ONLY = sys.argv[2].split(',') if len(sys.argv) > 2 else None; T0 = time.time()
sc = bpy.context.scene
def clear():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    for m in list(bpy.data.meshes): bpy.data.meshes.remove(m)
clear(); sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.cycles.device = 'CPU'
MAT = [bpy.data.materials.new(f'm{i}') for i in range(6)]
c = lambda h: tuple((int(h[i:i + 2], 16) / 255) for i in (0, 2, 4))
class Vat:
    """gom nhiều khối thành một vật, mỗi mặt có vật liệu và màu"""
    def __init__(s): s.v = []; s.f = []; s.m = []; s.c = []; s.sm = []
    def add(s, bm, mat, col, smooth=False, M=None):
        if M is not None: bm.transform(M)
        bm.verts.ensure_lookup_table(); bm.verts.index_update(); k = len(s.v); s.v += [tuple(v.co) for v in bm.verts]
        for f in bm.faces: s.f.append([k + v.index for v in f.verts]); s.m.append(mat); s.c.append(col if isinstance(col, tuple) else c(col)); s.sm.append(smooth)
        bm.free(); return s
def ico(r=1, n=4): b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=n, radius=r); return b
def box(w, d, h, bev=.03):
    b = bmesh.new(); bmesh.ops.create_cube(b, size=1); bmesh.ops.scale(b, vec=(w, d, h), verts=b.verts)
    if bev: bmesh.ops.bevel(b, geom=b.edges[:], offset=bev, segments=1, affect='EDGES')
    return b
def chia(b, n=9): bmesh.ops.subdivide_edges(b, edges=b.edges[:], cuts=n, use_grid_fill=True); return b  # chia nhỏ mặt lớn để bóng khe mịn
def cyl(r0, r1, h, n=16, cap=True): b = bmesh.new(); bmesh.ops.create_cone(b, cap_ends=cap, segments=n, radius1=r0, radius2=r1, depth=h); bmesh.ops.translate(b, vec=(0, 0, h / 2), verts=b.verts); return b
def lathe(P, n=20):
    b = bmesh.new(); R = [[b.verts.new((r * math.cos(i / n * 6.2832), r * math.sin(i / n * 6.2832), z)) for i in range(n)] for r, z in P]
    for a, d in zip(R, R[1:]):
        for i in range(n): b.faces.new((a[i], a[(i + 1) % n], d[(i + 1) % n], d[i]))
    b.faces.new(R[0][::-1]); b.faces.new(R[-1]); return b
def T(x=0, y=0, z=0, rx=0, ry=0, rz=0, s=1):
    S = Matrix.Diagonal((*((s, s, s) if np.isscalar(s) else s), 1)); return Matrix.Translation((x, y, z)) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X') @ S
def nz(p, f, s=0): return noise.noise(Vector((p[0] * f + s, p[1] * f - s, p[2] * f + 2 * s)))
def deci(b, n):
    me = bpy.data.meshes.new('t'); b.to_mesh(me); b.free(); o = bpy.data.objects.new('t', me); sc.collection.objects.link(o); m = o.modifiers.new('d', 'DECIMATE'); q = sum(len(f.vertices) - 2 for f in me.polygons); m.ratio = min(1, n / q)
    b = bmesh.new(); b.from_object(o, bpy.context.evaluated_depsgraph_get()); bpy.data.objects.remove(o); return b
def rock(seed, sc3=(1, 1, .7), cuts=16, n=5, tri=700, lay=0):
    """khối đá đẽo: cắt bằng các mặt phẳng ngẫu nhiên rồi thêm gồ ghề"""
    r = np.random.default_rng(seed); b = ico(1, n); N = r.normal(size=(cuts, 3)); N /= np.linalg.norm(N, axis=1, keepdims=True); D = r.uniform(.62, .92, cuts)
    P = np.array([v.co[:] for v in b.verts])
    for nn, d in zip(N, D): t = np.maximum(0, P @ nn - d); P -= t[:, None] * nn * .97
    P *= np.array(sc3)
    for v, p in zip(b.verts, P):
        k = .07 * nz(p, 2.2, seed) + .035 * nz(p, 6, seed) + .015 * nz(p, 15, seed); q = p * (1 + k)
        if lay: q[:2] *= 1 + .06 * math.copysign(abs(math.sin(q[2] * lay + nz(p, 1.3, seed) * 2)) ** .4, math.sin(q[2] * lay + nz(p, 1.3, seed) * 2))
        v.co = q
    return deci(b, tri)
def tube(P, R, n=8):
    b = bmesh.new(); P = [Vector(p) for p in P]; rings = []; up = Vector((.3, .2, 1)).normalized()
    for i, p in enumerate(P):
        d = (P[min(i + 1, len(P) - 1)] - P[max(0, i - 1)]).normalized(); x = d.cross(up if abs(d.dot(up)) < .95 else Vector((1, 0, 0))).normalized(); y = d.cross(x); rings.append([b.verts.new(p + (x * math.cos(a) + y * math.sin(a)) * R[i]) for a in [j / n * 6.2832 for j in range(n)]])
    for a, d in zip(rings, rings[1:]):
        for i in range(n): b.faces.new((a[i], a[(i + 1) % n], d[(i + 1) % n], d[i]))
    b.faces.new(rings[0][::-1]); b.faces.new(rings[-1]); bmesh.ops.recalc_face_normals(b, faces=b.faces); return b
def tree(seed, H, R, roots, br, tri, vox, lean=0):
    """thân cây: ghép thân, rễ, cành rồi hòa liền bằng lưới khối"""
    r = np.random.default_rng(seed); V = Vat(); L = []
    trunk = [(lean * (t ** 2) + .25 * R * math.sin(t * 5 + seed), .3 * R * math.cos(t * 4 + seed), H * t) for t in np.linspace(0, 1, 12)]; V.add(tube(trunk, [R * (1.25 * (1 - t) ** 3 + .78 - .42 * t) for t in np.linspace(0, 1, 12)], 14), 1, 'ffffff')
    for i in range(roots):
        a = i / roots * 6.283 + r.uniform(-.25, .25); l = R * r.uniform(2.2, 3.6); P = []
        for t in np.linspace(0, 1, 8): P.append((math.cos(a + .3 * math.sin(t * 4 + i)) * (R * .3 + l * t), math.sin(a + .3 * math.sin(t * 4 + i)) * (R * .3 + l * t), R * 1.5 * (1 - t) ** 2.6 - .12 * t))
        V.add(tube(P, [R * (.46 * (1 - t) + .07) for t in np.linspace(0, 1, 8)], 8), 1, 'ffffff')
    def limb(p, d, l, rad, dep):
        P = [Vector(p)]; d = Vector(d).normalized()
        for k in range(6): d = (d + Vector(r.uniform(-.28, .28, 3)) + Vector((0, 0, .1))).normalized(); P.append(P[-1] + d * l / 6)
        V.add(tube(P, [rad * (1 - .72 * k / 6) for k in range(7)], 7), 1, 'ffffff'); L.append(tuple(P[-1]))
        if dep:
            for k in (3, 5): limb(P[k], d + Vector(r.uniform(-1, 1, 3)) * .9, l * .62, rad * .42, dep - 1)
    n, dep, l0 = br
    for i in range(n): t = r.uniform(.55, .98); k = int(t * 11); a = i / n * 6.283 + r.uniform(-.4, .4); limb(trunk[k], (math.cos(a), math.sin(a), r.uniform(.25, .9)), H * l0 * r.uniform(.8, 1.2), R * (.5 - .2 * t), dep)
    b = bmesh.new(); vs = [b.verts.new(v) for v in V.v]; [b.faces.new([vs[i] for i in f]) for f in V.f]; me = bpy.data.meshes.new('t'); b.to_mesh(me); b.free(); o = bpy.data.objects.new('t', me); sc.collection.objects.link(o); m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = vox
    b = bmesh.new(); b.from_object(o, bpy.context.evaluated_depsgraph_get()); bpy.data.objects.remove(o); b.normal_update()
    for v in b.verts: p = v.co; a = math.atan2(p.y, p.x); v.co = p + v.normal * R * (.09 * nz((a * 2.2, 0, p.z * .35), 2, seed) + .05 * nz(p, 3.5 / R * .5, seed))
    U = Vat(); U.add(deci(b, tri), 1, 'ffffff', True); U.canh = L; return U
def prism(r, h, n=6, tip=.35, jit=0, seed=0):
    b = cyl(r, r * .92, h * (1 - tip), n); 
    if tip: top = [f for f in b.faces if f.normal.z > .9][0]; e = bmesh.ops.extrude_discrete_faces(b, faces=[top])['faces'][0]; ce = e.calc_center_median(); [setattr(v, 'co', ce + (v.co - ce) * .08 + Vector((r * .2, 0, h * tip))) for v in e.verts]
    return b
def wall_block(V, x, y, z, w, d, h, r, col='c9c2b4', rz=0): k = r.uniform(.86, 1.06); q = c(col); V.add(box(w * .97, d * r.uniform(.94, 1.04), h * .96, .035), 0, tuple(min(1, a * k) for a in q), False, T(x, y, z + h / 2, r.uniform(-.015, .015), r.uniform(-.015, .015), rz + r.uniform(-.02, .02)))
VAT = {}
def vat(f): VAT[f.__name__] = f; return f
for i, (s3, cu, tr, ly) in enumerate([((1, .8, .62), 16, 700, 0), ((.9, 1, .85), 13, 700, 0), ((1.25, .75, .5), 18, 600, 0), ((.7, .65, 1.25), 14, 700, 5)]): VAT[f'da{i}'] = (lambda i=i, a=(s3, cu, tr, ly): Vat().add(rock(11 + i, a[0], a[1], 5, a[2], a[3]), 0, 'ffffff'))
for i, s3 in enumerate([(2.6, 1.5, 2.3), (2.0, 1.6, 3.2), (3.2, 1.4, 1.7)]): VAT[f'vach{i}'] = (lambda i=i, s3=s3: Vat().add(rock(41 + i, s3, 30, 6, 2600, 3.2), 0, 'ffffff'))
@vat
def cot():  # cột đá vỡ
    V = Vat(); V.add(box(1.15, 1.15, .24, .05), 0, 'cfc8ba', M=T(z=.12)); P = [(.46, .24), (.5, .32), (.44, .42), (.38, .5)] + [(.37 - .02 * t, .5 + 2.0 * t) for t in np.linspace(.02, 1, 14)]; b = lathe(P, 32)
    for v in b.verts:
        a = math.atan2(v.co.y, v.co.x)
        if v.co.z > .52: k = 1 - .055 * abs(math.sin(a * 6)); v.co.x *= k; v.co.y *= k
        if v.co.z > 1.7: v.co.z -= max(0, (v.co.z - 1.7)) * (.45 + .5 * math.sin(a * 1.3 + 1) + .3 * nz(v.co, 5, 3))
    V.add(b, 0, 'd8d2c6'); V.add(rock(3, (.34, .3, .26), 12, 4, 160), 0, 'd8d2c6', M=T(.85, .3, .14)); V.add(lathe([(.36, 0), (.36, .6), (.35, .62)], 24), 0, 'd0c9bb', M=T(-.9, -.35, .33, math.pi / 2, 0, .7)); return V
@vat
def vom():  # cổng vòm đổ nát
    V = Vat(); r = np.random.default_rng(5)
    for s, n in ((-1, 6), (1, 6)):
        for j in range(n): wall_block(V, s * 1.35, 0, j * .42, .8, .8, .42, r)
        wall_block(V, s * 1.35, 0, n * .42, .98, .98, .2, r)
    for i in range(11):
        a = math.pi * (i + .5) / 11
        if i in (7, 8): continue
        q = c('cfc8ba'); V.add(box(.46, .78, .5, .04), 0, q, M=T(math.cos(a) * 1.35, 0, 2.72 + math.sin(a) * 1.35, 0, -a, 0))
    for x, y, z, k in ((1.9, .9, .2, 1), (.6, .8, .16, 2), (2.3, -.4, .18, 3)): V.add(box(.46, .6, .42, .05), 0, 'c4bdae', M=T(x, y, z, .2 * k, .3 * k, k))
    return V
@vat
def bia():  # bia đá có chữ cổ phát sáng
    V = Vat(); V.add(box(1.3, 1.0, .25, .05), 0, 'b8b4a8', M=T(z=.1)); b = box(.8, .42, 2.5, .06)
    for v in b.verts: k = 1 - .16 * (v.co.z + 1.25) / 2.5; v.co.x *= k; v.co.y *= k; v.co.z += .18 * (v.co.z > 1) * (v.co.x > 0)
    V.add(b, 0, 'a8a69c', M=T(z=1.45, ry=.05)); r = np.random.default_rng(8)
    for s in (-1, 1):
        for j in range(5):
            z = .75 + j * .36
            for k in range(3): V.add(box(r.uniform(.05, .22), .02, .045, 0), 2, '6affe0', M=T(r.uniform(-.16, .16) + .05 * (z - 1.4), s * .2, z + r.uniform(-.1, .1), 0, r.choice([0, 1.57, .8]), 0))
    return V
@vat
def nam():  # cụm nấm phát sáng
    V = Vat(); r = np.random.default_rng(2)
    for x, y, h, R in ((0, 0, 1.0, .52), (.55, .2, .62, .34), (-.42, .38, .5, .3), (.2, -.5, .38, .24), (-.55, -.25, .3, .19), (.8, -.3, .22, .15)):
        lx = r.uniform(-.15, .15); V.add(tube([(lx * t * t, 0, h * t) for t in np.linspace(0, 1, 6)], [R * (.26 - .1 * t) for t in np.linspace(0, 1, 6)], 9), 3, 'cfd8c4', True, T(x, y, 0))
        P = [(R * .16, -.02), (R * .97, -.06 * R - .02), (R, .02)] + [(R * math.cos(a), R * .72 * math.sin(a)) for a in np.linspace(.12, 1.5, 7)]; b = lathe(P, 18); V.add(b, 3, '2aa79c', True, T(x + lx, y, h, r.uniform(-.2, .2), r.uniform(-.2, .2)))
        V.add(cyl(R * .9, R * .9, .015, 18), 2, '7affea', False, T(x + lx, y, h - .09 * R - .03))
        for k in range(5): a = r.uniform(0, 6.28); q = r.uniform(.2, .75); V.add(ico(R * r.uniform(.06, .12), 1), 2, 'c8fff2', True, T(x + lx + R * q * math.cos(a), y + R * q * math.sin(a), h + R * .72 * math.sqrt(1 - q * q)))
    return V
@vat
def bang():  # cụm tinh thể băng
    V = Vat(); r = np.random.default_rng(6)
    for i in range(11): a = i * 2.4; d = .12 * i ** .75; h = 2.5 * (.35 + .65 * math.exp(-i * .22)) * r.uniform(.8, 1.1); V.add(prism(.13 + .16 * h / 2.5, h, 6, .28), 5, ('9fd4f4', 'c4e8fb', '84bfe8')[i % 3], M=T(d * math.cos(a), d * math.sin(a), -.1, d * .55 * -math.sin(a), d * .55 * math.cos(a), r.uniform(0, 1)))
    return V
@vat
def cotda():  # cột bazan lục giác
    V = Vat(); r = np.random.default_rng(9); 
    for i in range(-3, 4):
        for j in range(-2, 3):
            x = (i + (j % 2) * .5) * .56; y = j * .485; d = math.hypot(x, y * 1.2)
            if d > 1.6: continue
            h = max(.25, 2.4 - d * 1.15 + r.uniform(-.35, .35)); V.add(prism(.315, h, 6, 0), 0, ('6a6266', '5c5559', '787075')[(i + j) % 3], M=T(x, y, -.05, r.uniform(-.03, .03), r.uniform(-.03, .03), math.pi / 6))
    return V
@vat
def caylon(): return tree(3, 8.5, .95, 8, (6, 1, .34), 5200, .13)
@vat
def caylon2(): return tree(17, 7.2, .75, 7, (5, 1, .38), 4200, .12, .9)
@vat
def cayduoi(): return tree(23, 4.6, .3, 5, (5, 1, .42), 2600, .055, .25)
@vat
def caykho(): return tree(31, 3.8, .27, 5, (6, 2, .4), 3200, .05, -.5)
@vat
def nha():  # nhà gỗ trát vữa
    V = Vat(); V.add(box(3.1, 2.5, .5, .04), 0, 'b8ae9c', M=T(z=.25)); V.add(chia(box(2.9, 2.3, 1.7, 0)), 3, 'f2e6c8', M=T(z=1.35))
    b = bmesh.new(); P = [(-1.45, -1.15, 2.2), (1.45, -1.15, 2.2), (-1.45, 1.15, 2.2), (1.45, 1.15, 2.2), (-1.45, 0, 3.6), (1.45, 0, 3.6)]; q = [b.verts.new(p) for p in P]; [b.faces.new([q[i] for i in f]) for f in ((0, 4, 2), (1, 3, 5), (0, 1, 5, 4), (2, 4, 5, 3))]; V.add(chia(b), 3, 'eadcb8')
    w = '6b4a30'
    for x in (-1.45, 0, 1.45):
        for y in (-1.17, 1.17): V.add(box(.16, .1, 1.75, .02), 1, w, M=T(x, y, 1.35))
    for y in (-1.17, 1.17):
        for z in (.55, 1.4, 2.2): V.add(box(3.05, .11, .14, .02), 1, w, M=T(0, y, z))
        for x, a in ((-.72, .72), (.72, -.72)): V.add(box(.11, .09, 1.15, .02), 1, w, M=T(x, y, 1.8 - .1, 0, a))
    for x in (-1.47, 1.47):
        for y in (-1.1, 0, 1.1): V.add(box(.1, .15, 1.75 + (1.3 if y == 0 else 0), .02), 1, w, M=T(x, y, 1.35 + (.65 if y == 0 else 0)))
        for z in (1.4, 2.2): V.add(box(.11, 2.4, .14, .02), 1, w, M=T(x, 0, z))
    r = np.random.default_rng(1)
    for s in (-1, 1):
        for j in range(8):
            t = (j + .5) / 8
            for i in range(10): V.add(box(.36, .3, .06, .015), 3, tuple(np.array(c('9a4a32')) * r.uniform(.72, 1.12)), M=T(-1.65 + (i + .5 * (j % 2)) * .365, s * (1.5 - 1.42 * t), 2.02 + 1.72 * t + r.uniform(-.01, .02), s * -.86))
    V.add(box(3.7, .2, .16, .03), 1, w, M=T(0, 0, 3.78)); V.add(box(.8, .08, 1.35, .02), 1, '4e3420', M=T(.7, -1.22, 1.1)); V.add(box(.6, .05, .55, .02), 2, 'c8782a', M=T(-.72, -1.2, 1.62)); V.add(box(.07, .09, .6, 0), 1, w, M=T(-.72, -1.22, 1.62)); V.add(box(.65, .09, .06, 0), 1, w, M=T(-.72, -1.22, 1.62))
    for j in range(7): wall_block(V, -1.0, .75, 2.4 + j * .28, .55, .55, .28, r, 'a89a86')
    return V
@vat
def coixay():  # thân cối xay gió
    V = Vat(); r = np.random.default_rng(4)
    for j in range(13):
        R = 1.75 - j * .062; n = 16
        for i in range(n): a = (i + .5 * (j % 2)) / n * 6.283; wall_block(V, R * math.cos(a), R * math.sin(a), j * .38, .3, R * 6.283 / n * 1.0, .38, r, 'd9cfb8', a)
    V.add(cyl(1.5, 1.1, 4.9, 16), 0, '8a8272'); V.add(cyl(1.25, 1.25, .25, 16), 1, '6b4a30', M=T(z=4.92))
    for j in range(7):
        R = 1.42 * (1 - j / 7) + .1; n = 14
        for i in range(n): a = (i + .5 * (j % 2)) / n * 6.283; V.add(box(.42, R * 6.283 / n * 1.08, .06, .01), 3, tuple(np.array(c('55708c')) * r.uniform(.75, 1.15)), M=T(R * math.cos(a), R * math.sin(a), 5.25 + j * .27, 0, .72, a))
    V.add(cyl(1.35, .05, 1.95, 16), 1, '3c2c20', M=T(z=5.1)); V.add(cyl(.13, .13, 1.0, 10), 1, '5a3d26', M=T(0, -.9, 5.45, math.pi / 2)); V.add(box(.85, .12, 1.5, .03), 1, '4e3420', M=T(0, -1.74, .8, .05)); V.add(box(.5, .1, .6, .02), 2, 'b8661c', M=T(0, -1.53, 3.0, .06)); V.add(box(.06, .14, .62, 0), 1, '3c2818', M=T(0, -1.55, 3.0, .06)); V.add(box(.54, .14, .06, 0), 1, '3c2818', M=T(0, -1.55, 3.0, .06)); [V.add(box(.66, .16, .08, 0), 1, '4e3420', M=T(0, -1.55, 3.0 + s * .33, .06)) for s in (-1, 1)]; [V.add(box(.08, .16, .7, 0), 1, '4e3420', M=T(s * .29, -1.55, 3.0, .06)) for s in (-1, 1)]; return V
@vat
def canhquat():  # cánh cối xay, quay quanh trục y
    V = Vat(); V.add(cyl(.22, .22, .3, 12), 1, '4e3420', M=T(0, .15, 0, math.pi / 2))
    for k in range(4):
        M = Matrix.Rotation(k * math.pi / 2, 4, 'Y'); V.add(box(.11, .1, 3.3, .015), 1, '6b4a30', M=M @ T(0, 0, 1.6))
        for j in range(8): V.add(box(.78, .04, .045, 0), 1, '7a5838', M=M @ T(.34, .02, .62 + j * .37, 0, 0, .1))
        for x in (.36, .71): V.add(box(.045, .04, 2.7, 0), 1, '7a5838', M=M @ T(x, .02, 1.9))
        b = bmesh.new(); bmesh.ops.create_grid(b, x_segments=5, y_segments=10, size=.5)
        for v in b.verts: x, y = v.co.x, v.co.y; v.co = Vector((.38 + x * .68, -.03 - .07 * math.sin((x + .5) * 3.14) , 1.9 + y * 2.6))
        V.add(b, 3, 'eadfc4', True, M)
    return V
@vat
def leu():  # lều orc bằng da, cọc gỗ và xương
    V = Vat(); r = np.random.default_rng(3); n = 9; b = bmesh.new(); R = []
    for j, t in enumerate(np.linspace(0, 1, 8)): R.append([b.verts.new(((1.75 * (1 - t) ** .85 + .12) * (1 if i % 4 == 0 else .92 - .08 * math.sin(t * 3.14)) * math.cos(i / (n * 4) * 6.283), (1.75 * (1 - t) ** .85 + .12) * (1 if i % 4 == 0 else .92 - .08 * math.sin(t * 3.14)) * math.sin(i / (n * 4) * 6.283), 2.7 * t)) for i in range(n * 4)])
    for a, d in zip(R, R[1:]):
        for i in range(n * 4):
            if R.index(a) < 4 and (n * 4 * 3 // 4 - 3) <= i < (n * 4 * 3 // 4 + 3): continue
            b.faces.new((a[i], a[(i + 1) % (n * 4)], d[(i + 1) % (n * 4)], d[i]))
    V.add(b, 3, '8a6242', True); V.add(cyl(1.45, .1, 2.4, 18), 3, '241812')
    for i in range(n): a = i / n * 6.283; V.add(tube([(1.8 * math.cos(a), 1.8 * math.sin(a), -.05), (.12 * math.cos(a), .12 * math.sin(a), 2.65), (-.42 * math.cos(a), -.42 * math.sin(a), 3.3 + r.uniform(-.2, .25))], [.065, .05, .03], 6), 1, '6b4a30')
    for i in range(16): a = i / 16 * 6.283; z = r.uniform(.35, 1.5); R0 = 1.75 * (1 - z / 2.7) ** .85 + .15; V.add(box(.4, .04, .34, .02), 3, tuple(np.array(c('6e4a30')) * r.uniform(.7, 1.3)), M=T(R0 * math.cos(a), R0 * math.sin(a), z, -.55, 0, a + 1.57)) if abs(a - 4.71) > .7 else None
    for s in (-1, 1): V.add(tube([(s * .55, -1.75, 0), (s * .75, -1.95, .8), (s * .55, -1.9, 1.5), (s * .15, -1.75, 1.85)], [.09, .08, .06, .015], 8), 3, 'e8dcc0', True)
    return V
@vat
def totem():  # cột vật tổ orc
    V = Vat(); r = np.random.default_rng(7); V.add(tube([(0, 0, -.1), (.03, 0, 1.2), (-.03, .02, 2.6)], [.2, .17, .13], 10), 1, '6b4a30')
    for z, k in ((.8, 1.15), (1.55, 1), (2.35, 1.2)):
        V.add(rock(int(z * 9), (.36 * k, .34 * k, .32 * k), 8, 4, 260), 3, 'e2d6ba', True, T(0, -.05, z)); [V.add(ico(.075 * k, 2), 2, 'ff5a20', True, T(s * .13 * k, -.34 * k, z + .05)) for s in (-1, 1)]
        [V.add(tube([(s * .25 * k, 0, z + .1), (s * .55 * k, -.02, z + .18), (s * .72 * k, -.05, z + .5 * k)], [.09, .06, .01], 7), 3, 'd8c8a4', True) for s in (-1, 1)]
        for q in range(4): V.add(box(.06, .06, .13, .015), 3, 'f0e6cc', M=T(-.13 * k + q * .087 * k, -.33 * k, z - .16 * k))
    for i in range(6): V.add(box(.09, .02, .5, .01), 3, ('a3241c', '7a1a14')[i % 2], M=T(.17 * math.cos(i), .17 * math.sin(i), 1.95, r.uniform(-.2, .2), 0, i + 1.57))
    return V
@vat
def rao():  # hàng rào gỗ
    V = Vat(); r = np.random.default_rng(1)
    for i in range(3): V.add(box(.13, .13, 1.0, .03), 1, '8a6a48', M=T(-1 + i, 0, .42, r.uniform(-.06, .06), r.uniform(-.06, .06)))
    for z in (.36, .7): V.add(box(2.3, .06, .13, .02), 1, '9a7852', M=T(0, -.08, z, 0, r.uniform(-.03, .03)))
    return V
@vat
def rom():  # đống rơm
    V = Vat(); r = np.random.default_rng(1); b = lathe([(.74, 0), (.72, .22), (.6, .55), (.44, .9), (.24, 1.22), (.05, 1.5)], 24)
    for v in b.verts: v.co *= 1 + .06 * nz(v.co, 9, 2)
    V.add(b, 3, 'a88238', True); V.add(cyl(.03, .02, .5, 6), 1, '6b4a2e', M=T(z=1.35))
    for i in range(900): a = r.uniform(0, 6.28); z = 1.42 * r.uniform(0, 1) ** 1.25; R = np.interp(z, [0, .22, .55, .9, 1.22, 1.5], [.76, .74, .62, .46, .26, .06]) + r.uniform(0, .05); V.add(box(.026, .016, r.uniform(.3, .52), 0), 3, tuple(np.array(c('dcb458')) * r.uniform(.62, 1.2)), M=T(R * math.cos(a), R * math.sin(a), max(z, .12), r.uniform(-.3, .3), -.42 + r.uniform(-.28, .2), a))
    return V
@vat
def dalua():  # trụ lửa
    V = Vat(); V.add(box(.62, .62, .2, .04), 0, 'b8b0a2', M=T(z=.1)); V.add(lathe([(.24, .2), (.2, .3), (.17, .5), (.17, .95), (.24, 1.08), (.24, 1.14)], 14), 0, 'c4bcae'); V.add(lathe([(.1, 1.14), (.3, 1.2), (.4, 1.42), (.42, 1.44), (.36, 1.42), (.28, 1.3)], 16), 4, '4a4a50', True); V.add(cyl(.33, .33, .03, 14), 2, 'ff8a2a', M=T(z=1.35))
    for i in range(4): a = i * 1.571 + .78; V.add(tube([(.38 * math.cos(a), .38 * math.sin(a), 1.38), (.5 * math.cos(a), .5 * math.sin(a), 1.5), (.46 * math.cos(a), .46 * math.sin(a), 1.72)], [.035, .03, .006], 6), 4, '4a4a50')
    return V
@vat
def thap():  # tháp canh đổ
    V = Vat(); r = np.random.default_rng(12); n = 15
    for j in range(15):
        R = 1.6 - j * .02
        for i in range(n):
            a = (i + .5 * (j % 2)) / n * 6.283; top = 9.5 + 5 * math.sin(a * 1 + .6) + r.uniform(-1, 1)
            if j > top: continue
            wall_block(V, R * math.cos(a), R * math.sin(a), j * .4, .42, R * 6.283 / n, .4, r, 'c2c2c4', a)
    V.add(cyl(1.32, 1.32, 2.0, 15), 0, '3a3a40')
    for x, y, k in ((2.3, -.6, 1), (2.0, .9, 2), (-1.9, -1.3, 3), (2.8, .3, 4)): V.add(box(.5, .42, .4, .05), 0, 'b4b4b8', M=T(x, y, .15, .3 * k, .2 * k, k))
    return V
@vat
def xuong():  # bộ xương rồng
    V = Vat(); b0 = 'e6dcc6'; n = 9
    for i in range(n): x = -2.4 + i * .6; z = .95 + .55 * math.sin((i + 1) / (n + 1) * 3.14); V.add(rock(60 + i, (.26, .2, .2), 9, 3, 90), 3, b0, False, T(x, 0, z)); V.add(tube([(x, 0, z + .1), (x - .08, 0, z + .5)], [.07, .012], 5), 3, b0)
    for i in range(1, n - 1):
        x = -2.4 + i * .6; q = math.sin((i + .5) / n * 3.14); z = .95 + .55 * math.sin((i + 1) / (n + 1) * 3.14)
        for s in (-1, 1): V.add(tube([(x + .1 * t, s * (1.25 * q + .15) * math.sin(t * 2.5), z * (1 - t ** 2.2) - .1 + .35 * math.sin(t * 3.14)) for t in np.linspace(0, 1, 9)], [.085 * (1 - .7 * t) for t in np.linspace(0, 1, 9)], 7), 3, b0, True)
    b = rock(77, (.78, .42, .4), 10, 5, 700)
    for v in b.verts:
        if v.co.x > .1: k = 1 - .5 * min(1, (v.co.x - .1) / .7); v.co.y *= k; v.co.z = v.co.z * k - .08
    V.add(b, 3, b0, True, T(3.1, .1, .5, 0, .2, .15)); [V.add(ico(.13, 2), 3, '1a1410', True, T(3.12, .1 + s * .33, .62)) for s in (-1, 1)]
    for s in (-1, 1): V.add(tube([(2.7, .1 + s * .25, .8), (2.2, .1 + s * .5, 1.15), (1.75, .1 + s * .55, 1.6)], [.11, .08, .01], 8), 3, 'c8b894', True)
    for i in range(6): [V.add(tube([(3.35 + i * .1, .1 + s * (.24 - i * .025), .3), (3.37 + i * .1, .1 + s * (.25 - i * .025), .08)], [.035, .005], 5), 3, 'f4ecd8') for s in (-1, 1)]
    return V
@vat
def lo():  # lò rèn quỷ
    V = Vat(); r = np.random.default_rng(3)
    for j in range(9):
        w = 1.75 - j * .1
        for s in (-1, 1):
            for i in range(4): wall_block(V, -w + (i + .5) * w / 2, s * w * .8, j * .38, w / 2, .5, .38, r, '6c6266') if not (s < 0 and j < 4 and i in (1, 2)) else None
            for i in range(3): wall_block(V, s * w, -w * .7 + (i + .5) * w * 1.4 / 3, j * .38, .5, w * 1.4 / 3, .38, r, '6c6266')
    V.add(box(2.3, 1.9, 3.3, 0), 0, '2a2224', M=T(z=1.7)); V.add(box(1.25, .1, 1.3, 0), 2, '8a1802', M=T(0, -1.12, .75)); [V.add(ico(r.uniform(.08, .2), 1), 2, r.choice(['e04a08', 'f0801a', 'b02a04']), M=T(r.uniform(-.55, .55), -1.2, .12 + r.uniform(0, .34))) for _ in range(26)]; [V.add(box(.06, .08, 1.35, 0), 4, '2e2a2e', M=T(-.5 + .25 * i, -1.3, .72)) for i in range(5)]; [V.add(box(1.3, .09, .07, 0), 4, '2e2a2e', M=T(0, -1.31, z)) for z in (.5, 1.05)]; V.add(box(2.0, .5, .34, .04), 0, '5a5054', M=T(0, -1.4, 1.68)); V.add(cyl(.5, .42, 1.4, 12), 0, '5a5054', M=T(.3, .2, 3.3)); V.add(cyl(.36, .36, .05, 12), 2, 'c03a06', M=T(.3, .2, 4.68))
    for s in (-1, 1): V.add(tube([(s * 1.2, -1.2, 3.2), (s * 1.9, -1.4, 3.7), (s * 1.8, -1.6, 4.7)], [.2, .14, .01], 8), 4, '3a3438', True)
    return V
@vat
def khien():  # khiên sắt của orc
    V = Vat(); b = bmesh.new(); bmesh.ops.create_grid(b, x_segments=8, y_segments=10, size=.5)
    for v in b.verts: x, y = v.co.x * 2, v.co.y * 2; w = .62 * (1 if y > -.2 else 1 - .55 * ((-.2 - y) / .8) ** 1.5); v.co = Vector((x * w, -.16 * (1 - x * x) , y * .95))
    bmesh.ops.solidify(b, geom=b.faces[:], thickness=.07); V.add(b, 1, '5a4030'); 
    for x0 in (-.52, 0, .52): V.add(box(.14, .05, 1.75 if x0 == 0 else 1.25, .02), 4, '6a6a72', M=T(x0, -.2 + abs(x0) * .22, 0 if x0 == 0 else .25))
    for z in (.72, .1): V.add(box(1.2, .05, .14, .02), 4, '6a6a72', M=T(0, -.2, z))
    V.add(lathe([(.26, 0), (.24, .08), (.14, .2), (.02, .5)], 12), 4, '8a8a92', False, T(0, -.2, .1, math.pi / 2)); [V.add(ico(.045, 1), 4, '9a9aa2', M=T(x, -.24, z)) for x in (-.4, .4) for z in (.72, .1)]; return V
@vat
def gay():  # gậy thầy cúng
    V = Vat(); V.add(tube([(0, 0, -1.1), (.04, 0, 0), (-.03, 0, 1.0), (.02, 0, 1.35)], [.045, .05, .045, .04], 7), 1, '6b4a30'); V.add(rock(5, (.2, .19, .2), 8, 3, 160), 3, 'e6dcc0', True, T(0, 0, 1.55)); [V.add(ico(.05, 1), 2, '7aff5a', True, T(s * .08, -.17, 1.58)) for s in (-1, 1)]
    for s in (-1, 1): V.add(tube([(s * .12, 0, 1.62), (s * .36, 0, 1.75), (s * .34, 0, 2.1)], [.055, .04, .006], 6), 3, 'c8b894', True)
    for i in range(4): V.add(box(.06, .02, .42, .005), 3, ('5a8a3a', 'a3241c')[i % 2], M=T(.08 * math.cos(i * 1.6), .08 * math.sin(i * 1.6), 1.16, .15, 0, i * 1.6 + 1.57))
    return V
@vat
def mu():  # mũ sừng của Orc Chúa, tâm ở giữa đầu
    V = Vat(); V.add(lathe([(.46, 0), (.48, .06), (.45, .16), (.36, .34), (.2, .46), (.03, .5)], 18), 4, '5a4a3a', True); V.add(lathe([(.5, -.03), (.52, .03), (.5, .1), (.46, .1)], 18), 4, 'c89838', True)
    for s in (-1, 1): V.add(tube([(s * .38, 0, .18), (s * .72, .02, .24), (s * .95, 0, .55), (s * .86, -.06, .98)], [.13, .115, .08, .01], 9), 3, 'e0d0a8', True)
    for i in range(5): a = -2.6 + i * .52; V.add(cyl(.05, .004, .26, 6), 4, 'c89838', M=T(.47 * math.cos(a), .47 * math.sin(a), .08))
    return V
for i in range(4): VAT[f'khoi{i}'] = (lambda i=i: Vat().add(rock(71 + i, (.66, .56, .72), 11, 5, 320, [0, 4, 0, 6][i]), 0, 'ffffff', M=T(z=.5)))  # khối vách đẽo, cao 1
for i in range(4): VAT[f'khoin{i}'] = (lambda i=i: Vat().add(rock(71 + i, (.66, .56, .72), 11, 4, 130, [0, 4, 0, 6][i]), 0, 'ffffff', M=T(z=.5)))  # bản nhẹ cho điện thoại
for i in range(4): VAT[f'dan{i}'] = (lambda i=i: Vat().add(rock(11 + i, [(1, .8, .62), (.9, 1, .85), (1.25, .75, .5), (.8, .75, 1)][i], 13, 3, 80), 0, 'ffffff'))  # sỏi nhỏ
@vat
def gieng():  # giếng nước có mái
    V = Vat(); r = np.random.default_rng(9)
    for j in range(4):
        for i in range(12): a = (i + .5 * (j % 2)) / 12 * 6.283; wall_block(V, .68 * math.cos(a), .68 * math.sin(a), j * .19, .22, .37, .19, r, 'c8bfae', a)
    V.add(cyl(.6, .6, .03, 20), 3, '24505a', M=T(z=.5)); w = '7a5636'
    for x in (-.74, .74): V.add(box(.12, .12, 1.9, .02), 1, w, M=T(x, 0, .95))
    V.add(cyl(.06, .06, 1.5, 8), 1, '8a6440', M=T(-.75, 0, 1.45, 0, math.pi / 2)); V.add(cyl(.11, .11, .5, 10), 3, 'cdb68a', M=T(-.25, 0, 1.45, 0, math.pi / 2)); V.add(cyl(.012, .012, .6, 5), 3, 'cdb68a', M=T(0, -.1, .85)); V.add(cyl(.12, .16, .24, 12), 1, '9a7048', M=T(0, -.1, .72))
    for q in (-1, 1):
        for j in range(4):
            for i in range(6): t = (j + .5) / 4; V.add(box(.33, .26, .045, .01), 3, tuple(np.array(c('9c4c34')) * r.uniform(.75, 1.12)), M=T(-.86 + (i + .5 * (j % 2)) * .32, q * (.78 - .74 * t), 1.86 + .55 * t, q * -.64))
    V.add(box(2.05, .12, .1, .02), 1, w, M=T(0, 0, 2.42)); return V
@vat
def xe():  # xe đẩy chở rơm
    V = Vat(); r = np.random.default_rng(12); w = '86603c'
    for i in range(6): V.add(box(1.9, .17, .06, .01), 1, tuple(np.array(c(w)) * r.uniform(.85, 1.15)), M=T(0, -.45 + i * .18, .62))
    for y in (-.56, .56):
        for z in (.76, .94): V.add(box(1.9, .05, .13, .01), 1, tuple(np.array(c(w)) * r.uniform(.85, 1.15)), M=T(0, y, z, y * -.35))
        for x in (-.85, 0, .85): V.add(box(.07, .07, .5, .01), 1, '6b4a2e', M=T(x, y * 1.03, .84))
        V.add(box(1.5, .07, .07, .01), 1, '6b4a2e', M=T(1.6, y * .7, .58, 0, .12))
        n = 14
        for i in range(n): a = i / n * 6.283; V.add(box(.09, .08, .235, .01), 1, '6b4a2e', M=T(-.2 + .5 * math.cos(a), y * 1.22, .5 + .5 * math.sin(a), 0, -a))
        for i in range(8): a = i / 8 * 6.283; V.add(box(.46, .04, .05, 0), 1, w, M=T(-.2 + .25 * math.cos(a), y * 1.22, .5 + .25 * math.sin(a), 0, -a))
        V.add(cyl(.09, .09, .14, 10), 4, '4a4a50', M=T(-.2, y * 1.22 + .07, .5, math.pi / 2))
    b = ico(1, 4)
    for v in b.verts: v.co = Vector((v.co.x * .95, v.co.y * .55, max(-.1, v.co.z * .6))) * (1 + .08 * nz(v.co, 5, 3))
    V.add(b, 3, 'd8ae54', True, T(0, 0, .85))
    for i in range(260): a = r.uniform(0, 6.28); u = r.uniform(.05, 1); x, y, z = .95 * math.sin(math.acos(u)) * math.cos(a), .55 * math.sin(math.acos(u)) * math.sin(a), .6 * u; V.add(box(.02, .02, .34, 0), 3, tuple(np.array(c('ecc868')) * r.uniform(.75, 1.15)), M=T(x, y, .86 + z, r.uniform(-1.3, 1.3), r.uniform(-1.3, 1.3), a))
    return V
@vat
def thung():  # thùng gỗ, hòm và bao tải
    V = Vat(); r = np.random.default_rng(14)
    for x, y, h in ((-.5, .1, 1), (.05, .42, .9)):
        n = 14
        for i in range(n):
            a = i / n * 6.283; b = bmesh.new(); P = [(.29, 0), (.36, .3), (.36, .55), (.29, .85)]; da = 3.05 / n; q = [[b.verts.new((R * math.cos(a + k), R * math.sin(a + k), z)) for k in (-da, da)] for R, z in P]
            for u, t in zip(q, q[1:]): b.faces.new((u[0], u[1], t[1], t[0]))
            V.add(b, 1, tuple(np.array(c('9a7046')) * r.uniform(.8, 1.15)), M=T(x, y, 0, s=h))
        V.add(cyl(.29, .29, .04, 14), 1, 'b08a5a', M=T(x, y, .78 * h))
        for z in (.16, .68): V.add(lathe([(.345, z), (.352, z + .07)], 18), 4, '55555c', M=T(x, y, 0, s=h))
    def hom(x, y, z, w, rz):
        V.add(box(w, w, w, .02), 1, 'a07a4c', M=T(x, y, z + w / 2, 0, 0, rz))
        for a in range(4):
            for k in (.08, .92): V.add(box(w * 1.06, .06, .1, .01), 1, '7a5836', M=T(x, y, z + w * k, 0, 0, rz + a * 1.5708) @ T(0, -w / 2, 0))
            V.add(box(.09, .05, w * .9, .01), 1, '7a5836', M=T(x, y, z + w / 2, 0, 0, rz + a * 1.5708) @ T(-w / 2 + .04, -w / 2 - .01, 0))
    hom(.45, -.32, 0, .62, .3); hom(.42, -.3, .64, .42, .8)
    for x, y, a in ((-.35, -.5, 0), (-.78, -.38, 1.2)):
        b = ico(1, 3)
        for v in b.verts: v.co = Vector((v.co.x * .26 * (1.1 - .35 * v.co.z), v.co.y * .22 * (1.1 - .35 * v.co.z), .27 + v.co.z * .27)) * (1 + .07 * nz(v.co, 4, a))
        V.add(b, 3, 'c8b083', True, T(x, y, 0, 0, 0, a)); V.add(cyl(.05, .1, .1, 8), 3, 'd8c294', M=T(x, y, .5))
    return V
@vat
def bien():  # biển chỉ đường
    V = Vat(); V.add(box(.15, .15, 2.1, .03), 1, '7a5636', M=T(0, 0, 1.0, .03, -.04))
    for z, a, k in ((1.75, .25, 1), (1.4, -2.7, .85)):
        b = bmesh.new(); P = [(-.35, -.14), (.55, -.14), (.78, 0), (.55, .14), (-.35, .14)]; u = [b.verts.new((x * k, -.03, y)) for x, y in P]; d = [b.verts.new((x * k, .03, y)) for x, y in P]; b.faces.new(u); b.faces.new(d[::-1])
        for i in range(5): b.faces.new((u[i], d[i], d[(i + 1) % 5], u[(i + 1) % 5])[::-1])
        V.add(b, 1, 'b48a58', M=T(0, 0, z, 0, 0, a) @ T(0, -.1, 0))
    r = np.random.default_rng(3)
    for i in range(6): a = i * 1.05; V.add(rock(40 + i, tri=60), 0, 'b4ac9e', True, T(.2 * math.cos(a), .2 * math.sin(a), .03, s=.14))
    return V
@vat
def cui():  # đống củi và gốc cây cắm rìu
    V = Vat(); r = np.random.default_rng(15)
    for j in range(4):
        for i in range(6 - j): x = -.6 + (i + j * .5) * .235; V.add(cyl(.115, .115, 1.0, 9), 1, tuple(np.array(c('6b4c32')) * r.uniform(.85, 1.2)), M=T(x, .5, .12 + j * .2, math.pi / 2)); V.add(cyl(.1, .1, .02, 9), 3, 'd8b684', M=T(x, -.49, .12 + j * .2, math.pi / 2))
    V.add(cyl(.32, .26, .42, 14), 1, '6b4c32', M=T(1.15, -.1, 0)); V.add(cyl(.25, .25, .02, 14), 3, 'd8b684', M=T(1.15, -.1, .42)); V.add(cyl(.025, .03, .7, 7), 1, 'a07848', M=T(1.1, -.1, .55, 0, 1.0)); V.add(box(.05, .06, .26, .01), 4, '9aa0a8', M=T(1.13, -.1, .55, 0, .3)); return V
# ---------- nướng bóng khe và ghi ----------
BIN = bytearray(); J = {}
def put(a): 
    while len(BIN) % 4: BIN.append(0)
    o = len(BIN); BIN.extend(a.tobytes()); return [o, int(a.size)]
for ten, f in VAT.items():
    if ONLY and ten not in ONLY: continue
    V = f(); me = bpy.data.meshes.new(ten); me.from_pydata(V.v, [], V.f); [me.materials.append(m) for m in MAT]; me.polygons.foreach_set('material_index', V.m); me.polygons.foreach_set('use_smooth', V.sm); me.update(); o = bpy.data.objects.new(ten, me); sc.collection.objects.link(o); bpy.context.view_layer.objects.active = o; o.select_set(True)
    if ten[:2] in ('da', 'va', 'kh') and ten != 'khien' and ten != 'dalua': me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.set_sharp_from_angle(angle=.62)
    if ten not in ('khien', 'gay', 'mu', 'canhquat'): bpy.ops.mesh.primitive_plane_add(size=30, location=(0, 0, 0)); g = bpy.context.object; g.select_set(False); o.select_set(True); bpy.context.view_layer.objects.active = o
    else: g = None
    A = me.color_attributes.new('ao', 'BYTE_COLOR', 'CORNER'); me.color_attributes.active_color = A; sc.world = sc.world or bpy.data.worlds.new('w'); sc.world.light_settings.distance = 1.6 if ten[:3] in ('cay', 'vac', 'coi', 'tha', 'nha', 'gie') else .9
    for m in MAT: m.use_nodes = True
    sc.render.bake.target = 'VERTEX_COLORS'; bpy.ops.object.bake(type='AO'); 
    if g: bpy.data.objects.remove(g)
    me.calc_loop_triangles(); L = np.zeros(len(me.loop_triangles) * 3, 'i4'); me.loop_triangles.foreach_get('loops', L); vi = np.zeros(len(me.loops), 'i4'); me.loops.foreach_get('vertex_index', vi); co = np.zeros(len(me.vertices) * 3, 'f4'); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); no = np.zeros(len(me.loops) * 3, 'f4'); me.corner_normals.foreach_get('vector', no); no = no.reshape(-1, 3); ao = np.zeros(len(me.loops) * 4, 'f4'); A.data.foreach_get('color_srgb', ao); ao = ao.reshape(-1, 4)[:, 0]
    pi = np.zeros(len(me.loop_triangles), 'i4'); me.loop_triangles.foreach_get('polygon_index', pi); pm = np.array(V.m)[pi]; pc = np.array([x[:3] for x in V.c])[pi]; fn = np.zeros(len(me.polygons) * 3, 'f4'); me.polygons.foreach_get('normal', fn); fn = np.abs(fn.reshape(-1, 3)[pi])
    # góc thành đỉnh, chiếu ảnh theo mặt hộp, gộp đỉnh trùng
    P = co[vi[L]]; Nn = no[L]; ax = np.repeat(fn.argmax(1), 3); uv = np.where((ax == 0)[:, None], P[:, [1, 2]], np.where((ax == 1)[:, None], P[:, [0, 2]], P[:, [0, 1]])); C = np.concatenate([np.repeat(pc, 3, 0) * (.18 + .82 * np.clip(ao[L], 0, 1) ** 1.1)[:, None], np.ones((len(L), 1))], 1); mt = np.repeat(pm, 3)
    P = P[:, [0, 2, 1]] * [1, 1, -1]; Nn = Nn[:, [0, 2, 1]] * [1, 1, -1]; K = np.concatenate([np.round(P * 500), np.round(Nn * 40), np.round(uv * 200), np.round(C * 60), mt[:, None]], 1).astype('i4'); _, fi, inv = np.unique(K, axis=0, return_index=True, return_inverse=True); inv = inv.reshape(-1)
    q = {'p': put(P[fi].astype('f4')), 'n': put(np.concatenate([np.clip(Nn[fi] * 127, -127, 127), np.zeros((len(fi), 1))], 1).astype('i1')), 'u': put(uv[fi].astype('f4')), 'c': put((np.clip(C[fi], 0, 1) * 255).astype('u1'))}; tri = inv.reshape(-1, 3); od = np.argsort(pm, kind='stable'); tri = tri[od]; q['f'] = put(tri.astype('u4').reshape(-1)); q['g'] = [[int(k), int((pm[od] < k).sum() * 3), int((pm == k).sum() * 3)] for k in np.unique(pm)]
    if hasattr(V, 'canh'): q['canh'] = [[round(x, 2), round(z, 2), round(-y, 2)] for x, y, z in V.canh]
    J[ten] = q; print(ten, len(fi), 'đỉnh', len(tri), 'tam giác', round(time.time() - T0, 1), 's', flush=True); clear()
open(W + '/vat.bin', 'wb').write(BIN); json.dump(J, open(W + '/vat.json', 'w'), separators=(',', ':')); print(len(BIN) / 1e6, 'MB')
