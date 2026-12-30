# Hành Trình Giữ Thành

Bản chơi có bản đồ hành trình: 4 vùng, 12 ải, 15 loại quái, 22 tướng, sao và ngọc để triệu hồi, thêm Tháp Vô Tận mở sau ải 3.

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
- `web/thap.js` Tháp Vô Tận: 14 phép, đội hình từng tầng, bốn khu, máu quái và thưởng. Tác dụng của phép nằm trong `web/luat.js`
- `web/duyen.js` số liệu của hệ, thời tiết, kết duyên và 12 món trang bị, thêm luật mở rương và đeo đồ. Tác dụng nằm trong `web/luat.js`
- `web/troi.js` hình của thời tiết theo đợt: màu nắng, sương, mưa, đom đóm, và không khí riêng từng vùng trong `LOP`: lá bay, tuyết rơi, tro và tàn lửa
- `web/canh.js` dựng sông, cầu, bệ, cây, cảnh vật, thời tiết theo từng vùng
- `web/caonguyen.js` dựng cao nguyên, vách đá, khe nứt, sương và bộ màu của từng vùng, từng ải
- `web/nhanvat.js`, `orc.js`, `rong.js` nhân vật và quái
- `web/game.js` màn hình, điều khiển, lưu tiến trình trong trình duyệt
- `web/trieuhoi.js` luật triệu hồi
- `web/nhe.js` giữ game mượt: mức chi tiết theo cỡ trên màn hình, bóng cảnh tĩnh vẽ một lần, gộp khối, tự chỉnh theo máy. Hai mức nhẹ nằm cuối tệp `.bin`, thay mô hình thì chạy lại `node dung/muc.mjs <thư mục node_modules/meshoptimizer>`
- Trong trận chạm ô Đợt để xem số khung hình mỗi giây
- `web/quan.js` quân gọi ra trong trận: lính xương của Morwen, sói tuyết của Freya, tháp nỏ và pháo của Gideon. Vị trí đọc thẳng từ `zones` của luật. Trang triệu hồi dùng chung tệp này
- `web/goi.js` đọc tệp của tướng. Trước khi đưa lên mạng chạy `node dung/goi.mjs <thư mục ra> [thư mục web]` để gộp các tệp nhỏ thành gói `.goi`, số tệp còn khoảng một phần ba và hình giữ nguyên từng byte
- `web/nghile.js` màn diễn triệu hồi, dùng chung với `prototype-heroes`, hai bản phải giống nhau. Tranh đền `web/den-*` tách bốn lớp đặt ở bốn độ sâu
- `dung/canhvat.py` dựng 31 cảnh vật bằng Blender, `dung/vanda.py` làm hoa văn lát liền mép, `dung/chonbe.mjs` chọn chỗ đặt bệ, `dung/sodo.mjs` vẽ sơ đồ ải

## Kiểm tra

- `node --test luat.test.mjs` luật và dữ liệu ải
- `node can.mjs 0 1 thuong 12` đo độ khó bằng máy tự chơi, `am` là Ác Mộng, thêm `4,7` để chỉ đo ải 4 và 7, thêm `hp=4:3.1` để thử mức máu quái khác. In ra ba nhóm: đội chọn bừa, đội hợp ải xếp bừa, đội hợp ải xếp đúng chỗ
- `node keotha.js 744 800` thử đặt tướng bằng ngón tay
- `node canthap.mjs 6 1` cho máy leo tháp 6 lượt với tướng 1 sao rồi in ra tầng dừng lại
- `node canhang.mjs 0 1 96` đo sức từng tướng ở 1 và 5 sao để cân theo hạng. Mốc cần giữ: C 5 sao ngang S 1 sao, B 5 sao ngang SS 1 sao, A 5 sao ngang SSS 1 sao. Chỉnh bằng bảng `CAN` và giá ra trận trong `web/luat.js`
- `node choi.js 1280 800 a` bấm thử thật bằng trình duyệt, phần `b` tới `e` chơi hết các ải còn lại, `t` là Tháp Vô Tận, `l` là màn triệu hồi, `g` là góc nhìn, `k` là trang bị, kết duyên và thời tiết, `u` là tự đánh

## Tự đánh

