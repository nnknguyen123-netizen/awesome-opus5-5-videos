# 12 tướng và trang triệu hồi

- `khuon.py`, `sdf.py`, `pose.py`: khuôn nặn cơ thể và quần áo bằng hàm khoảng cách (SDF), gắn xương, xuất tệp.
- `tuong.py`: định nghĩa 12 tướng. `python tuong.py` nặn tất cả, `python tuong.py ignar` nặn một tướng.
- `web/trieuhoi.js`: luật triệu hồi (tỉ lệ, bảo hiểm, sao, mảnh). Kiểm tra bằng `node --test trieuhoi.test.js`.
- `web/tuong.js`: sân khấu 3D, động tác, áo choàng và tóc, 12 kỹ năng. `web/giaodien.js`: giao diện.
- `kiemtra-trang.js`: bấm thử trang bằng Playwright, ví dụ `node kiemtra-trang.js 1280 800 quay` hoặc `node kiemtra-trang.js 390 780 ignar,volkar`.

Các tệp `web/*.bin` (khoảng 45 MB) không nằm trong git. Tạo lại bằng `pip install numpy scipy scikit-image fast-simplification` rồi `python tuong.py`. Trang cần chạy qua máy chủ web.

Khung xương và hoạt ảnh: KayKit của Kay Lousberg, giấy phép CC0. Three.js 0.160.0: giấy phép MIT.
