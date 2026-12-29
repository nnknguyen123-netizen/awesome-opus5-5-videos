"""Đại đấu trường cho trang Đấu Trường: dựng và nướng ánh sáng bằng Blender (gói bpy, Cycles)
python daitruong.py <thư mục tượng> <thư mục ra> <việc: san | dai | troi> [cỡ ảnh] [số mẫu]
Dựng nửa phải rồi soi gương sang trái. Khán đài chia 48 ô, mỗi khúc hai ô để trang ẩn khúc nằm giữa sân và máy quay
Trục Blender: +y là phía cổng, z lên. Khi ghi đổi sang trục của three.js (x, z, -y)"""
import bpy, bmesh, numpy as np, json, sys, math, os, time
from mathutils import Vector, Matrix
TU, RA, VIEC = sys.argv[1:4]; CO = int(sys.argv[4]) if len(sys.argv) > 4 else 1024; MAU = int(sys.argv[5]) if len(sys.argv) > 5 else 16; T0 = time.time()
sc = bpy.context.scene
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = MAU; sc.cycles.use_denoising = False; sc.cycles.max_bounces = 4; sc.cycles.diffuse_bounces = 3; sc.cycles.sample_clamp_indirect = 4; sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'
def lin(h): return tuple((lambda v: v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4)(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4)) + (1,)
# ---------- vật liệu ----------
CHE = 'sang'  # sang: vật liệu thật, mau / phap: chỉ xuất màu hoặc pháp tuyến ra ánh sáng (cho mặt sân)
def vl(ten, a, b=None, gach=None, rem=.02, nham=.85, kim=0, go=.35, sang=0, bui=.35, van=1.):
    """a, b: hai màu của viên gạch, gach: (rộng, cao) một viên tính bằng mét, go: độ gồ ghề, sang: tự sáng, bui: bụi đất bám khe"""
    m = bpy.data.materials.new(ten); m.use_nodes = True; N = m.node_tree.nodes; L = m.node_tree.links; N.clear(); out = N.new('ShaderNodeOutputMaterial')
    if sang: e = N.new('ShaderNodeEmission'); e.inputs[0].default_value = lin(a); e.inputs[1].default_value = sang; L.new(e.outputs[0], out.inputs[0]); return m
    def noi(sc_, det=4, r=.6): t = N.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = sc_; t.inputs['Detail'].default_value = det; t.inputs['Roughness'].default_value = r; L.new(co.outputs['Object'], t.inputs['Vector']); return t.outputs[0]
    def toan(op, x, y, z=None):
        t = N.new('ShaderNodeMath'); t.operation = op
        for i, v in enumerate((x, y, z)):
            if v is None: continue
            if isinstance(v, (int, float)): t.inputs[i].default_value = v
            else: L.new(v, t.inputs[i])
        return t.outputs[0]
    def tron(f, x, y, kieu='MIX'):
        t = N.new('ShaderNodeMix'); t.data_type = 'RGBA'; t.blend_type = kieu; I = [i for i in t.inputs if i.enabled]
        for i, v in zip(I, (f, x, y)):
            if isinstance(v, (int, float, tuple)): i.default_value = v
            else: L.new(v, i)
        return [o for o in t.outputs if o.enabled][0]
    co = N.new('ShaderNodeTexCoord'); n1, n2, n3 = noi(.7, 5), noi(5.5, 6, .65), noi(34, 3)
    if gach:
        uv = N.new('ShaderNodeUVMap'); uv.uv_map = 'tex'; br = N.new('ShaderNodeTexBrick'); L.new(uv.outputs[0], br.inputs['Vector']); br.offset = .5; br.inputs['Scale'].default_value = 1; br.inputs['Brick Width'].default_value = gach[0]; br.inputs['Row Height'].default_value = gach[1]; br.inputs['Mortar Size'].default_value = rem; br.inputs['Mortar Smooth'].default_value = .35; br.inputs['Color1'].default_value = lin(a); br.inputs['Color2'].default_value = lin(b or a); br.inputs['Mortar'].default_value = tuple(v * .22 for v in lin(a)[:3]) + (1,); mau, khe = br.outputs['Color'], br.outputs['Fac']
    else: mau, khe = tron(toan('MULTIPLY', n1, 1.), lin(a), lin(b or a)), 0
    mau = tron(1., mau, tron(toan('MULTIPLY_ADD', n2, 2.2 * van, .5 - 1.1 * van), (.42, .4, .4, 1), (1.3, 1.27, 1.22, 1)), 'MULTIPLY')
    if bui: ao = N.new('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value = .35; ao.samples = 6; d = toan('MULTIPLY', toan('SUBTRACT', 1, ao.outputs['AO']), bui * 2.2); d.node.use_clamp = True; mau = tron(d, mau, tuple(v * .2 for v in lin(a)[:3]) + (1,))
    bv = N.new('ShaderNodeBevel'); bv.samples = 4; bv.inputs[0].default_value = .035
    cao = toan('ADD', toan('MULTIPLY', n2, go * .8), toan('MULTIPLY', n3, go * .22)); cao = toan('SUBTRACT', cao, khe) if gach else cao
    bu = N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = .9; bu.inputs['Distance'].default_value = .045; L.new(cao, bu.inputs['Height']); L.new(bv.outputs[0], bu.inputs['Normal'])
    if CHE == 'mau': e = N.new('ShaderNodeEmission'); L.new(mau, e.inputs[0]); L.new(e.outputs[0], out.inputs[0]); return m
    if CHE == 'phap':
        e = N.new('ShaderNodeEmission'); v = N.new('ShaderNodeVectorMath'); v.operation = 'MULTIPLY_ADD'; L.new(bu.outputs[0], v.inputs[0]); v.inputs[1].default_value = v.inputs[2].default_value = (.5, .5, .5); L.new(v.outputs[0], e.inputs[0]); L.new(e.outputs[0], out.inputs[0]); return m
    p = N.new('ShaderNodeBsdfPrincipled'); L.new(mau, p.inputs['Base Color']); p.inputs['Roughness'].default_value = nham; p.inputs['Metallic'].default_value = kim; L.new(bu.outputs[0], p.inputs['Normal']); L.new(p.outputs[0], out.inputs[0]); return m
DA, TRIM, BAC, NGOI, VANG, SAT, DO, XANH, GO, CHAY, CUA, TUONG, TOI = range(13)
def bo(): return [vl('da', '9a8b78', '6f6558', (.62, .29)), vl('trim', 'bfae94', '94856f', go=.3), vl('bac', 'a39682', '857a6b', (.78, 9), go=.4), vl('ngoi', '38527e', '26395e', (.3, .24), .03, go=.2), vl('vang', 'f0b04a', 'c07c28', nham=.4, kim=.35, go=.1, bui=.5, van=.5), vl('sat', '4a4c54', '2c2d33', nham=.45, kim=.4, go=.15), vl('do', 'b02420', '7c1418', nham=.95, go=.12, van=.4), vl('xanh', '2a56b0', '183a80', nham=.95, go=.12, van=.4), vl('go', '6e4a2c', '46301e', (3, .17), .012), vl('chay', 'ff8a2a', sang=14), vl('cua', 'ffb45a', sang=3.2), vl('tuong', 'b2b2b4', '8b8b92', go=.22, bui=.6, van=.7), vl('toi', '14100e', '0c0a0a')]
# ---------- gom khối ----------
class Khoi:
    def __init__(s): s.v = []; s.f = []; s.m = []; s.uv = []; s.k = []; s.d = []; s.sm = []; s.khuc = 0; s.day = 1.; s.o = 0; s.nh = []
    def mat(s, P, m, uv=None, sm=False, M=None):
        """một mặt, P là các góc ngược chiều kim đồng hồ nhìn từ ngoài. uv tính bằng mét cho gạch"""
        P = [Vector(p) for p in P]
        if uv is None:
            n = (P[1] - P[0]).cross(P[2] - P[0]); a = max(range(3), key=lambda i: abs(n[i])); I = [(1, 2), (0, 2), (0, 1)][a]; uv = [(p[I[0]], p[I[1]]) for p in P]
        if M is not None: P = [M @ p for p in P]
        k = len(s.v); s.nh += [s.o] * len(P); s.v += [tuple(p) for p in P]; s.f.append(list(range(k, k + len(P)))); s.m.append(m); s.uv += uv; s.k.append(s.khuc); s.d.append(s.day); s.sm.append(sm)
    def hop(s, x0, x1, y0, y1, z0, z1, m, M=None, bo='', vat=0):
        """hộp, bo: mặt nào bỏ (l trái r phải f trước b sau d dưới t trên), vat: vát cạnh trên"""
        a, b, c, d = (x0, y0), (x1, y0), (x1, y1), (x0, y1); v = vat; vl_ = 0 if 'l' in bo else v; A, B, C, D = (x0 + vl_, y0 + v), (x1 - v, y0 + v), (x1 - v, y1 - v), (x0 + vl_, y1 - v); h = z1 - v
        for t, (p, q, P, Q) in dict(f=(a, b, A, B), r=(b, c, B, C), b=(c, d, C, D), l=(d, a, D, A)).items():
            if t in bo: continue
            s.mat([(*p, z0), (*q, z0), (*q, h), (*p, h)], m, None, False, M)
            if v: s.mat([(*p, h), (*q, h), (*Q, z1), (*P, z1)], m, None, False, M)
        if 't' not in bo: s.mat([(*A, z1), (*B, z1), (*C, z1), (*D, z1)], m, None, False, M)
        if 'd' not in bo: s.mat([(*d, z0), (*c, z0), (*b, z0), (*a, z0)], m, None, False, M)
    def tien(s, P, m, n=16, M=None, a0=0, a1=2 * math.pi, sm=True):
        """khối tròn xoay, P: [(bán kính, cao)] từ dưới lên. m là số hoặc danh sách theo đoạn"""
        for j in range(len(P) - 1):
            (r0, z0), (r1, z1) = P[j], P[j + 1]; mm = m[j] if isinstance(m, list) else m; l = math.hypot(r1 - r0, z1 - z0); rr = max(r0, r1)
            for i in range(n):
                a, b = a0 + (a1 - a0) * i / n, a0 + (a1 - a0) * (i + 1) / n; f = lambda r, t, z: (r * math.cos(t), r * math.sin(t), z); Q = [f(r0, a, z0), f(r0, b, z0), f(r1, b, z1), f(r1, a, z1)]; U = [(a * rr, z0), (b * rr, z0), (b * rr, z0 + l), (a * rr, z0 + l)]
                if r0 < 1e-4: Q, U = Q[1:], U[1:]
                elif r1 < 1e-4: Q, U = Q[:3], U[:3]
                s.mat(Q, mm, U, sm, M)
    def vom(s, b, w, hs, H, y0, sau, m, mt, M=None, ben=(-1, 1), n=8, nhon=1.15, z0=0, day=.16):
        """tường có vòm: nửa rộng b, lòng vòm nửa rộng w, chân vòm cao hs, tường cao H, nhọn kiểu gothic, mt: viền vòm"""
        for q in ben:
            C = [(w * math.cos(t), hs + w * nhon * math.sin(t)) for t in [math.pi / 2 * i / n for i in range(n + 1)]]; C2 = [((w + day) * math.cos(t), hs + (w * nhon + day) * math.sin(t)) for t in [math.pi / 2 * i / n for i in range(n + 1)]]
            def ve(P, mm, sm=False): P = [(x * q, y, z) for x, y, z in P]; s.mat(P if q > 0 else P[::-1], mm, None, sm, M)
            y1 = y0 - .07
            ve([(w + day, y0, z0), (b, y0, z0), (b, y0, hs), (w + day, y0, hs)], m); ve([(w, y1, z0), (w + day, y1, z0), (w + day, y1, hs), (w, y1, hs)], mt); ve([(w + day, y1, z0), (w + day, y0, z0), (w + day, y0, hs), (w + day, y1, hs)], mt); ve([(w, y0 + sau, z0), (w, y1, z0), (w, y1, hs), (w, y0 + sau, hs)], mt)
            for i in range(n):
                (xa, za), (xb, zb), (Xa, Za), (Xb, Zb) = C[i], C[i + 1], C2[i], C2[i + 1]; g = .012  # từng viên đá vòm hở nhau một khe nhỏ
                ve([(xa, y1, za), (Xa, y1, Za), (Xb, y1, Zb), (xb, y1, zb)], mt); ve([(Xa, y1, Za), (Xa, y0, Za), (Xb, y0, Zb), (Xb, y1, Zb)], mt); ve([(xa, y0 + sau, za), (xa, y1, za), (xb, y1, zb), (xb, y0 + sau, zb)], mt, True)
                ve([(Xa, y0, Za), (b, y0, Za), (b, y0, Zb), (Xb, y0, Zb)], m)
            ve([(0, y0, C2[-1][1]), (b, y0, C2[-1][1]), (b, y0, H), (0, y0, H)], m)
def Rt(th, r=0, z=0): return Matrix.Rotation(-th, 4, 'Z') @ Matrix.Translation((0, r, z))
O = math.radians(7.5); R0 = 9.3; LUA = []; CO_DEN = []; GHE = []
def lo(K, M, z, k=1.):  # chậu lửa sắt trên trụ
    K.tien([(.1 * k, 0), (.13 * k, .06 * k), (.07 * k, .14 * k), (.3 * k, .34 * k), (.33 * k, .42 * k), (.27 * k, .42 * k), (.23 * k, .36 * k)], SAT, 12, M @ Matrix.Translation((0, 0, z))); K.tien([(.24 * k, .37 * k), (0, .41 * k)], CHAY, 12, M @ Matrix.Translation((0, 0, z))); p = M @ Vector((0, 0, z + .4 * k)); LUA.append((*p, k)); CO_DEN.append((p + Vector((0, 0, .35 * k)), 62 * k * k, '#ff8a3a', .16))
def co(K, M, w, h, m, z, y=0):  # cờ treo, đuôi nheo, viền vàng, huy hiệu
    n = 8; f = lambda x, t: (x, y - .05 - .05 * math.sin(t * 7 + x * 3), z - t * h)
    for i in range(n):
        a, b = i / n, (i + 1) / n
        for x0, x1, mm in ((-w / 2, -w / 2 + .06, VANG), (-w / 2 + .06, 0, m), (0, w / 2 - .06, m), (w / 2 - .06, w / 2, VANG)): K.mat([f(x0, b), f(x1, b), f(x1, a), f(x0, a)], mm, None, True, M)
    for q in (-1, 1): P = [f(0, 1), (q * w / 2, f(0, 1)[1], z - h - .32), f(q * w / 2, 1)]; K.mat(P if q > 0 else P[::-1], m, None, False, M)
    K.hop(-w / 2 - .09, w / 2 + .09, y - .09, y - .03, z - .03, z + .05, VANG, M); Mh = M @ Matrix.Translation((0, y - .12, z - h * .42)) @ Matrix.Rotation(math.pi / 2, 4, 'X'); K.tien([(w * .3, 0), (w * .3, .03), (w * .24, .04), (w * .2, .03)], VANG, 18, Mh)
    for i in range(4): K.mat([(0, 0, .05), *[(w * .2 * r * math.cos(a), w * .2 * r * math.sin(a), .035) for r, a in ((.35, i * math.pi / 2 - .78), (1, i * math.pi / 2), (.35, i * math.pi / 2 + .78))]], VANG, None, False, Mh)
def dai():
    K = Khoi()
    # khán đài và tường quanh sân, ô 3 tới 22
    for i in range(3, 23):
        th = (i + .5) * O; M = Rt(th); K.o = i; K.khuc = (i - 3) // 2 + 1; xa = 1 if th < 2 else .7; t = math.tan(O / 2); dau = (i - 3) % 2 == 0
        def doan(P, m, y=None):  # mặt cắt kéo ngang hết ô
            l = 0
            for (r0, z0), (r1, z1) in zip(P, P[1:]): d = math.hypot(r1 - r0, z1 - z0); u0 = th * R0; K.mat([(-r0 * t, r0, z0), (r0 * t, r0, z0), (r1 * t, r1, z1), (-r1 * t, r1, z1)], m, [(u0 - r0 * t, l), (u0 + r0 * t, l), (u0 + r1 * t, l + d), (u0 - r1 * t, l + d)], False, M); l += d
        K.day = 1.25 * xa; doan([(R0 - .14, 0), (R0 - .14, .2), (R0 - .06, .28), (R0, .28)], TRIM)
        if dau: doan([(R0, .28), (R0, 1.45)], DA)
        else:  # hốc giam có song sắt, trong có ánh lửa
            b = R0 * t; K.vom(b, .34, .72, 1.45, R0, .5, DA, TRIM, M, z0=.28, n=6, day=.12); K.mat([(-.34, R0 + .5, .28), (.34, R0 + .5, .28), (.34, R0 + .5, 1.2), (-.34, R0 + .5, 1.2)], TOI, None, False, M); K.mat([(-.34, R0, .28), (.34, R0, .28), (.34, R0 + .5, .28), (-.34, R0 + .5, .28)], DA, None, False, M)
            for x in (-.22, -.075, .075, .22): K.tien([(.022, .28), (.022, 1.1)], SAT, 6, M @ Matrix.Translation((x, R0 + .12, 0)))
            CO_DEN.append((M @ Vector((0, R0 + .36, .6)), 5, '#ff7a30', .08))
        doan([(R0, 1.45), (R0 - .1, 1.52), (R0 - .16, 1.56), (R0 - .16, 1.7), (R0 - .12, 1.74), (R0 + .35, 1.74), (R0 + .35, 1.66)], TRIM)
        if dau:  # khiên và hai thanh gươm bắt chéo
            Mk = M @ Matrix.Translation((0, R0 - .03, .9)) @ Matrix.Rotation(math.pi / 2, 4, 'X'); K.tien([(.33, 0), (.33, .05), (.27, .09)], VANG, 20, Mk); K.tien([(.27, .07), (.1, .13)], XANH if K.khuc % 2 else DO, 20, Mk); K.tien([(.1, .13), (.09, .18), (0, .22)], VANG, 12, Mk)
            for q in (-1, 1): Ms = Mk @ Matrix.Rotation(q * .8, 4, 'Z') @ Matrix.Translation((0, 0, .015)); K.hop(-.028, .028, -.55, .5, 0, .025, SAT, Ms, 'd'); K.hop(-.11, .11, -.44, -.39, 0, .04, VANG, Ms, 'd')
        K.day = .62 * xa; z = 1.66
        for j in range(6): r = R0 + .35 + j * .75; doan([(r, z), (r, z + .4), (r - .04, z + .41), (r - .04, z + .47), (r + .75, z + .47)], BAC); GHE.append((K.khuc, th, r + .3, z + .47, r * t)); z += .47
        r = R0 + .35 + 4.5  # 14.15, z 4.48
        if 1:  # bậc lên xuống ở giữa khúc
            Mb = Rt((i + (1 if dau else 0)) * O)
            for j in range(6): q = (0, .36) if dau else (-.36, 0); q = (-q[1], -q[0]); rr = R0 + .35 + j * .75; K.hop(q[0], q[1], rr - .36, rr, (1.74 if j == 0 else 1.66 + j * .47) - .01, 1.66 + j * .47 + .24, TRIM, Mb, 'bdr' if q[1] == 0 else 'bdl')
        # hàng vòm trên cao
        K.day = .85 * xa; b = r * t; doan([(r, z), (r, z + .5), (r - .1, z + .56), (r - .1, z + .66), (r + .7, z + .66)], TRIM); zc = z + .66; Mv = M @ Matrix.Translation((0, r + .02, zc)); K.vom(b, .6, 1.75, 3.0, 0, .75, DA, TRIM, Mv, n=7, day=.13)
        K.tien([(.19, 0), (.19, .14), (.13, .2), (.115, .3), (.1, 1.55), (.14, 1.62), (.2, 1.76), (.2, 1.84)], TRIM, 12, Mv @ Matrix.Translation((-b, -.13, 0)))
        doan([(r + .02, zc + 3.0), (r - .1, zc + 3.05), (r - .22, zc + 3.15), (r - .22, zc + 3.32), (r + .8, zc + 3.34)], TRIM)
        for x in (-.47, .47): K.hop(x - .27, x + .27, r - .2, r + .2, zc + 3.33, zc + 3.95, DA, M, 'bd', .05)
        CO_DEN.append((M @ Vector((0, r + .55, zc + 1.2)), 20, '#ff9a50', .15)) if dau else None
        # trụ lớn giữa hai khúc: trụ tường, chậu lửa
        if dau:
            Mb = Rt(i * O); K.day = 1.2 * xa; K.hop(-.3, .3, R0 - .36, R0 + .05, 0, .34, TRIM, Mb, 'bd', .04); K.hop(-.23, .23, R0 - .28, R0 + .05, .34, 1.62, DA, Mb, 'bdt'); K.hop(-.31, .31, R0 - .37, R0 + .3, 1.62, 1.86, TRIM, Mb, 'd', .05); lo(K, Mb @ Matrix.Translation((0, R0 - .06, 0)), 1.86)
            K.day = xa; co(K, Mb @ Matrix.Translation((0, 14.15 - .3, 0)), .84, 2.0, [DO, XANH][K.khuc % 2], 8.15)
    # tháp canh ngoài vành
    for j, (th, kh) in enumerate(((46, 2), (91, 5), (136, 8))):
        K.khuc = kh; K.day = .75 if j < 2 else .5; M = Rt(math.radians(th - 1), 15.6); K.tien([(1.35, 3.5), (1.25, 9.6), (1.55, 10.1), (1.55, 10.9), (1.3, 10.9), (1.3, 10.6)], [DA, TRIM, DA, TRIM, DA], 20, M); K.tien([(1.2, 10.5), (1.2, 11.6)], DA, 16, M); K.tien([(1.55, 11.5), (.75, 13.2), (0, 15.4)], NGOI, 20, M)
        for i in range(10): K.hop(-.2, .2, -1.57, -1.3, 10.9, 11.3, DA, M @ Matrix.Rotation(i * .6283, 4, 'Z'), 'd')
        for zz in (6.3, 8.4): K.hop(-.13, .13, -1.36, -1.2, zz, zz + .6, CUA, M, 'dtlrb')
    # cổng lớn giữa sân, nửa phải
    K.khuc = 0; K.day = 1.35; I = Matrix.Identity(4); Y = 8.75; K.hop(0, 2.1, Y - 1.0, Y, 0, .1, TRIM, I, 'lbd'); K.hop(0, 1.8, Y - .7, Y, .1, .2, TRIM, I, 'lbd')
    K.vom(2.3, 1.2, 1.9, 4.55, Y, 1.5, DA, TRIM, I, (1,), 12, 1.12, .2, .3); K.mat([(0, Y, .2), (1.2, Y, .2), (1.2, Y + 1.5, .2), (0, Y + 1.5, .2)], BAC); K.mat([(0, Y + 1.5, .2), (1.2, Y + 1.5, .2), (1.2, Y + 1.5, 3.3), (0, Y + 1.5, 3.3)], TOI); CO_DEN.append((Vector((0, Y + 1.15, 1.5)), 90, '#ff7a28', .25))
    for x in (0.001, .3, .6, .9): K.hop(max(0, x - .045), x + .045, Y + .35, Y + .44, .2, 1.9 + math.sqrt(max(0, 1.44 - x * x)) * 1.12, SAT, I, 'dt')
    for zz in (.75, 1.3, 1.85, 2.4): K.hop(0, 1.2 if zz < 2 else 1.08, Y + .33, Y + .46, zz, zz + .08, SAT, I, 'lr')
    K.hop(0, .2, Y - .2, Y + .1, 3.12, 3.72, VANG, I, 'lbd', .05)  # đá đỉnh vòm
    K.hop(0, 2.4, Y - .32, Y + 1.6, 4.55, 4.75, TRIM, I, 'lb', .04); K.hop(0, 2.4, Y - .22, Y + 1.6, 4.75, 4.95, DA, I, 'lbd'); K.hop(0, 2.4, Y - .4, Y + 1.6, 4.95, 5.12, TRIM, I, 'lb', .04)
    # khán đài vua: lan can, mái che đỏ, ngai vàng
    for x in (.3, .75, 1.2, 1.65, 2.1): K.tien([(.09, 0), (.06, .1), (.1, .25), (.05, .45), (.09, .55)], TRIM, 8, Matrix.Translation((x, Y - .22, 5.12)))
    K.hop(0, 2.4, Y - .33, Y - .1, 5.67, 5.8, TRIM, I, 'l', .03); K.mat([(0, Y + 1.6, 5.12), (2.4, Y + 1.6, 5.12), (2.4, Y + 1.6, 8.2), (0, Y + 1.6, 8.2)], DA)
    K.hop(0, .42, Y + 1.0, Y + 1.5, 5.12, 5.95, VANG, I, 'lbd', .05); K.hop(0, .42, Y + 1.35, Y + 1.55, 5.95, 7.0, DO, I, 'lbd'); K.hop(.34, .46, Y + 1.3, Y + 1.55, 5.95, 7.2, VANG, I, 'bd', .04); K.tien([(.14, 0), (.1, .1), (0, .4)], VANG, 8, Matrix.Translation((.4, Y + 1.42, 7.2)))
    for i in range(6): a, c = i / 6 * 1.95, (i + 1) / 6 * 1.95; K.mat([(a, Y - .35, 7.0), (c, Y - .35, 7.0), (c, Y + 1.6, 8.1), (a, Y + 1.6, 8.1)], VANG if i % 2 else DO); m_ = (a + c) / 2; K.mat([(a, Y - .35, 7.0), (m_, Y - .35, 6.65), (c, Y - .35, 7.0)], VANG if i % 2 else DO)
    K.tien([(.05, 5.12), (.05, 7.05)], VANG, 8, Matrix.Translation((1.86, Y - .3, 0))); CO_DEN.append((Vector((0, Y + .6, 6.5)), 26, '#ffb060', .2))
    # tháp hai bên cổng
    M = Matrix.Translation((3.0, Y + .55, 0)); K.day = 1.2; K.tien([(1.22, 0), (1.22, .3), (1.1, .42), (1.05, 4.5), (1.17, 4.56), (1.17, 4.72), (1.05, 4.78), (1.03, 7.0), (1.3, 7.4), (1.3, 8.05), (1.1, 8.05), (1.1, 7.8)], [TRIM, TRIM, DA, TRIM, TRIM, TRIM, DA, TRIM, DA, TRIM, DA], 24, M); K.tien([(.95, 7.8), (.95, 8.9)], DA, 16, M); K.tien([(1.28, 8.75), (.62, 10.2), (0, 12.2)], NGOI, 20, M); K.tien([(.09, 12.05), (.12, 12.2), (0, 12.6)], VANG, 8, M)
    for i in range(10): K.hop(-.17, .17, -1.32, -1.08, 8.05, 8.42, DA, M @ Matrix.Rotation(i * .6283, 4, 'Z'), 'd')
    for a, zz in ((-.25, 5.6), (.35, 3.2)): K.hop(-.11, .11, -1.1, -.9, zz, zz + .55, CUA, M @ Matrix.Rotation(a, 4, 'Z'), 'dtlrb')
    co(K, M @ Matrix.Rotation(-.1, 4, 'Z') @ Matrix.Translation((0, -1.14, 0)), .8, 2.1, DO, 4.4); lo(K, Matrix.Translation((1.95, Y - .55, 0)), .86, 1.15); K.tien([(.36, 0), (.36, .14), (.26, .22), (.22, .7), (.32, .8), (.32, .86), (0, .86)], TRIM, 14, Matrix.Translation((1.95, Y - .55, 0)))
    for i, a in enumerate((33, 63)): K.khuc = 1 + i * 2; K.o = 90 + i; M = Rt(math.radians(a), 8.55); K.hop(-.62, .62, -.62, .62, 0, .16, TRIM, M, 'd', .04); K.hop(-.5, .5, -.5, .5, .16, .95, DA, M, 'd'); K.hop(-.6, .6, -.6, .6, .95, 1.12, TRIM, M, 'd', .04); K.hop(-.34, .34, -.53, -.49, .38, .74, VANG, M, 'bd', .015)
    K.khuc = 0; K.o = 0
    # lấp khe giữa tháp và khúc đầu
    K.hop(2.2, 4.2, Y + 1.2, Y + 1.6, 0, 5.1, DA, I, 'lrbd')
    # lâu đài phía sau
    K.day = .38; K.hop(0, 3.4, 17, 21, 3, 13.5, DA, I, 'lbd'); K.tien([(1.7, 3), (1.6, 15.5), (1.95, 16.1), (1.95, 17)], [DA, TRIM, DA], 18, Matrix.Translation((3.6, 18, 0))); K.tien([(1.9, 16.9), (.9, 19.5), (0, 23.5)], NGOI, 18, Matrix.Translation((3.6, 18, 0)))
    K.hop(0, 1.5, 17.8, 20, 13.5, 18.5, DA, I, 'lbd'); K.mat([(0, 17.6, 18.5), (1.7, 17.6, 18.5), (0, 18.9, 23.5)], NGOI); K.mat([(1.7, 17.6, 18.5), (1.7, 20.2, 18.5), (0, 18.9, 23.5)], NGOI)
    for x in (.6, 1.5, 2.4): [K.hop(x, x + .28, 16.96, 17.05, zz, zz + .75, CUA, I, 'dtlrb') for zz in (9.2, 11.4)]
    for i in range(5): K.hop(i * .72, i * .72 + .42, 16.9, 17.3, 13.5, 14, DA, I, 'bd')
    return K
def vatthe(K, ten, VL):
    H = np.concatenate([np.round(np.array(K.v) * 2000).astype('i8'), np.array(K.nh)[:, None]], 1); _, fi, inv = np.unique(H, axis=0, return_index=True, return_inverse=True); inv = inv.reshape(-1); me = bpy.data.meshes.new(ten); me.from_pydata([K.v[i] for i in fi], [], [[int(inv[i]) for i in f] for f in K.f]); [me.materials.append(m) for m in VL]; me.polygons.foreach_set('material_index', K.m); me.polygons.foreach_set('use_smooth', K.sm); u = me.uv_layers.new(name='tex'); u.data.foreach_set('uv', np.array(K.uv, 'f4').ravel()); a = me.attributes.new('khuc', 'INT', 'FACE'); a.data.foreach_set('value', K.k); a = me.attributes.new('day', 'FLOAT', 'FACE'); a.data.foreach_set('value', K.d); a = me.attributes.new('so', 'INT', 'FACE'); a.data.foreach_set('value', K.m); me.update()
    o = bpy.data.objects.new(ten, me); sc.collection.objects.link(o); return o
def chon(o): bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
def trai(o, co_, le):  # trải mặt vào ảnh, phần quan trọng được nhiều chỗ hơn
    me = o.data; u = me.uv_layers.new(name='nuong'); me.uv_layers.active = u; chon(o); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(50), island_margin=0, scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT')
    u = me.uv_layers['nuong']; n = len(me.loops); q = np.zeros(n * 2, 'f4'); u.data.foreach_get('uv', q); q = q.reshape(-1, 2); d = np.zeros(len(me.polygons), 'f4'); me.attributes['day'].data.foreach_get('value', d); lt = np.zeros(len(me.polygons), 'i4'); me.polygons.foreach_get('loop_total', lt)
    q *= np.repeat(d, lt)[:, None]; u.data.foreach_set('uv', q.ravel()); chon(o); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True, scale=True, margin_method='FRACTION', margin=le / co_, shape_method='AABB'); bpy.ops.object.mode_set(mode='OBJECT')
