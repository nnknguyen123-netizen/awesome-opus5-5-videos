"""Cần gói oidn, pillow. Khử hạt ảnh nướng rồi ghi webp cho trang: python daitruong_anh.py <thư mục ra của daitruong.py> <web>
Độ sáng chia cho SANG trước khi ghi, trang nhân lại. SANG phải khớp với dauthanh.js"""
import sys, numpy as np, oidn
from PIL import Image
D, W = sys.argv[1:3]; SANG = 2.6
srgb = lambda x: np.where(x <= .0031308, x * 12.92, 1.055 * np.maximum(x, 1e-6) ** (1 / 2.4) - .055)
for ten in ('dai',):
    a = np.load(f'{D}/{ten}.npy').astype('f4')[..., :3]; a = np.minimum(a, 12).copy(order='C'); v = np.zeros_like(a)
    # khử hạt bằng Open Image Denoise, chạy trên giá trị sáng thật
    d = oidn.NewDevice(); oidn.CommitDevice(d); f = oidn.NewFilter(d, 'RT'); oidn.SetSharedFilterImage(f, 'color', a, oidn.FORMAT_FLOAT3, a.shape[1], a.shape[0]); oidn.SetSharedFilterImage(f, 'output', v, oidn.FORMAT_FLOAT3, a.shape[1], a.shape[0]); oidn.capi.oidnSetFilter1b(f, b'hdr', True) if hasattr(oidn.capi, 'oidnSetFilter1b') else None; oidn.CommitFilter(f); oidn.ExecuteFilter(f); print('khử hạt', oidn.GetDeviceError(d))
    v = srgb(np.clip(v / SANG, 0, 1)); 
    Image.fromarray((np.clip(v, 0, 1) * 255 + .5).astype('u1')).save(f'{W}/dau-{ten}.webp', quality=80, method=6)
    print(ten, v.shape, 'sáng nhất', a.max(), 'trung bình', a.mean())
c = Image.open(f'{D}/san-mau.png').convert('RGB'); c.save(f'{W}/dau-san.webp', quality=82, method=6)
n = np.asarray(Image.open(f'{D}/san-phap.png').convert('RGB')); k = np.asarray(Image.open(f'{D}/san-kim.png').convert('L').resize((1024, 1024), Image.LANCZOS))
Image.fromarray(n).resize((1024, 1024), Image.LANCZOS).save(f'{W}/dau-san-phap.webp', quality=88, method=6)
g = np.zeros((1024, 1024, 3), 'u1'); g[..., 2] = k; g[..., 1] = 225 - (k * .55).astype('u1'); Image.fromarray(g).resize((512, 512), Image.LANCZOS).save(f'{W}/dau-san-kim.webp', quality=80, method=6)
Image.open(f'{D}/troi.png').convert('RGB').save(f'{W}/dau-troi.webp', quality=80, method=6)
