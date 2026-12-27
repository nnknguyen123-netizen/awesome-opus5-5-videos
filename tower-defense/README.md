# Giữ Thành Cổ Loa

Game thủ thành chạy ngay trên trình duyệt, viết bằng HTML, CSS và Canvas thuần. Không cần cài đặt hay build: mở `index.html` là chơi.

- `sim.js`: luật chơi, chỉ số tháp, quái và các đợt. Không đụng DOM nên chạy được trong Node.
- `render.js`: vẽ bàn chơi, tháp, quái và hiệu ứng.
- `main.js`: điều khiển, bảng thông tin, âm thanh, lưu trận.
- `test/`: kiểm tra luật chơi và độ cân bằng bằng bot, chạy với `node --test test/*.test.js`.

Muốn chỉnh độ khó thì sửa các bảng `TOWERS`, `FOES`, `MODES` và hàm `waveOf` ở đầu `sim.js`, rồi chạy lại test.