def den(p, w, h, r): l = bpy.data.lights.new('l', 'POINT'); l.energy = w; l.color = lin(h[1:])[:3]; l.shadow_soft_size = r; o = bpy.data.objects.new('l', l); o.location = p; sc.collection.objects.link(o)
def troi():
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; N = w.node_tree.nodes; L = w.node_tree.links; bg = N['Background']; tc = N.new('ShaderNodeTexCoord'); s = N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Generated'], s.inputs[0]); r = N.new('ShaderNodeValToRGB'); L.new(s.outputs[2], r.inputs[0]); E = r.color_ramp.elements; E[0].color = lin('d07a5c'); E[1].color = lin('5a74c4'); e = E.new(.35); e.color = lin('a888b0'); L.new(r.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = .75
    l = bpy.data.lights.new('mt', 'SUN'); l.energy = 2.9; l.color = lin('ffd6ac')[:3]; l.angle = .04; o = bpy.data.objects.new('mt', l); o.rotation_euler = Vector((0, .72, -.7)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o)
def nuong(o, VL, ten, co_, le):
    im = bpy.data.images.new(ten, co_, co_, float_buffer=True); 
    for m in VL: n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.image = im; m.node_tree.nodes.active = n; n.select = True
    o.data.uv_layers.active = o.data.uv_layers['nuong']; chon(o); b = sc.render.bake; b.margin = le; b.use_clear = True; b.view_from = 'ABOVE_SURFACE'; bpy.ops.object.bake(type='COMBINED'); a = np.zeros(co_ * co_ * 4, 'f4'); im.pixels.foreach_get(a); np.save(f'{RA}/{ten}.npy', a.reshape(co_, co_, 4)[::-1].astype('f2')); print(ten, 'nướng xong', round(time.time() - T0), 's', flush=True)
