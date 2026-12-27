# Trận chơi thử

Ignar giữ cổng thành trước năm đợt orc và Rồng Đỏ.

- `web/`: trò chơi, chạy bằng máy chủ tĩnh bất kỳ (ví dụ `python3 -m http.server`)
  - `luat.js`: luật chơi thuần, không đụng tới hình
  - `canh.js`: chiến trường, `ignar.js`, `orc.js`, `rong.js`: nhân vật, `hieuung.js`: hiệu ứng, `amthanh.js`: âm thanh tự tổng hợp, `game.js`: ghép lại
- `node --test luat.test.mjs`: kiểm tra luật và độ khó bằng người máy
- `node choi.js 1280 800`: bấm thật vào trang rồi chơi trọn trận
- `node chup.js 1280 800 ten "mã js"`: chụp cảnh bất kỳ
- `dung/giam.py`: giảm số tam giác của orc và rồng, `dung/nen.py`: vẽ ảnh cỏ và tường đá

Khối của Ignar tạo bằng Tencent Hunyuan3D-2mv, xem giới hạn giấy phép trong `../prototype-ignar/README.md`. Khung xương và động tác của KayKit (CC0). Three.js giấy phép MIT.
