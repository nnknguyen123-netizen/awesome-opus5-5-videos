# Nguồn âm thanh

- Tiếng động trộn từ gói npm `game-sound-effects` 0.2.6. Các tệp tiếng là CC0 1.0: của Kenney (kenney.nl), của nhiều tác giả OpenGameArt và Freesound (bộ FSD50K, chỉ lấy tệp ghi CC0)
- Tiếng khán giả Đấu Trường `am-t-reo` trộn từ `opengameart/crowd-1` và `opengameart/applause-1` trong cùng gói
- Vài lớp trống và tiếng nền trầm lấy từ gói npm `@fastmotion/sfx` 0.7.0, tệp tiếng là CC0 1.0 (SFX Kit by Wyzowl)
- Tiếng thép ngân, băng vỡ, điện, lửa, nổ, giọng gầm và hợp xướng trong chiêu do `tieng.py` tự tổng hợp
- Nhạc nền viết riêng cho game trong `nhac.py`, thu bằng FluidSynth với bộ nhạc cụ GeneralUser GS 1.471 của S. Christian Collins. Giấy phép của bộ này cho dùng tự do để làm nhạc, kể cả thương mại, tác giả có ghi rõ là không chắc nguồn gốc của mọi mẫu nhạc cụ

Chạy lại: tải hai gói npm và bộ nhạc cụ về thư mục riêng, rồi `python3 tieng.py <game-sound-effects/public/sounds> <fastmotion/sounds> <thư mục ra>` và `python3 nhac.py <GeneralUser.sf2> <fastmotion/sounds> <thư mục ra>`, chép tệp mp3 và `amds.js` vào `web`
