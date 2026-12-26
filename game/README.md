# Hold Your Fire

Game hành động dark fantasy co-op cho 1 đến 5 người, chơi trên trình duyệt máy tính và điện thoại, không cần cài đặt. Giữ đống lửa cháy qua 40 đợt quái, cứ 5 đợt có trùm. Hạ Ma Vương ở đợt 40 là thắng. Một ván trọn vẹn khoảng 25 phút.

## Chạy thử trên máy mình

Cần [Node.js](https://nodejs.org) 18 trở lên.

```
cd game
npm install
npm start
```

Mở http://localhost:3000.

## Chơi chung qua internet

### Cách 1: đưa lên Render (link cố định)

1. Vào https://render.com, đăng nhập bằng GitHub, chọn **New > Web Service** rồi chọn repo này.
2. Điền:
   - Branch: nhánh có thư mục `game`
   - Root Directory: `game`
   - Region: `Singapore`
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Instance Type: Free
3. Đợi chạy xong, gửi link cho cả nhóm.

Gói miễn phí sẽ ngủ khi không ai dùng, nên lần mở đầu tiên có thể phải chờ khoảng 1 phút. Nên giữ 1 instance vì phòng chơi nằm trong bộ nhớ, khởi động lại máy chủ là mất ván đang chơi.

### Cách 2: mở tạm từ máy của một người

Cài [cloudflared](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/), chạy `npm start`, rồi mở cửa sổ lệnh thứ hai:

```
cloudflared tunnel --url http://localhost:3000
```

Gửi link `trycloudflare.com` hiện ra cho cả nhóm. Máy đó phải mở suốt lúc chơi, ai có link đều vào được trang game.

## Điều khiển

| | Máy tính | Điện thoại |
|---|---|---|
| Đi | WASD hoặc phím mũi tên | Kéo nửa trái màn hình |
| Đánh, chặt cây, đào đá | Chuột trái, hoặc giữ Space để tự ngắm | Giữ nút Đánh để tự ngắm, kéo nút ra để đánh theo hướng kéo |
| Dùng chiêu | Giữ Q E R để hiện hướng theo chuột, thả ra là tung, chuột phải để hủy | Bấm nhanh để tự ngắm. Giữ rồi kéo để chọn hướng, thả ra là tung, kéo về giữa nút để hủy |
| Cây kỹ năng | K | Nút Kỹ năng |
| Uống bình máu | H | Nút bình đỏ |
| Xây | Kéo nút từ thanh dưới thả ra đất, hoặc 1 2 3 rồi bấm chuột, giữ chuột kéo để xây cả dãy, Esc để thôi | Kéo nút từ thanh dưới thả ra đất, hoặc chọn rồi chạm vào chỗ muốn đặt |
| Xoay tường ngang, dọc | X hoặc bấm 1 lần nữa | Bấm nút Tường lần nữa |
| Nâng cấp trụ, tường | Kéo nút Nâng cấp thả lên công trình, hoặc 4 rồi bấm vào | Kéo nút Nâng cấp thả lên công trình |
| Thêm củi, dùng đồ vật | F | Nút riêng hiện ra khi đứng gần lửa hoặc đồ vật |
| Cửa hàng | B | Nút Cửa hàng |
| Nhìn cao, thấp | Lăn chuột, phím + và - | Nút + và − |

## Các đợt quái

- Chủ phòng chọn độ khó Thường (mặc định), Khó hoặc Ác Mộng ở sảnh
- Vào phòng khi trận đang chạy thì vẫn chọn nhân vật và vũ khí trước, rồi vào trận với cấp bằng người thấp nhất trong nhóm
- Mỗi vòng 5 đợt: đợt thường, Bầy Khuyển, Thủy Triều (đông gần gấp đôi, tràn ra từ mọi hướng), Tinh Nhuệ, rồi tới trùm
- Đợt sau tới ngay khi hết giờ, dù quái cũ vẫn còn. Hạ trùm xong được nghỉ 42 giây
- Có 6 loại trùm, về sau kéo tới 2 đến 3 con cùng lúc. Đánh quá 100 giây chưa xong thì trùm nổi điên

### Đòn của trùm

Đòn nào cũng báo vùng màu đỏ dưới đất trước khi đánh: vòng tròn, vệt lao thẳng, hình quạt, chùm tia chữ thập, vành khuyên (chạy vào sát trùm mới an toàn).

Trùm xuống mỗi mốc 80%, 55%, 30%, 12% máu thì tung một tuyệt kỹ, cả nhóm phải phối hợp:

| Tuyệt kỹ | Cách qua | Nếu hỏng |
|---|---|---|
| Thiên Phạt | Cả nhóm đứng chung vòng để chia sát thương | Người trúng chịu gần hết |
| Lời Nguyền Lây | Tách ra, vòng không chạm nhau | Đứng gần nhau thì cùng trúng |
| Phong Ấn | Mỗi người giữ một vòng cùng lúc trong 2 giây | Cả nhóm và đống lửa mất máu |
| Khiên Hồn | Chia nhau đập hết Cột Hồn, trùm gần như bất tử khi còn cột | Trùm hồi 8% máu |
| Lồng Xương | Đập lồng cứu đồng đội bị nhốt | Người trong lồng mất nhiều máu |

Qua được Thiên Phạt thì trùm choáng 3 giây, Phong Ấn và Khiên Hồn thì 5 giây. Đang choáng trùm chịu thêm 30% sát thương. Chơi một mình chỉ gặp Phong Ấn một vòng và Khiên Hồn hai cột.

## Vai, vũ khí và cây kỹ năng

Hiệp Sĩ (đỡ đòn), Cung Thủ (đánh xa), Thợ Rèn (xây dựng), Tư Tế (hồi máu), Sát Thủ (trinh sát), Pháp Sư (phép thuật). Mỗi vai có 3 vũ khí, mỗi vũ khí có 3 chiêu riêng cùng điểm mạnh và điểm yếu, tổng cộng 54 chiêu, không chiêu nào trùng cơ chế. Vũ khí đầu chọn miễn phí ở sảnh, hai món còn lại mua bằng vàng rồi đổi qua lại thoải mái.

Mỗi vai có một cây kỹ năng 3 nhánh, 12 ô, dùng chung cho cả 3 vũ khí. Mỗi cấp được 1 điểm.

## Cánh

Phần thưởng hạ trùm, cả nhóm cùng nhận. Hạ lại cùng loại trùm thì cánh lên bậc, tối đa 3. Mỗi lúc đeo một bộ, đổi trong Cửa hàng, mục Cánh. Bộ đã có được nhớ trên trình duyệt đó, ván sau chọn một bộ để đeo từ đầu ở bậc 1.

| Cánh | Cách có | Chỉ số bậc 1 |
|---|---|---|
| Tro Tàn | Hạ Chúa Tro | +10% sát thương, +4% chí mạng |
| Xương Máu | Hạ Đồ Tể Vương | +14% máu, +2% hút máu |
| Sói Đêm | Hạ Khuyển Chúa | +6% tốc chạy, +8% tốc đánh |
| Pha Lê | Hạ Đại Tà Sư | +8% hồi chiêu, +6% sát thương |
| Thánh | Qua đợt trùm mà không ai gục | +6% giáp, hồi máu dần |
| Ma Vương | Thắng ván | +10% sát thương, +10% máu, +4% tốc chạy |

Có đủ hai bộ trong cùng một ván thì ghép được cánh mới ở Cửa hàng, hai bộ cũ vẫn còn. Trả thêm vàng để nâng bậc.

| Cánh ghép | Cần có | Vàng | Chỉ số bậc 1 |
|---|---|---|---|
| Tiên Linh | Xương Máu, Tro Tàn | 90 | +10% tốc đánh, +6% tốc chạy, +3% chí mạng |
| Hỏa Long | Tro Tàn, Sói Đêm | 130 | +12% sát thương, +12% máu |
| Linh Hồn | Xương Máu, Pha Lê | 150 | +12% hồi chiêu, +8% sát thương |
| Bão Tố | Sói Đêm, Pha Lê | 170 | +7% chí mạng, +10% tốc đánh, +4% tốc chạy |
| Phượng Hoàng | Tro Tàn, Thánh | 170 | +14% máu, +8% sát thương, hồi máu dần |
| Vĩnh Hằng | Hỏa Long, Linh Hồn | 260 | +13% sát thương, +12% máu, +6% giáp, +6% hồi chiêu |

Bậc càng cao cánh càng sáng: bậc 2 có quầng sáng và lớp bóng, bậc 3 thêm vòng ấn dưới chân.

## Cửa hàng

- Đồ của mình: 8 món tăng chỉ số và bình máu, mua bằng vàng riêng của từng người. Hạ quái thì cả nhóm cùng được vàng
- Vũ khí: mua và đổi vũ khí
- Cả nhóm: nâng sát thương, máu, trụ bằng ngọc chung

## Công trình

Trụ có 4 cấp: Trụ đá, Trụ thép, Trụ lửa, Trụ quỷ. Tường có 3 cấp: gỗ, đá, sắt. Mỗi cấp có hình dáng riêng. Tường tự nối ngang, dọc và góc theo ô bên cạnh.

## Đồ vật và sự kiện trên bản đồ

- Giếng Máu: hồi đầy máu và đỡ dậy người ở gần
- Miếu Cổ: ban sức mạnh, khiên hoặc vàng cho cả nhóm
- Cổng Dịch Chuyển: đi nhanh giữa nhà và 3 góc bản đồ
- Súng Cối: tốn 5 đá, tự bắn vào chỗ quái đông nhất
- Thùng thuốc nổ: đánh hoặc bắn vào để nổ
- Sự kiện: Rương Nguyền, Tế Đàn, Đầu Lĩnh, Bầy Săn. Mũi tên ở mép màn hình chỉ đường

## Chiêu thức

Mở cây kỹ năng rồi bấm vào một chiêu để xem sát thương, tầm, thời gian hồi và mức tăng ở cấp sau. Chiêu E và R lên cấp 3 có thêm một đặc điểm riêng, ví dụ Tên Băng bắn 3 mũi, Xoáy Máu hút quái lại gần. Các con số nằm ở hàm `calc` trong `public/skills.js`, luật chơi và bảng mô tả cùng đọc từ đó.

Nếu máy bị giật: mở Menu, bấm nút Hình ảnh để chuyển sang chế độ nhẹ.

## Cấu trúc

- `public/sim.js`: luật chơi và mọi chỉ số (máu, giá, số quái, thời gian mỗi đợt). Muốn chỉnh độ khó thì sửa `HARD`, `grow`, `crowd`, `tough` ở đây, sức vũ khí chung là `MIGHT` trong `skills.js`.
- `public/room.js`: phòng chờ và vào lại khi rớt mạng
- `public/client.js`: điều khiển, hiển thị, bù độ trễ mạng
- `public/skills.js`: vai, vũ khí, chiêu, cây kỹ năng và món đồ
- `public/sound.js`: phát tiếng động theo vị trí, nhạc và gió tổng hợp ngay trong trình duyệt
- `public/snd/`: kho tiếng dựng sẵn của vũ khí, 54 chiêu, giọng từng nhân vật và từng loại quái. Dựng lại bằng `python3 tools/sounds.py` (cần numpy và ffmpeg). Giọng trong `tools/voices/` tạo bằng ElevenLabs (elevenlabs.io), phần còn lại là tiếng tổng hợp
- `public/art.js`: vẽ nhân vật, ánh sáng, hiệu ứng, biểu tượng
- `public/gl.js`: bộ vẽ WebGL, tự giảm độ nét trên máy yếu
- `public/img`: ảnh đã render sẵn từ mô hình 3D
- `android/`: app Android. `build.sh` dựng APK, cách dùng ghi ở đầu tệp. App chỉ là vỏ: chơi một mình chạy từ tệp trong APK, chơi chung mở trang của máy chủ, nên sửa game rồi deploy lại là app có bản mới mà không cần cài lại
- `tools/`: mô hình 3D và công cụ render. Chỉ cần khi muốn sửa hình: `cd tools`, `npm install`, `node render.mjs` (cần Playwright)
- `server.js`: máy chủ
- `npm test`: chạy kiểm thử
