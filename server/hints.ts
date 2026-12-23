/**
 * Câu tả cho bot. Mỗi dòng: từ đầu của cặp: câu đúng cho cả hai từ; câu đúng cho cả hai | riêng từ đầu | riêng từ sau.
 * Thêm cặp mới vào words.ts thì thêm một dòng ở đây; thiếu dòng thì bot tả chung chung.
 */
const RAW = `Trà sữa trân châu: Uống nhiều là mất ngủ; Chiều nào cũng có người rủ đặt | Có thứ dai dai để nhai | Tỉnh ngủ liền
Phở bò: Ăn sáng là hợp nhất; Nước dùng quyết định tất cả | Sợi dẹt, nước trong | Có vị cay và mùi sả
Bánh mì: Cầm tay ăn được luôn; Bữa sáng của người vội | Vỏ giòn rụm | Trắng tròn, phải hấp
Bún chả: Đặc sản miền Bắc; Ăn trưa no căng | Có thịt nướng than | Mùi của nó gây tranh cãi
Cơm tấm: Bữa trưa quen thuộc; Ăn kèm nước chấm và dưa leo | Có sườn nướng và chả | Có con hai chân trong đĩa
Bánh xèo: Phải cuốn rau mới ngon; Đổ bột vào khuôn nóng | To bằng cái chảo | Nhỏ xíu, ăn một miếng
Nem rán: Cuốn lại rồi chấm; Món khai vị quen thuộc | Vàng giòn, nhiều dầu | Tươi mát, không cần chiên
Bánh chưng: Mỗi năm rộ lên một lần; Gói bằng lá, nấu rất lâu | Hình vuông | Hình trụ dài
Xôi: Làm từ gạo; Ăn một chút là no lâu | Dẻo và dính tay | Hay mang theo khi đi xa
Mì tôm: Cuối tháng hay ăn; Sợi khô, chế nước sôi | Ba phút là xong | Sợi trong, ăn không sợ béo
Lẩu: Đi đông mới vui; Trời lạnh ăn là nhất | Phải có nồi nước sôi giữa bàn | Ăn xong áo ám khói
Pizza: Tròn và cắt miếng; Món ăn vặt nhiều phô mai | Gốc từ nước Ý | Bán ở vỉa hè Đà Lạt
Sầu riêng: Trái to, vỏ sần; Mùi rất nồng | Nhiều khách sạn cấm mang vào | Có nhiều múi vàng và xơ
Xoài: Chín thì vàng; Xanh thì làm gỏi | Chấm mắm đường là hết ý | Nhiều hạt đen nhỏ
Dưa hấu: Mùa hè ăn cho mát; Trái tròn, nhiều nước | Ruột đỏ hạt đen | Vỏ có vân như tấm lưới
Cam: Nhiều vitamin C; Có múi, vị chua ngọt | Hay vắt lấy nước | Nhỏ hơn, bóc vỏ dễ
Chuối: Trái vàng ở xứ nóng; Hay có trên mâm trái cây | Khỉ rất thích | Có mắt và gai
Bia: Uống vào là nói nhiều; Uống rồi thì đừng lái xe | Có bọt, uống với đá | Rót chén nhỏ, uống cay họng
Trà đá: Bán đầy vỉa hè; Rẻ mà giải khát | Quán cơm hay cho miễn phí | Ngọt lịm, có máy ép
Sinh tố: Làm từ trái cây; Tốt cho da | Đặc sệt, phải xay | Loãng, bỏ hết bã
Kem: Ăn cho mát; Trẻ con mê lắm | Để lâu là chảy | Có đậu và nước cốt dừa
Trứng vịt lộn: Có vỏ, phải bóc; Bán ở xe đẩy buổi tối | Người nước ngoài nhìn là sợ | Nhỏ xíu, ăn chục trái chưa no
Nước mắm: Bếp nhà nào cũng có; Mặn, dùng để chấm | Làm từ cá | Làm từ đậu nành
Tương ớt: Màu đỏ, đựng trong chai; Chấm đồ chiên | Ăn nhiều là chảy nước mắt | Trẻ con ăn được, hơi chua
Ốc: Có vỏ cứng; Quán nhậu nào cũng bán | Phải dùng tăm để khều | Hấp sả là mở miệng
Tôm: Hải sản có vỏ; Có người ăn vào là dị ứng | Cong cong, lột vỏ đuôi | Đi ngang và có càng
Gà rán: Món nhiều dầu mỡ; Có cánh mà nằm trên đĩa | Bột giòn bên ngoài | Da bóng, treo trong tủ kính
Khoai tây chiên: Ăn hoài không dừng được; Giòn và mặn | Chấm tương cà khi còn nóng | Mở gói ra toàn không khí
Sô cô la: Ngọt, trẻ con thích; Ăn nhiều là sâu răng | Hơi đắng, dễ chảy | Nhiều màu, nhai dai dai
Sữa chua: Làm từ sữa; Phải để tủ lạnh | Hũ nhỏ, tốt cho tiêu hóa | Kéo sợi được
Cháo: Người ốm hay ăn; Phải húp khi còn nóng | Nấu từ gạo cho nhừ | Món khai vị ở tiệc cưới
Mắm tôm: Mùi khó quên; Ăn xong phải đánh răng | Màu tím, đánh sủi bọt | Hay ăn với bún miền Trung
Sếp: Người giao việc cho mình; Thấy là phải ngồi nghiêm chỉnh | Có phòng riêng | Vẫn phải báo cáo lên trên
Họp online: Có khi kéo dài vô tận; Nhiều người nghe mà không hiểu | Quên tắt mic là xong đời | Phải ngồi chung một phòng
Email: Mở máy ra là thấy một đống; Dùng để trao đổi công việc | Có tiêu đề và chữ ký | Gửi xong thấy chữ đã xem
Deadline: Nghe là đau đầu; Sếp hỏi hoài | Tới sát mới làm | Cuối quý mới tính đạt hay không
Lương: Ai cũng mong; Về là hết liền | Tháng nào cũng có | Mỗi năm một lần
Tăng ca: Mất thời gian riêng; Nghe sếp nói là buồn | Trời tối mà chưa được về | Người ta đi chơi còn mình đi làm
Nghỉ phép: Hôm đó không lên công ty; Phải báo trước với sếp | Để dành đi du lịch | Có khi cần giấy bác sĩ
Máy in: Hay hư đúng lúc cần; Đụng tới giấy và mực | Bấm từ máy tính là chạy | Đặt tờ gốc lên mặt kính
Thang máy: Đi lên đi xuống mỗi ngày; Tòa nhà cao nào cũng có | Hay bị kẹt lúc 8 giờ sáng | Đi xong là thở dốc
Phòng nhân sự: Liên quan tới tiền lương; Nhân viên nào cũng phải ghé | Người phỏng vấn mình đầu tiên | Suốt ngày đòi hóa đơn
Thực tập sinh: Mới vô nên còn rụt rè; Hay bị nhờ việc vặt | Thường còn đi học | Hai tháng nữa mới biết ở hay đi
Thẻ nhân viên: Có tên mình trên đó; Hình chữ nhật nhỏ | Đeo ở cổ, quẹt cửa | Đưa cho khách khi gặp lần đầu
Ghế văn phòng: Dùng để đặt mông; Ngồi lâu là lười đứng dậy | Có bánh xe, xoay được | Êm và dài, nằm được
Máy lạnh: Mùa hè không thể thiếu; Chạy bằng điện để cho mát | Cả phòng cãi nhau vì nhiệt độ | Có cánh quay vòng vòng
Bút bi: Dùng để viết; Hay bị đồng nghiệp mượn luôn | Có mực, bấm tách tách | Viết sai thì tẩy được
Giấy nhớ: Dùng để ghi chép; Để trên bàn làm việc | Dán đầy màn hình | Nhiều trang, có bìa
Đi trễ: Sếp mà thấy là mệt; Liên quan tới giờ giấc | Đổ thừa kẹt xe | Lén xách ba lô đi trước
Phỏng vấn: Đứng trước người khác mà run; Phải chuẩn bị kỹ | Bị hỏi điểm yếu là gì | Phải có slide
Khách hàng: Người ngoài công ty; Phải nói chuyện lịch sự | Luôn luôn đúng | Ký hợp đồng để cùng có lợi
Máy pha cà phê: Góc pantry nào cũng có; Mọi người tụ tập quanh nó | Sáng nào cũng xếp hàng chờ | Bấm vòi đỏ coi chừng bỏng
Ăn trưa văn phòng: Khoảnh khắc mong chờ trong ngày; Cả nhóm rủ nhau chọn món | Câu hỏi khó: hôm nay ăn gì | Có bánh ngọt lúc 3 giờ
Tiệc tất niên: Cả công ty tham gia; Kiểu gì cũng có người say | Có rút thăm trúng thưởng | Phải mang vali theo
Đơn xin nghỉ việc: Viết xong không dám gửi; Đưa cho sếp mà tim đập mạnh | Gửi xong là bàn giao | Mong có thêm tiền
Excel: Dân văn phòng ngày nào cũng mở; Thuộc bộ của Microsoft | Toàn ô vuông và công thức | Dùng khi thuyết trình
Laptop: Dùng để làm việc; Có màn hình và bàn phím | Gập lại bỏ ba lô | Nặng, để cố định một chỗ
Chuột: Để trên bàn, cạnh máy tính; Tay chạm vào cả ngày | Bấm trái bấm phải | Nhiều nút có chữ
Tai nghe: Dùng để nghe nhạc; Có loại không dây | Đeo vào là khỏi nghe ai gọi | Mở lên hàng xóm cũng nghe
Wi-Fi: Mất nó là hoang mang; Để vào mạng | Vô quán là hỏi mật khẩu | Ra đường vẫn xài, tốn dung lượng
Mật khẩu: Không được cho ai biết; Dùng để đăng nhập | Quên hoài phải đặt lại | Sáu số, hết hạn rất nhanh
Sạc dự phòng: Cứu tinh khi hết pin; Hay bị mượn | Bỏ túi mang đi được | Phải tìm ổ cắm
Điện thoại: Có màn hình cảm ứng; Trẻ con đòi xem hoài | Lúc nào cũng trong túi quần | To hơn, xem phim đã mắt
Tivi: Xem bóng đá chung; Màn hình lớn | Phòng khách nhà nào cũng có | Phải tắt đèn mới rõ
Đồng hồ: Đeo ở tay; Quà tặng phổ biến | Nhìn để biết trễ chưa | Chỉ để làm đẹp thôi
Facebook: Lướt là quên giờ; Ai cũng có tài khoản | Có nút thích và nhóm chat | Toàn video ngắn
YouTube: Xem video giải trí; Mở lên là thức khuya | Hay bị quảng cáo chen vào | Trả tiền tháng, xem phim bộ
Livestream: Nghe người ta nói cả tiếng; Cần mic tốt | Phát trực tiếp, chốt đơn | Nghe lúc lái xe được
Selfie: Liên quan tới khuôn mặt; Chụp xong ít khi ưng | Giơ tay cao lên | Nền xanh, dán hồ sơ
Shipper: Chạy ngoài đường cả ngày; Hay gọi điện cho mình | Đứng dưới sảnh chờ mình xuống | Chở mình phía sau
Xe máy: Hai bánh; Phải đội mũ bảo hiểm | Đổ xăng mỗi tuần | Chạy êm ru, phải cắm sạc
Xe buýt: Đi chung với nhiều người; Có trạm dừng | Sinh viên hay đi, giá rẻ | Chạy dưới lòng đất
Máy bay: Ở trên trời; Có phi công | Phải ra sân bay sớm | Cánh quạt quay trên đầu
Tàu hỏa: Đi đường xa; Tết là cháy vé | Chạy trên đường ray | Có giường nằm, dừng trạm nghỉ
Ô tô: Bốn bánh trở lên; Cần bằng lái | Đi mưa không ướt, gia đình hay mua | Chở hàng rất nặng
Mũ bảo hiểm: Đội trên đầu; Che nắng một chút | Không có là bị phạt | Có lưỡi phía trước
Kẹt xe: Đặc sản thành phố lớn; Lý do đi làm trễ | Tiếng còi inh ỏi | Mưa lớn là bị
Đèn đỏ: Đang chạy phải dừng lại; Gặp nhiều khi đi đường | Đếm ngược từng giây | Phải trả tiền mới qua
Cây xăng: Ghé vào khi đang đi đường; Liên quan tới xe | Giá lên xuống là xếp hàng | Ra về bóng loáng
Vỉa hè: Nơi có nhiều quán ăn; Chỗ để đi bộ | Nằm cạnh lòng đường | Xe hơi không vào nổi
Hà Nội: Thành phố lớn và đông; Có sân bay quốc tế | Có mùa đông lạnh | Nóng quanh năm
Đà Lạt: Đi để săn mây; Nhớ mang áo ấm | Thành phố ngàn hoa | Có nóc nhà Đông Dương
Đà Nẵng: Thành phố biển miền Trung; Hè là đông khách | Có cây cầu phun lửa | Đi lặn ngắm san hô, có tháp Bà
Phú Quốc: Đảo ở miền Nam; Phải bay hoặc đi tàu | Có nước mắm và hồ tiêu | Nơi có nhà tù lịch sử
Vịnh Hạ Long: Di sản thiên nhiên; Phải đi thuyền tham quan | Hàng ngàn đảo đá trên biển | Hang động rất lớn
Hội An: Phố cổ miền Trung; Khách tây rất thích | Đêm rằm thả đèn | Có lăng tẩm và cung điện
Biển: Mặc đồ bơi; Hè là muốn tới | Nước mặn, có sóng | Có mùi clo
Núi: Phải leo lên; Lên cao gió mát | Có đỉnh cao chót vót | Thoai thoải, dễ đi
Khách sạn: Ở khi đi du lịch; Đặt phòng qua mạng | Có lễ tân và đánh giá sao | Như ở nhà người quen
Cắm trại: Ra ngoài thiên nhiên; Đi cùng nhóm bạn | Ngủ trong lều | Trải bạt ăn rồi về
Siêu thị: Đi mua đồ ăn; Cuối tuần rất đông | Có xe đẩy và máy lạnh | Phải biết trả giá
Cửa hàng tiện lợi: Mua đồ lặt vặt; Gần nhà | Mở cửa suốt đêm | Mua thiếu được, cô chủ quen
Bệnh viện: Tới khi không khỏe; Có mùi thuốc | Có giường và phòng cấp cứu | Đưa toa là bán
Rạp chiếu phim: Mua vé theo ghế; Vào là phải im lặng | Có bắp rang | Diễn viên đứng ngay trước mặt
Thư viện: Rất nhiều kệ sách; Mọt sách thích tới | Mượn xong phải trả | Phải trả tiền mới mang về
Phòng gym: Tới để vận động; Ra về đẫm mồ hôi | Đóng tiền cả năm rồi bỏ | Cần hai đội
Trường học: Nơi để học; Có thầy cô và bảng | Có trống và đồng phục | Học buổi tối, nói tiếng nước ngoài
Chung cư: Nhiều người ở; Đóng tiền hàng tháng | Có thang máy và ban quản lý | Sinh viên hay ở, phòng nhỏ
Công viên: Cuối tuần dắt con đi; Nhiều cây xanh | Người già tập thể dục | Mua vé vào xem thú
Ngân hàng: Nơi giữ tài sản; Có bảo vệ đứng canh | Lấy số chờ tới lượt | Ngày vía Thần Tài là đông
Quán net: Đi với bạn bè; Trả tiền theo giờ | Toàn học sinh trốn học | Ai cũng nghĩ mình hát hay
Spa: Tới để đẹp hơn; Nằm hoặc ngồi cho người ta làm | Thư giãn, có mùi tinh dầu | Có gương lớn và kéo
Chó: Thú cưng phổ biến; Bốn chân, có lông | Mừng khi chủ về | Tự coi mình là chủ
Gà: Có lông vũ; Nuôi lấy trứng | Gáy lúc sáng sớm | Bơi được
Trâu: Bốn chân, có sừng; Ăn cỏ ngoài đồng | Màu đen, thích ngâm bùn | Cho sữa
Voi: To và nặng; Sống ở xứ nóng | Có vòi | Miệng rất rộng, ngâm nước suốt ngày
Hổ: Thú săn mồi; Họ nhà mèo mà rất lớn | Có vằn | Có bờm
Khỉ: Leo cây giỏi; Rất giống người | Nhỏ, thích chuối | Lông màu cam, to
Cá mập: Rất lớn, sống ở biển; Gặp khi bơi là hết hồn | Răng nhọn hoắt | Phun nước lên trời
Cá sấu: Bò sát, da sần; Bốn chân, đuôi dài | Da làm túi đắt tiền | Hay bò trong vườn
Rắn: Dài và không chân; Trơn, khó bắt | Có loại có độc | Nấu cháo rất ngon
Ếch: Nhảy và kêu khi mưa; Hồi nhỏ là nòng nọc | Làm món chiên bơ | Da sần, là cậu ông trời
Bướm: Có cánh, bay trong vườn; Trẻ con hay rượt | Hồi nhỏ là sâu | Bay thấp thì mưa
Muỗi: Nhỏ mà phiền; Bay vo ve | Chích ngứa | Đậu vào đồ ăn
Gián: Ở nhà bếp dơ; Thấy là la lên | Biết bay thì càng sợ | Gặm nhấm, có đuôi
Ong: Sống theo bầy, có con chúa; Rất siêng năng | Làm ra mật | Tha đồ ăn thành hàng
Thỏ: Nhỏ, dễ thương; Hai răng cửa | Tai dài, ăn cà rốt | Đuôi xù, giữ hạt dẻ
Chim bồ câu: Biết bay, có mỏ; Đậu trên mái nhà | Biểu tượng hòa bình | Nhỏ xíu, kêu ríu rít
Gấu trúc: To mà nhìn muốn ôm; Có nguy cơ tuyệt chủng | Ăn tre cả ngày | Sống trên băng
Khủng long: Chưa ai thấy ngoài đời; To, có đuôi và vảy | Hóa thạch trong bảo tàng | Biết phun lửa
Bóng đá: Đá bằng chân; Có thủ môn | Mười một người mỗi đội | Sân nhỏ trong nhà
Cầu lông: Dùng vợt; Có lưới ở giữa | Quả có lông vũ | Bóng nỉ màu vàng
Bóng rổ: Chơi bằng tay; Cao là có lợi | Ném vào vòng | Đập qua lưới
Bơi lội: Phải xuống nước; Mặc đồ bơi | Có kiểu ếch, kiểu sải | Đứng trên ván
Chạy bộ: Tốt cho tim; Chỉ cần đôi giày | Mệt đứt hơi | Người lớn tuổi cũng làm được
Yoga: Giúp tâm trí nhẹ nhàng; Hít vào thở ra | Uốn dẻo trên thảm | Ngồi im nhắm mắt
Cờ vua: Đấu trí hai người; Có quân vua và mã | Bàn 64 ô trắng đen | Các bác hay đánh ở công viên
Boxing: Đánh nhau có luật; Tập để tự vệ | Đeo găng, có võ đài | Có đai đen
Câu cá: Cần kiên nhẫn; Mang chiến lợi phẩm về | Ngồi im cả buổi bên hồ | Cần súng hoặc bẫy
Nhảy dây: Tập giảm mỡ bụng; Trẻ con cũng chơi | Nhảy liên tục | Xoay hông
Bác sĩ: Mặc áo trắng; Làm ở bệnh viện | Chữ viết khó đọc | Hay tiêm và đo huyết áp
Giáo viên: Dạy người khác; Phải kiên nhẫn | Đứng lớp mấy chục em | Đến tận nhà kèm riêng
Ca sĩ: Cầm mic trên sân khấu; Có nhiều fan | Giọng cao vút | Nói nhanh có vần
Diễn viên: Phải ăn hình; Hay lên bìa tạp chí | Học thoại, khóc theo yêu cầu | Đi trên sàn, cao ráo
Cảnh sát: Mặc đồng phục; Giữ an ninh | Có quyền phạt mình | Ngồi trước cổng giữ xe
Luật sư: Làm việc ở tòa; Thuộc rất nhiều điều luật | Cãi giỏi | Gõ búa
Đầu bếp: Làm ở nhà hàng; Giờ ăn là bận nhất | Đứng trước lửa cả ngày | Bưng món ra bàn
Nông dân: Dậy từ rất sớm; Phụ thuộc thời tiết | Trồng lúa | Ra khơi bằng thuyền
Phi công: Đi làm trên trời; Đồng phục đẹp | Ngồi trong buồng lái | Nhắc mình thắt dây an toàn
Họa sĩ: Làm nghệ thuật bằng hình; Cần con mắt thẩm mỹ | Dùng cọ và màu | Bấm một cái là xong
Nhà báo: Làm việc với chữ nghĩa; Sợ sai chính tả | Chạy ra hiện trường | Ngồi sửa bài người khác
Lập trình viên: Làm trong ngành phần mềm; Suốt ngày nói về bug | Viết code | Tìm lỗi của người khác
Thợ cắt tóc: Làm đẹp cho người khác; Khách ngồi trước gương | Cầm kéo và tông đơ | Có cọ và phấn
Thầy bói: Nửa tin nửa ngờ; Nhìn là biết có chiêu | Xem chỉ tay | Lôi thỏ từ trong nón
Siêu nhân: Mặc đồ bó đi cứu người; Có phim chiếu rạp | Bay được, có áo choàng | Bắn tơ
Tôn Ngộ Không: Đi thỉnh kinh; Đồ đệ của Đường Tăng | Có gậy như ý | Ham ăn, mê gái
Thạch Sanh: Truyện cổ tích Việt; Chàng trai rất khỏe | Có đàn thần và niêu cơm | Cưỡi ngựa sắt
Tấm Cám: Cô gái bị dì ghẻ ghét; Mất một chiếc giày | Có ông Bụt và con cá | Có xe bí ngô
Doraemon: Nhân vật hoạt hình Nhật; Tuổi thơ của nhiều người | Có túi thần kỳ | Phóng điện
Ma cà rồng: Đã chết mà vẫn đi lại; Bị cắn là thành giống nó | Sợ tỏi và ánh nắng | Đi chậm, thích ăn não
Nàng tiên cá: Chuyện cổ tích có hoàng tử; Hãng Disney làm phim | Có đuôi | Bị kim đâm vào tay
Ông già Noel: Mỗi năm xuất hiện một lần; Cuối năm mới gặp | Đi xe tuần lộc | Cưỡi cá chép
Tết Nguyên Đán: Tính theo lịch âm; Cả nhà sum họp | Được nghỉ dài | Rước đèn phá cỗ
Giáng Sinh: Lễ từ phương Tây; Trang trí rất đẹp | Có cây thông | Hóa trang thành ma
Valentine: Tặng hoa cho phái nữ; Quên là to chuyện | Có sô cô la, tháng 2 | Mẹ và cô giáo cũng được tặng
Sinh nhật: Có bánh kem; Mời bạn bè tới dự | Thổi nến | Phải đi phong bì
Lì xì: Nhận thì vui; Mở ra mới biết bên trong | Bao đỏ đầu năm | Gói giấy, thắt nơ
Pháo hoa: Buổi tối mới đẹp; Nhiều màu, ai cũng chụp ảnh | Nổ trên trời | Treo ở Hội An
Hoa mai: Nở vào dịp Tết; Nhà nào cũng chưng | Màu vàng, miền Nam | Màu hồng, miền Bắc
Hoa hồng: Bó lại đem tặng; Rất nhiều người thích | Có gai | Luôn quay về một phía
Người yêu cũ: Từng rất thân thiết; Biết nhiều bí mật của mình | Gặp lại là ngại | Say là gọi nó tới chở
Mẹ chồng: Có sau khi cưới; Phải khéo ăn nói | Nàng dâu nào cũng lo | Con rể nào cũng lo
Hàng xóm: Ở rất gần mình; Hát karaoke là khổ mình | Cách nhau một bức tường | Chia tiền nhà với mình
Crush: Nghĩ tới là tim đập; Nhắn tin mà chờ trả lời | Người ta chưa biết mình thích | Đi đâu cũng có đôi
Nụ hôn: Thể hiện tình cảm; Làm khi thương nhau | Dùng môi | Dùng hai tay
Ghen tuông: Hay gặp khi yêu; Làm mặt lạnh | Do có người thứ ba | Phải dỗ mới hết
Trà xanh: Các chị em rất cảnh giác; Xuất hiện là có chuyện | Tỏ ra ngây thơ | Từng quen anh ấy
Bàn chải đánh răng: Dùng mỗi sáng; Để trong nhà tắm | Ba tháng thay một lần | Dùng cho tóc
Dầu gội: Có bọt và mùi thơm; Đựng trong chai, để nhà tắm | Dùng cho tóc | Dùng cho da
Khăn tắm: Dùng để lau; Mềm và thấm nước | Phơi khô dùng lại | Xài một lần rồi bỏ
Gối: Ở trên giường; Mềm, ôm là buồn ngủ | Kê đầu | Mùa đông trùm kín
Tủ lạnh: Đồ điện to trong nhà; Màu trắng hoặc xám, hình hộp | Mở ra coi có gì ăn | Quay vòng vòng, rung ầm ầm
Nồi cơm điện: Đồ điện trong bếp; Cắm điện, bấm nút rồi chờ | Có nút nhảy khi chín | Làm món giòn ít béo
Đũa: Dùng khi ăn; Cầm bằng tay, gắp thức ăn | Phải đủ đôi | Có mấy răng nhọn
Dao: Đồ bén, để xa trẻ em; Dùng để cắt | Có cán, dùng trên thớt | Có hai lưỡi, xỏ ngón tay
Chổi: Dọn nhà cần tới; Làm sạch sàn | Phù thủy cưỡi | Cắm điện, kêu to
Gương: Bằng kính, dễ vỡ; Phải lau thường xuyên | Soi thấy chính mình | Nhìn ra ngoài đường
Nến: Cúp điện là đi tìm; Phát ra ánh sáng | Chảy ra khi cháy | Cần pin
Ô: Trời xấu là cần; Hay quên ở quán | Cầm trên tay, xòe ra | Mặc lên người
Dép tổ ong: Mang ở chân; Có đủ cỡ số | Nhiều lỗ, rất rẻ | Có dây buộc, để chạy
Áo dài: Mặc trông lịch sự; Đi sự kiện hay mặc | Trang phục truyền thống | Có cổ và hàng nút
Quần jean: Mặc nửa dưới; Có túi | Vải dày, màu xanh | Mặc ở nhà cho mát
Cà vạt: Đàn ông đi làm hay đeo; Dài, quà tặng bố | Thắt ở cổ | Giữ cho quần khỏi tụt
Kính râm: Đeo trên mắt; Có gọng | Đi biển đeo cho ngầu | Gỡ ra là không thấy gì
Son môi: Phái nữ hay mang theo; Tặng bạn gái là hợp lý | Có hàng trăm màu đỏ | Xịt lên cổ tay
Túi xách: Đựng đồ mang theo; Có dây đeo | Hàng hiệu rất đắt | Đeo hai vai
Ví tiền: Mất là hoảng; Dùng khi thanh toán | Cuối tháng xẹp lép | Quẹt trước trả sau
Nhẫn: Trang sức quý; Cầu hôn hay cưới đều dùng | Đeo ở ngón tay | Đeo ở cổ
Mưa: Rơi từ trên trời; Làm trời lạnh hơn | Không có ô là ướt | Trắng xóa, Việt Nam hiếm thấy
Mặt trời: Ở trên trời, hình tròn; Trái đất liên quan tới nó | Nhìn thẳng là chói | Có lúc tròn lúc khuyết
Cầu vồng: Nhiều màu trên bầu trời; Thấy là chụp ảnh liền | Có sau cơn mưa | Phải tới gần Bắc Cực
Bão: Gió rất mạnh; Thiên tai đáng sợ | Được đặt tên và số | Xoáy như cái phễu
Động đất: Thiên tai từ lòng đất; Nhật Bản hay gặp | Nhà rung lắc | Phun ra đá nóng chảy
Giấc mơ: Có khi đang ngủ; Tỉnh dậy là quên | Có khi được trúng số | Giật mình toát mồ hôi
Ngủ trưa: Nhắm mắt nghỉ ngơi; Chuông reo cũng không muốn dậy | Gục trên bàn làm việc | Chỉ có vào cuối tuần
Vé số: Mua để mong giàu; Thường là mất tiền | Chiều dò kết quả | Xanh đỏ nhấp nháy trên bảng
Trà chanh: Uống ở quán vỉa hè; Giới trẻ hay gọi | Chua chua ngọt ngọt | Có vị mặn lạ miệng
Đàn guitar: Nhạc cụ, học khó lắm; Dùng ngón tay để chơi | Sáu dây, ôm vào lòng | Phím trắng phím đen
Rạp xiếc: Đưa trẻ con đi chơi; Phải mua vé, rất vui | Có chú hề và thú | Có cầu trượt
Búp bê: Đồ chơi của bé gái; Có thể ôm đi ngủ | Có váy và tóc vàng | Lông mềm, tặng người yêu
Lego: Đồ chơi rèn trí não; Nhiều mảnh nhỏ | Đạp trúng là khóc | Ghép thành một bức tranh
Ma sói: Chơi theo nhóm; Mất tình bạn như chơi | Đêm xuống tất cả nhắm mắt | Đánh bài có lá cộng bốn`

export interface Hints { shared: string[]; own: [string, string] }
export const HINTS = new Map<string, Hints>(RAW.split('\n').map(line => {
  const cut = line.indexOf(': ')
  const [shared, a, b] = line.slice(cut + 2).split('|').map(x => x.trim())
  return [line.slice(0, cut), { shared: shared.split(';').map(x => x.trim()), own: [a, b] }]
}))
