# TravelSpot — App mobile

## 1. Backend (terminal 1)

```bash
cd backend
npm install
cp .env.example .env     # lần đầu: điền JWT_SECRET
npm run seed
npm run dev
```

Trong `backend/.env`, đặt `PUBLIC_BASE_URL` thành IP LAN của máy (không dùng `localhost`, nếu không ảnh sẽ không hiện):

```
PUBLIC_BASE_URL=http://192.168.1.24:3000
```

Xem IP: `hostname -I` (Linux) · `ipconfig` (Windows) · `ipconfig getifaddr en0` (macOS). Sửa `.env` xong phải khởi động lại backend.

## 2. App (terminal 2)

```bash
cd mobile
npm install
npx expo start -c
```

Quét mã QR bằng Expo Go (iPhone: app Camera; Android: quét trong Expo Go). Điện thoại và máy tính phải cùng mạng Wi-Fi.

App tự dùng IP LAN mà Expo đang chạy để gọi API ở cổng 3000. Nếu không dò được (vd chế độ tunnel), điền `MANUAL_SERVER_URL` trong `src/config.ts`.
