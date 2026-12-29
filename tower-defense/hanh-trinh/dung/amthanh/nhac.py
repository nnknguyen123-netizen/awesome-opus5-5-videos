# Soạn và thu nhạc nền. python3 nhac.py <GeneralUser.sf2> <thư mục tiếng fastmotion> <thư mục ra> [tên bản...]
# Mỗi bản viết bằng nốt ở dưới, FluidSynth chơi bằng bộ nhạc cụ GeneralUser GS, rồi thêm trống lớn, vang phòng và ghép vòng lặp không nghe thấy mối nối
import sys, os, subprocess, tempfile, random, numpy as np, mido
SF, FM, RA = sys.argv[1:4]; SR = 32000
NHAC = dict(day=48, day2=49, run=44, bung=45, harp=46, tim=47, hop=52, u=53, trom=57, tuba=58, tru=56, ken=60, dong=61, cello=42, bass=43, vi=40, sao=73, oboe=68, taiko=116, chuong=14, trong=128)
T0 = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
def m(s):  # 'Bb3' -> số nốt MIDI
    k = T0[s[0]]; i = 1
    while s[i] in '#b': k += 1 if s[i] == '#' else -1; i += 1
    return k + 12 * (int(s[i:]) + 1)
HOP = {'Dm': 'D F A', 'Bb': 'Bb D F', 'C': 'C E G', 'F': 'F A C', 'Gm': 'G Bb D', 'A': 'A C# E', 'Eb': 'Eb G Bb', 'Em': 'E G B', 'Am': 'A C E', 'G': 'G B D', 'D': 'D F# A', 'B': 'B D# F#', 'Cm': 'C Eb G', 'Ab': 'Ab C Eb', 'Bm': 'B D F#', 'Fm': 'F Ab C', 'Ebm': 'Eb Gb Bb', 'Db': 'Db F Ab', 'Gb': 'Gb Bb Db', 'Bbm': 'Bb Db F', 'Abm': 'Ab B Eb'}
def am(h, lo):  # ba nốt của hợp âm, xếp từ nốt lo trở lên
    R = []
    for t in HOP[h].split():
        k = m(t + '0')
        while k < lo: k += 12
        R.append(k)
    return sorted(R)
def goc(h, lo): 
    k = m(HOP[h].split()[0] + '0')
    while k < lo: k += 12
    return k
class Ban:
    def __init__(s, bpm, o): s.b = 60 / bpm; s.n = {}; s.to = {}; s.lop = []; s.o = o; s.r = random.Random(7)
    def not_(s, nc, t, d, k, v, tre=.007): s.n.setdefault(nc, []).append((max(0, t * s.b + s.r.gauss(0, tre)), d * s.b, k, max(1, min(127, int(v + s.r.gauss(0, 4))))))
    def phong(s, nc, t, d, a, b): s.to.setdefault(nc, []).append((t * s.b, d * s.b, a, b))
    def giai(s, nc, t, ds, v, quang=0, nga=.95):  # 'D4:1.5 E4:.5 -:1'
        for x in ds.split():
            k, d = x.split(':'); d = float(d)
            if k != '-': s.not_(nc, t, d * nga, m(k) + quang, v)
            t += d
    def mau(s, f, t, g): s.lop.append((f, t * s.b, g))  # tiếng trống thu sẵn
