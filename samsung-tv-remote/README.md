# TV Remote cho Samsung và Google TV

Ứng dụng Android điều khiển TV Samsung (Tizen, từ 2016) và Google TV, Android TV qua Wi-Fi. Không quảng cáo, không tài khoản, ứng dụng chỉ giao tiếp trong mạng nội bộ.

## Dùng

1. Cho điện thoại và TV vào chung mạng Wi-Fi, bật TV.
2. Mở ứng dụng, chọn TV trong danh sách.
3. Ghép nối, chỉ cần làm một lần. TV Samsung: chọn **Cho phép** (Allow) trên màn hình TV. Google TV: nhập mã 6 ký tự đang hiện trên TV.

Vùng giữa có hai kiểu điều khiển, chuyển bằng nút ngoài cùng bên phải ở hàng công cụ (ứng dụng nhớ lựa chọn):

- **Cảm ứng** (mặc định): vuốt để di chuyển, chạm để chọn OK. Vuốt dài để đi nhiều ô, vuốt rồi giữ yên để đi tiếp.
- **Mũi tên**: các phím lên, xuống, trái, phải và OK.

Nút bảng màu ở góc trên mở phần **Giao diện**: bộ có sẵn, kiểu nút (nổi, bong bóng, kính, phẳng), màu từng nhóm nút, nền hoặc ảnh của bạn, tô nút theo màu ảnh, độ trong suốt của vùng cảm ứng khi có ảnh nền, cỡ nút, ẩn hiện và đổi chỗ các hàng. Ảnh nền chỉ lưu trên điện thoại.

Hàng ứng dụng ở cuối tùy chỉnh được. Bấm bút chì để chọn ứng dụng, nhấn giữ một ứng dụng để đổi vị trí hoặc bỏ. Với ứng dụng không có sẵn (ví dụ FPT Play, VieON), chọn **Thêm ứng dụng khác** rồi lấy danh sách từ TV hoặc nhập mã. Một số đời TV không gửi danh sách. Google TV có hàng ứng dụng riêng, thêm bằng tên gói hoặc link Play Store.

Nút micro để tìm bằng giọng nói. Với Google TV, lời nói được gửi thẳng cho TV qua micro điện thoại và tự dừng khi nói xong. Với TV Samsung, mở ô tìm kiếm trên TV trước, dịch vụ giọng nói của điện thoại đổi lời nói thành chữ để bạn xem lại rồi gửi.

Chạm vào tên TV để chuyển giữa các TV đã lưu hoặc thêm TV mới. Nhấn giữ tên TV để đặt tên riêng, ví dụ "Phòng khách". Mỗi TV giữ ghép nối riêng nên chuyển qua lại không phải cho phép lại. Giữ phím mũi tên, âm lượng, kênh để lặp lại. Nút âm lượng của điện thoại cũng chỉnh âm lượng TV.

Nếu TV báo từ chối: Cài đặt > Cài đặt chung > Trình quản lý thiết bị ngoài > Trình quản lý kết nối thiết bị, rồi cho phép "TV Remote".

Để bật TV từ xa, bật tùy chọn "Bật nguồn bằng thiết bị di động" (Power On with Mobile) trong phần cài đặt mạng của TV. Một số đời TV không hỗ trợ khi đang dùng dây mạng.

## Build

Cần JDK 17 trở lên và Android SDK 35.

```
./gradlew assembleDebug        # app/build/outputs/apk/debug/app-debug.apk
./gradlew testDebugUnitTest    # chạy với TV giả lập, ảnh màn hình ở app/build/screens
```
