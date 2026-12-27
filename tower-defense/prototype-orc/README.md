# Đoạn thử chuyển động orc

- `sculpt.py`: nặn orc bằng hàm khoảng cách (SDF), tô màu, gắn trọng số xương, xuất `web/orc.bin` và `web/orc.json`.
- `ground.py`: tạo ảnh mặt đường đá.
- `web/`: trang xem thử, cần chạy qua máy chủ web (ví dụ `python3 -m http.server`).

`web/orc.bin` (khoảng 10 MB) không nằm trong git. Tạo lại bằng `pip install numpy scikit-image` rồi `python sculpt.py`, mất hơn một phút.

Khung xương và hoạt ảnh: KayKit của Kay Lousberg, giấy phép CC0. Three.js 0.160.0: giấy phép MIT.