def thu(B, tong, lap):
    P = B.n; dai = tong * B.b; ch = 0; kq = None
    # mỗi nhạc cụ thu riêng để chỉnh to nhỏ, trái phải
    from concurrent.futures import ThreadPoolExecutor
    def mot(nc):
        mf = mido.MidiFile(ticks_per_beat=480); tr = mido.MidiTrack(); mf.tracks.append(tr); c = 9 if nc.startswith('trong') else 0; pr = 48 if c == 9 else NHAC[nc.split('.')[0]]
        E = [(0, 0, mido.Message('program_change', channel=c, program=pr)), (0, 0, mido.Message('control_change', channel=c, control=7, value=110))]
        for v in range(2 if lap else 1):
            o = v * dai
            for t, d, k, ve in P[nc]: E.append((o + t, 2, mido.Message('note_on', channel=c, note=k, velocity=ve))); E.append((o + t + d, 1, mido.Message('note_off', channel=c, note=k)))
            for t, d, a, b in B.to.get(nc, []):
                for i in range(13): E.append((o + t + d * i / 12, 0, mido.Message('control_change', channel=c, control=11, value=int(a + (b - a) * i / 12))))
        E.sort(key=lambda x: (x[0], x[1])); cu = 0
        for t, _, g in E: k = int(t * 960); g.time = k - cu; cu = k; tr.append(g)
        d = tempfile.mkdtemp(dir=RA); mf.save(d + '/a.mid')
        subprocess.run(['fluidsynth', '-ni', '-q', '-g', '.6', '-r', str(SR), '-o', 'synth.reverb.active=0', '-o', 'synth.chorus.active=0', '-T', 'raw', '-O', 's16', '-F', d + '/a.raw', SF, d + '/a.mid'], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        x = np.fromfile(d + '/a.raw', '<i2').reshape(-1, 2).astype(np.float32) / 32768; os.remove(d + '/a.raw'); os.remove(d + '/a.mid'); os.rmdir(d); return nc, x
    N = int((dai * (2 if lap else 1) + 6) * SR); kho = np.zeros((N, 2), np.float32); vang = np.zeros((N, 2), np.float32)
    with ThreadPoolExecutor(3) as p:
        for nc, x in p.map(mot, P):
            g, pan, uot = B.o[nc]; r = np.sqrt((x ** 2).mean(1)); r = np.sqrt((r[r > 1e-3] ** 2).mean()) + 1e-9  # cân theo độ to thật của từng nhạc cụ
            x = x[:N] * (g / r * .1) * np.array([min(1, 1 - pan), min(1, 1 + pan)], np.float32); kho[:len(x)] += x; vang[:len(x)] += x * uot
    for f, t, g in B.lop:
        x = doc(FM + '/' + f)
        for v in range(2 if lap else 1):
            i = int((t + v * dai) * SR)
            if i < N: y = x[:N - i] * g; kho[i:i + len(y)] += y; vang[i:i + len(y)] += y * .25
    # vang phòng lớn: nhiễu tắt dần 2,6 giây, bớt trầm và bớt chói
    rg = np.random.default_rng(3); n = int(2.6 * SR); ir = rg.normal(size=(n, 2)) * np.exp(-np.arange(n) / SR * 2.9)[:, None]; ir[:int(.022 * SR)] = 0
    F = np.fft.rfft(ir, axis=0); fr = np.fft.rfftfreq(n, 1 / SR)[:, None]; ir = np.fft.irfft(F * (fr / (fr + 220)) / (1 + (fr / 4200) ** 2), n, axis=0); ir /= np.sqrt((ir ** 2).sum(0))
    M = 1 << int(np.ceil(np.log2(N + n))); y = kho + .5 * np.fft.irfft(np.fft.rfft(vang, M, axis=0) * np.fft.rfft(ir, M, axis=0), M, axis=0)[:N]
    if lap: a = int((dai - LE) * SR); y = y[a:a + int((dai + 2 * LE) * SR)]
    F = np.fft.rfft(y, axis=0); fr = np.fft.rfftfreq(len(y), 1 / SR)[:, None]; y = np.fft.irfft(F * (fr / 45) ** 2 / (1 + (fr / 45) ** 2) * (1 + 1.1 * (fr / 1800) ** 2 / (1 + (fr / 1800) ** 2)), len(y), axis=0).astype(np.float32)  # sáng tiếng cho loa điện thoại
    if not lap: k = np.nonzero(np.abs(y).max(1) > .004 * np.abs(y).max())[0][-1]; y = y[:k]; y[-6400:] *= np.linspace(1, 0, 6400)[:, None]
    y -= y.mean(0); r = np.sqrt((y ** 2).mean()); y = y / r * .16; y = np.tanh(y * 1.05) / 1.05
    return y / max(1, np.abs(y).max() / .97)
LE = .15  # phần dư hai đầu, trang phát lặp ở giữa
def doc(f): return np.repeat(np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32)[:, None], 2, 1)
def ghi(ten, y): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '96k', f'{RA}/{ten}.mp3'], input=y.astype(np.float32).tobytes(), check=True)
TRB, TRM, SLM, SET = 'cinematic-hits/cinematic-drum-big.flac', 'cinematic-hits/cinematic-drum-massive.flac', 'cinematic-hits/cinematic-slam-big.flac', 'cinematic-hits/cinematic-thunder-big.flac'
# giai điệu chủ đề, tám ô nhịp, dùng lại ở mọi bản
CHU = ['D4:1.5 E4:.5 F4:1 A4:1', 'Bb4:2 A4:.5 G4:.5 F4:1', 'A4:1.5 G4:.5 F4:1 C5:1', 'G4:3 E4:1', 'Bb4:1.5 A4:.5 G4:1 D5:1', 'A4:2 F4:1 D4:1', 'D5:1.5 C5:.5 Bb4:1 F4:1', 'A4:2 C#5:1 E5:1']; CHUH = 'Dm Bb F C Gm Dm Bb A'.split()
def taiko(B, t, mau, v=96, k=40):  # chuỗi 16 ký tự một ô nhịp, số lớn là mạnh
    for i, c in enumerate(mau):
        if c != '.': B.not_('taiko', t + i / 4, .5, k + (5 if int(c) < 5 else 0), v * (.45 + int(c) * .07))