Nút Tự đánh hoặc phím T cho máy đặt tướng, nâng cấp, né trùm, tung chiêu, gọi đợt và chọn phép. Không bật mà bỏ tay 25 giây giữa trận thì máy tạm cầm giúp, chạm một cái là trả lại. Rời trang khi đang bật thì lúc quay lại game tính bù tối đa 5 phút. Phần này nằm ở `web/tudanh.js`, người máy ở `web/nguoimay.js`, máy chỉ ra tay mỗi 0,55 giây nên không giỏi hơn người chơi tập trung.

## Góc nhìn

Lăn chuột, chụm hai ngón hoặc nút cộng trừ để nhìn gần hay xa, kéo để dời khung, phím 0 hoặc nút Gốc để về như cũ. Mức phóng được nhớ trong trình duyệt.

## Nguồn

three.js (MIT), xương và chuyển động KayKit (CC0), ảnh vẽ bằng Z-Image-Turbo (Apache-2.0), khối 3D tướng và quái từ Hunyuan3D 2.0. Giấy phép Hunyuan3D 2.0 không cho dùng ở EU, Anh, Hàn Quốc và cần xin riêng khi trên 1 triệu người dùng mỗi tháng, nên xem lại trước khi phát hành.

## Sao, mảnh và mức khó

- 3 sao chiêu có thêm hiệu ứng, 5 sao thành chiêu thức tỉnh. Số liệu nằm ở `sk3`, `sk5` trong `web/luat.js`, hình ở `THEM` trong `web/nhanvat.js` và `web/saochieu.js` (dùng chung với trang triệu hồi, hai bản phải giống nhau)
- Rồng của Ignar, Finn, Volkar và sư tử của Roland là mô hình 3D trong `web/linh-*.bin`, vẽ và cử động ở `web/linhthu.js` (cũng dùng chung hai trang). Dựng lại bằng `dung/linhthu/`: `nhip.cjs` ghi nhịp bay từ rồng trùm, `rong.py` giảm lưới, `sutu.py` gắn xương và diễn cảnh gầm, hai tệp `.py` chạy bằng Python có `bpy`
- Vật lớn trong chiêu (khiên băng, trăng máu, đồng hồ thời gian, thương sấm, tinh thể băng) dựng bằng Blender trong `dung/chieu.py`, nướng bóng vào màu, gói thành `web/chieu.json` và `web/chieu.bin`. Phượng hoàng của Pyrra dựng bằng Blender từng chiếc lông trong `dung/linhthu/phuong.py`, có xương và nhịp vỗ cánh. Hai tệp lệnh nhận đường dẫn cả hai trang và ghi ra cùng một bản
- Lửa, khói và vụ nổ là chuỗi ảnh `web/khoi-*.webp` (`no` vụ nổ, `cot` cột lửa phun, `chay` lửa cháy hoài, `loc` lốc lửa, `phun` luồng lửa rồng), chiếu bằng `web/kholua.js` (dùng chung hai trang). Thiếu tệp thì game tự quay về lửa vẽ bằng code. Dựng lại bằng `dung/khoi/`: `khi.py` tính dòng khí nóng (cần `torch`), `ve.py` để Blender vẽ khối khói (cần `bpy`), `goi.py` ghép khung
- Mảnh tướng đổi tướng còn thiếu hoặc nâng sao đúng tướng mình muốn, giá ở `NANG` trong `web/trieuhoi.js`. SSS chắc chắn có trong 80 lượt
- Phá đảo lần đầu nhận Ignar và mở mức Ác Mộng. Máu quái ở mức này là `am` trong `web/ban.js`
- Thua trận thì game chỉ ra con quái gây khó nhất và tướng nào trong kho trị được nó

## Kết duyên, trang bị, thời tiết

- Kết duyên: 22 mối duyên, tướng nào cũng có mặt trong ít nhất một mối. Những người trong duyên cùng đứng trong trận thì được thêm sức
- Trang bị: 12 món, mỗi tướng đeo một, mỗi món một người đeo. Rương có khi đạt 3 sao lần đầu ở một ải (tính riêng từng mức khó), qua mốc 5 tầng tháp mới, và đôi khi khi chơi lại. Mở rương thì chọn một trong ba món. Nhặt đủ 1, 3, 6 lần thì món đó ở cấp 1, 2, 3. Bản lưu cũ nhận rương theo số ải đã đạt 3 sao
- Thời tiết: từ ải 2, các đợt chẵn có Nắng gắt, Mưa giông, Sương mù hoặc Trăng tròn. Hệ được lợi mạnh hơn 25% và đánh nhanh hơn 10%, hệ bị thiệt yếu đi 15%. Lịch từng ải ở `TROIAI`, trong tháp thì từ tầng 4 khoảng nửa số tầng có
- Ảnh `web/do.jpg` ghép 4 cột 4 hàng: 12 món theo thứ tự trong `DO` rồi tới 4 kiểu thời tiết

