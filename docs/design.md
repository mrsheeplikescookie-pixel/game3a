# Thiết kế: một hệ thống, nhiều game (2D + 3D)

Ngày 2026-12-23. Trạng thái: chờ duyệt.

## Mục đích

Bạn sẽ vibecode nhiều game khác nhau trong thư mục này. Phần chung chỉ viết một lần, để thêm game mới vừa tiện vừa tốn ít token.

**Đạt khi:**
- Thêm một game mới chỉ cần một lệnh và sửa trong một thư mục.
- Claude làm game mới chỉ phải đọc `CLAUDE.md` và thư mục game đó, không phải đọc `core/` hay game khác.
- Game 2D và 3D dùng chung điều khiển, âm thanh, menu và lưu điểm.

**Không làm:** chơi nhiều người qua mạng, bảng xếp hạng online, tài khoản, quảng cáo, đóng gói lên Steam hoặc kho ứng dụng.

**Coi là hỏng nếu:** `CLAUDE.md` dài quá một trang, hoặc phải sửa `core/` mỗi lần làm game mới.

## Các cách đã cân nhắc

| Cách | Được | Mất |
|---|---|---|
| Lõi tự viết + Three.js | Ít token nhất, không cần build | Vật lý chỉ ở mức cơ bản |
| **Phaser + Three.js + Vite (bạn chọn)** | Phaser có sẵn vật lý, tilemap, hiệu ứng, hợp game 2D lớn | Hai thư viện viết khác nhau, thêm bước build |
| Three.js cho cả hai | Một cách vẽ duy nhất | Game 2D dài dòng và nặng hơn |

Để giảm phần mất của cách đã chọn: menu, điểm số, tạm dừng và nút cảm ứng làm bằng HTML phủ lên trên khung game. Nhờ vậy chúng chỉ viết một lần và chạy được với cả Phaser lẫn Three.js.

## Cấu trúc

```
games/
  CLAUDE.md            API của lõi và quy tắc, tối đa một trang
  index.html           sảnh chọn game
  new.mjs              lệnh tạo game mới từ mẫu
  core/
    input.ts           bàn phím và cảm ứng, chung cho 2D và 3D
    sfx.ts             âm thanh tạo bằng code
    save.ts            lưu điểm cao trên máy, tách riêng từng game
    ui.ts              điểm số, menu, tạm dừng, thua, chơi lại
    2d.ts              nối Phaser với phần chung
    3d.ts              nối Three.js với phần chung: camera, ánh sáng, bóng, va chạm hộp
  templates/2d, 3d     mẫu tối giản để lệnh tạo game chép ra
  games/<tên>/
    meta.json          tên hiển thị, mô tả, loại 2d hoặc 3d
    game.ts            luật chơi
```

## Cách hoạt động

- **Mỗi game chỉ viết hai hàm:** `create` (dựng màn) và `update` (chạy mỗi khung hình). Lõi truyền vào một đối tượng `g` gồm điều khiển, âm thanh, điểm, kết thúc ván và lưu.
- **Vẫn dùng được toàn bộ Phaser hoặc Three.js** qua `g`. Lõi không bọc lại hai thư viện này.
- **Sảnh tự nhận game mới** bằng cách quét thư mục `games/`, không cần sửa danh sách.
- **Tải theo nhu cầu:** mở game 2D không tải Three.js, mở game 3D không tải Phaser.
- **Vật lý:** 2D dùng Arcade có sẵn trong Phaser. 3D dùng va chạm hộp trong lõi. Game 3D nào cần vật lý thật thì tự nạp Rapier.

## Lệnh

| Lệnh | Việc |
|---|---|
| `npm run dev` | Chạy và xem ngay khi sửa |
| `npm run new ten-game 3d` | Tạo game mới từ mẫu |
| `npm run check` | Bắt lỗi kiểu dữ liệu trước khi mở trình duyệt |
| `npm run build` | Xuất ra `dist/`, đưa lên hosting tĩnh nào cũng chạy |

## Quy tắc tiết kiệm token (ghi trong CLAUDE.md)

1. Chỉ đọc thư mục của game đang làm.
2. Cần thứ lõi chưa có thì viết ngay trong game. Khi game thứ hai cũng cần thì mới chuyển vào `core/`.
3. File game quá 300 dòng thì tách ra, để lần sửa sau chỉ đọc phần liên quan.
4. Chạy `npm run check` trước, rồi mới mở trình duyệt.
5. Hình khối và âm thanh tạo bằng code, trừ khi bạn đưa file.
6. Với game 2D, đọc hướng dẫn Phaser 4 có sẵn trong `node_modules/phaser/skills/`, chỉ mở phần đang cần. Phaser 4 khác Phaser 3 ở nhiều chỗ và Claude dễ viết nhầm kiểu cũ.

## Những lựa chọn tôi tự quyết

- **Phaser 4.3.0, Three.js 0.188.0, Vite 8.4.5**, khóa đúng phiên bản để game cũ không hỏng khi thư viện cập nhật.
- **TypeScript** thay vì JavaScript: lỗi hiện ra bằng một dòng chữ, rẻ hơn nhiều so với dò lỗi trong trình duyệt.
- **Giao diện tiếng Việt**, chơi được trên máy tính và điện thoại.
- **Hai game mẫu** để chứng minh khung chạy được: một game 2D hứng đồ rơi, một game 3D chạy né vật cản.
- **Tạo kho git trong `games/`** để hoàn tác khi vibecode hỏng. Chỉ commit khi bạn yêu cầu.
- `sap final.docx` giữ nguyên, không đụng tới.

## Kiểm tra trước khi bàn giao

- `npm run check` và `npm run build` không lỗi.
- Mở sảnh, chơi cả hai game mẫu đến lúc thua, chơi lại, điểm cao vẫn còn sau khi tải lại trang.
- Thử cỡ màn hình điện thoại với nút cảm ứng.
- Mở game 2D không thấy tải Three.js, và ngược lại.
- Chạy lệnh tạo game mới, game hiện ra ở sảnh mà không sửa gì thêm.