def trongq(B, t, mau, note, v):
    for i, c in enumerate(mau):
        if c != '.': B.not_('trong', t + i / 4, .3, note, v * (.4 + int(c) * .07))
def day(B, nc, t, h, mau, lo, v, quang8=True):  # dây kéo ngắt: chuỗi 16 ký tự, chữ số chọn nốt 1 gốc 3 5 8
    A = am(h, lo); g = goc(h, lo); D = {'1': g, '3': g + ((A[1] - g) % 12 or 12) if False else None}
    b = [m(x + '0') % 12 for x in HOP[h].split()]; c3 = g + (b[1] - b[0]) % 12; c5 = g + (b[2] - b[0]) % 12; D = {'1': g, '3': c3, '5': c5, '8': g + 12, '9': c3 + 12, '7': g - 2 if False else g + 10}
    for i, c in enumerate(mau):
        if c != '.':
            B.not_(nc, t + i / 4, .2, D[c], v * (1.12 if i % 4 == 0 else .9))
            if quang8: B.not_(nc, t + i / 4, .2, D[c] - 12, v * .85)
def nen(B, nc, t, h, lo, d, v, a=80, b=110):
    for k in am(h, lo): B.not_(nc, t, d * .99, k, v, .012)
    B.phong(nc, t, d, a, b)
