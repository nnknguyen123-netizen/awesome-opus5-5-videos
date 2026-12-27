# Ignar 3D, bản xem thử

Tướng dựng từ ảnh trước và sau (`anh/ignar-chuan.png`), kiếm lấy từ `anh/tuong-mau.png`.

- `web/`: trang xem, chạy bằng máy chủ tĩnh bất kỳ
- `kiemtra-trang.js`: `node kiemtra-trang.js 390 780 b`
- `dung/`: các bước dựng, chạy bằng CPU. Đường dẫn trong các tệp là thư mục làm việc tạm (`w/` chứa dữ liệu, `space/` chứa mã Hunyuan3D-2mv), cần sửa lại khi dùng ở máy khác

Thứ tự: `tach` (tách nền), `net` và `netkiem` (làm nét), `cat` (cắt phần), `chay` (dựng khối cho toàn thân, đầu, thân trên, đổi tên tệp vào ra cho từng phần), `ghep`, `mau2` (phủ màu), `xuong` (xương, áo choàng, kiếm), `dua.sh`.

Khối 3D tạo bằng Tencent Hunyuan3D-2mv. Giấy phép không áp dụng ở EU, Anh và Hàn Quốc, và kết quả cũng không được dùng ở đó. Trên 1 triệu người dùng mỗi tháng cần xin phép riêng. Phải xem lại trước khi phát hành. Khung xương và động tác của KayKit.

## Hoàn thiện bằng Blender (`blender/`)

Chạy bằng gói `bpy` 5.3.1 trên Python 3.13, thư mục làm việc `/lam/bl`.

1. `choang.py`: mô phỏng áo choàng vải rủ trên lưng
2. `ghep.py`: vải mịn, viền cổ, khoá, tóc gáy, thu khối thừa sau đầu, ghi `ignar.json` và `ignar.bin`
3. `to.py`: tô ảnh vải, viền vảy, mép cháy
4. `nuong.py` rồi `tron.py`: nướng bóng khe bằng Cycles và trộn vào ảnh bề mặt
5. `tuthe.sh` rồi `phim.py`: lấy tư thế từ trang web, dựng ảnh đẹp (`anh/ignar-blender.jpg`)

Dữ liệu gốc trước khi sửa là bản `ignar` trong `../prototype-heroes/web`.
