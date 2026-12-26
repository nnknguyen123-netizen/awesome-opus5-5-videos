// Vai, vũ khí, chiêu và cây kỹ năng.
// Mỗi vai có 3 vũ khí. Vũ khí quyết định cách đánh thường, chỉ số cộng trừ và bộ 3 chiêu Q E R.
// Chiêu: op là cách hoạt động (xem Game.skill), v là số liệu gốc, top là phần thay đổi khi lên cấp 3, m là hệ số nhân sát thương.
const K = (name, icon, op, cd, note, v, perk, top, aim) => ({ name, icon, op, cd, note, v, perk, top, aim })
export const ROLES = [
  { key: 'tank', name: 'Hiệp Sĩ', job: 'Đỡ đòn', hp: 180, spd: 160, weapons: [
    { name: 'Kiếm và Khiên', pro: 'Trâu nhất nhóm, giữ chân quái', con: 'Sát thương vừa phải', dmg: 16, cd: 0.55, reach: 80, arc: 1.2, st: { arm: 0.1 }, skills: [
      K('Khiêu Khích', 'shield', 'taunt', 14, 'Ép quái xung quanh đánh mình, giảm nửa sát thương nhận vào', { r: 260, t: 4 }),
      K('Dậm Đất', 'quake', 'slam', 9, 'Nện nứt đất quanh mình, gây sát thương và làm choáng', { m: 2.2, r: 130, stun: 1.4 }, 'Nứt đất rộng hơn 20%', { r: 156 }),
      K('Lốc Kiếm', 'whirl', 'whirl', 13, 'Xoay kiếm chém liên tục mọi hướng', { m: 0.9, every: 0.3, r: 100, t: 3 }, 'Lốc xoáy hút quái lại gần', { pull: 1 })] },
    { name: 'Rìu Chiến', pro: 'Bổ rất đau, quét rộng cả đám', con: 'Đánh chậm, nhận thêm 12% sát thương', dmg: 28, cd: 0.88, reach: 98, arc: 1.8, spdx: 0.96, st: { arm: -0.12 }, pow: 18, skills: [
      K('Gầm Thét', 'skull', 'rage', 16, 'Cả nhóm ở gần đánh mạnh hơn 30%', { r: 300, t: 6 }),
      K('Bổ Núi', 'axe', 'line', 9, 'Bổ rìu xẻ đất thành một đường dài trước mặt', { m: 2.4, n: 3, r: 78, stun: 0.9 }, 'Đường nứt dài thêm 2 nhịp', { n: 5 }),
      K('Xoáy Máu', 'whirl', 'whirl', 14, 'Xoay rìu cực mạnh, mỗi nhát hồi một ít máu', { m: 1.25, every: 0.36, r: 125, t: 2.6, leech: 0.05 }, 'Hút quái vào vòng xoáy', { pull: 1 })] },
    { name: 'Thương Dài', pro: 'Đâm rất xa, xuyên cả hàng, đánh được từ sau tường', con: 'Góc đâm hẹp, dễ bị vây', dmg: 17, cd: 0.5, reach: 142, arc: 0.42, hpx: 0.92, st: { crit: 0.08 }, skills: [
      K('Xung Phong', 'spear', 'charge', 8, 'Lao thẳng tới, húc văng quái trên đường và dựng khiên', { m: 2, r: 64, t: 2 }),
      K('Hoành Tảo', 'arc', 'slam', 8, 'Quét thương một vòng, hất văng quái ra xa', { m: 1.8, r: 150, stun: 0.5, knock: 95 }, 'Rộng hơn 20%', { r: 180 }),
      K('Vạn Thương', 'rain', 'rain', 14, 'Thương ánh sáng đâm lên liên tục từ dưới đất', { m: 0.85, every: 0.32, r: 105, t: 3.2, look: 'spear' }, 'Quái trong vùng bị chậm', { chill: 0.8 }, 260)] }] },
  { key: 'archer', name: 'Cung Thủ', job: 'Đánh xa', hp: 90, spd: 168, weapons: [
    { name: 'Cung Dài', pro: 'Bắn xa, cân bằng', con: 'Máu ít', dmg: 14, cd: 0.5, shot: 560, range: 400, skills: [
      K('Mưa Tên', 'arrow', 'shots', 9, 'Bắn một chùm tên ra phía trước', { m: 1.3, n: 9, r: 420, gap: 0.1, v: 560, look: 6 }),
      K('Tên Băng', 'frost', 'shots', 8, 'Mũi tên xuyên cả hàng quái và làm chậm', { m: 3, n: 1, r: 520, gap: 0.2, v: 620, look: 3, pierce: 99, chill: 2.5 }, 'Bắn 3 mũi băng cùng lúc', { n: 3 }),
      K('Bão Tên', 'rain', 'rain', 16, 'Trút tên xuống một vùng', { m: 0.75, every: 0.35, r: 95, t: 4, look: 'rain' }, 'Quái trong vùng tên bị chậm', { chill: 0.8 }, 380)] },
    { name: 'Nỏ Liên Thanh', pro: 'Xả tên không ngừng, dọn bầy đông', con: 'Tầm ngắn, từng mũi yếu', dmg: 6.2, cd: 0.17, shot: 640, range: 300, spread: 0.07, spdx: 0.95, pow: 14, skills: [
      K('Xả Nỏ', 'arrow', 'shots', 8, 'Bắn dồn một loạt tên dày đặc', { m: 0.75, n: 16, r: 340, gap: 0.045, v: 680, look: 6, pierce: 1 }),
      K('Lựu Đạn Băng', 'frost', 'bomb', 9, 'Ném quả băng nổ tung, đóng băng cả vùng', { m: 2, r: 110, chill: 2.5, stun: 0.6, look: 'ice' }, 'Rộng hơn 25%', { r: 138 }, 300),
      K('Cuồng Xạ', 'crit', 'frenzy', 16, 'Tốc độ bắn tăng gấp đôi', { t: 4, fast: 2 }, 'Tên xuyên thêm 1 quái', { pierce: 1 })] },
    { name: 'Súng Hỏa Mai', pro: 'Một phát cực mạnh, xuyên 3 quái, xa nhất', con: 'Nạp đạn lâu, chạy chậm', dmg: 46, cd: 1.25, shot: 950, range: 540, pierce: 2, spdx: 0.9, pow: 15, look: 8, skills: [
      K('Đạn Chùm', 'fanshot', 'shots', 8, 'Nổ một chùm đạn cận chiến, hất văng quái', { m: 1.5, n: 10, r: 230, gap: 0.09, v: 800, look: 8, pierce: 1, knock: 26 }),
      K('Đạn Hàn Băng', 'frost', 'shots', 9, 'Viên đạn nổ tung khi trúng, làm chậm cả đám', { m: 1.6, n: 1, r: 520, gap: 0.16, v: 700, look: 3, blast: 105, bm: 2.4, chill: 2.5 }, 'Bắn 2 viên', { n: 2 }),
      K('Pháo Kích', 'bomb', 'rain', 17, 'Gọi pháo dội xuống một vùng rộng', { m: 1.9, every: 0.6, r: 125, t: 3.6, look: 'mortar' }, 'Mỗi loạt làm choáng nhẹ', { stun: 0.35 }, 420)] }] },
  { key: 'builder', name: 'Thợ Rèn', job: 'Xây dựng', hp: 125, spd: 163, weapons: [
    { name: 'Búa Rèn', pro: 'Sửa mạnh nhất, bom lửa đau', con: 'Đánh gần, tầm ngắn', dmg: 15, cd: 0.6, reach: 74, arc: 1.2, skills: [
      K('Sửa Gấp', 'hammer', 'repair', 15, 'Hồi nửa độ bền cho công trình gần đó', { r: 260, fix: 0.5 }),
      K('Bom Lửa', 'bomb', 'bomb', 7, 'Ném bom nổ một vùng', { m: 3.6, r: 85, look: 'bomb' }, 'Bom để lại lửa cháy 3 giây', { burn: 0.45 }, 260),
      K('Lò Lửa', 'flame', 'turret', 18, 'Dựng một lò tự phun lửa', { m: 0.75, n: 1, t: 14, b: 3 }, 'Lò phun 2 cầu lửa mỗi lần', { balls: 2 }, 120)] },
    { name: 'Súng Phun Lửa', pro: 'Thiêu cả bầy đứng sát nhau', con: 'Tầm rất ngắn, phải đứng gần', dmg: 5, cd: 0.14, shot: 330, range: 175, spread: 0.2, pierce: 6, hpx: 1.12, pow: 15, look: 9, skills: [
      K('Hàn Nhanh', 'hammer', 'repair', 8, 'Sửa nhanh công trình gần đó, hồi chiêu ngắn', { r: 220, fix: 0.28 }),
      K('Thùng Dầu', 'flame', 'bomb', 8, 'Ném thùng dầu, nổ xong cháy lan 3 giây', { m: 1.9, r: 100, burn: 0.6, look: 'bomb' }, 'Lửa cháy mạnh gấp rưỡi', { burn: 0.9 }, 260),
      K('Tường Lửa', 'wall', 'firewall', 16, 'Dựng một bức tường lửa chắn ngang trước mặt', { m: 0.7, every: 0.5, n: 4, r: 48, t: 7 }, 'Lửa làm quái chậm lại', { chill: 0.6 }, 200)] },
    { name: 'Cờ Lê Sấm Sét', pro: 'Sét lan 3 quái, làm trụ bắn nhanh gấp đôi', con: 'Từng con đánh không đau', dmg: 11, cd: 0.55, chain: 3, range: 220, pow: 15, skills: [
      K('Nạp Điện', 'bolt', 'overcharge', 15, 'Trụ ở gần bắn nhanh gấp đôi và được sửa một ít', { r: 320, t: 6, fix: 0.15 }),
      K('Cầu Điện', 'orb', 'bomb', 8, 'Ném cầu điện nổ, làm choáng cả vùng', { m: 2.2, r: 95, stun: 1.6, look: 'zap' }, 'Choáng lâu thêm 0,8 giây', { stun: 2.4 }, 280),
      K('Trụ Sét', 'tower', 'turret', 18, 'Dựng trụ phóng sét lan qua nhiều quái', { m: 0.95, n: 1, t: 13, b: 4, chain: 3 }, 'Sét lan 5 quái', { chain: 5 }, 120)] }] },
  { key: 'medic', name: 'Tư Tế', job: 'Hồi máu', hp: 100, spd: 166, weapons: [
    { name: 'Gậy Thánh', pro: 'Hồi máu tốt nhất, đánh xa', con: 'Mỏng, sát thương thấp', dmg: 10, cd: 0.55, shot: 430, range: 330, look: 1, skills: [
      K('Hồi Sinh', 'cross', 'heal', 14, 'Hồi máu và đỡ dậy đồng đội gần đó', { heal: 50, r: 240 }),
      K('Vòng Thánh', 'sun', 'holy', 13, 'Vùng sáng hồi máu cho đồng đội, thiêu đốt quái', { m: 0.9, heal: 6, every: 0.5, r: 115, t: 5 }, 'Vòng rộng hơn 25%', { r: 144 }, 250),
      K('Thiên Phạt', 'bolt', 'bolts', 12, 'Gọi sét đánh những quái gần nhất', { m: 3.2, n: 5, r: 340 }, 'Sét lan sang quái đứng cạnh', { sm: 1.2 })] },
    { name: 'Chùy Thánh', pro: 'Trâu, đánh trúng thì hồi máu cả nhóm quanh mình', con: 'Phải áp sát, không đánh xa', dmg: 18, cd: 0.6, reach: 82, arc: 1.3, hpx: 1.35, mend: 2, pow: 13, skills: [
      K('Khiên Thánh', 'shield', 'heal', 13, 'Hồi máu, đỡ dậy và che chắn cả nhóm 3 giây', { heal: 32, r: 220, ward: 3 }),
      K('Hào Quang Chiến', 'sun', 'holy', 13, 'Vòng sáng đi theo mình, vừa đốt quái vừa hồi máu', { m: 1.05, heal: 4, every: 0.5, r: 125, t: 5, follow: 1 }, 'Vòng rộng hơn 20%', { r: 150 }),
      K('Búa Công Lý', 'hammer', 'bolts', 12, 'Ba cây búa ánh sáng nện xuống quái mạnh nhất', { m: 4.6, n: 3, r: 300, sm: 1.6, big: 1 }, 'Nện thêm 1 búa', { n: 4 })] },
    { name: 'Sách Cấm', pro: 'Nguyền cả bầy, hút máu, sát thương cao', con: 'Chiêu Q tốn máu của mình, hồi cho nhóm ít hơn', dmg: 11, cd: 0.42, shot: 400, range: 340, look: 7, hpx: 0.95, st: { leech: 0.05 }, pow: 13, skills: [
      K('Hiến Tế', 'drop', 'heal', 11, 'Mất 15% máu của mình để hồi mạnh cho đồng đội và đỡ họ dậy', { heal: 60, r: 260, cost: 0.15 }),
      K('Vùng Nguyền', 'skull', 'holy', 12, 'Vùng tối làm quái chậm và nhận thêm 30% sát thương', { m: 0.95, every: 0.5, r: 120, t: 5, chill: 0.8, curse: 1 }, 'Vùng rộng hơn 25%', { r: 150 }, 300),
      K('Đoàn Linh Hồn', 'ghost', 'bolts', 12, 'Thả linh hồn cắn xé nhiều quái, hút máu về', { m: 2, n: 8, r: 380, leech: 0.2, dark: 1 }, 'Thêm 4 linh hồn', { n: 12 })] }] },
  { key: 'scout', name: 'Sát Thủ', job: 'Trinh sát', hp: 95, spd: 205, weapons: [
    { name: 'Song Đao', pro: 'Chém rất nhanh, ám sát mục tiêu lớn', con: 'Tầm ngắn, máu ít', dmg: 12, cd: 0.32, reach: 66, arc: 1.1, skills: [
      K('Bứt Tốc', 'boot', 'dash', 8, 'Lao đi rất nhanh. Luôn gom đồ được nhiều hơn', { t: 2, fast: 90 }),
      K('Quạt Dao', 'dagger', 'shots', 8, 'Phóng dao ra mọi hướng', { m: 1.2, n: 12, r: 220, ring: 1, v: 520, look: 4 }, 'Phóng 18 lưỡi dao thay vì 12', { n: 18 }),
      K('Tàng Hình', 'hood', 'hide', 15, 'Quái không thấy mình, nhát chém kế tiếp cực mạnh', { t: 4 }, 'Hồi 30 máu khi ẩn mình', { heal: 30 })] },
    { name: 'Phi Tiêu', pro: 'Ném từ xa, cơ động nhất', con: 'Sát thương thấp, khó hạ quái trâu', dmg: 10, cd: 0.33, shot: 540, range: 280, pierce: 1, look: 4, spdx: 1.04, pow: 12, skills: [
      K('Lướt', 'boot', 'dash', 4, 'Lướt một đoạn ngắn, hồi chiêu rất nhanh', { t: 0.7, fast: 90 }),
      K('Đại Phi Tiêu', 'star', 'shots', 8, 'Ném phi tiêu khổng lồ bay chậm, xuyên mọi quái', { m: 3.4, n: 1, r: 460, gap: 0.3, v: 300, look: 10, pierce: 99, wide: 30 }, 'Ném 3 phi tiêu', { n: 3 }),
      K('Bão Phi Tiêu', 'whirl', 'starstorm', 14, 'Vừa chạy vừa phóng phi tiêu ra khắp nơi', { m: 0.75, every: 0.3, n: 8, r: 260, t: 3 }, 'Mỗi loạt 12 phi tiêu', { n: 12 })] },
    { name: 'Lưỡi Hái', pro: 'Quét rộng nửa vòng, hút máu', con: 'Đánh chậm hơn, chạy chậm hơn', dmg: 23, cd: 0.66, reach: 106, arc: 1.9, spdx: 0.94, st: { leech: 0.05 }, pow: 15, skills: [
      K('Bước Bóng', 'ghost', 'blink', 8, 'Biến mất rồi hiện ra chỗ khác, chém quái quanh đó', { m: 1.8, r: 90 }, '', null, 240),
      K('Trăng Khuyết', 'arc', 'shots', 8, 'Vung ra những vầng trăng xuyên qua cả bầy', { m: 1.5, n: 5, r: 280, gap: 0.2, v: 460, look: 11, pierce: 99, wide: 16 }, 'Thêm 2 vầng trăng', { n: 7 }),
      K('Gặt Hồn', 'scythe', 'whirl', 14, 'Xoay hái gặt mọi thứ xung quanh, hút máu mạnh', { m: 1.05, every: 0.3, r: 130, t: 3, leech: 0.08 }, 'Hút quái lại gần', { pull: 1 })] }] }
]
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
// Cây kỹ năng: 3 nhánh, mỗi nhánh 4 ô, mở lần lượt từ trên xuống. Dùng chung cho mọi vũ khí của vai.
// Ô: [tên, mô tả, cấp tối đa, chỉ số cộng thêm mỗi cấp]
const N = (name, note, max, st) => ({ name, note, max, st })
export const TREES = [
  { cols: ['Thành Lũy', 'Chấn Địa', 'Cuồng Nộ'], nodes: [
    N('Da Sắt', 'Giảm 6% sát thương nhận vào', 3, { arm: 0.06 }), N('Trụ Vững', 'Chiêu Q dài thêm 1 giây', 2, { qdur: 1 }), N('Giáp Gai', 'Quái đánh mình bị phản 8 sát thương', 3, { thorn: 8 }), N('Bất Khuất', 'Đòn chí tử không giết được mình, 60 giây một lần', 1, { undying: 1 }),
    N('Chiêu E', 'Mở chiêu E. Mỗi cấp sau thêm 25% sát thương', 3, { e: 1 }), N('Dư Chấn', 'Chiêu E làm choáng lâu thêm 0,4 giây', 2, { stun: 0.4 }), N('Máu Thép', 'Thêm 10% máu', 3, { hp: 0.1 }), N('Động Đất', 'Chiêu E rộng hơn 40% và nổ thêm một đợt', 1, { quake: 1 }),
    N('Chiêu R', 'Mở chiêu R. Mỗi cấp sau thêm 25% sát thương', 3, { r: 1 }), N('Vũ Khí Nặng', 'Thêm 10% sát thương', 3, { dmg: 0.1 }), N('Khát Máu', 'Hồi máu bằng 4% sát thương gây ra', 3, { leech: 0.04 }), N('Cuồng Phong', 'Chiêu R dài thêm 2 giây, chạy nhanh hơn khi xoay', 1, { gale: 1 })] },
  { cols: ['Thiện Xạ', 'Băng Giá', 'Bão Tố'], nodes: [
    N('Nhanh Tay', 'Bắn nhanh hơn 8%', 3, { aspd: 0.08 }), N('Mũi Xuyên', 'Tên xuyên thêm 1 quái', 2, { pierce: 1 }), N('Chí Mạng', 'Thêm 8% cơ hội gây gấp đôi sát thương', 3, { crit: 0.08 }), N('Tam Tiễn', 'Mỗi lần bắn ra 3 mũi tên', 1, { multi: 1 }),
    N('Chiêu E', 'Mở chiêu E. Mỗi cấp sau thêm 25% sát thương', 3, { e: 1 }), N('Giá Buốt', 'Chiêu E làm chậm lâu thêm 1,5 giây', 2, { chill: 1.5 }), N('Mắt Ưng', 'Bắn xa hơn 10%', 3, { rng: 0.1 }), N('Vỡ Băng', 'Quái bị chậm nhận thêm 35% sát thương', 1, { shatter: 0.35 }),
    N('Chiêu R', 'Mở chiêu R. Mỗi cấp sau thêm 25% sát thương', 3, { r: 1 }), N('Túi Tên Đầy', 'Chiêu Q thêm 2 mũi', 2, { qn: 2 }), N('Đầu Tên Thép', 'Thêm 10% sát thương', 3, { dmg: 0.1 }), N('Tận Diệt', 'Chiêu R rộng hơn 40% và dài thêm 2 giây', 1, { storm: 1 })] },
  { cols: ['Công Sự', 'Thuốc Nổ', 'Lò Rèn'], nodes: [
    N('Đá Tảng', 'Công trình mình xây bền hơn 15%', 3, { bhp: 0.15 }), N('Khéo Tay', 'Xây rẻ hơn 10%', 2, { bcost: 0.1 }), N('Thạo Việc', 'Hồi chiêu nhanh hơn 8%', 3, { cdr: 0.08 }), N('Pháo Đài', 'Trụ gần mình bắn nhanh hơn 50%', 1, { fort: 0.5 }),
    N('Chiêu E', 'Mở chiêu E. Mỗi cấp sau thêm 25% sát thương', 3, { e: 1 }), N('Nhồi Thuốc', 'Chiêu E nổ rộng hơn 20%', 2, { bomb: 0.2 }), N('Búa Nặng', 'Thêm 10% sát thương', 3, { dmg: 0.1 }), N('Bom Chùm', 'Chiêu E ném 3 quả một lần', 1, { cluster: 1 }),
    N('Chiêu R', 'Mở chiêu R. Mỗi cấp sau thêm 25% sát thương', 3, { r: 1 }), N('Dầu Hắc', 'Chiêu R kéo dài thêm 5 giây', 2, { ttl: 5 }), N('Giáp Rèn', 'Giảm 6% sát thương nhận vào', 3, { arm: 0.06 }), N('Song Hỏa', 'Chiêu R tạo ra gấp đôi', 1, { twin: 1 })] },
  { cols: ['Ân Phước', 'Ánh Sáng', 'Phán Xét'], nodes: [
    N('Hào Quang', 'Đồng đội đứng gần hồi thêm 1,5 máu mỗi giây', 3, { aura: 1.5 }), N('Bàn Tay Thánh', 'Chiêu Q hồi thêm 20 máu', 2, { heal: 20 }), N('Bền Bỉ', 'Thêm 10% máu', 3, { hp: 0.1 }), N('Thần Hộ', 'Chiêu Q che chắn cả nhóm, giảm nửa sát thương thêm 3 giây', 1, { ward: 3 }),
    N('Chiêu E', 'Mở chiêu E. Mỗi cấp sau thêm 25% sức mạnh', 3, { e: 1 }), N('Cầu Nguyện', 'Chiêu E dài thêm 1,5 giây', 2, { zdur: 1.5 }), N('Sùng Đạo', 'Hồi chiêu nhanh hơn 7%', 3, { cdr: 0.07 }), N('Thánh Hỏa', 'Chiêu E gây gấp đôi sát thương', 1, { holy: 1 }),
    N('Chiêu R', 'Mở chiêu R. Mỗi cấp sau thêm 25% sát thương', 3, { r: 1 }), N('Sấm Dậy', 'Chiêu R đánh thêm 2 quái', 2, { bolts: 2 }), N('Quyền Năng', 'Thêm 10% sát thương', 3, { dmg: 0.1 }), N('Chấn Lôi', 'Chiêu R làm choáng 1,2 giây', 1, { shock: 1.2 })] },
  { cols: ['Nhanh Nhẹn', 'Lưỡi Dao', 'Bóng Tối'], nodes: [
    N('Chân Gió', 'Chạy nhanh hơn 5%', 3, { spd: 0.05 }), N('Vơ Vét', 'Mỗi lần gom được thêm 1', 2, { gath: 1 }), N('Yếu Huyệt', 'Thêm 8% cơ hội gây gấp đôi sát thương', 3, { crit: 0.08 }), N('Bóng Ma', 'Khi dùng chiêu Q không bị thương và cắt quái chạy qua', 1, { ghost: 1 }),
    N('Chiêu E', 'Mở chiêu E. Mỗi cấp sau thêm 25% sát thương', 3, { e: 1 }), N('Tẩm Độc', 'Nhát chém gây độc 4 máu mỗi giây trong 4 giây', 2, { poison: 4 }), N('Song Đao', 'Đánh nhanh hơn 8%', 3, { aspd: 0.08 }), N('Vũ Điệu Dao', 'Chiêu E phóng thêm một đợt', 1, { volley: 1 }),
    N('Chiêu R', 'Mở chiêu R. Mỗi cấp sau mạnh hơn', 3, { r: 1 }), N('Ẩn Mình', 'Chiêu R dài thêm 1 giây', 2, { hide: 1 }), N('Hút Sinh Lực', 'Hồi máu bằng 4% sát thương gây ra', 3, { leech: 0.04 }), N('Kết Liễu', 'Gây gấp đôi lên quái còn dưới 30% máu', 1, { exec: 1 })] }
]
export const xpNeed = lv => Math.round(10 + 5 * (lv - 1) + 0.35 * (lv - 1) ** 2)
export const emptyTree = () => Array(12).fill(0), emptyBag = () => Array(ITEMS.length).fill(0)
export const canLearn = (role, ranks, i) => Number.isInteger(i) && i >= 0 && i < 12 && ranks[i] < TREES[role].nodes[i].max && (i % 4 === 0 || ranks[i - 1] > 0)
// Tổng chỉ số của một người: cây kỹ năng + đồ đã mua + vũ khí đang cầm
export function statsOf(role, ranks, bag = [], w = 0) {
  const s = { arm: 0, qdur: 0, thorn: 0, undying: 0, e: 0, r: 0, stun: 0, hp: 0, quake: 0, dmg: 0, leech: 0, gale: 0, aspd: 0, pierce: 0, crit: 0, multi: 0, chill: 0, rng: 0, shatter: 0, qn: 0, storm: 0, bhp: 0, bcost: 0, cdr: 0, fort: 0, bomb: 0, cluster: 0, ttl: 0, twin: 0, aura: 0, heal: 0, ward: 0, zdur: 0, holy: 0, bolts: 0, shock: 0, spd: 0, gath: 0, ghost: 0, poison: 0, volley: 0, hide: 0, exec: 0 }
  const plus = (st, n) => { for (const k in st) s[k] += st[k] * n }
  TREES[role].nodes.forEach((n, i) => plus(n.st, ranks[i])); bag.forEach((n, i) => plus(ITEMS[i].st, n)); plus(arms(role, w).st || {}, 1)
  s.w = w; s.cdr = Math.min(0.5, s.cdr); s.arm = Math.min(0.6, s.arm); return s
}
// Mọi con số của một chiêu. Luật chơi và bảng mô tả cùng đọc từ đây nên không bao giờ lệch nhau. dmg là sức mạnh chiêu (Game.power)
export function calc(role, k, s, dmg) {
  const S = arms(role, s.w).skills[k], rank = [1, s.e, s.r][k] || 1, top = k > 0 && rank >= 3, up = 1 + 0.25 * (rank - 1), o = { ...S.v, ...(top ? S.top : null), op: S.op, rank, top, cd: S.cd * (1 - s.cdr) }, pw = dmg * up
  if (o.m) o.dmg = pw * o.m
  if (o.sm) o.splash = pw * o.sm
  if (o.bm) o.boom = pw * o.bm
  if (o.burn) o.burn *= pw
  if (S.op === 'shots') o.r *= 1 + s.rng
  if (k === 0) { if (o.t && S.op !== 'dash') o.t += s.qdur; if (o.n) o.n += s.qn; if (o.heal) { o.heal += s.heal; o.ward = (o.ward || 0) + s.ward } }
  if (k === 1) {
    if (o.heal) o.heal *= up
    if (o.r && S.op !== 'shots') o.r *= (s.quake ? 1.4 : 1) * (1 + s.bomb)
    if (role === 0) { o.stun = (o.stun || 0) + s.stun; o.again = s.quake ? o.dmg * 0.7 : 0 }
    if (o.chill) o.chill += s.chill
    if (o.t) o.t += s.zdur
    if (s.cluster) o.n = 3
    if (s.holy) o.dmg *= 2
    o.waves = s.volley ? 2 : 1
  }
  if (k === 2) {
    if (o.t) o.t += (s.gale ? 2 : 0) + (s.storm ? 2 : 0) + s.ttl + s.hide
    if (s.storm && o.r) o.r *= 1.4
    if (s.twin) o.n *= 2
    if (s.bolts) o.n += s.bolts
    if (s.shock) o.stun = s.shock
    if (S.op === 'hide') o.mult = 2 + rank
  }
  return o
}
// Đổi các con số thành dòng chữ để so cấp này với cấp sau
const num = (v, d = 0) => String(+v.toFixed(d)).replace('.', ',')
export function facts(role, k, s, dmg) {
  const c = calc(role, k, s, dmg), per = c.every && c.dmg, o = []
  if (c.dmg) o.push(['Sát thương', num(c.dmg) + (per ? ` mỗi ${num(c.every, 2)} giây` : '')])
  if (c.boom) o.push(['Nổ', num(c.boom)])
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
  if (c.n > 1 || c.op === 'shots' || c.op === 'bolts') o.push([{ bolts: 'Mục tiêu', turret: 'Số trụ', line: 'Số nhịp', firewall: 'Cột lửa' }[c.op] || 'Số lượng', num(c.n) + (c.waves > 1 && c.op === 'shots' ? ' x 2 đợt' : '')])
  if (c.balls) o.push(['Cầu lửa', num(c.balls)])
  if (c.chain) o.push(['Sét lan', `${c.chain} quái`])
  if (c.stun) o.push(['Choáng', `${num(c.stun, 1)} giây`])
  if (c.chill) o.push(['Làm chậm', `${num(c.chill, 1)} giây`])
  if (c.t) o.push(['Kéo dài', `${num(c.t, 1)} giây`])
  if (c.r) o.push(['Tầm', `${num(c.r / 20)}m`])
  o.push(['Hồi chiêu', `${num(c.cd, 1)} giây`]); return o
}
// Mô tả ô cộng chỉ số theo cấp: con số đầu tiên trong câu nhân với số cấp
export const grown = (n, rank) => n.note.replace(/\d+(,\d+)?/, v => num(parseFloat(v.replace(',', '.')) * rank, 1))