def ghi(o, ten, BIN, J):
    me = o.data; me.calc_loop_triangles(); n = len(me.loop_triangles); L = np.zeros(n * 3, 'i4'); me.loop_triangles.foreach_get('loops', L); pi = np.zeros(n, 'i4'); me.loop_triangles.foreach_get('polygon_index', pi); vi = np.zeros(len(me.loops), 'i4'); me.loops.foreach_get('vertex_index', vi); co_ = np.zeros(len(me.vertices) * 3, 'f4'); me.vertices.foreach_get('co', co_); q = np.zeros(len(me.loops) * 2, 'f4'); me.uv_layers['nuong'].data.foreach_get('uv', q); k = np.zeros(len(me.polygons), 'i4'); me.attributes['khuc'].data.foreach_get('value', k)
    P = co_.reshape(-1, 3)[vi[L]][:, [0, 2, 1]] * [1, 1, -1]; U = q.reshape(-1, 2)[L] * [1, -1] + [0, 1]; kt = k[pi]; H = np.concatenate([np.round(P * 1000), np.round(U * 16384)], 1).astype('i4'); _, fi, inv = np.unique(H, axis=0, return_index=True, return_inverse=True); tri = inv.reshape(-1, 3); od = np.argsort(kt, kind='stable'); tri = tri[od]; kt = kt[od]
    def put(a):
        while len(BIN) % 4: BIN.append(0)
        x = len(BIN); BIN.extend(a.tobytes()); return [x, int(a.size)]
    J[ten] = {'p': put(P[fi].astype('f4')), 'u': put(U[fi].astype('f4')), 'f': put(tri.astype('u4').ravel()), 'g': [[int(x), int((kt < x).sum() * 3), int((kt == x).sum() * 3)] for x in np.unique(kt)]}; print(ten, len(fi), 'đỉnh', n, 'tam giác', flush=True)
