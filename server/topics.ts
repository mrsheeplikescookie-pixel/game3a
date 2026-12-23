import type { Topic } from '../shared/types.ts'

/** `say`: câu mẫu cho bot, xếp từ mức thấp nhất tới cao nhất. */
const t = (ask: string, low: string, high: string, ...say: string[]): Topic & { say: string[] } => ({ ask, low, high, say })

export const TOPICS = [
  t('Độ đáng sợ khi nhận tin nhắn này từ sếp', 'chill', 'muốn nghỉ việc ngay', 'Cuối tuần vui vẻ nhé em', 'Trưa nay anh mời cả phòng', 'Em rảnh không, hỏi chút', 'File hôm qua em gửi chưa mở được', 'Lát vào phòng anh nói chuyện riêng', 'Nhân sự sẽ liên hệ em trong hôm nay'),
  t('Độ vô lý của lý do đi làm trễ', 'hợp lý', 'xạo trắng trợn', 'Em bị kẹt xe', 'Xe em thủng lốp', 'Thang máy đông quá em chờ', 'Con mèo ngồi lên chìa khóa', 'Em quên hôm nay là thứ hai', 'Em bị UFO bắt đi một lúc'),
  t('Độ khó chịu của đồng nghiệp này', 'dễ thương', 'muốn đổi chỗ ngồi', 'Hay mời cả phòng ăn bánh', 'Thỉnh thoảng mượn bút quên trả', 'Gõ phím rất to', 'Họp nào cũng hỏi thêm một câu', 'Ăn mắm tôm tại bàn', 'Nhận hết công của người khác'),
  t('Độ giàu của người làm việc này', 'cháy túi', 'tỷ phú', 'Ăn mì gói từ ngày mười', 'Săn mã giảm giá năm nghìn', 'Trưa nào cũng gọi trà sữa', 'Đổi điện thoại mỗi năm', 'Mua xe hơi trả thẳng', 'Mua đảo để nuôi mèo'),
  t('Độ quê khi chuyện này xảy ra ở công ty', 'không ai để ý', 'chuyển thành phố sống', 'Mang hai chiếc vớ khác màu', 'Gọi nhầm tên đồng nghiệp', 'Vấp té trước cửa thang máy', 'Quên tắt mic lúc càm ràm', 'Gửi nhầm tin nói xấu sếp cho sếp', 'Chiếu nhầm ảnh riêng lúc thuyết trình'),
  t('Độ ngon của món ăn trưa', 'nuốt không nổi', 'ăn xong muốn khóc', 'Cơm nguội hôm kia', 'Mì gói chế nước chưa sôi', 'Cơm hộp dưới sảnh', 'Bún chả đầu hẻm', 'Lẩu Thái đi cả nhóm', 'Tiệc hải sản công ty trả tiền'),
  t('Độ lãng mạn của câu tỏ tình', 'phũ', 'cưới liền', 'Ê, quen không thì nói', 'Hết người rồi nên anh chọn em', 'Đi trà sữa với anh nha', 'Có em ngày nào cũng vui', 'Anh để dành cả tuổi trẻ cho em', 'Dưới trời sao anh quỳ xuống trao nhẫn'),
  t('Độ mệt của một ngày làm việc', 'như đi chơi', 'cần truyền nước', 'Sếp đi công tác cả ngày', 'Chỉ có một cuộc họp ngắn', 'Trả lời mail tới trưa', 'Họp liên tục không kịp ăn', 'Khách đổi yêu cầu lúc năm giờ', 'Tăng ca tới sáng rồi mất file'),
  t('Độ nguy hiểm của con vật khi gặp trong văn phòng', 'dễ thương', 'nhảy cửa sổ thoát thân', 'Một con cá vàng', 'Con mèo đi lạc', 'Con gián biết bay', 'Bầy ong trong pantry', 'Con rắn dưới gầm bàn', 'Con cá sấu trong thang máy'),
  t('Độ khó của việc sếp nhờ', 'dễ ợt', 'bất khả thi', 'Tắt giùm cái đèn', 'In giúp hai tờ giấy', 'Đặt phòng họp giờ cao điểm', 'Làm slide trong một tiếng', 'Làm logo nổi bật mà tối giản', 'Xong dự án một năm trước thứ sáu'),
  t('Độ sến của bài đăng Facebook', 'bình thường', 'nổi da gà', 'Hôm nay trời đẹp', 'Cà phê một mình', 'Cảm ơn đời mỗi sớm mai', 'Có những ngày chỉ muốn im lặng', 'Nếu có kiếp sau vẫn chọn em', 'Anh là không khí, em là lá phổi'),
  t('Độ đau của tai nạn này', 'không cảm giác', 'gọi cấp cứu', 'Bị giấy lướt qua tay', 'Muỗi chích', 'Cắn trúng lưỡi', 'Đập ngón út vào chân bàn', 'Đạp trúng Lego lúc nửa đêm', 'Té cầu thang ba tầng'),
  t('Độ xịn của món quà sinh nhật', 'thà đừng tặng', 'khóc vì hạnh phúc', 'Cây bút in logo công ty', 'Đôi vớ', 'Cái ly sứ', 'Tai nghe không dây', 'Chuyến du lịch nước ngoài', 'Một căn hộ sát biển'),
  t('Độ ồn của nơi này', 'nghe tiếng muỗi', 'điếc tai', 'Thư viện lúc sáng sớm', 'Phòng ngủ buổi trưa', 'Quán cà phê vắng', 'Văn phòng lúc mười giờ', 'Quán nhậu tối thứ bảy', 'Ngồi cạnh loa kẹo kéo đám cưới'),
  t('Độ phi lý của lý do chia tay', 'thông cảm được', 'tức hộc máu', 'Hai đứa ở quá xa nhau', 'Không hợp tính', 'Anh nhắn tin chậm', 'Em ăn hành còn anh thì không', 'Thầy bói nói kỵ tuổi', 'Anh chọn con game'),
  t('Độ khỏe mạnh của lối sống này', 'báo động đỏ', 'sống trăm tuổi', 'Ngày ba ly trà sữa, thức tới sáng', 'Bữa nào cũng gà rán', 'Cuối tuần mới đi bộ', 'Tập gym được hai buổi', 'Ăn rau và ngủ sớm', 'Dậy năm giờ chạy mười cây số'),
  t('Độ nổi tiếng', 'chỉ mẹ biết', 'cả thế giới biết', 'Con mèo nhà tui', 'Anh bán bánh mì đầu hẻm', 'Hoa khôi trường cấp ba', 'TikToker một triệu theo dõi', 'Ca sĩ hát ở sân vận động', 'Cầu thủ đoạt quả bóng vàng'),
  t('Độ đáng tin của lời hứa', 'đừng tin', 'chắc như đinh', 'Mai tui bắt đầu giảm cân', 'Năm phút nữa tui tới', 'Hôm nào rảnh cà phê nha', 'Cuối tháng tui trả tiền', 'Mai tui nộp bài đúng giờ', 'Mẹ hứa nấu cơm chờ con'),
  t('Độ lạnh', 'nóng chảy mỡ', 'đóng băng', 'Giữa trưa hè trên mặt đường', 'Trong bếp quán nướng', 'Phòng quạt ngày mưa', 'Phòng họp máy lạnh mười sáu độ', 'Đà Lạt lúc nửa đêm', 'Tắm nước đá ở Nam Cực'),
  t('Độ hữu ích khi lạc trên đảo hoang', 'mang chi vậy', 'cứu mạng', 'Thẻ nhân viên', 'Bộ bài', 'Cái gối ôm', 'Áo mưa', 'Con dao', 'Điện thoại vệ tinh đầy pin'),
  t('Độ gây nghiện', 'làm một lần là chán', 'bỏ không nổi', 'Đọc hợp đồng', 'Rửa chén', 'Chơi xếp hình', 'Ăn khoai tây chiên', 'Lướt video lúc nửa đêm', 'Nhắn tin với crush'),
  t('Độ đáng sợ của âm thanh lúc ba giờ sáng', 'ngủ tiếp', 'hồn lìa khỏi xác', 'Tiếng mưa rơi', 'Tiếng tủ lạnh kêu', 'Tiếng mèo hoang gào', 'Tiếng gõ cửa', 'Tiếng bước chân trong nhà', 'Tiếng ai gọi tên mình dưới giường'),
  t('Độ phù hợp của trang phục khi đi phỏng vấn', 'bị mời ra về', 'nhận ngay', 'Đồ bơi', 'Bộ đồ khủng long', 'Quần đùi dép lê', 'Áo thun quần jean', 'Áo sơ mi ủi phẳng', 'Vest may đo đúng size'),
  t('Độ căng thẳng', 'như đi spa', 'tim ngừng đập', 'Nằm võng nghe nhạc', 'Tưới cây', 'Chờ đèn đỏ', 'Chờ kết quả phỏng vấn', 'Sếp đứng sau lưng nhìn màn hình', 'Lỡ xóa dữ liệu của cả công ty'),
] as const
