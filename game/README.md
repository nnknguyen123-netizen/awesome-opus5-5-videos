# 5 Anh Em Giữ Lửa

Game co-op cho 1 đến 5 người, chơi trên trình duyệt máy tính và điện thoại, không cần cài đặt. Ban ngày gom gỗ, đá, ngọc. Ban đêm giữ đống lửa trước quái. Trụ qua 7 đêm và hạ Chúa Tro là thắng. Mỗi ván khoảng 17 phút.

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
| Kỹ năng | Q | Nút tròn cạnh nút Đánh |
| Xây | 1 2 3 rồi bấm chuột, Esc để thôi | Chọn công trình rồi bấm Đặt |
| Thêm củi | F | Nút Thêm củi |
| Nâng cấp | U | Nút Nâng cấp |

## Cấu trúc

- `public/sim.js`: luật chơi và mọi chỉ số (máu, giá, số quái, thời gian ngày đêm). Muốn chỉnh độ khó thì sửa ở đây.
- `public/room.js`: phòng chờ và vào lại khi rớt mạng
- `public/client.js`: điều khiển, hiển thị, bù độ trễ mạng
- `public/art.js`: hình vẽ
- `server.js`: máy chủ
- `npm test`: chạy kiểm thử