def tuong(ten, th, r, k, tri):  # tượng đá: tướng thật của game đứng trên bệ
    d = json.load(open(f'{TU}/{ten}.json')); P = np.array(d['P'], 'f4').reshape(-1, 3)[:, [0, 2, 1]] * [1, -1, 1]; F = np.array(d['F']).reshape(-1, 3); me = bpy.data.meshes.new(ten); me.from_pydata(P.tolist(), [], F.tolist()); o = bpy.data.objects.new(ten, me); sc.collection.objects.link(o); b = bmesh.new(); b.from_mesh(me); bmesh.ops.remove_doubles(b, verts=b.verts, dist=.004); b.to_mesh(me); b.free()
    m = o.modifiers.new('d', 'DECIMATE'); m.ratio = tri / len(me.polygons); b = bmesh.new(); b.from_object(o, bpy.context.evaluated_depsgraph_get()); bpy.data.objects.remove(o); b.verts.ensure_lookup_table(); b.verts.index_update(); return [v.co.copy() for v in b.verts], [[v.index for v in f.verts] for f in b.faces]
def tuongs():
    K = Khoi()
    for i, (ten, th) in enumerate((('roland', 33), ('ignar', -33), ('seraphine', 63), ('raiden', -63))):
        K.khuc = i; M = Rt(math.radians(th), 8.55)
        V, F = tuong(ten, th, 0, 1, 11000); kk = 1.5; Mt = M @ Matrix.Translation((0, 0, 1.12)) @ Matrix.Scale(kk, 4); K.day = 1.0
        # tướng nhìn về -y của ô, tức là vào giữa sân
        for f in F: K.mat([V[j] for j in f], TUONG, [(0, 0)] * len(f), True, Mt)
    # huy hiệu trên cổng: khiên vàng và hai thanh gươm lớn bắt chéo
    K.khuc = 4; Mk = Matrix.Translation((0, 8.72, 3.98)) @ Matrix.Rotation(math.pi / 2, 4, 'X')
    for q in (-1, 1): Ms = Mk @ Matrix.Rotation(q * 1.12, 4, 'Z') @ Matrix.Translation((0, 0, .03 + .04 * (q > 0))); K.mat([(-.075, -1.0, .05), (.075, -1.0, .05), (.06, 1.15, .05), (0, 1.36, .05), (-.06, 1.15, .05)], SAT, None, False, Ms); K.hop(-.075, .075, -1.0, 1.15, 0, .05, SAT, Ms, 'dt'); K.hop(-.26, .26, -1.06, -.95, -.01, .1, VANG, Ms, 'd', .02); K.hop(-.045, .045, -1.42, -1.06, 0, .08, DO, Ms, 'd'); K.tien([(.09, 0), (.09, .06), (0, .12)], VANG, 10, Ms @ Matrix.Translation((0, -1.48, 0)))
    K.tien([(.5, 0), (.5, .16), (.42, .22), (.4, .2)], VANG, 28, Mk); K.tien([(.4, .2), (.16, .28)], DO, 28, Mk); K.tien([(.16, .28), (.15, .35), (0, .4)], VANG, 16, Mk)
    for i in range(8): a = i * math.pi / 4; K.mat([(.14 * math.cos(a - .4), .14 * math.sin(a - .4), .3), (.38 * math.cos(a), .38 * math.sin(a), .23), (.14 * math.cos(a + .4), .14 * math.sin(a + .4), .3)], VANG, None, False, Mk)
    return K
