# Đoạn thử chuyển động rồng

- `dragon.py` (dùng `sdf.py`): nặn rồng bằng hàm khoảng cách (SDF), tô màu, dựng khung xương, xuất `web/rong.bin` và `web/rong.json`.
- `web/rong.js`: toàn bộ chuyển động tính bằng code (đi bốn chân có bám đất, phun lửa, bay, trúng tên, gục).
- `web/`: trang xem thử, cần chạy qua máy chủ web (ví dụ `python3 -m http.server`).

`web/rong.bin` (khoảng 9 MB) không nằm trong git. Tạo lại bằng `pip install numpy scipy scikit-image` rồi `python dragon.py`.

Ảnh mặt đường lấy từ `../prototype-orc/ground.py`. Three.js 0.160.0: giấy phép MIT.
