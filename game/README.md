# 5 Anh Em Giữ Lửa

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
| Đánh, chặt cây, đào đá | Chuột trái, hoặc giữ Space để tự ngắm | Giữ nút Đánh |
| Dùng chiêu | Q E R | 3 nút tròn quanh nút Đánh |
| Cây kỹ năng | K | Nút Kỹ năng |
| Uống bình máu | H | Nút bình đỏ |
| Xây | 1 2 3 rồi bấm chuột, giữ chuột kéo để xây cả dãy, Esc để thôi | Chọn công trình rồi giữ nút Đặt |
| Xoay tường ngang, dọc | X hoặc bấm 1 lần nữa | Bấm nút Tường lần nữa |
| Nâng cấp trụ, tường | 4 rồi bấm vào công trình | Nút Nâng cấp rồi bấm Đặt |
| Thêm củi, dùng đồ vật | F | Nút Thêm củi (tự đổi tên khi đứng gần đồ vật) |
| Cửa hàng | B | Nút Cửa hàng |
| Nhìn cao, thấp | Lăn chuột, phím + và - | Nút + và − |

## Các đợt quái

- Chủ phòng chọn độ khó Thường, Khó hoặc Ác Mộng ở sảnh
- Mỗi vòng 5 đợt: đợt thường, Bầy Khuyển, Thủy Triều (đông gần gấp đôi, tràn ra từ mọi hướng), Tinh Nhuệ, rồi tới trùm
- Đợt sau tới ngay khi hết giờ, dù quái cũ vẫn còn. Hạ trùm xong được nghỉ 42 giây
- Có 6 loại trùm, về sau kéo tới 2 đến 3 con cùng lúc. Đánh quá 100 giây chưa xong thì trùm nổi điên

## Vai, vũ khí và cây kỹ năng

Hiệp Sĩ (đỡ đòn), Cung Thủ (đánh xa), Thợ Rèn (xây dựng), Tư Tế (hồi máu), Sát Thủ (trinh sát). Mỗi vai có 3 vũ khí, mỗi vũ khí có 3 chiêu riêng cùng điểm mạnh và điểm yếu, tổng cộng 45 chiêu. Vũ khí đầu chọn miễn phí ở sảnh, hai món còn lại mua bằng vàng rồi đổi qua lại thoải mái.

Mỗi vai có một cây kỹ năng 3 nhánh, 12 ô, dùng chung cho cả 3 vũ khí. Mỗi cấp được 1 điểm.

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

Mở cây kỹ năng rồi bấm vào một chiêu để xem sát thương, tầm, thời gian hồi và mức tăng ở cấp sau. Chiêu E và R lên cấp 3 có thêm một đặc điểm riêng, ví dụ Tên Băng bắn 3 mũi, Lốc Kiếm hút quái lại gần. Các con số nằm ở hàm `calc` trong `public/skills.js`, luật chơi và bảng mô tả cùng đọc từ đó.

Nếu máy bị giật: mở Menu, bấm nút Hình ảnh để chuyển sang chế độ nhẹ.

## Cấu trúc

- `public/sim.js`: luật chơi và mọi chỉ số (máu, giá, số quái, thời gian mỗi đợt). Muốn chỉnh độ khó thì sửa `HARD`, `grow`, `crowd`, `tough` ở đây.
- `public/room.js`: phòng chờ và vào lại khi rớt mạng
- `public/client.js`: điều khiển, hiển thị, bù độ trễ mạng
- `public/skills.js`: vai, vũ khí, chiêu, cây kỹ năng và món đồ
- `public/sound.js`: âm thanh và nhạc, tổng hợp ngay trong trình duyệt
- `public/art.js`: vẽ nhân vật, ánh sáng, hiệu ứng, biểu tượng
- `public/gl.js`: bộ vẽ WebGL, tự giảm độ nét trên máy yếu
- `public/img`: ảnh đã render sẵn từ mô hình 3D
- `tools/`: mô hình 3D và công cụ render. Chỉ cần khi muốn sửa hình: `cd tools`, `npm install`, `node render.mjs` (cần Playwright)
- `server.js`: máy chủ
- `npm test`: chạy kiểm thử