## Tháp Vô Tận

- Mỗi tầng một đợt quái, trùm ở tầng 5 và 10 của mỗi khu, cứ 3 tầng chọn 1 trong 3 phép, cứ 10 tầng sang bản đồ của vùng kế tiếp
- Cả lượt leo sinh ra từ một hạt giống nên lưu rất gọn và mở lại đúng chỗ. Lượt đang leo và kỷ lục nằm trong `thap` của bản lưu
- Máy tự chơi với đội khởi đầu 1 sao dừng quanh tầng 20 đến 25, đội 5 sao quanh tầng 32 đến 45
- Một tầng kéo quá 100 giây thì quái nổi điên, chạy nhanh hơn và thầy cúng thôi hồi máu, để trận không kéo dài mãi

- Luật tuần nằm trong `web/tuan.js`: bảy luật xoay vòng, đổi đầu ngày thứ hai theo giờ máy. Hai hệ mạnh hơn 40%, một loại quái đông hơn từ tầng 6. Lượt leo giữ luật của tuần bắt đầu
- Mỗi mốc 5 tầng được nhận lại phần ngọc một lần mỗi tuần, tới tầng 25 là 450 ngọc

## Độ khó phải tính toán
- Đích từ ải 4: đội chọn bừa thắng khoảng 25 tới 45%, đội hợp ải mà xếp bừa cũng quanh mức đó, đội hợp ải xếp đúng chỗ khoảng 70 tới 100%. Ba ải đầu nhẹ tay
- Khắc chế nằm ở `FOE` trong `web/luat.js`, ai trị được con nào ở `tri` trong `web/xepdoi.js`. Hai con mới: `tach` ngã thì thả ba trinh sát, `an` tàng hình tới khi gặp tướng Soi bóng, đài cao hoặc tướng đứng sát
- Vị trí: `phuDuong` cho biết bệ phủ bao nhiêu phần đường, hiện ngay trên bệ. Hai người chung duyên đứng gần nhau thì duyên mạnh gấp `GANX`
- Vàng: nghỉ 20 giây giữa hai đợt, gọi sớm được thưởng vàng theo số giây hoặc số quái còn sống (`thuongSom`)
- Trùm tụ lực ở 65% và 30% máu, số liệu ở `TU`. Chiêu đủ mạnh hoặc đóng băng thì phá được, không kịp thì cả đội choáng
- Ba sao: giữ được thành, cổng còn từ `SAOC` máu, làm được thử thách riêng của ải ở `THU` trong `web/ban.js`
- Gợi ý chọn đội đang tắt. Muốn có lại thì đổi `GOI_Y` trong `web/ban.js` thành `true`

## Âm thanh
- `web/amthanh.js` lo hết: nhạc nền đổi theo tình hình (bản đồ, trận hùng hồn ở hai vùng đầu, dồn dập ở vùng băng và dung nham, nhạc trùm, khúc thắng, khúc thua), tiếng thời tiết theo vùng và theo đợt, tiếng vũ khí theo tướng và theo giáp của quái, tiếng từng loại quái, tiếng chiêu của 18 tướng (`tên` lúc ra chiêu, `tên-2`, `tên-3` lúc chiêu chạm)
- Mức to nhỏ của ba phần nằm ở bảng Âm thanh, lưu riêng trong `td-am-v1`
- Làm lại tiếng bằng `dung/amthanh/tieng.py`, làm lại nhạc bằng `dung/amthanh/nhac.py` (cần FluidSynth), nguồn và giấy phép ghi ở `dung/amthanh/NGUON.md`
- Kiểm bằng `node nghethu.js`

## Khóa màn hình
- Nút ổ khóa cạnh nút góc nhìn giữ nguyên khung đang xem, chặn phóng, kéo và nút bỏ trận, nhớ trong `td-khoa-v1`. Thử bằng `node khoa.js`

