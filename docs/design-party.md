# Thiết kế: hai game văn phòng chơi online

Ngày 2026-12-23. Trạng thái: chờ duyệt. Hai game này làm trước. Bản này thay phần "không làm chơi mạng" trong `design.md`.

## Mục đích

Đồng nghiệp mở một đường link, vào phòng và chơi lén trong giờ làm, trên máy tính hoặc điện thoại. Bị văng thì vào lại đúng chỗ cũ.

**Không làm:** tài khoản, ghép người lạ, bảng xếp hạng, chat thoại.

## Phần chung cho cả hai game (viết một lần)

- **Phòng:** tạo phòng, gửi link hoặc mã. Chủ phòng chọn game và chỉnh thời gian. Chủ phòng mất mạng thì quyền tự chuyển cho người khác.
- **Tên:** không giới hạn số từ. Tên dài được rút gọn khi hiển thị, chạm vào để xem đủ.
- **Avatar:** tải ảnh lên, tự cắt vuông và thu nhỏ ngay trên máy. Không tải thì có sẵn hình vẽ.
- **Chat bong bóng:** tin nhắn nổi cạnh avatar người gửi, có khung xem lại.
- **Vào lại phòng:** máy nhớ chỗ ngồi. Tải lại trang hay mất mạng vẫn về đúng vai, đúng lượt. Người vắng bị bỏ qua khi hết giờ, ván không bị kẹt. Người mới vào giữa ván thì xem, ván sau chơi.
- **Nút đỏ khẩn cấp:** luôn hiện, bấm nút hoặc phím `Esc`. Cả màn hình thành bảng tính có số liệu và công thức, tiêu đề tab đổi theo, tắt tiếng. Ván vẫn chạy ngầm, có dấu hiệu kín đáo khi tới lượt.

## Ai Là Gián Điệp?

- 3 đến 12 người. Mặc định 1 gián điệp; từ 7 người chọn được 2.
- Chủ phòng chọn kiểu: gián điệp nhận **từ gần giống** (không biết mình là gián điệp) hoặc **trắng tinh**.
- Vòng chơi: xem từ, lần lượt gõ một câu mô tả, thảo luận, bỏ phiếu "sa thải", lật vai.
- Câu mô tả chứa từ khóa bị chặn. Hòa phiếu thì không ai bị sa thải.
- Gián điệp trắng tinh bị bắt được đoán từ một lần, đúng thì thắng.
- Dân thắng khi bắt hết gián điệp. Gián điệp thắng khi số gián điệp bằng số dân còn lại.
- Người bị loại chỉ chat được với nhau.
- Ít nhất 150 cặp từ tiếng Việt theo chủ đề, chủ phòng thêm được cặp riêng.

## Tam Sao Thất Bản

- 3 đến 12 người. Ai cũng viết câu đầu, các cuộn truyền song song nên không ai ngồi chờ.
- Viết, vẽ 30 giây, đoán, vẽ, lặp lại hết vòng. Thời gian chỉnh được.
- Bảng vẽ: màu, cỡ nét, tẩy, đổ màu, hoàn tác; dùng được chuột và ngón tay.
- Hết giờ thì tự nộp phần đang làm. Người vắng để lại trang trống có ghi chú.
- Cuối ván mở cuộn phim từng trang cho cả phòng cùng xem, thả biểu cảm, tải cuộn về thành ảnh.

## Nơi chạy phòng chơi

GitHub Pages chỉ chứa trang web, không giữ được phòng chơi. Cần thêm một nơi chuyển tin giữa các máy.

| Cách | Được | Mất |
|---|---|---|
| **Cloudflare Workers (đề xuất)** | Máy chủ giữ vai và từ khóa nên không soi được. Cả phòng văng hết vẫn vào lại được. Có gói miễn phí | Bạn phải tạo tài khoản Cloudflare |
| Trạm chuyển tin MQTT công cộng | Không cần tài khoản | Máy chủ phòng giữ mọi bí mật, trạm có thể chập chờn, chủ phòng văng dễ mất ván |
| Nối thẳng giữa các máy (WebRTC) | Không cần máy chủ riêng | Mạng công ty hay chặn, chủ phòng văng là mất phòng |

## Lựa chọn tôi tự quyết

- **Không dùng Phaser hay Three.js** cho hai game này: toàn chữ, avatar và nét vẽ, nên HTML và Canvas nhẹ hơn. Khung Phaser + Three.js để dành cho game hành động sau này.
- TypeScript và Vite. Luật chơi nằm ở `server/`, giao diện mỗi game một thư mục.
- Phòng tự xóa, cả avatar và tranh, sau 24 giờ không ai vào.
- Phong cách: vui, nhiều màu, chữ to rõ, chuyển cảnh mượt.

## Kiểm tra trước khi bàn giao

- Kiểm thử tự động cho luật chơi: chia vai, hòa phiếu, điều kiện thắng, truyền cuộn, người vắng.
- Chơi trọn ván mỗi game với nhiều người trong các tab riêng, cả cỡ điện thoại.
- Ngắt mạng và tải lại giữa lượt, phải về đúng chỗ.
- Dữ liệu gửi về máy người chơi không lộ vai hay từ của người khác.
- Sau khi đăng, chơi lại trên đường link thật.
