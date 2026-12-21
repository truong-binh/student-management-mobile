# Triển khai backend cho app Mobile

App Mobile dùng **nguyên backend hiện có** (`student-management-back-end`). Không cần thêm endpoint nào. Chỉ cần backend **truy cập được từ điện thoại**.

## 0. Việc bắt buộc trước khi triển khai: model AI chấm bài

Groq đã gỡ model `llama-3.3-70b-versatile` mà backend đang dùng → `POST /api/submissions/:id/grade/ai` trả **500 `model_not_found`** (ảnh hưởng cả Website). Bản sửa nằm ở nhánh **`fix/groq-model`** (tạo từ `develop`, 1 commit):

- `src/app/services/submission.service.js`: `model: process.env.GROQ_MODEL || 'openai/gpt-oss-120b'`
- `.env.example`: thêm `GROQ_MODEL=openai/gpt-oss-120b`

Đã kiểm thử: AI chấm bài trả 200, điểm + nhận xét có cấu trúc (xem [TEST_REPORT.md](TEST_REPORT.md)). **Đã merge vào `develop`; Render tự deploy từ `develop` (commit `359c7d7`).**

Bản sửa thứ 2 (commit `bbfbaac`, đã merge vào `develop`): `gpt-oss-120b` thỉnh thoảng trả JSON hỏng (số dòng viết bằng chữ) → backend lưu bài **0 điểm** và chặn chấm lại. Sửa: gửi `response_format: { type: 'json_object' }` cho Groq; nếu vẫn không đọc được JSON/điểm thì trả **502** và giữ bài ở trạng thái chưa chấm.

## 1. Demo trong mạng LAN (không cần triển khai — dùng cho buổi demo)

1. Trên laptop: `cd student-management-back-end && npm install && npm run dev` (cần file `.env`, xem [ENVIRONMENT.md](ENVIRONMENT.md)). Backend lắng nghe `0.0.0.0:5000`.
2. Lấy IP LAN của laptop: `ipconfig` → *Wireless LAN adapter Wi-Fi* → **IPv4 Address** (VD `192.168.1.23`).
3. Lần đầu chạy, Windows hỏi tường lửa cho Node.js → chọn **Private networks** → Allow. Nếu lỡ chặn: *Windows Defender Firewall → Allow an app* → tick Node.js (Private).
4. Điện thoại kết nối **cùng Wi-Fi** (Wi-Fi công cộng/trường học thường chặn các máy nói chuyện với nhau → dùng điểm phát Wi-Fi từ điện thoại hoặc router riêng).
5. Kiểm tra trên trình duyệt điện thoại: `http://192.168.1.23:5000/api/docs` mở được trang Swagger.
6. Trong app (bản build `-PallowCleartext=true`): **Cấu hình máy chủ** → `http://192.168.1.23:5000` → Kiểm tra kết nối → Lưu.

## 2. Triển khai lâu dài (HTTPS)

> **Đã triển khai:** `https://student-management-back-end-gfrv.onrender.com` (Render, bản Free) — app bản release trỏ sẵn vào địa chỉ này. Bản Free tạm dừng sau 15 phút không có request; lần gọi đầu mất khoảng 30–60 giây. Trước buổi demo nên mở địa chỉ trên trong trình duyệt 1–2 phút để "đánh thức" server.

### Phương án A — Render / Railway / VPS (khuyến nghị cho Mobile)

Backend là server Node chạy liên tục nên phù hợp nhất với dịch vụ chạy tiến trình lâu dài:

| Thiết lập | Giá trị |
|---|---|
| Node | 20.x (`engines` trong `package.json`) |
| Build command | `npm install && npm run build` |
| Start command | `npm start` (chạy `build/main.js`) |
| Biến môi trường | toàn bộ biến trong `.env.example` (khai báo trên dashboard dịch vụ, **không** commit `.env`) + `GROQ_MODEL` |
| `APP_URL_CLIENT` | domain Website (link trong email xác thực / đặt lại mật khẩu) |

Ưu điểm: cron nhắc hạn nộp (`src/tasks`, 8:00 hằng ngày) vẫn chạy; upload file lớn (tài liệu ≤ 50MB) không bị giới hạn của serverless.

### Phương án B — Vercel (cấu hình có sẵn `vercel.json` + `api/[[...slug]].js`)

Dùng được nhưng lưu ý:

| Hạn chế của Vercel Functions | Ảnh hưởng |
|---|---|
| Request body tối đa **4.5 MB** | Nộp bài/ tài liệu/ đề cương lớn hơn sẽ lỗi 413 dù backend cho phép 5–50MB |
| `maxDuration: 30` giây | AI chấm bài thường 5–20 giây; bài dài có thể quá thời gian |
| Không có tiến trình chạy nền | Cron nhắc hạn nộp **không chạy** → cần chuyển sang Vercel Cron Jobs nếu muốn giữ |

### Sau khi triển khai

1. Mở `https://<domain>/api/docs` để kiểm tra.
2. Điền `https://<domain>` vào `CONFIG.production.apiBaseUrl` trong `src/config/env.ts` rồi build release **không** cần `-PallowCleartext` (xem [BUILD_ANDROID.md](BUILD_ANDROID.md)); hoặc giữ trống và nhập ở màn Cấu hình máy chủ.
3. Cập nhật `VITE_API_URL` của Website nếu dùng chung backend.

## 3. Bảo mật cần lưu ý khi đưa backend ra Internet

Các vấn đề ghi nhận trong audit (chi tiết [AUDIT.md](AUDIT.md) mục 8.4, [KNOWN_ISSUES.md](KNOWN_ISSUES.md)) — nằm ngoài phạm vi Mobile, cần nhóm backend xử lý trước khi công khai:

- `GET /api/users/:id`: mọi người dùng đăng nhập đều xem được thông tin người khác.
- `PUT /api/users/:id` (GV): nhận nguyên `req.body` → có thể đổi `role`, `password`, `email` của bất kỳ ai.
- `GET /api/users/admin`: truyền thẳng `req.query` vào `User.find` (NoSQL injection theo field).
- `GET /api/courses/:id/export-students` và các API nhập điểm: không kiểm tra GV có phải chủ lớp / SV có thuộc lớp.
- Không kiểm tra phạm vi điểm thành phần / cuối kỳ (0–10) ở backend — gọi API trực tiếp có thể ghi điểm 15; app đã chặn ở phía client. (Điểm bài tập điều chỉnh thì backend có kiểm tra ≤ điểm tối đa.)
- Đổi toàn bộ khóa bí mật nếu file `.env` từng bị chia sẻ ra ngoài.