def san():  # mặt sân: các vòng đá lát, vòng vàng, ngôi sao tám cánh giữa sân. Bốn góc giống nhau nên chỉ vẽ một góc
    K = Khoi(); r = np.random.default_rng(4)
    def vien(r0, r1, n, m, lech=0, khe=.014, h=.012, z0=0):
        for i in range(n):
            a0, a1 = [(i + lech + q) / n * 2 * math.pi for q in (0, 1)]; z = z0 + r.uniform(-h, h); seg = max(1, int((a1 - a0) / .05)); f = lambda R, j: (R * math.sin(a0 + khe / max(R, .1) + (a1 - a0 - 2 * khe / max(R, .1)) * j / seg), R * math.cos(a0 + khe / max(R, .1) + (a1 - a0 - 2 * khe / max(R, .1)) * j / seg))
            Q = [f(r0 + khe, j) for j in range(seg + 1)] + [f(r1 - khe, j) for j in range(seg, -1, -1)]; Q = Q[::-1]; mm = m if isinstance(m, int) else int(r.choice(m)); Q = [q for i_, q in enumerate(Q)]; ar = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(Q, Q[1:] + Q[:1])); Q = Q if ar > 0 else Q[::-1]
            K.mat([(*q, z) for q in Q], mm, [(0, 0)] * len(Q))
            for p, q in zip(Q, Q[1:] + Q[:1]): K.mat([(*p, -.1), (*q, -.1), (*q, z), (*p, z)], mm, [(0, 0)] * 4)
    A, B, C, D, V_ = 0, 1, 2, 3, 4; N3 = [A, A, B, C]
    vien(.0, 1.28, 8, D, .5, .006, 0); vien(1.28, 1.38, 4, V_, 0, 0, 0, .012); vien(1.4, 1.95, 24, N3); vien(1.95, 2.5, 32, N3, .5); vien(2.52, 2.6, 4, V_, 0, 0, 0, .012)
    vien(2.62, 3.2, 40, D, 0, .012, .004)
    vien(3.22, 3.3, 4, V_, 0, 0, 0, .012); R = 3.32
    for i, n in enumerate((44, 52, 56, 64)): vien(R, R + .66, n, N3, .5 * (i % 2)); R += .66
    vien(5.98, 6.1, 4, V_, 0, 0, 0, .012); vien(6.12, 6.78, 72, D, 0, .012, .004); vien(6.8, 6.92, 4, V_, 0, 0, 0, .012); R = 6.94
    for i, n in enumerate((76, 84, 92, 100)): vien(R, R + .7, n, [B, C, C, A], .5 * (i % 2), .02, .02); R += .7
    def dap(P, m, z=.02):
        ar = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(P, P[1:] + P[:1])); P = P if ar > 0 else P[::-1]; K.mat([(*q, z) for q in P], m, [(0, 0)] * len(P))
        for p, q in zip(P, P[1:] + P[:1]): K.mat([(*p, -.05), (*q, -.05), (*q, z), (*p, z)], m, [(0, 0)] * 4)
    c = lambda R, a: (R * math.sin(a), R * math.cos(a)); q8 = math.pi / 4
    for i in range(8):  # sao: mỗi cánh hai nửa sáng tối
        a = i * q8; L = 1.2 if i % 2 == 0 else .82; dap([(0, 0), c(.34, a - q8 / 2), c(L, a)], V_, .022); dap([(0, 0), c(L, a), c(.34, a + q8 / 2)], A if 0 else V_, .012)
    for i in range(40):  # vòng nhỏ: thoi vàng
        a = (i + .5) * math.pi / 20; dap([c(2.72, a), c(2.91, a - .035), c(3.1, a), c(2.91, a + .035)], V_)
    for i in range(72):  # vòng lớn: chữ cổ, đối xứng theo góc phần tư
        k = i % 18; k = min(k, 17 - k); a = (i + .5) * math.pi / 36; g = np.random.default_rng(90 + k); s_ = 1 if i % 18 < 9 else -1
        w = lambda u, v: c(6.45 + v, a + s_ * u / 6.45); net = lambda u0, v0, u1, v1, t=.022: (lambda d: dap([w(u0 - d[1], v0 + d[0]), w(u1 - d[1], v1 + d[0]), w(u1 + d[1], v1 - d[0]), w(u0 + d[1], v0 - d[0])], V_))([t * (u1 - u0) / math.hypot(u1 - u0, v1 - v0), t * (v1 - v0) / math.hypot(u1 - u0, v1 - v0)])
        net(-.07, -.2, -.07, .2); H = [(-.07, .2, .1, .05), (-.07, .0, .1, .14), (-.07, .02, .1, -.18), (-.07, -.2, .1, -.05), (.1, -.2, .1, .2), (-.07, .2, .1, .2)]
        for t in g.choice(6, 2, replace=False): net(*H[t])
    return K
