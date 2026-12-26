// Vai, vũ khí, chiêu và cây kỹ năng.
// Mỗi vai có 3 vũ khí. Vũ khí quyết định cách đánh thường, chỉ số cộng trừ và bộ 3 chiêu Q E R.
// Chiêu: op là cách hoạt động (xem Game.skill), v là số liệu gốc, top là phần thay đổi khi lên cấp 3, m là hệ số nhân sát thương.
// Mỗi chiêu có một cơ chế riêng, không vũ khí nào dùng lại chiêu của vũ khí khác. aim: tầm thả chiêu xuống đất.
const K = (name, icon, op, cd, note, v, perk, top, aim) => ({ name, icon, op, cd, note, v, perk, top, aim })
export const ROLES = [
  { key: 'tank', name: 'Hiệp Sĩ', job: 'Đỡ đòn', hp: 180, spd: 160, weapons: [
    { name: 'Kiếm và Khiên', pro: 'Trâu nhất nhóm, giữ chân quái', con: 'Sát thương vừa phải', dmg: 20, cd: 0.52, reach: 90, arc: 1.35, st: { arm: 0.12 }, skills: [
      K('Khiêu Khích', 'shield', 'taunt', 14, 'Ép quái xung quanh đánh mình, giảm nửa sát thương nhận vào', { r: 260, t: 4 }),
      K('Dậm Đất', 'quake', 'slam', 9, 'Nện nứt đất quanh mình, gây sát thương và làm choáng', { m: 2.2, r: 130, stun: 1.4 }, 'Nứt đất rộng hơn 20%', { r: 156 }),
      K('Khiên Nảy', 'bounce', 'bounce', 11, 'Ném khiên nảy từ con này sang con khác, trúng con nào con đó choáng', { m: 3.5, n: 9, r: 380, stun: 0.8 }, 'Nảy thêm 4 lần', { n: 13 })] },
    { name: 'Rìu Chiến', pro: 'Bổ rất đau, quét rộng cả đám', con: 'Đánh chậm, nhận thêm 12% sát thương', dmg: 28, cd: 0.88, reach: 98, arc: 1.8, spdx: 0.96, st: { arm: -0.12 }, pow: 18, skills: [
      K('Gầm Thét', 'skull', 'rage', 16, 'Cả nhóm ở gần đánh mạnh hơn 30%', { r: 300, t: 6 }),
      K('Bổ Núi', 'axe', 'line', 9, 'Bổ rìu xẻ đất thành một đường dài trước mặt', { m: 2.4, n: 3, r: 78, stun: 0.9 }, 'Đường nứt dài thêm 2 nhịp', { n: 5 }),
      K('Xoáy Máu', 'whirl', 'whirl', 14, 'Vừa chạy vừa xoay rìu, mỗi nhát hồi một ít máu', { m: 1.25, every: 0.36, r: 125, t: 2.6, leech: 0.05 }, 'Hút quái vào vòng xoáy', { pull: 1 })] },
    { name: 'Thương Dài', pro: 'Đâm rất xa, xuyên cả hàng, đánh được từ sau tường', con: 'Góc đâm hẹp, dễ bị vây', dmg: 16, cd: 0.52, reach: 136, arc: 0.4, hpx: 0.92, st: { crit: 0.05 }, skills: [
      K('Xung Phong', 'spear', 'charge', 8, 'Lao thẳng tới, húc văng quái trên đường và dựng khiên', { m: 2, r: 64, t: 2 }),
      K('Móc Xích', 'hook', 'hook', 9, 'Phóng xích móc cả đám quái phía trước kéo về chân mình', { m: 1.9, r: 310, arc: 0.5, stun: 0.7 }, 'Móc xa hơn 25%', { r: 388 }),
      K('Thiên Giáng', 'leap', 'leap', 14, 'Nhảy vọt tới chỗ ngắm, giáo ánh sáng mọc lên quanh chỗ đáp', { m: 2.6, r: 125, stun: 0.8, after: 0.55 }, 'Giáo mọc lâu gấp đôi', { long: 1 }, 330)] }] },
  { key: 'archer', name: 'Cung Thủ', job: 'Đánh xa', hp: 90, spd: 168, weapons: [
    { name: 'Cung Dài', pro: 'Bắn xa, cân bằng', con: 'Máu ít', dmg: 16, cd: 0.46, shot: 580, range: 410, pierce: 1, skills: [
      K('Tên Truy Hồn', 'arrow', 'homing', 9, 'Thả một chùm tên tự bẻ hướng đuổi theo quái', { m: 1.9, n: 7, r: 620, gap: 0.32, v: 430, look: 6 }),
      K('Tên Băng', 'frost', 'shots', 8, 'Mũi tên xuyên cả hàng quái và làm chậm', { m: 3, n: 1, r: 520, gap: 0.2, v: 620, look: 3, pierce: 99, chill: 2.5 }, 'Bắn 3 mũi băng cùng lúc', { n: 3 }),
      K('Bão Tên', 'rain', 'rain', 16, 'Trút tên xuống một vùng', { m: 0.75, every: 0.35, r: 95, t: 4, look: 'rain' }, 'Quái trong vùng tên bị chậm', { chill: 0.8 }, 380)] },
    { name: 'Nỏ Liên Thanh', pro: 'Xả tên không ngừng, dọn bầy đông', con: 'Tầm ngắn, từng mũi yếu', dmg: 6.2, cd: 0.17, shot: 640, range: 300, spread: 0.07, spdx: 0.95, pow: 14, skills: [
      K('Nhảy Lùi', 'vault', 'vault', 7, 'Xả một loạt tên ra trước rồi nhảy lùi thoát thân', { m: 0.95, n: 9, r: 320, gap: 0.09, v: 680, look: 6, pierce: 1 }),
      K('Bẫy Băng', 'snare', 'snare', 10, 'Rải 3 bẫy trên đất, quái dẫm vào thì nổ băng và đứng hình', { m: 1.9, n: 3, r: 80, chill: 2.5, stun: 1.1, t: 14 }, 'Rải 5 bẫy', { n: 5 }, 300),
      K('Cuồng Xạ', 'crit', 'frenzy', 16, 'Tốc độ bắn tăng gấp đôi', { t: 4, fast: 2 }, 'Tên xuyên thêm 1 quái', { pierce: 1 })] },
    { name: 'Súng Hỏa Mai', pro: 'Một phát cực mạnh, xuyên 3 quái, xa nhất', con: 'Nạp đạn lâu, chạy chậm', dmg: 42, cd: 1.3, shot: 950, range: 500, pierce: 2, spdx: 0.9, pow: 15, look: 8, skills: [
      K('Đạn Chùm', 'fanshot', 'shots', 8, 'Nổ một chùm đạn cận chiến, hất văng quái', { m: 1.5, n: 10, r: 230, gap: 0.09, v: 800, look: 8, pierce: 1, knock: 26 }),
      K('Dấu Săn', 'crit', 'mark', 10, 'Đánh dấu quái mạnh nhất: chậm lại, chịu thêm 35% sát thương, chết thì nổ tung', { m: 1.2, bm: 4.5, n: 1, r: 130, t: 8, chill: 2.5 }, 'Đánh dấu 2 con', { n: 2 }, 460),
      K('Phát Bắn Hủy Diệt', 'snipe', 'snipe', 15, 'Ngắm nửa giây rồi bắn một luồng sáng xuyên thủng mọi thứ trên đường', { m: 9, n: 1, r: 820, wide: 40 }, 'Luồng sáng làm choáng', { stun: 0.9 })] }] },
  { key: 'builder', name: 'Thợ Rèn', job: 'Xây dựng', hp: 125, spd: 163, weapons: [
    { name: 'Búa Rèn', pro: 'Sửa mạnh nhất, bom lửa đau', con: 'Đánh gần, tầm ngắn', dmg: 20, cd: 0.56, reach: 86, arc: 1.4, hpx: 1.1, skills: [
      K('Sửa Gấp', 'hammer', 'repair', 15, 'Hồi nửa độ bền cho công trình gần đó', { r: 260, fix: 0.5 }),
      K('Bom Lửa', 'bomb', 'bomb', 7, 'Ném bom nổ một vùng', { m: 3.6, r: 85, look: 'bomb' }, 'Bom để lại lửa cháy 3 giây', { burn: 0.45 }, 260),
      K('Lò Lửa', 'flame', 'turret', 18, 'Dựng một lò tự phun lửa', { m: 0.85, n: 1, t: 16, b: 3 }, 'Lò phun 2 cầu lửa mỗi lần', { balls: 2 }, 160)] },
    { name: 'Súng Phun Lửa', pro: 'Thiêu cả bầy đứng sát nhau', con: 'Tầm rất ngắn, không sửa được công trình', dmg: 5, cd: 0.14, shot: 330, range: 175, spread: 0.2, pierce: 6, hpx: 1.12, pow: 15, look: 9, skills: [
      K('Phản Lực', 'boot', 'trail', 9, 'Bật ống phụt chạy thật nhanh, để lại vệt lửa cháy phía sau', { m: 0.5, r: 42, t: 1.8 }),
      K('Vũng Dầu', 'drop', 'oil', 8, 'Đổ vũng dầu làm quái trơn trượt. Phun lửa vào là bùng cháy, để lâu cũng tự bốc', { m: 2.6, n: 1, r: 105, t: 4.5, chill: 0.8, burn: 0.6 }, 'Lửa cháy mạnh gấp rưỡi', { burn: 0.9 }, 260),
      K('Tường Lửa', 'wall', 'firewall', 16, 'Dựng một bức tường lửa chắn ngang chỗ ngắm', { m: 0.7, every: 0.5, n: 4, r: 48, t: 7 }, 'Lửa làm quái chậm lại', { chill: 0.6 }, 240)] },
    { name: 'Cờ Lê Sấm Sét', pro: 'Sét lan 3 quái, làm trụ mạnh lên hẳn', con: 'Từng con đánh không đau', dmg: 11, cd: 0.55, chain: 3, range: 220, pow: 15, skills: [
      K('Nạp Điện', 'bolt', 'overcharge', 15, 'Trụ ở gần bắn nhanh gấp đôi và được sửa một ít', { r: 320, t: 6, fix: 0.15 }),
      K('Cầu Điện', 'orb', 'ball', 9, 'Thả quả cầu điện trôi chậm về phía trước, giật liên tục mọi con ở gần', { m: 0.62, n: 1, every: 0.3, r: 135, chain: 3, t: 3.4, v: 105, stun: 0.25 }, 'Mỗi nhịp giật 5 con', { chain: 5 }),
      K('Cột Thu Lôi', 'tower', 'turret', 18, 'Dựng cột sét. Mọi trụ của nhóm ở gần cùng phóng sét theo nhịp của cột', { m: 0.8, n: 1, t: 13, b: 4, chain: 3 }, 'Sét lan 5 quái', { chain: 5 }, 160)] }] },
  { key: 'medic', name: 'Tư Tế', job: 'Hồi máu', hp: 100, spd: 166, weapons: [
    { name: 'Gậy Thánh', pro: 'Hồi máu tốt nhất, đánh xa', con: 'Mỏng, sát thương thấp', dmg: 14, cd: 0.5, shot: 450, range: 340, pierce: 1, look: 1, hpx: 1.08, skills: [
      K('Hồi Sinh', 'cross', 'heal', 14, 'Hồi máu và đỡ dậy đồng đội gần đó', { heal: 60, r: 270 }),
      K('Vòng Thánh', 'sun', 'holy', 13, 'Vùng sáng hồi máu cho đồng đội, thiêu đốt quái', { m: 0.95, heal: 7, every: 0.5, r: 125, t: 5.5 }, 'Vòng rộng hơn 25%', { r: 156 }, 280),
      K('Thiên Phạt', 'bolt', 'bolts', 12, 'Gọi sét đánh những quái gần nhất', { m: 3.2, n: 5, r: 340 }, 'Sét lan sang quái đứng cạnh', { sm: 1.2 })] },
    { name: 'Chùy Thánh', pro: 'Trâu, đánh trúng thì hồi máu cả nhóm quanh mình', con: 'Phải áp sát, không đánh xa', dmg: 18, cd: 0.6, reach: 82, arc: 1.3, hpx: 1.35, mend: 2, pow: 13, skills: [
      K('Cứu Viện', 'rescue', 'rescue', 12, 'Nhảy tới chỗ ngắm, đáp xuống là hồi máu, đỡ dậy đồng đội và hất văng quái', { heal: 42, r: 150, knock: 80 }, '', null, 360),
      K('Sóng Thánh', 'wave', 'wave', 9, 'Đẩy một bức tường ánh sáng về phía trước: quái bị cuốn lùi, đồng đội được hồi máu', { m: 2, heal: 22, r: 380, wide: 62, v: 330, knock: 34 }, 'Sóng đi xa hơn 30%', { r: 494 }),
      K('Búa Xoay', 'hammer', 'orbit', 13, 'Ba cây búa ánh sáng bay vòng quanh mình, đập mọi con lại gần', { m: 1.5, n: 3, r: 112, t: 5 }, 'Thêm 1 búa', { n: 4 })] },
    { name: 'Sách Cấm', pro: 'Nguyền cả bầy, hút máu, gọi quân xương', con: 'Không đỡ dậy được đồng đội bằng chiêu', dmg: 10, cd: 0.42, shot: 400, range: 340, look: 7, hpx: 0.92, st: { leech: 0.03 }, pow: 12, skills: [
      K('Rút Hồn', 'drain', 'drain', 10, 'Hút sinh lực đám quái phía trước, chia thành máu cho cả nhóm ở gần', { m: 1.6, heal: 22, n: 6, r: 320, arc: 0.8 }),
      K('Vùng Nguyền', 'skull', 'holy', 12, 'Vùng tối làm quái chậm và nhận thêm 20% sát thương', { m: 0.85, every: 0.5, r: 120, t: 4, chill: 0.8, curse: 1 }, 'Vùng rộng hơn 25%', { r: 150 }, 300),
      K('Gọi Quân Xương', 'bones', 'raise', 16, 'Dựng dậy một toán lính xương tự lao vào chém quái', { m: 1.4, n: 3, t: 10 }, 'Gọi thêm 2 lính', { n: 5 }, 240)] }] },
  { key: 'scout', name: 'Sát Thủ', job: 'Trinh sát', hp: 95, spd: 205, weapons: [
    { name: 'Song Đao', pro: 'Chém rất nhanh, ám sát mục tiêu lớn', con: 'Tầm ngắn, máu ít', dmg: 15.5, cd: 0.3, reach: 80, arc: 1.3, hpx: 1.08, st: { leech: 0.03 }, skills: [
      K('Bứt Tốc', 'boot', 'dash', 8, 'Lao đi rất nhanh. Luôn gom đồ được nhiều hơn', { t: 2, fast: 90 }),
      K('Quạt Dao', 'dagger', 'shots', 8, 'Phóng dao ra mọi hướng', { m: 1.6, n: 12, r: 220, ring: 1, v: 520, look: 4 }, 'Phóng 18 lưỡi dao thay vì 12', { n: 18 }),
      K('Tàng Hình', 'hood', 'hide', 15, 'Quái không thấy mình, nhát chém kế tiếp cực mạnh', { t: 4 }, 'Hồi 30 máu khi ẩn mình', { heal: 30 })] },
    { name: 'Phi Tiêu', pro: 'Ném từ xa, cơ động nhất', con: 'Sát thương thấp, khó hạ quái trâu', dmg: 10, cd: 0.33, shot: 540, range: 280, pierce: 1, look: 4, spdx: 1.04, pow: 12, skills: [
      K('Thế Thân', 'decoy', 'decoy', 9, 'Lướt đi, để lại bóng giả nhử quái rồi phát nổ', { m: 2.4, r: 110, t: 2.6, far: 170 }),
      K('Phi Tiêu Hồi', 'star', 'shots', 8, 'Ném phi tiêu khổng lồ xuyên mọi quái, bay hết tầm thì quay về tay', { m: 2.1, n: 1, r: 360, gap: 0.42, v: 400, look: 10, pierce: 99, wide: 30, ret: 1 }, 'Ném 3 phi tiêu', { n: 3 }),
      K('Bão Phi Tiêu', 'whirl', 'starstorm', 14, 'Vừa chạy vừa phóng phi tiêu ra khắp nơi', { m: 0.75, every: 0.3, n: 8, r: 260, t: 3 }, 'Mỗi loạt 12 phi tiêu', { n: 12 })] },
    { name: 'Lưỡi Hái', pro: 'Quét rộng nửa vòng, hút máu', con: 'Đánh chậm hơn, chạy chậm hơn', dmg: 21, cd: 0.68, reach: 102, arc: 1.8, spdx: 0.94, st: { leech: 0.035 }, pow: 14, skills: [
      K('Bước Bóng', 'ghost', 'blink', 8, 'Biến mất rồi hiện ra chỗ ngắm, chém quái quanh đó', { m: 1.8, r: 90 }, '', null, 260),
      K('Liên Trảm', 'arc', 'combo', 8, 'Lướt tới chém 3 nhát liên tiếp, nhát sau rộng hơn nhát trước', { m: 1.7, n: 3, r: 125 }, 'Chém 4 nhát', { n: 4 }),
      K('Gặt Hồn', 'scythe', 'reap', 14, 'Vung hái một vòng lớn: quái thường còn dưới 30% máu chết ngay, mỗi con trúng hồi máu cho mình', { m: 3.2, r: 185, exec: 0.3, heal: 3 }, 'Ngưỡng chết ngay thành 40% máu', { exec: 0.4 })] }] },
  { key: 'mage', name: 'Pháp Sư', job: 'Phép thuật', hp: 85, spd: 163, weapons: [
    { name: 'Trượng Nguyên Tố', pro: 'Lửa và băng, nổ lan cả đám', con: 'Rất mỏng, quái áp sát là nguy', dmg: 13, cd: 0.58, shot: 460, range: 365, look: 14, blast: 52, bm: 0.65, pow: 15.5, skills: [
      K('Vòng Băng', 'frost', 'nova', 11, 'Băng nổ ra quanh mình, đóng cứng mọi con ở gần', { m: 1.7, r: 150, stun: 1.3, chill: 3 }),
      K('Đại Hỏa Cầu', 'fireball', 'shots', 7, 'Cầu lửa khổng lồ, chạm quái là nổ tung và để lại lửa', { m: 2.4, n: 1, r: 520, gap: 0.24, v: 400, look: 15, wide: 18, blast: 112, bm: 2.6, burn: 0.4 }, 'Phóng 2 cầu lửa', { n: 2 }),
      K('Mưa Thiên Thạch', 'meteor', 'meteor', 17, 'Gọi thiên thạch lần lượt rơi trúng đầu quái trong vùng ngắm', { m: 3.1, n: 6, r: 82, area: 200 }, 'Thêm 3 thiên thạch', { n: 9 }, 440)] },
    { name: 'Ngọc Phong Lôi', pro: 'Gió đẩy sét giật, giữ quái cả vùng', con: 'Sát thương trải đều, hạ trùm chậm', dmg: 9, cd: 0.42, shot: 520, range: 330, pierce: 2, look: 16, wide: 13, pow: 14, skills: [
      K('Cuồng Phong', 'gust', 'gust', 8, 'Thổi bay mọi con phía trước ra thật xa', { m: 1.3, r: 300, arc: 0.7, knock: 170, chill: 1.5 }),
      K('Lốc Xoáy', 'tornado', 'twister', 10, 'Thả cơn lốc đi về phía trước, cuốn quái theo và nghiền liên tục', { m: 0.7, n: 1, every: 0.3, r: 88, t: 3.4, v: 125, pull: 190 }, 'Thả 2 cơn lốc', { n: 2 }),
      K('Bão Sấm', 'storm', 'storm', 16, 'Mây giông bay theo mình, sét liên tục giáng xuống quái ngẫu nhiên', { m: 1.55, every: 0.32, n: 2, r: 310, t: 6 }, 'Mỗi nhịp 3 tia sét', { n: 3 })] },
    { name: 'Trượng Hư Không', pro: 'Bóng tối gom quái, tia hủy diệt cực đau', con: 'Hồi chiêu lâu, đứng yên khi phóng tia', dmg: 13.5, cd: 0.62, shot: 330, range: 360, look: 17, home: 1, pow: 14.5, skills: [
      K('Xúc Tu', 'tentacle', 'roots', 11, 'Xúc tu trồi lên trói chặt quái trong vùng ngắm', { m: 0.6, every: 0.5, r: 100, t: 2, stun: 0.6 }, '', null, 360),
      K('Hố Đen', 'hole', 'hole', 13, 'Mở hố đen hút cả bầy vào giữa rồi sụp nổ', { m: 0.35, bm: 3, every: 0.3, r: 150, t: 2, pull: 205 }, 'Hố đen rộng hơn 25%', { r: 188 }, 360),
      K('Tia Hư Không', 'ray', 'ray', 16, 'Phóng tia tối thiêu mọi thứ trên đường, xoay theo hướng ngắm', { m: 0.9, every: 0.15, r: 430, wide: 26, t: 2.6 }, 'Tia to gấp rưỡi', { wide: 39 })] }] }
]
// Hệ số sức mạnh chung của mọi vũ khí và chiêu. Muốn cả nhóm đánh đau hơn thì tăng số này
const MIGHT = 1.15
for (const R of ROLES) for (const W of R.weapons) for (const k of ['dmg', 'pow']) if (W[k]) W[k] = Math.round(W[k] * MIGHT * 10) / 10
export const arms = (role, w = 0) => ROLES[role].weapons[w] || ROLES[role].weapons[0]
// Món đồ trong cửa hàng, mỗi người tự mua bằng vàng của mình. Giá cấp kế tiếp: cost x (cấp + 1)
export const ITEMS = [
  { name: 'Găng Sức Mạnh', icon: 'sword', note: 'Thêm 8% sát thương', max: 6, cost: 30, st: { dmg: 0.08 } },
  { name: 'Tim Rồng', icon: 'heart', note: 'Thêm 10% máu tối đa', max: 6, cost: 26, st: { hp: 0.1 } },
  { name: 'Vuốt Nhanh', icon: 'dagger', note: 'Đánh nhanh hơn 6%', max: 5, cost: 32, st: { aspd: 0.06 } },
  { name: 'Mắt Quỷ', icon: 'crit', note: 'Thêm 5% cơ hội gây gấp đôi sát thương', max: 5, cost: 34, st: { crit: 0.05 } },
  { name: 'Vảy Sắt', icon: 'shield', note: 'Giảm 5% sát thương nhận vào', max: 5, cost: 32, st: { arm: 0.05 } },
  { name: 'Ủng Gió', icon: 'boot', note: 'Chạy nhanh hơn 4%', max: 4, cost: 28, st: { spd: 0.04 } },
  { name: 'Nanh Hút Máu', icon: 'drop', note: 'Hồi máu bằng 2% sát thương gây ra', max: 4, cost: 40, st: { leech: 0.02 } },
  { name: 'Đồng Hồ Cát', icon: 'clock', note: 'Hồi chiêu nhanh hơn 6%', max: 5, cost: 36, st: { cdr: 0.06 } }
]
export const POT = { name: 'Bình Máu', icon: 'flask', note: 'Uống để hồi 60% máu', cost: 18, max: 5 }, WEAPON_COST = 110
export const itemCost = (i, lv) => Math.round(ITEMS[i].cost * (1 + lv * 1.2))
// Cánh: sáu bộ đầu là thưởng hạ trùm. Sáu bộ sau ghép ở cửa hàng: cần có đủ hai bộ trong mix (không mất đi) và trả vàng.
// Nhặt lại cùng loại thì lên bậc, tối đa 3. Chỉ bộ đang đeo mới cộng chỉ số
export const WINGS = [
  { name: 'Cánh Tro Tàn', from: 'Hạ Chúa Tro', col: '#ff8a3a', st: { dmg: 0.1, crit: 0.04 } },
  { name: 'Cánh Xương Máu', from: 'Hạ Đồ Tể Vương', col: '#ff5a4a', st: { hp: 0.14, leech: 0.02 } },
  { name: 'Cánh Sói Đêm', from: 'Hạ Khuyển Chúa', col: '#d8a48a', st: { spd: 0.06, aspd: 0.08 } },
  { name: 'Cánh Pha Lê', from: 'Hạ Đại Tà Sư', col: '#c78bff', st: { cdr: 0.08, dmg: 0.06 } },
  { name: 'Cánh Thánh', from: 'Qua đợt trùm mà không ai gục', col: '#ffe9b0', st: { arm: 0.06, regen: 1.2 } },
  { name: 'Cánh Ma Vương', from: 'Hạ Ma Vương Diệt Hỏa, thắng ván', col: '#d06aff', st: { dmg: 0.1, hp: 0.1, spd: 0.04 } },
  { name: 'Cánh Tiên Linh', mix: [1, 0], cost: 90, col: '#5dffc8', st: { aspd: 0.1, spd: 0.06, crit: 0.03 } },
  { name: 'Cánh Hỏa Long', mix: [0, 2], cost: 130, col: '#ff6a2a', st: { dmg: 0.12, hp: 0.12 } },
  { name: 'Cánh Linh Hồn', mix: [1, 3], cost: 150, col: '#5ab4ff', st: { cdr: 0.12, dmg: 0.08 } },
  { name: 'Cánh Bão Tố', mix: [2, 3], cost: 170, col: '#7fe8ff', st: { crit: 0.07, aspd: 0.1, spd: 0.04 } },
  { name: 'Cánh Phượng Hoàng', mix: [0, 4], cost: 170, col: '#ffb02e', st: { hp: 0.14, regen: 2, dmg: 0.08 } },
  { name: 'Cánh Vĩnh Hằng', mix: [7, 8], cost: 260, col: '#e8c8ff', st: { dmg: 0.13, hp: 0.12, arm: 0.06, cdr: 0.06 } }
], WING_MAX = 3, WORN = ITEMS.length // trong túi đồ: ô WORN là bộ đang đeo (0 là không), các ô sau là bậc của từng bộ
for (const W of WINGS) if (W.mix) W.from = `Ghép từ ${W.mix.map(i => WINGS[i].name).join(' và ')}`
export const wingCost = (k, lv) => WINGS[k].cost * (lv + 1), canMix = (bag, k) => !!WINGS[k]?.mix && bag[WORN + 1 + k] < WING_MAX && WINGS[k].mix.every(i => bag[WORN + 1 + i] > 0)
const STAT = { dmg: 'sát thương', crit: 'chí mạng', hp: 'máu', leech: 'hút máu', spd: 'tốc chạy', aspd: 'tốc đánh', cdr: 'hồi chiêu', arm: 'giáp' }, tier = lv => (1 + lv) / 2
export const wingNote = (k, lv) => Object.entries(WINGS[k].st).map(([q, v]) => q === 'regen' ? `hồi ${num(v * tier(lv), 1)} máu mỗi giây` : `+${num(v * tier(lv) * 100, 0)}% ${STAT[q]}`).join(', ')
// Cây kỹ năng: 3 nhánh, mỗi nhánh 4 ô, mở lần lượt từ trên xuống. Dùng chung cho mọi vũ khí của vai.
// Ô: [tên, mô tả, cấp tối đa, chỉ số cộng thêm mỗi cấp]
const N = (name, note, max, st) => ({ name, note, max, st })
export const TREES = [
  { cols: ['Thành Lũy', 'Chấn Địa', 'Cuồng Nộ'], nodes: [
    N('Da Sắt', 'Giảm 6% sát thương nhận vào', 3, { arm: 0.06 }), N('Trụ Vững', 'Chiêu Q dài thêm 1 giây', 2, { qdur: 1 }), N('Giáp Gai', 'Quái đánh mình bị phản 8 sát thương', 3, { thorn: 8 }), N('Bất Khuất', 'Đòn chí tử không giết được mình, 60 giây một lần', 1, { undying: 1 }),
    N('Chiêu E', 'Mở chiêu E. Mỗi cấp sau thêm 25% sát thương', 3, { e: 1 }), N('Dư Chấn', 'Chiêu E làm choáng lâu thêm 0,4 giây', 2, { stun: 0.4 }), N('Máu Thép', 'Thêm 10% máu', 3, { hp: 0.1 }), N('Động Đất', 'Chiêu E rộng hơn 40% và nổ thêm một đợt', 1, { quake: 1 }),
    N('Chiêu R', 'Mở chiêu R. Mỗi cấp sau thêm 25% sát thương', 3, { r: 1 }), N('Vũ Khí Nặng', 'Thêm 10% sát thương', 3, { dmg: 0.1 }), N('Khát Máu', 'Hồi máu bằng 4% sát thương gây ra', 3, { leech: 0.04 }), N('Khát Chiến', 'Mỗi quái mình hạ được rút ngắn hồi chiêu R 1 giây', 1, { rush: 1 })] },
  { cols: ['Thiện Xạ', 'Băng Giá', 'Bão Tố'], nodes: [
    N('Nhanh Tay', 'Bắn nhanh hơn 8%', 3, { aspd: 0.08 }), N('Mũi Xuyên', 'Tên xuyên thêm 1 quái', 2, { pierce: 1 }), N('Chí Mạng', 'Thêm 8% cơ hội gây gấp đôi sát thương', 3, { crit: 0.08 }), N('Tam Tiễn', 'Mỗi lần bắn ra 3 mũi tên', 1, { multi: 1 }),
    N('Chiêu E', 'Mở chiêu E. Mỗi cấp sau thêm 25% sát thương', 3, { e: 1 }), N('Giá Buốt', 'Chiêu E làm chậm lâu thêm 1,5 giây', 2, { chill: 1.5 }), N('Mắt Ưng', 'Bắn xa hơn 10%', 3, { rng: 0.1 }), N('Vỡ Băng', 'Quái bị chậm nhận thêm 35% sát thương', 1, { shatter: 0.35 }),
    N('Chiêu R', 'Mở chiêu R. Mỗi cấp sau thêm 25% sát thương', 3, { r: 1 }), N('Túi Tên Đầy', 'Chiêu Q thêm 2 viên đạn hoặc mũi tên', 2, { qn: 2 }), N('Đầu Tên Thép', 'Thêm 10% sát thương', 3, { dmg: 0.1 }), N('Tên Vỡ', 'Quái mình hạ được vỡ ra 6 mũi tên bay tứ phía', 1, { shrap: 1 })] },
  { cols: ['Công Sự', 'Thuốc Nổ', 'Lò Rèn'], nodes: [
    N('Đá Tảng', 'Công trình mình xây bền hơn 15%', 3, { bhp: 0.15 }), N('Khéo Tay', 'Xây rẻ hơn 10%', 2, { bcost: 0.1 }), N('Thạo Việc', 'Hồi chiêu nhanh hơn 8%', 3, { cdr: 0.08 }), N('Pháo Đài', 'Trụ gần mình bắn nhanh hơn 50%', 1, { fort: 0.5 }),
    N('Chiêu E', 'Mở chiêu E. Mỗi cấp sau thêm 25% sát thương', 3, { e: 1 }), N('Nhồi Thuốc', 'Chiêu E rộng hơn 20%', 2, { bomb: 0.2 }), N('Búa Nặng', 'Thêm 10% sát thương', 3, { dmg: 0.1 }), N('Nhân Ba', 'Chiêu E ra 3 quả một lần', 1, { cluster: 1 }),
    N('Chiêu R', 'Mở chiêu R. Mỗi cấp sau thêm 25% sát thương', 3, { r: 1 }), N('Dầu Hắc', 'Chiêu R kéo dài thêm 4 giây', 2, { ttl: 4 }), N('Giáp Rèn', 'Giảm 6% sát thương nhận vào', 3, { arm: 0.06 }), N('Nổ Lò', 'Chiêu R hết giờ thì nổ tung, gây sát thương lớn', 1, { last: 1 })] },
  { cols: ['Ân Phước', 'Ánh Sáng', 'Phán Xét'], nodes: [
    N('Hào Quang', 'Đồng đội đứng gần hồi thêm 1,5 máu mỗi giây', 3, { aura: 1.5 }), N('Bàn Tay Thánh', 'Chiêu Q hồi thêm 20 máu', 2, { heal: 20 }), N('Bền Bỉ', 'Thêm 10% máu', 3, { hp: 0.1 }), N('Thần Hộ', 'Chiêu Q che chắn cả nhóm, giảm nửa sát thương thêm 3 giây', 1, { ward: 3 }),
    N('Chiêu E', 'Mở chiêu E. Mỗi cấp sau thêm 25% sức mạnh', 3, { e: 1 }), N('Cầu Nguyện', 'Chiêu E rộng hơn 15%', 2, { wide: 0.15 }), N('Sùng Đạo', 'Hồi chiêu nhanh hơn 7%', 3, { cdr: 0.07 }), N('Khai Sáng', 'Dùng chiêu E thì các chiêu khác của mình và mọi chiêu của đồng đội ở gần hồi nhanh hơn 2 giây', 1, { lend: 2 }),
    N('Chiêu R', 'Mở chiêu R. Mỗi cấp sau thêm 25% sát thương', 3, { r: 1 }), N('Sấm Dậy', 'Chiêu R đánh thêm 2 quái. Búa và lính xương thì thêm 1', 2, { bolts: 2 }), N('Quyền Năng', 'Thêm 10% sát thương', 3, { dmg: 0.1 }), N('Chấn Lôi', 'Chiêu R làm choáng 1,2 giây', 1, { shock: 1.2 })] },
  { cols: ['Nhanh Nhẹn', 'Lưỡi Dao', 'Bóng Tối'], nodes: [
    N('Chân Gió', 'Chạy nhanh hơn 5%', 3, { spd: 0.05 }), N('Vơ Vét', 'Mỗi lần gom được thêm 1', 2, { gath: 1 }), N('Yếu Huyệt', 'Thêm 8% cơ hội gây gấp đôi sát thương', 3, { crit: 0.08 }), N('Bóng Ma', 'Dùng chiêu Q xong thì 1,2 giây không bị thương, chạy nhanh và cắt quái chạy qua', 1, { ghost: 1 }),
    N('Chiêu E', 'Mở chiêu E. Mỗi cấp sau thêm 25% sát thương', 3, { e: 1 }), N('Tẩm Độc', 'Nhát chém gây độc 4 máu mỗi giây trong 4 giây', 2, { poison: 4 }), N('Song Đao', 'Đánh nhanh hơn 8%', 3, { aspd: 0.08 }), N('Sát Khí', 'Dùng chiêu E xong thì mọi đòn trong 2,5 giây chắc chắn gây gấp đôi', 1, { sure: 2.5 }),
    N('Chiêu R', 'Mở chiêu R. Mỗi cấp sau mạnh hơn', 3, { r: 1 }), N('Ẩn Mình', 'Chiêu R dài thêm 1 giây. Lưỡi hái thì rộng hơn 15%', 2, { hide: 1 }), N('Hút Sinh Lực', 'Hồi máu bằng 4% sát thương gây ra', 3, { leech: 0.04 }), N('Kết Liễu', 'Gây gấp đôi lên quái còn dưới 30% máu', 1, { exec: 1 })] },
  { cols: ['Trí Tuệ', 'Huyền Thuật', 'Đại Ma Pháp'], nodes: [
    N('Uyên Bác', 'Hồi chiêu nhanh hơn 7%', 3, { cdr: 0.07 }), N('Khuếch Tán', 'Chiêu Q rộng hơn 15%', 2, { qwide: 0.15 }), N('Khiên Phép', 'Giảm 6% sát thương nhận vào', 3, { arm: 0.06 }), N('Dội Phép', 'Mỗi lần dùng chiêu có 25% cơ hội được hồi lại ngay', 1, { echo: 0.25 }),
    N('Chiêu E', 'Mở chiêu E. Mỗi cấp sau thêm 25% sát thương', 3, { e: 1 }), N('Lan Tỏa', 'Chiêu E rộng hơn 15%', 2, { wide: 0.15 }), N('Niệm Nhanh', 'Đánh nhanh hơn 8%', 3, { aspd: 0.08 }), N('Tụ Phép', 'Mỗi giây không dùng chiêu, chiêu kế tiếp mạnh thêm 10%, tối đa 80%', 1, { hoard: 0.1 }),
    N('Chiêu R', 'Mở chiêu R. Mỗi cấp sau thêm 25% sát thương', 3, { r: 1 }), N('Dư Âm', 'Chiêu R dài thêm 1 giây. Thiên thạch thì thêm 1 viên', 2, { rt: 1 }), N('Ma Lực', 'Thêm 10% sát thương', 3, { dmg: 0.1 }), N('Huyết Chú', 'Chiêu R đang hồi vẫn tung được bằng cách trả 35% máu', 1, { blood: 0.35 })] }
]
export const xpNeed = lv => Math.round(10 + 5 * (lv - 1) + 0.35 * (lv - 1) ** 2)
export const emptyTree = () => Array(12).fill(0), emptyBag = () => Array(ITEMS.length + 1 + WINGS.length).fill(0)
export const canLearn = (role, ranks, i) => Number.isInteger(i) && i >= 0 && i < 12 && ranks[i] < TREES[role].nodes[i].max && (i % 4 === 0 || ranks[i - 1] > 0)
// Tổng chỉ số của một người: cây kỹ năng + đồ đã mua + vũ khí đang cầm
export function statsOf(role, ranks, bag = [], w = 0) {
  const s = { arm: 0, qdur: 0, thorn: 0, undying: 0, e: 0, r: 0, stun: 0, hp: 0, quake: 0, dmg: 0, leech: 0, rush: 0, aspd: 0, pierce: 0, crit: 0, multi: 0, chill: 0, rng: 0, shatter: 0, qn: 0, shrap: 0, bhp: 0, bcost: 0, cdr: 0, fort: 0, bomb: 0, cluster: 0, ttl: 0, last: 0, aura: 0, heal: 0, ward: 0, wide: 0, qwide: 0, echo: 0, hoard: 0, blood: 0, rt: 0, lend: 0, bolts: 0, shock: 0, spd: 0, gath: 0, ghost: 0, poison: 0, sure: 0, hide: 0, exec: 0, regen: 0 }
  const plus = (st, n) => { for (const k in st) s[k] += st[k] * n }
  TREES[role].nodes.forEach((n, i) => plus(n.st, ranks[i])); bag.forEach((n, i) => { if (ITEMS[i]) plus(ITEMS[i].st, n) }); if (bag[WORN]) plus(WINGS[bag[WORN] - 1].st, tier(bag[WORN + bag[WORN]])); plus(arms(role, w).st || {}, 1)
  s.w = w; s.cdr = Math.min(0.5, s.cdr); s.arm = Math.min(0.6, s.arm); return s
}
// Mọi con số của một chiêu. Luật chơi và bảng mô tả cùng đọc từ đây nên không bao giờ lệch nhau. dmg là sức mạnh chiêu (Game.power)
export function calc(role, k, s, dmg) {
  const S = arms(role, s.w).skills[k], rank = [1, s.e, s.r][k] || 1, top = k > 0 && rank >= 3, up = 1 + 0.25 * (rank - 1), o = { ...S.v, ...(top ? S.top : null), op: S.op, rank, top, cd: S.cd * (1 - s.cdr) }, pw = dmg * up
  if (o.m) o.dmg = pw * o.m
  if (o.sm) o.splash = pw * o.sm
  if (o.bm) o.boom = pw * o.bm
  if (o.burn) o.burn *= pw
  const op = S.op, area = v => { if (o.r && !['shots', 'homing', 'vault', 'wave', 'ray', 'snipe'].includes(op)) o.r *= v; if (o.blast) o.blast *= v; if (o.wide) o.wide *= v; if (o.area) o.area *= v }
  if (op === 'shots' || op === 'homing' || op === 'snipe') o.r *= 1 + s.rng
  if (k === 0) { if (o.t && op !== 'dash' && op !== 'roots') o.t += s.qdur; if (o.n && role === 1) o.n += s.qn; if (o.heal) { o.heal += s.heal; o.ward = (o.ward || 0) + s.ward } area(1 + s.qwide) }
  if (k === 1) {
    if (o.heal) o.heal *= up
    area((s.quake ? 1.4 : 1) * (1 + s.bomb) * (1 + s.wide))
    if (role === 0) { o.stun = (o.stun || 0) + s.stun; o.again = s.quake ? o.dmg * 0.7 : 0 }
    if (o.chill) o.chill += s.chill
    if (s.cluster) o.n = 3
  }
  if (k === 2) {
    if (o.t) o.t += s.ttl + s.hide + s.rt
    if (op === 'meteor') o.n += s.rt
    if (op === 'reap') o.r *= 1 + s.hide * 0.15
    if (s.last) o.last = pw * (op === 'firewall' ? 1.8 : 4)
    if (s.bolts) o.n += op === 'bolts' ? s.bolts : s.bolts / 2
    if (s.shock) o.stun = s.shock * (op === 'bolts' ? 1 : 0.35)
    if (op === 'hide') o.mult = 2 + rank
  }
  return o
}
// Đổi các con số thành dòng chữ để so cấp này với cấp sau
const num = (v, d = 0) => String(+v.toFixed(d)).replace('.', ',')
export function facts(role, k, s, dmg) {
  const c = calc(role, k, s, dmg), per = c.every && c.dmg, o = []
  if (c.dmg) o.push(['Sát thương', num(c.dmg) + (per ? ` mỗi ${num(c.every, 2)} giây` : '')])
  if (c.after) o.push(['Giáo mọc', `${num(c.dmg * c.after)} mỗi 0,3 giây`])
  if (c.boom) o.push(['Nổ', num(c.boom)])
  if (c.exec) o.push(['Chết ngay', `dưới ${num(c.exec * 100)}% máu`])
  if (c.last) o.push(['Nổ khi hết giờ', num(c.last)])
  if (c.again) o.push(['Đợt hai', num(c.again)])
  if (c.burn) o.push(['Lửa cháy', `${num(c.burn)} mỗi 0,5 giây`])
  if (c.splash) o.push(['Nổ lan', num(c.splash)])
  if (c.mult) o.push(['Nhát chém kế', `gấp ${c.mult} lần`])
  if (c.heal) o.push(['Hồi máu', num(c.heal) + (per ? ` mỗi ${num(c.every, 1)} giây` : '')])
  if (c.leech) o.push(['Hút máu', `${num(c.leech * 100)}%`])
  if (c.fix) o.push(['Sửa', `${num(c.fix * 100)}% độ bền`])
  if (c.op === 'dash') o.push(['Tốc độ', `thêm ${c.fast}%`])
  if (c.op === 'frenzy') o.push(['Tốc độ bắn', 'gấp 2 lần'])
  if (c.op === 'rage') o.push(['Sát thương nhóm', 'thêm 30%'])
  if (c.n > 1 || c.op === 'shots' || c.op === 'bolts') o.push([{ bolts: 'Mục tiêu', turret: 'Số trụ', line: 'Số nhịp', firewall: 'Cột lửa', bounce: 'Số lần nảy', combo: 'Số nhát', raise: 'Lính xương', orbit: 'Số búa', storm: 'Tia mỗi nhịp', drain: 'Mục tiêu', mark: 'Mục tiêu', meteor: 'Thiên thạch' }[c.op] || 'Số lượng', num(c.n) + (c.waves > 1 && c.op === 'shots' ? ' x 2 đợt' : '')])
  if (c.balls) o.push(['Cầu lửa', num(c.balls)])
  if (c.chain) o.push(['Sét lan', `${c.chain} quái`])
  if (c.stun) o.push(['Choáng', `${num(c.stun, 1)} giây`])
  if (c.chill) o.push(['Làm chậm', `${num(c.chill, 1)} giây`])
  if (c.t) o.push(['Kéo dài', `${num(c.t, 1)} giây`])
  if (c.knock) o.push(['Đẩy lùi', `${num(c.knock / 20, 1)}m`])
  if (c.r && c.r < 1e3) o.push([['bomb', 'rain', 'holy', 'hole', 'roots', 'oil', 'snare', 'leap', 'rescue', 'meteor', 'mark'].includes(c.op) ? 'Bán kính' : 'Tầm', `${num(c.r / 20)}m`])
  o.push(['Hồi chiêu', `${num(c.cd, 1)} giây`]); return o
}
// Mô tả ô cộng chỉ số theo cấp: con số đầu tiên trong câu nhân với số cấp
export const grown = (n, rank) => n.note.replace(/\d+(,\d+)?/, v => num(parseFloat(v.replace(',', '.')) * rank, 1))