## Nhiệm vụ hằng ngày
- Luật, danh sách việc và mức thưởng nằm trong `web/nhiemvu.js`. Mỗi ngày ba việc (nhẹ, thắng trận, khó), mở sau khi qua ải 1, đổi lúc nửa đêm theo giờ máy, quên nhận thì hôm sau tự cộng
- Thử bằng `node nhiemvu.js`

## Sao lưu
- Tiến trình nằm trong `localStorage` khóa `td-hanh-trinh-v1`. Nút Sao lưu ở bản đồ tạo mã chữ bằng `web/saoluu.js`, dán mã ở máy khác để khôi phục, bản cũ giữ ở `td-hanh-trinh-v1-truoc`
- Thử bằng `node saoluu.js`

## Thời gian tải
- Tệp `.bin` trong `web/` đã nén bằng `node dung/nen.mjs`, `web/nen.js` mở ra lúc tải. Thêm hoặc đổi mô hình thì chạy lại lệnh này. Trước khi chạy `dung/muc.mjs` hoặc `dung/linhthu/rong.py` thì mở ra bằng `node dung/nen.mjs mo`
- `web/game.js` tải sẵn cảnh, quái, đội quen dùng khi còn ở bản đồ, rồi dựng sẵn cả trận khi đã chọn đủ đội. Âm thanh chờ hình tải xong mới tải
- Thử bằng `node taitruoc.js`

## Độ mượt
- Mọi hạt cùng ảnh vẽ chung một lần (`gopHat` trong `web/nhe.js`), tia sét và gai băng cũng gộp, số sát thương dùng lại ảnh chữ. Thêm hiệu ứng mới thì dùng `emit`, đừng tạo Sprite riêng
- `hamNong` trong `web/game.js` dựng sẵn chương trình vẽ và ảnh khi còn màn chờ. Hiệu ứng có vật liệu mới thì thêm vào `mauFx` hoặc `mauChieu`
- Người chơi chọn Tự chỉnh, Đẹp nhất hoặc Mượt nhất trong bảng loa. Tự chỉnh giảm dần bốn mức khi dưới 56 khung một giây, mượt lâu thì nâng lại, nhớ mức ba ngày trong `td-hinh-v1`. Nét không xuống dưới 1.25
- `toRe` trong `web/nhe.js` sửa vài đoạn tô màu chung của three.js cho rẻ hơn. Nâng cấp three.js thì xem lại các đoạn này
- Đo bằng `node muot.js <số ải>`. Xem số khung thật trên máy: chạm ô đợt, hoặc nút trong bảng loa

## Đấu Trường (đấu 4 với 4 theo lượt, đủ 22 tướng)

Trang riêng `web/dau.html`, vào từ nút Đấu Trường trên bản đồ. Ba kiểu đấu: với máy, hai người chung máy, qua mạng bằng mã phòng.

- `web/dauluat.js`: luật, chỉ dùng số nguyên và không có may rủi, nên hai máy luôn tính ra cùng kết quả. Kèm phần máy tự đánh ba mức
- `web/dausan.js`: sân đấu và phần diễn cảnh, dùng lại tướng, chiêu thức, tiếng của game chính
- `web/dauthanh.js`: đại đấu trường (khán đài, cổng, tượng tướng, mặt sân, bầu trời, lửa, khán giả). Khúc khán đài nằm giữa sân và máy quay tự ẩn
- `dung/daitruong.py`: dựng đấu trường bằng Blender và nướng ánh sáng vào ảnh, ba việc `dai`, `san`, `troi`. Sau đó `dung/daitruong_anh.py` khử hạt và ghi `web/dau-*.webp`, chép `vat-dau.json`, `vat-dau.bin` vào `web` rồi chạy `node dung/nen.mjs`. Tượng lấy từ mô hình tướng đang đứng, ghi ra tệp `{P, F}` (đỉnh, tam giác)
- Nhạc nền `web/nhac-dau.mp3` soạn trong `dau()` của `dung/amthanh/nhac.py`, tiếng khán giả `web/am-t-reo.mp3`
- `web/dautuyet.js`: hình tuyệt kỹ 5 sao riêng của từng tướng trong Đấu Trường. Tướng trong sân dùng hình 5 sao, `LINH` ghi tướng nào phải tải thêm rồng hay sư tử
- `web/dau.js`: giao diện và ba kiểu đấu
- `web/daucam.js`: luật cấm chọn. Mỗi bên cấm một tướng, chọn theo thứ tự 1 2 2 2 1, xếp hàng, ván sau đổi người đi trước. Màn chọn nằm ở cuối `dau.js`
- `web/daumang.js`, `web/fb.js`: phòng qua mạng. `fb.js` là thư viện Firebase đóng gói sẵn, chỉ tải khi tạo hoặc vào phòng
- `web/daucauhinh.js`: cấu hình Firebase, để `null` thì phần qua mạng tự khóa
- `firestore.rules`: luật bảo vệ phòng, dán vào mục Rules của Firestore