if VIEC == 'san':
    sc.render.resolution_x = sc.render.resolution_y = CO; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_depth = '8'; w = bpy.data.worlds.new('w'); sc.world = w
    cd = bpy.data.cameras.new('c'); cd.type = 'ORTHO'; cd.ortho_scale = 9.4; c = bpy.data.objects.new('c', cd); c.location = (4.7, 4.7, 10); sc.collection.objects.link(c); sc.camera = c; o = None
    for CHE in ('mau', 'phap', 'kim'):
        k = CHE; ds = [('a', 'a8977f', '8a7a66', .3), ('b', '978670', '776858', .3), ('c', '86786a', '65594e', .34), ('d', '3a3f55', '2a2d42', .16), ('v', 'e8a83e', 'c07e28', .08)]
        VL = [vl(a, 'ffffff' if a == 'v' else '000000', sang=1) if k == 'kim' else vl(a, x, y, go=g, bui=.45, van=.5 if a == 'v' else .9) for a, x, y, g in ds]; 
        if k == 'kim': sc.cycles.samples = 8
        if o: bpy.data.objects.remove(o)
        o = vatthe(san(), 'san', VL); n = bpy.data.meshes.new('d'); n.from_pydata([(-1, -1, -.08), (12, -1, -.08), (12, 12, -.08), (-1, 12, -.08)], [], [(0, 1, 2, 3)]); no = bpy.data.objects.new('d', n); CH = CHE; n.materials.append(vl('den', '000000', sang=1) if k == 'kim' else vl('den', '3a322a', '241e1a')); sc.collection.objects.link(no)
        sc.view_settings.view_transform = 'Raw' if k != 'mau' else 'Standard'; sc.render.filepath = f'{RA}/san-{k}.png'; bpy.ops.render.render(write_still=True); bpy.data.objects.remove(no); print(k, round(time.time() - T0), 's', flush=True)
