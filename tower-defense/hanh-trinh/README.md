# Hành Trình Giữ Thành

Bản chơi có bản đồ hành trình: 4 vùng, 12 ải, 9 loại quái, 12 tướng, sao và ngọc để triệu hồi.

| Vùng | Ải | Điểm riêng |
|---|---|---|
| Đồng Cỏ Vương Quốc | Cổng Làng, Cánh Đồng Cối Xay, Trại Orc Chúa | học cách đặt, tung chiêu, nhảy né |
| Rừng Cổ Thụ | Ngã Ba Sương, Đền Hoang, Gốc Cây Thần | quái đi hai ngả rồi nhập một |
| Đèo Băng | Cầu Băng, Tháp Canh Gió, Hang Băng Long | bão tuyết làm tướng đánh chậm |
| Hẻm Dung Nham | Sông Lửa, Lò Rèn Quỷ, Ngai Rồng Đỏ | đất dưới bệ phun lửa |

Bệ phát sáng: Đài cao (tầm xa hơn 25%), Trận pháp (chiêu hồi nhanh hơn 40%), Chiến đài (sát thương thêm 25%).

## Chạy

Mở `web/` bằng một máy chủ tệp tĩnh bất kỳ, ví dụ `python3 -m http.server -d web`.

## Tệp

- `web/ban.js` dữ liệu 12 ải: đường, sông, bệ, đợt quái. Thêm ải mới chỉ cần thêm vào đây
- `web/luat.js` luật chơi thuần, không đụng tới hình
- `web/canh.js` dựng sông, cầu, bệ, cây, cảnh vật, thời tiết theo từng vùng
- `web/caonguyen.js` dựng cao nguyên, vách đá, khe nứt, sương và bộ màu của từng vùng, từng ải
- `web/nhanvat.js`, `orc.js`, `rong.js` nhân vật và quái
- `web/game.js` màn hình, điều khiển, lưu tiến trình trong trình duyệt
- `web/trieuhoi.js` luật triệu hồi
- `dung/canhvat.py` dựng 31 cảnh vật bằng Blender, `dung/vanda.py` làm hoa văn lát liền mép, `dung/chonbe.mjs` chọn chỗ đặt bệ, `dung/sodo.mjs` vẽ sơ đồ ải

## Kiểm tra

- `node --test luat.test.mjs` luật và dữ liệu ải
- `node can.mjs` đo độ khó bằng máy tự chơi
- `node choi.js 1280 800 a` bấm thử thật bằng trình duyệt, phần `b` tới `e` chơi hết các ải còn lại

## Nguồn

three.js (MIT), xương và chuyển động KayKit (CC0), ảnh vẽ bằng Z-Image-Turbo (Apache-2.0), khối 3D tướng và quái từ Hunyuan3D 2.0. Giấy phép Hunyuan3D 2.0 không cho dùng ở EU, Anh, Hàn Quốc và cần xin riêng khi trên 1 triệu người dùng mỗi tháng, nên xem lại trước khi phát hành.