Góc nhìn ngang, đội mình bên trái. Kéo một ngón để xoay, chụm hai ngón để xa gần, máy tự lùi cho đủ tám tướng ở mọi góc và nhớ góc đã chọn. Lúc ra chiêu máy quay cận mặt tướng, bật giảm chuyển động thì bỏ phần này.

Chống khóa liên tục: `KHANG` là số lượt được kháng khống chế sau khi mất lượt, `LUI` là mức đẩy lùi cộng dồn nhiều nhất giữa hai lượt. Đo bằng `node khoa-tran.mjs`, in ra người bị cả đội dồn khống chế được đi mấy lần và phải chờ lâu nhất bao nhiêu lượt.

Ảnh mặt tướng ở cả thủ thành và Đấu Trường là `web/can-<tên>.jpg` (bộ đồ 5 sao) và `web/can-<tên>-goc.jpg` (dưới 5 sao), dựng cận cảnh bằng `prototype-heroes/blender/canmat.sh`. Đấu Trường luôn dùng ảnh 5 sao.

Phá thế, tuyệt kỹ và đòn hùa nằm trong `dauluat.js`: trường `the`, `pha`, `no` của từng tướng và `hua` của từng đội. Nước tuyệt kỹ là `{ a: 'n', so, t }`, đi được cả khi đang lượt bên kia. Hai bên gửi cùng lúc thì máy chủ chỉ nhận nước đến trước, bên kia tự chọn lại.

Bốn thứ có thể kéo theo sau một nước, theo đúng thứ tự này: bẫy của Tobin sập (`sap`), sói của Freya cắn theo (`soi`), tháp của Gideon bắn trả (`thap`), đòn hùa (`hua`). Mỗi sự kiện mở đầu một đoạn, `dausan.js` diễn từng đoạn một. Trường `quan` là số phát còn lại của sói hoặc tháp, `bay` là số hiệu người đặt bẫy cộng 1, `doc` là số lượt độc.

Phòng cấm chọn mang số bản `BAN_CAM`, đội hình lưu tạm là `DAU`, 12 dòng đầu của danh sách nước là các bước cấm chọn, sau đó mới tới nước đánh. Nhờ vậy `firestore.rules` không phải đổi.

Mỗi phòng là một tài liệu, chỉ lưu đội hình và danh sách nước đi. Mỗi nước kèm dấu vân tay của thế trận, hai máy tính ra khác nhau thì hủy trận. Mỗi lượt 30 giây, quá giờ thì tự đánh thường. Người kia rớt mạng thì sau khoảng 46 giây máy còn lại đi hộ, ba lượt liền như vậy là thua.

Kiểm tra:

```
node --test dauluat.test.mjs
node candau.mjs 800 1          # máy đấu máy, xem tỉ lệ thắng từng tướng
DOI=finn,gideon,freya,borin,raiden,roland,tobin,elara node dau.js 744 757   # chọn tám tướng để thử
node dau.js 744 757            # đánh trọn một trận với máy bằng cách bấm thật
CAM=may node dau.js 744 757    # vào trận bằng cấm chọn, CAM=chung để thử hai người chung máy
node candaucam.mjs 1200 1      # máy cấm chọn rồi đánh, xem bên chọn trước có lợi không
node daugoc.js 744 757         # góc nhìn: kéo xoay, chụm phóng, đủ tám tướng trong màn
node dauphong.js <thư mục có firebase-tools và fs.jar> tran   # tran, luat, gio, cam hoặc camgio
```
