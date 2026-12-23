# Giờ Giải Lao: một hệ thống, nhiều game nhóm online

Preact + Vite (GitHub Pages) nói chuyện với một Durable Object cho mỗi phòng (Cloudflare Workers).

## Chỉ đọc phần đang cần
- Sửa một game: `server/<game>.ts` + `web/games/<game>.tsx` + `shared/types.ts`. Không cần đọc phần khác.
- Phòng, chat, vào lại, chủ phòng: `server/room.ts`. Kết nối phía trình duyệt: `web/net.ts`.
- Màn hình bảng tính giả: `web/boss.tsx`, `web/boss.css`.
- Bot trong phòng: `server/bots.ts` (cách chơi), `server/doodle.ts` (tranh). Câu tả của bot: `server/hints.ts`, thêm cặp từ thì thêm một dòng.
- Từ khóa: `server/words.ts`. File dài, chỉ thêm dòng, không cần đọc hết.

## Thêm game mới
1. `shared/types.ts`: thêm tên vào `GameKind`, cài đặt vào `Settings`, kiểu `XxxView` vào `GameView`, tin nhắn mới vào `ClientMsg`.
2. `server/xxx.ts`: một `GameModule` (xem `server/module.ts`, ví dụ ngắn nhất là `server/rank.ts`), rồi thêm một dòng vào `server/games.ts`. Tin nhắn hoặc cài đặt mới thì thêm vào `handle` và `settings` trong `server/room.ts`.
3. `web/games/xxx.tsx`, rồi thêm một dòng vào `web/games/list.tsx`. Cài đặt ở `web/lobby.tsx`, nhãn dưới avatar ở hàm `status` trong `web/room.tsx`. Màu: `.xxx-tint` và `.xxx-room`.
4. Đầu màn hình nào cũng là `<Flow>` (`web/flow.tsx`): các giai đoạn, việc của người xem ngay lúc này, đồng hồ, và `next` nói chuyện gì xảy ra ngay sau đó. Game đi theo lượt thì khai báo ở `seats` và `nextUp` trong `web/crew.tsx`. Luật chơi ghi ở `rules` trong `list.tsx`.
5. Dùng lại `HostBar`, `Again`, `Avatar`, `nameOf`, `send`.

`spy` và `sketch` viết trước khi có `GameModule` nên còn nối thẳng trong `room.ts`.

Game thời gian thực (`hunt`): `frame()` gửi khung hình nhẹ khoảng 15 lần mỗi giây, trạng thái đầy đủ chỉ gửi khi `rev` đổi. Bản đồ và cách đi nằm ở `shared/hunt.ts` để hai bên tính giống nhau.
`server/syllables.ts` tạo tự động từ gói `dictionary-vi` (giấy phép GPL-2.0), không cần đọc.

Ảnh trang trí: bỏ file `.webp` vào `web/photos/` là tự chạy. `PhotoFrame` là khung cố định một góc, đổi mỗi phút.
Trang trí: `web/fun.css` (nền, hiệu ứng, bố cục ba cột), `web/art.tsx` (linh vật, `GameIcon`, pháo giấy; game mới thêm một hình vào `ICONS`), `web/crew.tsx` (`Crew`: cả phòng ngồi sau bàn, game chỉ khai báo ai đang làm gì). `web/play.tsx`: ném đồ (`aimAt`, `THROWS` trong `shared/types.ts`) và bàn tay chỉ chỗ cần bấm (`nextTarget`, game mới thêm ô cần chỉ vào đây; tới lượt ai thì khai báo ở `needsMe` trong `web/net.ts`). Câu nói nhanh ở `LINES` trong `web/room.tsx`.

Sẵn có, không viết lại: phòng, link mời, avatar, chat bong bóng, biểu cảm, vào lại, chuyển chủ phòng, nút khẩn cấp, âm thanh, đồng hồ.

## Quy tắc
- Máy chủ quyết định mọi thứ. `viewXxx` chỉ trả về điều người xem được phép biết.
- Thời gian và số ngẫu nhiên truyền từ ngoài vào để kiểm thử được.
- `settleXxx` không được chờ người vắng (`ctx.absent`).
- Giao diện tiếng Việt, chạy tốt ở bề ngang 375px. Màu và viền dùng biến có sẵn trong `web/style.css`.

## Lệnh
- `npm run server` và `npm run dev`: chạy trên máy. Thêm `?me=2` vào địa chỉ để đóng thêm người chơi.
- `npm run bots -- MÃPHÒNG 4`: thêm bot vào phòng. `npm run bots -- TEST2 5 --create --solo=spy`: bot tự chơi trọn ván.
- `npm test`, `npm run check`, `npm run build`.
