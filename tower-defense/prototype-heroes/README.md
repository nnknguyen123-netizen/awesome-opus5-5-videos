# 12 tướng 3D và trang triệu hồi

- `web/`: trang xem tướng và quay tướng, chạy bằng máy chủ tĩnh bất kỳ. `trieuhoi.js` là luật quay, `tuong.js` là sân khấu và 12 kỹ năng, `giaodien.js` là giao diện. Mỗi tướng gồm `<tên>.json`, `<tên>.bin` và bốn ảnh bề mặt.
- `node --test trieuhoi.test.js`: kiểm tra luật quay.
- `node kiemtra-trang.js 1280 800 quay` hoặc `node kiemtra-trang.js 390 780 ignar,volkar`: bấm thật vào trang.
- `node mat.js <thư mục> <tướng>...`: chụp chân dung. `sk.sh` và `nhom.sh`: ghép ảnh năm góc để duyệt.
- `anhgoc/`: tranh trước và sau của từng tướng, cùng ảnh vũ khí.

## Cách tạo một tướng (`dung/`)

Các bước chạy trong thư mục làm việc `/hy` có sẵn trọng số mô hình, chỉ cần CPU và khoảng 16 GB RAM.

1. Vẽ tranh trước sau: `zma2.py` mã hoá lời mô tả, `zve.py` vẽ, `mahoa.py` rồi `zlon.py` vẽ lại cỡ lớn, `giai.py` giải mã.
2. Tách nền và cắt thân, đầu: `nenai.py`, `chuan.py`, `cat2.py`.
3. Dựng khối: `khoi.py 8 512 <tên>/than:1 <tên>/dau:1`.
4. Ghép đầu thân, phủ màu, chụp ảnh duyệt: `lam.sh <tên>`.
5. Vũ khí: `nenai.py 1`, `vukhi.py tach`, `khoi.py 8 384 v_<tên>/vk:1`, `vukhi.py mau`.
6. Gắn xương, vũ khí, áo choàng rồi chép vào hai trang: `gan.sh <tên>...`. Số đo riêng từng tướng nằm trong `ve.py`.

## Giấy phép

- Khối 3D tạo bằng Tencent Hunyuan3D 2.0: giấy phép cộng đồng không áp dụng cho EU, Anh và Hàn Quốc, trên 1 triệu người dùng mỗi tháng phải xin phép riêng. Xem `../prototype-ignar/README.md`.
- Tranh: Z-Image-Turbo (Apache-2.0). Dò tư thế: ViTPose (Apache-2.0). Tách nền: BiRefNet (MIT). Làm nét: Real-ESRGAN, cần kiểm tra lại giấy phép trọng số trước khi phát hành.
- Khung xương và hoạt ảnh: KayKit của Kay Lousberg (CC0). Three.js 0.160.0 (MIT).
