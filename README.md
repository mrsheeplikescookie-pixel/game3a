# Giờ Giải Lao

Sáu trò chơi nhóm online cho 3 đến 12 người: **Ai Là Gián Điệp?**, **Tam Sao Thất Bản**, **Xếp Hạng Ngầm**, **Bom Chữ Tích Tắc**, **Giả Vờ Làm Việc** và **Sếp Đi Săn**.

## Chạy trên máy

Cần Node 22 trở lên.

```
npm install
npm run server
npm run dev
```

Hai lệnh cuối chạy ở hai cửa sổ riêng, rồi mở http://localhost:5173.

## Đăng lên mạng

1. `npx wrangler login`, rồi `npm run deploy:server`. Lệnh in ra địa chỉ dạng `https://phong-choi.<tên>.workers.dev`.
2. Điền địa chỉ đó vào `VITE_SERVER` trong `.env.production`.
3. Trên GitHub, vào Settings, Pages, chọn Source là GitHub Actions.
4. Đẩy code lên nhánh `main`. GitHub tự kiểm thử, build và đăng.
