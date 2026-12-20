# Cấu hình môi trường

## 1. App Mobile — không có file `.env`

App **không đọc biến môi trường bí mật** và không cần file `.env`. Chỉ có một thông số: **địa chỉ API backend**.

| Môi trường | Khi nào | Địa chỉ mặc định | Nơi khai báo |
|---|---|---|---|
| `development` | `__DEV__ = true` (bản debug, chạy cùng Metro) | Android Emulator: `http://10.0.2.2:5000` · iOS Simulator: `http://localhost:5000` | `src/config/env.ts` |
| `production` | bản release (APK/AAB/IPA) | `https://student-management-back-end-gfrv.onrender.com` (backend đã triển khai trên Render) | `src/config/env.ts` → `CONFIG.production.apiBaseUrl` |

**Đổi địa chỉ lúc chạy (không cần build lại):** **nhấn giữ logo PTIT** (khoảng 1 giây) ở màn Đăng nhập để mở màn **Cấu hình máy chủ** (lối vào ẩn, không hiện trên giao diện) → nhập địa chỉ → **Kiểm tra kết nối** → **Lưu**. Giá trị lưu trong AsyncStorage (`src/config/serverConfig.ts`) và được ưu tiên hơn giá trị mặc định. Nút **Khôi phục mặc định** xóa giá trị này.

| Trường hợp | Địa chỉ nhập |
|---|---|
| Android Emulator, backend trên cùng máy | `http://10.0.2.2:5000` |
| Điện thoại thật cùng Wi-Fi với máy chạy backend | `http://<IP-LAN-của-máy>:5000` (xem IP bằng `ipconfig` → IPv4) |
| Điện thoại cắm USB, có `adb` | `adb reverse tcp:5000 tcp:5000` rồi nhập `http://localhost:5000` |
| Backend đã triển khai | `https://<domain-backend>` |

> Bản release mặc định **chỉ cho HTTPS**. Muốn dùng địa chỉ `http://` (demo trong mạng LAN) phải build với `-PallowCleartext=true` — xem [BUILD_ANDROID.md](BUILD_ANDROID.md). Bản debug luôn cho HTTP.

Các hằng số khác trong `src/config/env.ts`: `REQUEST_TIMEOUT_MS = 60000` (Render bản Free cần 30–60 giây để khởi động lại sau 15 phút không dùng), `AI_GRADING_TIMEOUT_MS = 90000` (AI chấm bài), `NOTIFICATION_POLL_MS = 30000`.

## 2. Backend — file `.env` (không đưa vào app, không commit)

Sao chép `.env.example` thành `.env` trong `student-management-back-end` rồi điền giá trị. **Giá trị thật do người quản lý backend giữ — không ghi vào tài liệu, không gửi qua chat.**

| Biến | Ý nghĩa | Ghi chú cho Mobile |
|---|---|---|
| `APP_NAME`, `NODE_ENV`, `PORT` | Tên, môi trường, cổng (mặc định 5000) | App dùng cổng này trong địa chỉ API |
| `HOST` *(tùy chọn)* | Địa chỉ lắng nghe, mặc định `0.0.0.0` | Giữ mặc định để điện thoại trong LAN truy cập được |
| `MONGODB_URI` | Chuỗi kết nối MongoDB Atlas | Bí mật |
| `JWT_SECRET`, `SECRET_KEY` | Khóa ký JWT / mã hóa | Bí mật |
| `LOGIN_EXPIRE_IN` | Thời hạn token | App tự đăng xuất khi token hết hạn (401) |
| `REQUESTS_LIMIT_PER_MINUTE` | Giới hạn request/phút/IP | App dùng cache để không vượt giới hạn |
| `APP_URL_API`, `APP_URL_CLIENT`, `OTHER_URLS_CLIENT` | URL API / Website (CORS, link trong email) | App native không bị CORS chặn; link xác thực email & đặt lại mật khẩu trỏ về Website |
| `MAIL_FROM_ADDRESS`, `MAIL_ENABLED`, `BREVO_API_KEY` | Gửi email (đăng ký, quên mật khẩu) | Bí mật |
| `CLOUD_NAME`, `CLOUD_API_KEY`, `CLOUD_API_SECRET` | Cloudinary lưu file | Bí mật |
| `OPENAI_API_KEY` | Khóa Groq (API tương thích OpenAI) cho AI chấm bài | Bí mật |
| `GROQ_MODEL` *(mới, nhánh `fix/groq-model`)* | Model AI chấm bài, mặc định `openai/gpt-oss-120b` | Model cũ `llama-3.3-70b-versatile` đã bị Groq gỡ → AI chấm bài lỗi 500 |

## 3. Kiểm tra nhanh backend đang chạy

```bash
curl http://<địa-chỉ>:5000/api/courses        # phải trả 401 (cần token) = backend sống
```

Trên điện thoại: mở trình duyệt vào `http://<IP-LAN>:5000/api/docs` (Swagger). Không mở được → kiểm tra cùng Wi-Fi, tường lửa Windows cho phép Node.js (Private network), backend đang chạy.
