# 5 Anh Em Giữ Lửa

Game hành động dark fantasy co-op cho 1 đến 5 người, chơi trên trình duyệt máy tính và điện thoại, không cần cài đặt. Ban ngày gom gỗ, đá, ngọc. Ban đêm giữ đống lửa trước quái. Trụ qua 7 đêm và hạ Chúa Tro là thắng. Mỗi ván khoảng 17 phút.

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
| Xây | 1 2 3 rồi bấm chuột, Esc để thôi | Chọn công trình rồi bấm Đặt |
| Thêm củi | F | Nút Thêm củi |
| Nâng cấp | U | Nút Nâng cấp |

## Vai và cây kỹ năng

Hiệp Sĩ (đỡ đòn), Cung Thủ (đánh xa), Thợ Rèn (xây dựng), Tư Tế (hồi máu), Sát Thủ (trinh sát). Mỗi vai có cây riêng gồm 3 nhánh, 12 ô, 3 chiêu. Hạ quái và sống qua đêm để lên cấp, mỗi cấp được 1 điểm. Một ván đủ khoảng 15 điểm trong khi cây cần 27, nên phải chọn hướng.

## Ban ngày

Tốp quái nhỏ liên tục đi săn người chơi. Ngoài ra có 4 loại sự kiện, mũi tên ở mép màn hình chỉ đường:

- Rương Nguyền: mở rương rồi hạ hết quái trồi lên để nhận ngọc
- Tế Đàn: đứng trong vòng 7 giây để cả nhóm đánh mạnh và chạy nhanh hơn
- Đầu Lĩnh: quái to, máu dày, rơi ngọc và vật liệu
- Bầy Săn: cả bầy Quỷ Khuyển lao tới

## Chiêu thức

Mở cây kỹ năng rồi bấm vào một chiêu để xem sát thương, tầm, thời gian hồi và mức tăng ở cấp sau. Chiêu E và R lên cấp 3 có thêm một đặc điểm riêng, ví dụ Tên Băng bắn 3 mũi, Lốc Kiếm hút quái lại gần. Các con số nằm ở hàm `calc` trong `public/skills.js`, luật chơi và bảng mô tả cùng đọc từ đó.

Nếu máy bị giật: mở Cách chơi, bấm nút Hình ảnh để chuyển sang chế độ nhẹ.

## Cấu trúc

- `public/sim.js`: luật chơi và mọi chỉ số (máu, giá, số quái, thời gian ngày đêm). Muốn chỉnh độ khó thì sửa ở đây.
- `public/room.js`: phòng chờ và vào lại khi rớt mạng
- `public/client.js`: điều khiển, hiển thị, bù độ trễ mạng
- `public/skills.js`: vai, chiêu và cây kỹ năng
- `public/art.js`: vẽ nhân vật, ánh sáng, hiệu ứng, biểu tượng
- `public/gl.js`: bộ vẽ WebGL, tự giảm độ nét trên máy yếu
- `public/img`: ảnh đã render sẵn từ mô hình 3D
- `tools/`: mô hình 3D và công cụ render. Chỉ cần khi muốn sửa hình: `cd tools`, `npm install`, `node render.mjs` (cần Playwright)
- `server.js`: máy chủ
- `npm test`: chạy kiểm thử