def tran():  # hùng hồn, 126 nhịp
    B = Ban(126, dict(day=(1., -.15, .5), run=(.55, .2, .7), bass=(.8, .1, .3), ken=(1.25, -.2, .9), tru=(.8, .15, .8), trom=(.95, .25, .7), tuba=(.6, .1, .5), hop=(.75, 0, 1.1), taiko=(1.25, 0, .6), tim=(.8, -.1, .7), trong=(.5, .1, .7), vi=(.5, .2, .8), day2=(.6, -.2, .9)))
    O = ['1.1.51.1.1.58.51', '1.1.51.1.8.51.31']; a = 'Dm Dm Bb C Dm F Gm A'.split(); d = 'Dm Dm Eb Eb Dm Bb Gm A'.split(); t = 0
    for vong, HH in enumerate([a, CHUH, CHUH, d]):
        for i, h in enumerate(HH):
            q = t + i * 4; day(B, 'day', q, h, O[i % 2], 50, 92 if vong != 3 else 78); B.not_('bass', q, 1.6, goc(h, 28), 96); B.not_('bass', q + 2, 1.6, goc(h, 28), 88)
            taiko(B, q, ['9..4..9.4.9.4.44', '9..4..9.4.9.6789'][i % 4 == 3] if vong != 3 else ['9.......4.......', '9.....4.9.......', '9..4..9.4..4..4.', '9.4.9.4.96969999'][min(3, i // 2)]); B.not_('tim', q, 1, goc(h, 36) if goc(h, 36) < 48 else goc(h, 24), 98)
            if i % 4 == 0: B.mau(TRB, q, .34); B.not_('trong', q, 3, 57, 74)
            if vong in (0, 3): 
                for k in am(h, 46): B.not_('trom', q, .7, k, 100)
                for x in ((1.5,) if vong == 0 else (1.5, 3)): [B.not_('trom', q + x, .4, k, 90) for k in am(h, 46)]
                if vong == 0 and i >= 4: B.giai('ken', q, CHU[i - 4], 86, 0)
                if vong == 3: nen(B, 'run', q, h, 62, 4, 60 + i * 5, 60 + i * 5, 75 + i * 6)
            else:
                B.giai('ken', q, CHU[i], 104); B.giai('ken', q, CHU[i], 92, -12); nen(B, 'trom', q, h, 43, 4, 76); B.not_('tuba', q, 3.8, goc(h, 28), 84); trongq(B, q, '9.4494.49.449696', 38, 62)
                nen(B, 'day2', q, h, 60, 4, 72)
                if vong == 2: B.giai('tru', q, CHU[i], 100, 12); B.giai('vi', q, CHU[i], 84, 24); nen(B, 'hop', q, h, 57, 4, 92)
        t += 32
    for i in range(16): B.not_('trong', 124 + i / 4, .3, 38, 40 + i * 4)
    return B, t
def gap():  # dồn dập, 148 nhịp, nhấn 3 3 2, mi thứ
    B = Ban(148, dict(day=(1.05, -.2, .45), cello=(.9, .2, .4), bass=(.8, 0, .3), trom=(1.1, .2, .7), ken=(1.15, -.2, .9), tru=(.85, .1, .8), hop=(.8, 0, 1.1), taiko=(1.3, 0, .55), trong=(.55, .1, .6), run=(.6, .1, .8), tim=(.7, 0, .6), chuong=(.35, .3, 1)))
    A = 'Em Em C D Em Em Am B'.split(); C = 'Em C G D Am Em C B'.split(); t = 0; ML = ['B4:1.5 E5:1.5 G5:1', 'E5:1.5 D5:1.5 C5:1', 'D5:1.5 B4:1.5 G4:1', 'A4:3 F#4:1', 'C5:1.5 E5:1.5 A5:1', 'G5:1.5 F#5:1.5 E5:1', 'E5:1.5 G5:1.5 E5:1', 'F#5:3 D#5:1']
    for vong, HH in enumerate([A, C, A, C]):
        for i, h in enumerate(HH):
            q = t + i * 4; day(B, 'day', q, h, ['1151151551181185', '1181185181151151'][i % 2], 52, 94, vong > 0); day(B, 'cello', q, h, '1..1..1.1..1..1.', 40, 100, False)
            for x in (0, 1.5, 3): B.not_('bass', q + x, .7, goc(h, 28), 100)
            taiko(B, q, ['9..9..9.9..9..46', '9.49.49.9.49.699'][i % 2], 98 if vong else 88, 38); trongq(B, q, '4.494.494.494.94' if vong else '....4.......4.4.', 38, 60); B.not_('tim', q, .8, goc(h, 36) % 12 + 36, 96)
            if i % 4 == 0: B.mau(TRB, q, .36); B.not_('trong', q, 2, 57, 78)
            for x in (0, 1.5, 3):
                if vong in (0, 2) or i % 2: [B.not_('trom', q + x, .45, k, 104) for k in am(h, 45) + [goc(h, 33)]]
            if vong in (1, 3): B.giai('ken', q, ML[i], 104, -12); nen(B, 'run', q, h, 64, 4, 70); (B.giai('tru', q, ML[i], 100), nen(B, 'hop', q, h, 57, 4, 96)) if vong == 3 else 0
            if vong == 2: [B.not_('hop', q + x, .5, k, 104) for x in (0, 1.5, 3) for k in am(h, 57)]; B.not_('chuong', q, 3, goc(h, 60), 70) if i % 2 == 0 else 0
        t += 32
    for i in range(16): B.not_('trong', t - 4 + i / 4, .3, 38, 44 + i * 4); B.not_('taiko', t - 4 + i / 4, .3, 38, 60 + i * 4)
    return B, t
def trum():  # trùm, 156 nhịp, rê thứ tối, hợp xướng hô
    B = Ban(156, dict(day=(1., -.2, .4), cello=(.95, .2, .4), bass=(.9, 0, .3), trom=(1.25, .2, .7), tuba=(.85, -.1, .5), ken=(1.05, -.2, .9), tru=(.85, .15, .8), hop=(1.15, 0, 1.), taiko=(1.4, 0, .5), trong=(.6, .1, .6), run=(.7, .1, .8), tim=(.9, 0, .6), chuong=(.5, .25, 1.1)))
    A = 'Dm Dm Eb Dm Dm Bb Eb A'.split(); C = CHUH; t = 0
    for vong, HH in enumerate([A, A, C, C, A]):
        for i, h in enumerate(HH):
            q = t + i * 4; day(B, 'day', q, h, ['1181151181151813', '1151181151185131'][i % 2], 50, 96); day(B, 'cello', q, h, '1.111.111.111.11', 38, 100, False); B.not_('bass', q, 3.6, goc(h, 26), 104)
            taiko(B, q, ['9.699.699.69969.', '96969.9996969999'][i % 4 == 3], 100, 36); trongq(B, q, '9..49..49..49.99', 36, 70); B.not_('tim', q, .6, 38, 104); B.not_('tim', q + 2.5, .6, 38, 90); B.not_('tim', q + 3, .6, 45 if h == 'A' else 38, 98)
            if i % 2 == 0: B.mau(TRM if i % 4 == 0 else TRB, q, .34); B.not_('chuong', q, 4, 50, 84) if vong != 2 else 0
            if i % 4 == 0: B.not_('trong', q, 3, 57, 86)
            if vong in (0, 1, 4):
                for x in (0, .75, 1.5, 3): [B.not_('trom', q + x, .38, k, 108) for k in am(h, 43)]
                B.not_('tuba', q, 3, goc(h, 26), 100)
                if vong: [B.not_('hop', q + x, .42, k, 112) for x in (0, .75, 1.5, 2.5, 3) for k in am(h, 55)]
                if vong == 4: nen(B, 'run', q, h, 65, 4, 88, 80, 118); B.not_('tru', q, 1.2, am(h, 65)[2], 100); B.not_('tru', q + 1.5, 2, am(h, 65)[1], 96)
            else: B.giai('ken', q, CHU[i], 108); B.giai('trom', q, CHU[i], 100, -12); nen(B, 'hop', q, h, 57, 4, 104); B.not_('tuba', q, 3.8, goc(h, 26), 96); (B.giai('tru', q, CHU[i], 106, 12), nen(B, 'run', q, h, 69, 4, 84)) if vong == 3 else 0
        t += 32
    return B, t
def ban():  # bản đồ, 78 nhịp, thong thả mà trang nghiêm
    B = Ban(78, dict(harp=(.75, .25, .8), day2=(.8, -.1, .9), ken=(1.05, -.2, 1), sao=(.6, .2, 1), cello=(.75, .2, .7), bass=(.55, 0, .4), hop=(.45, 0, 1.2), taiko=(.4, 0, .9), tim=(.35, 0, .9), oboe=(.6, .1, .9), tru=(.4, .1, 1.1)))
    t = 0; H2 = 'Bb F Gm Dm Bb C F A'.split(); G2 = ['F4:2 D5:2', 'C5:3 A4:1', 'Bb4:1.5 A4:.5 G4:2', 'A4:3 F4:1', 'D5:2 F5:1 D5:1', 'E5:2 C5:1 G4:1', 'A4:2 C5:1 F5:1', 'E5:2 C#5:2']
    for vong, HH in enumerate([CHUH, H2, CHUH]):
        for i, h in enumerate(HH):
            q = t + i * 4; A0 = am(h, 50); S = [A0[0], A0[1], A0[2], A0[0] + 12, A0[1] + 12, A0[0] + 12, A0[2], A0[1]]
            for j, k in enumerate(S): B.not_('harp', q + j / 2, 1.4, k, 74 if j % 4 == 0 else 60, .012)
            nen(B, 'day2', q, h, 53, 4, 66, 70, 100) ; B.not_('bass', q, 3.9, goc(h, 28), 74); B.not_('cello', q, 3.9, goc(h, 40), 72)
            if vong == 0: B.giai('ken', q, CHU[i], 78)
            elif vong == 1: B.giai('sao' if i < 4 else 'oboe', q, G2[i], 80, 0 if i >= 4 else 12)
            else: B.giai('ken', q, CHU[i], 94); B.giai('ken', q, CHU[i], 80, -12); nen(B, 'hop', q, h, 57, 4, 78); B.giai('tru', q, CHU[i], 74) if i >= 4 else 0; B.not_('taiko', q, 1, 38, 80); B.not_('taiko', q + 2.5, 1, 40, 60); B.not_('tim', q, 1, goc(h, 36) % 12 + 36, 66)
        t += 32
    return B, t
def dau():  # đấu trường, 100 nhịp, sử thi: dây dồn nốt móc kép, kèn đồng và hợp xướng hát chủ đề, trống lớn, cao trào nâng một cung
    B = Ban(100, dict(day=(1.05, -.2, .5), cello=(1., .2, .45), bass=(.85, 0, .3), run=(.75, .15, .9), day2=(.75, -.15, .9), ken=(1.3, -.2, .9), trom=(1.2, .22, .8), tru=(.95, .12, .9), tuba=(.8, -.1, .5), hop=(1.25, 0, 1.15), u=(.8, 0, 1.2), taiko=(1.55, 0, .65), tim=(1., -.05, .7), trong=(.65, .1, .7), vi=(.7, .2, .9), chuong=(.4, .3, 1.1), dong=(.9, 0, .9)))
    H1 = 'Cm Cm Ab Ab Eb Bb Fm G'.split(); H2 = 'Cm Ab Eb Bb Cm Ab Fm G'.split(); H3 = 'Dm Bb F C Dm Bb Gm A'.split()
    # chủ đề: nhảy lên quãng năm rồi dàn ra, câu sau trả lời cao hơn
    M2 = ['C4:3 G4:1', 'Ab4:2 G4:1 F4:1', 'G4:3 Bb4:1', 'F4:4', 'C4:2 G4:2', 'C5:3 Bb4:1', 'Ab4:2 G4:1 F4:1', 'G4:2 B4:2']
    M3 = ['D5:3 C5:.5 D5:.5', 'F5:2 E5:1 D5:1', 'C5:3 A4:1', 'G4:2 C5:2', 'D5:2 A5:2', 'G5:1.5 F5:.5 D5:2', 'Bb4:1 D5:1 G5:2', 'E5:2 C#5:2']
    O = ['1..11.5.1..18.5.', '1..11.5.8.7.5.3.']; O2 = ['1151181151181185', '1151181153151818']; t = 0
    for vong, HH in enumerate([H1, H2, H2, 'Ab Ab Bb Bb Cm Cm G G'.split(), H3, H3]):
        for i, h in enumerate(HH):
            q = t + i * 4; cao = vong >= 4; lon = vong in (2, 4, 5)
            if vong == 3:  # lắng xuống rồi dồn lên
                nen(B, 'u', q, h, 55, 4, 76 + i * 4, 60 + i * 6, 70 + i * 7); nen(B, 'day2', q, h, 48, 4, 66 + i * 4, 60 + i * 6, 72 + i * 7); B.not_('bass', q, 3.9, goc(h, 28), 84 + i * 2); day(B, 'cello', q, h, '1.1.1.1.1.1.1.1.' if i < 4 else '1111111111111111', 40, 74 + i * 5, False)
                taiko(B, q, ['9...............', '9...........4.4.', '9.......4.......', '9.......4...4.4.', '9...4...9...4...', '9...4...9.4.9.4.', '9.4.9.4.9.4.9.4.', '9699969996999999'][i], 80 + i * 4, 36); B.not_('tim', q, 2, goc(h, 36) % 12 + 36, 84 + i * 3)
                if i >= 4: day(B, 'day', q, h, O2[0], 50, 70 + (i - 4) * 9)
                if i == 0: B.mau(TRM, q, .42); B.not_('trong', q, 4, 57, 80)
                continue
            day(B, 'day', q, h, (O if vong == 0 else O2)[i % 2], 50, 76 + i * 2 if vong == 0 else 96); day(B, 'cello', q, h, '1.1.1.1.1.1.1.1.' if vong == 0 else '1.111.111.111.11', 38, 92 if vong else 78, False); B.not_('bass', q, 3.8, goc(h, 27), 92 if vong else 78)
            taiko(B, q, (['9...............', '9.........4.4...'][i % 2] if i < 4 else ['9.....9.....4.4.', '9.....9...9.9.99'][i == 7]) if vong == 0 else ['9..6..9.6.9.4.4.', '9..6..9.6.9.9699'][i % 4 == 3] if not lon else ['9.699.9.9.699.66', '9.699.9.99699999'][i % 4 == 3], 104 if lon else 94, 36)
            B.not_('tim', q, 1.4, goc(h, 36) % 12 + 36, 104 if vong else 86); B.not_('tim', q + 2.5, .9, goc(h, 36) % 12 + 36, 88) if vong else 0
            if i % 4 == 0: B.mau(TRM if lon else TRB, q, .42 if lon else .34); B.not_('trong', q, 4, 57, 92 if lon else 72)
            if lon and i % 2 == 0 and i % 4: B.not_('trong', q, 3, 49, 76); B.mau(TRB, q, .28)
            if vong == 0:
                nen(B, 'u', q, h, 55, 4, 64 + i * 4, 70, 90)
                if i >= 4: nen(B, 'trom', q, h, 43, 4, 62 + i * 5, 60 + (i - 4) * 12, 75 + (i - 4) * 14)
            elif vong == 1: B.giai('ken', q, M2[i], 102); B.giai('ken', q, M2[i], 92, -12); nen(B, 'trom', q, h, 43, 4, 80); B.not_('tuba', q, 3.8, goc(h, 28), 88); nen(B, 'day2', q, h, 58, 4, 74); nen(B, 'u', q, h, 55, 4, 70)
            else:
                M = M3 if cao else M2; k = 0 if cao else 12
                B.giai('hop', q, M[i], 112, k); B.giai('hop', q, M[i], 104, k - 12); nen(B, 'hop', q, h, 55, 4, 88); B.giai('ken', q, M[i], 108, k - 12); B.giai('tru', q, M[i], 100 if vong != 5 else 108, k); B.giai('run', q, M[i], 92, k); B.giai('vi', q, M[i], 88, k + 12) if vong == 5 or vong == 2 else 0
                [B.not_('trom', q + x, d, x2, 104) for x, d in ((0, 1.4), (1.5, .9), (2.5, 1.4)) for x2 in am(h, 43)]; B.not_('tuba', q, 3.8, goc(h, 26), 100); trongq(B, q, '9.4494.496949696' if i % 4 == 3 else '9..4..4.9..4..4.', 38, 64)
                if vong == 5: [B.not_('dong', q + x, .45, k2, 96) for x in (0, 1.5, 2.5) for k2 in am(h, 57)]; B.not_('chuong', q, 4, goc(h, 60), 78) if i % 2 == 0 else 0
        t += 32
    for i in range(16): B.not_('trong', t - 4 + i / 4, .3, 38, 44 + i * 4)
    return B, t
def thang():
    B = Ban(112, dict(tru=(1.1, .15, .8), ken=(1.1, -.2, .9), trom=(1, .2, .7), day2=(.8, -.1, .8), hop=(.8, 0, 1), tim=(1, 0, .7), trong=(.6, 0, .8), tuba=(.7, 0, .5), chuong=(.4, .3, 1)))
    for t, d, h, k in [(0, .5, 'D', 'A4'), (.5, .25, 'D', 'A4'), (.75, .25, 'D', 'A4'), (1, 1, 'Bb', 'D5'), (2, 1, 'C', 'E5'), (3, 4.5, 'D', 'F#5')]:
        for nc, lo in (('trom', 45), ('ken', 55), ('day2', 62)): [B.not_(nc, t, d * .95, x, 104) for x in am(h, lo)]
        B.not_('tru', t, d * .95, m(k), 112); B.not_('tuba', t, d * .95, goc(h, 28), 100); B.not_('tim', t, d, goc(h, 36) % 12 + 36, 108)
    [B.not_('hop', 3, 4.4, x, 108) for x in am('D', 57)]; B.not_('trong', 3, 4, 57, 100); B.not_('chuong', 3, 4, 62, 90); B.mau(TRB, 3, .4); return B, 7.5
def thua():
    B = Ban(66, dict(ken=(.9, -.2, 1), cello=(1, .2, .8), day2=(1, -.1, 1), bass=(.8, 0, .5), tim=(.8, 0, .8), hop=(.7, 0, 1.2)))
    for i, (h, k) in enumerate([('Dm', 'F4:1.5 E4:.5'), ('Gm', 'D4:1.5 Bb3:.5'), ('Dm', 'A3:3')]):
        q = i * 2; d = 2 if i < 2 else 3; nen(B, 'day2', q, h, 50, d, 84, 110, 50 if i == 2 else 90); [B.not_('hop', q, d, x, 76) for x in am(h, 55)]; B.not_('bass', q, d, goc(h, 26), 90); B.giai('ken', q, k, 88); B.giai('cello', q, k, 90, -12); B.not_('tim', q, 1, 38, 90)
    B.mau(TRM, 0, .35); return B, 7
BAN = dict(ban=(ban, 1), tran=(tran, 1), gap=(gap, 1), trum=(trum, 1), dau=(dau, 1), thang=(thang, 0), thua=(thua, 0))
for ten in sys.argv[4:] or BAN:
    f, lap = BAN[ten]; B, tong = f(); y = thu(B, tong, lap); ghi('nhac-' + ten, y); print(ten, 'vòng', round(tong * B.b, 4), 'giây, tệp', os.path.getsize(f'{RA}/nhac-{ten}.mp3') // 1024, 'KB, đỉnh', round(float(np.abs(y).max()), 2))
