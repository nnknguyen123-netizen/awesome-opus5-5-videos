# Trận chơi thử

Chọn 4 trong 12 tướng, giữ cổng thành trước sáu đợt orc và Rồng Đỏ.

- `web/`: trò chơi, chạy bằng máy chủ tĩnh bất kỳ (ví dụ `python3 -m http.server`)
  - `luat.js`: luật chơi thuần, không đụng tới hình
  - `canh.js`: chiến trường, `nhanvat.js`: 12 tướng, `kieu.js`: số đo riêng từng tướng, `orc.js`, `rong.js`: quái, `hieuung.js`: hiệu ứng, `amthanh.js`: âm thanh tự tổng hợp, `game.js`: ghép lại
- `node --test luat.test.mjs`: kiểm tra luật và độ khó bằng người máy (`nguoimay.mjs`)
- `node can.mjs`: chạy đủ 495 đội hình, in tỉ lệ thắng theo tướng để cân sức mạnh
- `RA=<thư mục ảnh> node choi.js 1280 800 vesna,tobin,finn,mira`: bấm thật vào trang rồi chơi trọn trận
- `dung/giam.py`: giảm số tam giác của orc và rồng, `dung/nen.py`: vẽ ảnh cỏ và tường đá

Tướng lấy từ `../prototype-heroes` với ảnh bề mặt cỡ nhỏ hơn. Giấy phép xem trong README ở đó.