if VIEC == 'troi':
    # bầu trời hoàng hôn, núi và lâu đài xa, chụp vòng quanh rồi trang dán lên mặt trong một vòm
    from mathutils import noise
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; N = w.node_tree.nodes; L = w.node_tree.links; bg = N['Background']
    def nd(t, **k):
        x = N.new(t)
        for a, v in k.items(): setattr(x, a, v)
        return x
    def ma(op, x, y=0, z=0):
        t = nd('ShaderNodeMath', operation=op)
        for i, v in enumerate((x, y, z)):
            if isinstance(v, (int, float)): t.inputs[i].default_value = v
            else: L.new(v, t.inputs[i])
        return t.outputs[0]
    def dai_mau(f, *E):
        r = nd('ShaderNodeValToRGB'); L.new(f, r.inputs[0]); e = r.color_ramp.elements; e[0].position, e[0].color = E[0][0], lin(E[0][1]); e[1].position, e[1].color = E[-1][0], lin(E[-1][1])
        for p, h in E[1:-1]: x = e.new(p); x.color = lin(h)
        return r.outputs[0]
    def tr(f, a, b, k='MIX'):
        t = nd('ShaderNodeMix', data_type='RGBA', blend_type=k); I = [i for i in t.inputs if i.enabled]
        for i, v in zip(I, (f, a, b)):
            if isinstance(v, (int, float, tuple)): i.default_value = v
            else: L.new(v, i)
        return [o for o in t.outputs if o.enabled][0]
    tc = nd('ShaderNodeTexCoord'); se = nd('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Generated'], se.inputs[0]); x, y, z = se.outputs; nen = dai_mau(z, (0, 'ffb070'), (.07, 'ff8f5e'), (.18, 'd2687a'), (.34, '7a4f90'), (.62, '34397c'), (1, '1a2358'))
    g = nd('ShaderNodeVectorMath', operation='DOT_PRODUCT'); L.new(tc.outputs['Generated'], g.inputs[0]); g.inputs[1].default_value = Vector((.42, .9, .1)).normalized(); gl = ma('MAXIMUM', g.outputs['Value'], 0); nen = tr(1., nen, tr(ma('POWER', gl, 26), (0, 0, 0, 1), (1.1, .62, .26, 1)), 'ADD'); nen = tr(1., nen, tr(ma('POWER', gl, 3), (0, 0, 0, 1), (.22, .08, .03, 1)), 'ADD')
    q = ma('ADD', ma('ABSOLUTE', z), .16); cb = nd('ShaderNodeCombineXYZ'); L.new(ma('DIVIDE', x, q), cb.inputs[0]); L.new(ma('DIVIDE', y, q), cb.inputs[1])
    def may(sc_, lech, lo_, hi): t = nd('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = sc_; t.inputs['Detail'].default_value = 9; t.inputs['Roughness'].default_value = .58; t.inputs['Distortion'].default_value = .35; v = nd('ShaderNodeVectorMath', operation='ADD'); L.new(cb.outputs[0], v.inputs[0]); v.inputs[1].default_value = (*lech, 0); L.new(v.outputs[0], t.inputs['Vector']); m = nd('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP'); L.new(t.outputs[0], m.inputs[0]); m.inputs[1].default_value = lo_; m.inputs[2].default_value = hi; return m.outputs[0]
    m1, m2 = may(.85, (3, 1), .47, .68), may(.85, (3.05, .82), .47, .72); vien = ma('MULTIPLY', m1, ma('SUBTRACT', 1, m2)); nen = tr(ma('MULTIPLY', m1, .8), nen, dai_mau(z, (0, 'e8845e'), (.2, '9a5276'), (.6, '3c3670'), (1, '262a5e'))); nen = tr(ma('MULTIPLY', vien, 1.6), nen, dai_mau(z, (0, 'ffd090'), (.25, 'ff9a78'), (.7, 'b07ab8'), (1, '8878c0')))
    L.new(nen, bg.inputs[0]); bg.inputs[1].default_value = 1
    def phang(ten, mau, sang=1.): m = bpy.data.materials.new(ten); m.use_nodes = True; N2 = m.node_tree.nodes; N2.clear(); e = N2.new('ShaderNodeEmission'); e.inputs[0].default_value = lin(mau); e.inputs[1].default_value = sang; o = N2.new('ShaderNodeOutputMaterial'); m.node_tree.links.new(e.outputs[0], o.inputs[0]); return m
    def nui(R, H, chan, dinh, seed, bac=720, tang=26):  # một dãy núi quanh sân: tô sáng sườn quay về phía mặt trời lặn, chân chìm trong sương
        me = bpy.data.meshes.new('n'); P = []; F = []; h = lambda a, r: sum(abs(noise.noise(Vector((math.sin(a) * r * k + seed, math.cos(a) * r * k, seed)))) * -v + v * .5 for k, v in ((.018, 1.6), (.045, .7), (.11, .32), (.27, .13), (.6, .06)))
        for i in range(tang):
            t = i / (tang - 1); r = R + t * R * .32
            for j in range(bac): a = j / bac * 2 * math.pi; P.append((r * math.sin(a), r * math.cos(a), H * (max(0, .34 + h(a, r)) * t ** .8) - 6))
        F = [(i * bac + j, i * bac + (j + 1) % bac, (i + 1) * bac + (j + 1) % bac, (i + 1) * bac + j) for i in range(tang - 1) for j in range(bac)]; me.from_pydata(P, [], F); o = bpy.data.objects.new('n', me); sc.collection.objects.link(o)
        m = bpy.data.materials.new('n'); m.use_nodes = True; N2 = m.node_tree.nodes; K2 = m.node_tree.links; N2.clear(); ge = N2.new('ShaderNodeNewGeometry'); dt = N2.new('ShaderNodeVectorMath'); dt.operation = 'DOT_PRODUCT'; K2.new(ge.outputs['Normal'], dt.inputs[0]); dt.inputs[1].default_value = Vector((.75, .1, .5)).normalized(); r1 = N2.new('ShaderNodeValToRGB'); K2.new(dt.outputs['Value'], r1.inputs[0]); r1.color_ramp.elements[0].color = lin(dinh[0]); r1.color_ramp.elements[0].position = .15; r1.color_ramp.elements[1].color = lin(dinh[1]); r1.color_ramp.elements[1].position = .85
        s2 = N2.new('ShaderNodeSeparateXYZ'); K2.new(ge.outputs['Position'], s2.inputs[0]); mr = N2.new('ShaderNodeMapRange'); K2.new(s2.outputs[2], mr.inputs[0]); mr.inputs[1].default_value = -4; mr.inputs[2].default_value = H * .62; mx = N2.new('ShaderNodeMix'); mx.data_type = 'RGBA'; I = [i for i in mx.inputs if i.enabled]; K2.new(mr.outputs[0], I[0]); I[1].default_value = lin(chan); K2.new(r1.outputs[0], I[2]); e = N2.new('ShaderNodeEmission'); K2.new([q for q in mx.outputs if q.enabled][0], e.inputs[0]); ou = N2.new('ShaderNodeOutputMaterial'); K2.new(e.outputs[0], ou.inputs[0]); me.materials.append(m); return o
    nui(330, 120, 'f09a70', ('7a4a78', 'd88078'), 3.1); nui(210, 70, 'c8707a', ('4a3264', '9a5470'), 7.7); nui(120, 34, '8a4c6c', ('2a2146', '5a3458'), 11.3)
    K = Khoi(); g = np.random.default_rng(6)  # lâu đài xa có cửa sổ sáng đèn
    for th, r, k in ((62, 112, 1.25), (-58, 118, 1.5), (-100, 110, 1.1), (105, 115, 1.3), (158, 115, 1.2), (-150, 118, 1.2)):
        M = Rt(math.radians(th), r, 2)
        for i in range(7):
            x = (i - 3) * 2.5 * k; h = (16 - abs(i - 3) * 2.6 + g.uniform(-1, 2)) * k; w = g.uniform(.8, 1.25) * k; Mt = M @ Matrix.Translation((x, g.uniform(-2, 2), 0)); K.tien([(w, -6), (w, h), (w * 1.25, h + .5), (w * 1.25, h + 1.2)], 0, 10, Mt); K.tien([(w * 1.35, h + 1.1), (0, h + 5.4 * k)], 1, 10, Mt)
            for zz in np.arange(3, h - 1, 2.6 * k):
                if g.random() < .7: K.hop(-.16 * k, .16 * k, -w - .1, -w + .2, zz, zz + .7 * k, 2, Mt, 'dtlrb')
        K.hop(-8.5 * k, 8.5 * k, -.6, .6, -6, 5.5 * k, 0, M, 'd')
    vatthe(K, 'xa', [phang('t', '2c2248'), phang('m', '221a3c'), phang('c', 'ffc060', 1.6)])
    dat = bpy.data.meshes.new('dat'); dat.from_pydata([(-900, -900, 1.5), (900, -900, 1.5), (900, 900, 1.5), (-900, 900, 1.5)], [], [(0, 1, 2, 3)]); dat.materials.append(phang('suong', '8a4c6c')); sc.collection.objects.link(bpy.data.objects.new('dat', dat))
    cd = bpy.data.cameras.new('c'); cd.type = 'PANO'; cd.panorama_type = 'EQUIRECTANGULAR'; cd.latitude_min = math.radians(-12); cd.latitude_max = math.radians(60); cd.longitude_min = -math.pi; cd.longitude_max = math.pi; c = bpy.data.objects.new('c', cd); c.location = (0, 0, 5); c.rotation_euler = (math.pi / 2, 0, 0); sc.collection.objects.link(c); sc.camera = c; sc.render.resolution_x = CO; sc.render.resolution_y = CO // 5; sc.render.filepath = RA + '/troi.png'; bpy.ops.render.render(write_still=True); print('trời', round(time.time() - T0), 's')
if VIEC == 'dai':
    VL = bo(); K = dai(); o = vatthe(K, 'dai', VL); t = vatthe(tuongs(), 'tuong', VL); guong = bpy.data.objects.new('guong', o.data); guong.scale = (-1, 1, 1); sc.collection.objects.link(guong)
    me = bpy.data.meshes.new('nen'); me.from_pydata([(-40, -40, -.02), (40, -40, -.02), (40, 40, -.02), (-40, 40, -.02)], [], [(0, 1, 2, 3)]); nn = bpy.data.objects.new('nen', me); me.materials.append(vl('nen', '8a7a68', '6a5c50', bui=0)); sc.collection.objects.link(nn)
    for p, w, h, r in CO_DEN:
        den(p, w, h, r)
        if p.x > .02: den((-p.x, p.y, p.z), w, h, r)
    troi(); trai(o, CO, 3); BIN = bytearray(); J = {}; ghi(o, 'dai', BIN, J); xyz = lambda p: [round(p[0], 3), round(p[2], 3), round(-p[1], 3)]
    def ghi_het(J): open(RA + '/vat-dau.bin', 'wb').write(BIN); json.dump(dict(J, lua=[[*xyz(p), round(p[3], 2)] for p in LUA], ghe=[[a, round(b, 4), round(c_, 3), round(d, 3), round(e, 3)] for a, b, c_, d, e in GHE]), open(RA + '/vat-dau.json', 'w'), separators=(',', ':'))
    print('trải xong', round(time.time() - T0), 's', flush=True)
    if len(sys.argv) > 6:  # ảnh xem thử từ góc máy của game
        cd = bpy.data.cameras.new('c'); cd.angle_y = math.radians(34); cd.sensor_fit = 'VERTICAL'; c = bpy.data.objects.new('c', cd); sc.collection.objects.link(c); sc.camera = c; sc.render.resolution_x, sc.render.resolution_y = 1100, 760; sc.cycles.use_denoising = True
        for ten, v, g in (('goc1', (0, -18, 10.5), (0, 1.5, 1)), ('goc2', (-4, -8, 3), (3, 9, 3.6))):
            c.location = v; c.rotation_euler = (Vector(g) - Vector(v)).to_track_quat('-Z', 'Y').to_euler(); guong.hide_render = False; sc.render.filepath = f'{RA}/{ten}.png'
            # bỏ các khúc gần máy quay bằng cách cắt gần
            cd.clip_start = 9 if ten == 'goc1' else 3; bpy.ops.render.render(write_still=True)
        print('ảnh thử', round(time.time() - T0), 's'); sys.exit()
    A = t.data.color_attributes.new('mau', 'FLOAT_COLOR', 'POINT'); t.data.color_attributes.active_color = A; chon(t); sc.cycles.samples = max(64, MAU * 2); sc.render.bake.target = 'VERTEX_COLORS'; bpy.ops.object.bake(type='COMBINED'); sc.render.bake.target = 'IMAGE_TEXTURES'; sc.cycles.samples = MAU
    me = t.data; me.calc_loop_triangles(); n = len(me.loop_triangles); vi = np.zeros(n * 3, 'i4'); me.loop_triangles.foreach_get('vertices', vi); pi = np.zeros(n, 'i4'); me.loop_triangles.foreach_get('polygon_index', pi); k = np.zeros(len(me.polygons), 'i4'); me.attributes['khuc'].data.foreach_get('value', k); P = np.zeros(len(me.vertices) * 3, 'f4'); me.vertices.foreach_get('co', P); P = P.reshape(-1, 3)[:, [0, 2, 1]] * np.array([1, 1, -1], 'f4'); C = np.zeros(len(me.vertices) * 4, 'f4'); A.data.foreach_get('color', C); C = np.clip(C.reshape(-1, 4) / 2.6, 0, 1) ** .5; C[:, 3] = 1; kt = k[pi]; od = np.argsort(kt, kind='stable'); kt = kt[od]
    def put(a):
        while len(BIN) % 4: BIN.append(0)
        x = len(BIN); BIN.extend(a.tobytes()); return [x, int(a.size)]
    J['tuong'] = {'p': put(P.astype('f4')), 'c': put((C * 255 + .5).astype('u1')), 'f': put(vi.reshape(-1, 3)[od].astype('u4').ravel()), 'g': [[int(x), int((kt < x).sum() * 3), int((kt == x).sum() * 3)] for x in np.unique(kt)]}; print('tượng', len(P), 'đỉnh', n, 'tam giác', C[:, :3].mean(), round(time.time() - T0), 's', flush=True); ghi_het(J)
    nuong(o, VL, 'dai', CO, 5)
