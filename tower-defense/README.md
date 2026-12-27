# Thành Trì Cuối Cùng

Game thủ thành 3D chủ đề trung cổ kỳ ảo, chạy ngay trên trình duyệt. Không cần cài đặt hay build: mở `index.html` là chơi.

- `sim.js`: luật chơi, bản đồ, chỉ số tháp, quái và các đợt. Không đụng DOM nên chạy được trong Node.
- `models.js`: mô hình low-poly của tháp, quái, lâu đài, cây cối, dựng hoàn toàn bằng code.
- `view.js`: cảnh 3D, ánh sáng, camera và hiệu ứng.
- `main.js`: điều khiển, bảng thông tin, âm thanh, lưu trận.
- `vendor/`: Three.js 0.160.0 (giấy phép MIT).
- `test/`: kiểm tra luật chơi và độ cân bằng bằng bot, chạy với `node --test test/*.test.js`.

Muốn chỉnh độ khó thì sửa các bảng `TOWERS`, `FOES`, `MODES` và hàm `waveOf` ở đầu `sim.js`, rồi chạy lại test.
