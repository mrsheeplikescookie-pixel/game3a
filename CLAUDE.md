# Giờ Giải Lao: một hệ thống, nhiều game nhóm online

Preact + Vite (GitHub Pages) nói chuyện với một Durable Object cho mỗi phòng (Cloudflare Workers).

## Chỉ đọc phần đang cần
- Sửa một game: `server/<game>.ts` + `web/games/<game>.tsx` + `shared/types.ts`. Không cần đọc phần khác.
- Phòng, chat, vào lại, chủ phòng: `server/room.ts`. Kết nối phía trình duyệt: `web/net.ts`.
- Màn hình bảng tính giả: `web/boss.tsx`, `web/boss.css`.
- Bot trong phòng: `server/bots.ts` (cách chơi), `server/doodle.ts` (tranh). Câu tả của bot: `server/hints.ts`, thêm cặp từ thì thêm một dòng.
- Từ khóa: `server/words.ts`. File dài, chỉ thêm dòng, không cần đọc hết.

## Thêm game mới
1. `shared/types.ts`: thêm tên vào `GameKind`, cài đặt vào `Settings`, kiểu `XxxView` vào `GameView`.
2. `server/xxx.ts`: hàm thuần `startXxx`, `settleXxx`, `viewXxx`. State cần có `kind`, `gameId`, `phase`, `order`, `deadline`.
3. `server/room.ts`: nối vào `start`, `tick`, `handle`, `view`.
4. `web/games/xxx.tsx`, thêm vào `web/room.tsx` và `web/lobby.tsx`. Dùng lại `Timer`, `HostBar`, `Avatar`, `nameOf`, `send`.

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