// Hình ngắm của chiêu để vẽ lên đất: self quanh mình, line đường thẳng, cone hình quạt, spot thả xuống một chỗ. Có s.aim là chiêu thả chỗ
const LINE = { shots: 1, homing: 1, vault: 1, line: 1, charge: 1, ball: 1, twister: 1, wave: 1, snipe: 1, ray: 1, decoy: 1, combo: 1, bounce: 1 }
export function shape(role, w, k, c) {
  const S = arms(role, w).skills[k], op = S.op; if (S.aim) return { k: 'spot', max: S.aim, r: c.area || c.r || 40, wall: op === 'firewall' ? c.n * c.r * (c.n > 4 ? 0.55 : 0.75) : 0 }
  if (c.arc) return { k: 'cone', r: c.r, arc: c.arc }
  if (!LINE[op] || c.ring) return { k: 'self', r: c.r || 50 }
  if (op === 'shots' && c.n > 3 || op === 'homing' || op === 'vault') return { k: 'cone', r: c.r > 600 ? 420 : c.r, arc: (c.n - 1) * c.gap / 2 + 0.05 }
  return { k: 'line', r: op === 'charge' ? 270 : op === 'decoy' ? c.far : op === 'line' ? c.n * c.r * 1.05 + 40 : op === 'combo' ? c.r + c.n * 40 : c.v && c.t ? c.v * c.t : c.r, w: c.wide || (op === 'shots' ? 14 : op === 'line' || op === 'charge' || op === 'combo' ? c.r : op === 'bounce' ? 20 : c.r / 2) }
}
