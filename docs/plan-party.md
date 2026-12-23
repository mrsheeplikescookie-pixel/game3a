# Kế hoạch dựng hai game văn phòng

Thiết kế: [design-party.md](design-party.md). Công nghệ: TypeScript, Preact, Vite, Cloudflare Durable Objects, Vitest.

| Bước | File | Chứng minh bằng |
|---|---|---|
| 1. Giao thức | `shared/types.ts` | `npm run check` |
| 2. Luật Gián Điệp | `server/spy.ts`, `server/words.ts` | `tests/spy.test.ts` |
| 3. Luật Tam Sao | `server/sketch.ts` | `tests/sketch.test.ts` |
| 4. Phòng (vào lại, chủ phòng, chat) | `server/room.ts` | `tests/room.test.ts` |
| 5. Máy chủ Cloudflare | `server/index.ts` | bot chơi trọn ván qua `wrangler dev` |
| 6. Sảnh, chat, avatar, màn hình khẩn cấp | `web/` | chơi trong trình duyệt |
| 7. Giao diện từng game | `web/games/` | chơi trong trình duyệt, cả cỡ điện thoại |
| 8. Đăng | `.github/workflows/pages.yml` | mở link thật |

Nguyên tắc: luật chơi là hàm thuần, nhận thời gian và số ngẫu nhiên từ ngoài. Máy chủ quyết định mọi thứ, mỗi người chỉ nhận phần mình được biết.

Tình huống dễ hỏng cần có kiểm thử:
- Người đang tới lượt mất mạng: ván tự đi tiếp.
- Tải lại trang giữa ván: về đúng vai, đúng lượt.
- Dữ liệu gửi đi không chứa vai hay từ của người khác.
- Gõ từ khóa không dấu hoặc viết liền để lách luật.
- Chủ phòng thoát: phòng vẫn điều khiển được.
