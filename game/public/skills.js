// Vai và cây kỹ năng. Mỗi vai có 3 nhánh, mỗi nhánh 4 ô, mở lần lượt từ trên xuống.
// Ô: [tên, mô tả, cấp tối đa, chỉ số cộng thêm mỗi cấp]. Ô đầu nhánh 2 và 3 mở chiêu E và R.
const N = (name, note, max, st) => ({ name, note, max, st })
export const ROLES = [
  { key: 'tank', name: 'Hiệp Sĩ', job: 'Đỡ đòn', hp: 180, spd: 160, dmg: 16, cd: 0.55, reach: 80, arc: 1.2, skills: [
    { name: 'Khiêu Khích', cd: 14, note: 'Ép quái xung quanh đánh mình, giảm nửa sát thương trong 4 giây' }, { name: 'Dậm Đất', cd: 9, note: 'Nện nứt đất quanh mình, gây sát thương và làm choáng' }, { name: 'Lốc Kiếm', cd: 13, note: 'Xoay kiếm chém liên tục mọi hướng trong 3 giây' }] },
  { key: 'archer', name: 'Cung Thủ', job: 'Đánh xa', hp: 90, spd: 168, dmg: 14, cd: 0.5, shot: 560, range: 400, skills: [
    { name: 'Mưa Tên', cd: 9, note: 'Bắn một chùm 9 mũi tên ra phía trước' }, { name: 'Tên Băng', cd: 8, note: 'Mũi tên xuyên cả hàng quái và làm chậm' }, { name: 'Bão Tên', cd: 16, note: 'Trút tên xuống một vùng trong 4 giây', aim: 380 }] },
  { key: 'builder', name: 'Thợ Rèn', job: 'Xây dựng', hp: 125, spd: 163, dmg: 15, cd: 0.6, reach: 72, arc: 1.1, skills: [
    { name: 'Sửa Gấp', cd: 15, note: 'Hồi nửa độ bền cho công trình gần đó. Luôn xây rẻ hơn 30%, bền hơn 40%' }, { name: 'Bom Lửa', cd: 7, note: 'Ném bom nổ một vùng', aim: 260 }, { name: 'Lò Lửa', cd: 18, note: 'Dựng một lò tự phun lửa trong 14 giây', aim: 120 }] },
  { key: 'medic', name: 'Tư Tế', job: 'Hồi máu', hp: 100, spd: 166, dmg: 10, cd: 0.55, shot: 430, range: 330, skills: [
    { name: 'Hồi Sinh', cd: 14, note: 'Hồi 50 máu và đỡ dậy đồng đội gần đó' }, { name: 'Vòng Thánh', cd: 13, note: 'Vùng sáng hồi máu cho đồng đội, thiêu đốt quái', aim: 250 }, { name: 'Thiên Phạt', cd: 12, note: 'Gọi sét đánh 5 quái gần nhất' }] },
  { key: 'scout', name: 'Sát Thủ', job: 'Trinh sát', hp: 95, spd: 205, dmg: 12, cd: 0.32, reach: 64, arc: 1.1, skills: [
    { name: 'Bứt Tốc', cd: 8, note: 'Lao đi rất nhanh trong 2 giây. Luôn gom đồ được nhiều hơn' }, { name: 'Quạt Dao', cd: 8, note: 'Phóng 12 lưỡi dao ra mọi hướng' }, { name: 'Tàng Hình', cd: 15, note: 'Quái không thấy mình trong 4 giây, nhát chém kế tiếp gây gấp 3' }] }
]
export const TREES = [
  { cols: ['Thành Lũy', 'Chấn Địa', 'Cuồng Nộ'], nodes: [
    N('Da Sắt', 'Giảm 6% sát thương nhận vào', 3, { arm: 0.06 }), N('Trụ Vững', 'Khiêu Khích dài thêm 1 giây', 2, { qdur: 1 }), N('Giáp Gai', 'Quái đánh mình bị phản 8 sát thương', 3, { thorn: 8 }), N('Bất Khuất', 'Đòn chí tử không giết được mình, 60 giây một lần', 1, { undying: 1 }),
    N('Dậm Đất', 'Mở chiêu E. Mỗi cấp sau thêm 25% sát thương', 3, { e: 1 }), N('Dư Chấn', 'Choáng lâu thêm 0,4 giây', 2, { stun: 0.4 }), N('Máu Thép', 'Thêm 10% máu', 3, { hp: 0.1 }), N('Động Đất', 'Dậm Đất rộng hơn 40% và nổ thêm một đợt', 1, { quake: 1 }),
    N('Lốc Kiếm', 'Mở chiêu R. Mỗi cấp sau thêm 25% sát thương', 3, { r: 1 }), N('Vũ Khí Nặng', 'Thêm 10% sát thương', 3, { dmg: 0.1 }), N('Khát Máu', 'Hồi máu bằng 4% sát thương gây ra', 3, { leech: 0.04 }), N('Cuồng Phong', 'Lốc Kiếm dài thêm 2 giây, chạy nhanh hơn khi xoay', 1, { gale: 1 })] },
  { cols: ['Thiện Xạ', 'Băng Giá', 'Bão Tố'], nodes: [
    N('Nhanh Tay', 'Bắn nhanh hơn 8%', 3, { aspd: 0.08 }), N('Mũi Xuyên', 'Tên xuyên thêm 1 quái', 2, { pierce: 1 }), N('Chí Mạng', 'Thêm 8% cơ hội gây gấp đôi sát thương', 3, { crit: 0.08 }), N('Tam Tiễn', 'Mỗi lần bắn ra 3 mũi tên', 1, { multi: 1 }),
    N('Tên Băng', 'Mở chiêu E. Mỗi cấp sau thêm 25% sát thương', 3, { e: 1 }), N('Giá Buốt', 'Làm chậm lâu thêm 1,5 giây', 2, { chill: 1.5 }), N('Mắt Ưng', 'Bắn xa hơn 10%', 3, { rng: 0.1 }), N('Vỡ Băng', 'Quái bị chậm nhận thêm 35% sát thương', 1, { shatter: 0.35 }),
    N('Bão Tên', 'Mở chiêu R. Mỗi cấp sau thêm 25% sát thương', 3, { r: 1 }), N('Túi Tên Đầy', 'Mưa Tên thêm 2 mũi', 2, { qn: 2 }), N('Đầu Tên Thép', 'Thêm 10% sát thương', 3, { dmg: 0.1 }), N('Tận Diệt', 'Bão Tên rộng hơn 40% và dài thêm 2 giây', 1, { storm: 1 })] },
  { cols: ['Công Sự', 'Thuốc Nổ', 'Lò Rèn'], nodes: [
    N('Đá Tảng', 'Công trình mình xây bền hơn 15%', 3, { bhp: 0.15 }), N('Khéo Tay', 'Xây rẻ hơn 10%', 2, { bcost: 0.1 }), N('Thạo Việc', 'Hồi chiêu nhanh hơn 8%', 3, { cdr: 0.08 }), N('Pháo Đài', 'Trụ gần mình bắn nhanh hơn 50%', 1, { fort: 0.5 }),
    N('Bom Lửa', 'Mở chiêu E. Mỗi cấp sau thêm 25% sát thương', 3, { e: 1 }), N('Nhồi Thuốc', 'Bom nổ rộng hơn 20%', 2, { bomb: 0.2 }), N('Búa Nặng', 'Thêm 10% sát thương', 3, { dmg: 0.1 }), N('Bom Chùm', 'Ném 3 quả bom một lần', 1, { cluster: 1 }),
    N('Lò Lửa', 'Mở chiêu R. Mỗi cấp sau thêm 25% sát thương', 3, { r: 1 }), N('Dầu Hắc', 'Lò cháy lâu thêm 5 giây', 2, { ttl: 5 }), N('Giáp Rèn', 'Giảm 6% sát thương nhận vào', 3, { arm: 0.06 }), N('Song Hỏa', 'Dựng 2 lò một lần', 1, { twin: 1 })] },
  { cols: ['Ân Phước', 'Ánh Sáng', 'Phán Xét'], nodes: [
    N('Hào Quang', 'Đồng đội đứng gần hồi thêm 1,5 máu mỗi giây', 3, { aura: 1.5 }), N('Bàn Tay Thánh', 'Hồi Sinh hồi thêm 20 máu', 2, { heal: 20 }), N('Bền Bỉ', 'Thêm 10% máu', 3, { hp: 0.1 }), N('Thần Hộ', 'Hồi Sinh che chắn cả nhóm, giảm nửa sát thương 3 giây', 1, { ward: 3 }),
    N('Vòng Thánh', 'Mở chiêu E. Mỗi cấp sau thêm 25% sức mạnh', 3, { e: 1 }), N('Cầu Nguyện', 'Vòng Thánh dài thêm 1,5 giây', 2, { zdur: 1.5 }), N('Sùng Đạo', 'Hồi chiêu nhanh hơn 7%', 3, { cdr: 0.07 }), N('Thánh Hỏa', 'Vòng Thánh gây gấp đôi sát thương', 1, { holy: 1 }),
    N('Thiên Phạt', 'Mở chiêu R. Mỗi cấp sau thêm 25% sát thương', 3, { r: 1 }), N('Sấm Dậy', 'Sét đánh thêm 2 quái', 2, { bolts: 2 }), N('Quyền Năng', 'Thêm 10% sát thương', 3, { dmg: 0.1 }), N('Chấn Lôi', 'Sét làm choáng 1,2 giây', 1, { shock: 1.2 })] },
  { cols: ['Nhanh Nhẹn', 'Lưỡi Dao', 'Bóng Tối'], nodes: [
    N('Chân Gió', 'Chạy nhanh hơn 5%', 3, { spd: 0.05 }), N('Vơ Vét', 'Mỗi lần gom được thêm 1', 2, { gath: 1 }), N('Yếu Huyệt', 'Thêm 8% cơ hội gây gấp đôi sát thương', 3, { crit: 0.08 }), N('Bóng Ma', 'Khi Bứt Tốc không bị thương và cắt quái chạy qua', 1, { ghost: 1 }),
    N('Quạt Dao', 'Mở chiêu E. Mỗi cấp sau thêm 25% sát thương', 3, { e: 1 }), N('Tẩm Độc', 'Nhát chém gây độc 4 máu mỗi giây trong 4 giây', 2, { poison: 4 }), N('Song Đao', 'Đánh nhanh hơn 8%', 3, { aspd: 0.08 }), N('Vũ Điệu Dao', 'Quạt Dao phóng thêm một đợt', 1, { volley: 1 }),
    N('Tàng Hình', 'Mở chiêu R. Mỗi cấp sau nhát chém mạnh thêm 100%', 3, { r: 1 }), N('Ẩn Mình', 'Tàng Hình dài thêm 1 giây', 2, { hide: 1 }), N('Hút Sinh Lực', 'Hồi máu bằng 4% sát thương gây ra', 3, { leech: 0.04 }), N('Kết Liễu', 'Gây gấp đôi lên quái còn dưới 30% máu', 1, { exec: 1 })] }
]
export const xpNeed = lv => 6 + 3.6 * (lv - 1)
export const emptyTree = () => Array(12).fill(0)
export const canLearn = (role, ranks, i) => Number.isInteger(i) && i >= 0 && i < 12 && ranks[i] < TREES[role].nodes[i].max && (i % 4 === 0 || ranks[i - 1] > 0)
export function statsOf(role, ranks) {
  const s = { arm: 0, qdur: 0, thorn: 0, undying: 0, e: 0, r: 0, stun: 0, hp: 0, quake: 0, dmg: 0, leech: 0, gale: 0, aspd: 0, pierce: 0, crit: 0, multi: 0, chill: 0, rng: 0, shatter: 0, qn: 0, storm: 0, bhp: 0, bcost: 0, cdr: 0, fort: 0, bomb: 0, cluster: 0, ttl: 0, twin: 0, aura: 0, heal: 0, ward: 0, zdur: 0, holy: 0, bolts: 0, shock: 0, spd: 0, gath: 0, ghost: 0, poison: 0, volley: 0, hide: 0, exec: 0 }
  TREES[role].nodes.forEach((n, i) => { for (const k in n.st) s[k] += n.st[k] * ranks[i] }); return s
}
