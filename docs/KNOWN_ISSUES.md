# Hạn chế, việc chưa làm & lỗi cần báo nhóm

## 1. App Mobile — chưa làm / giới hạn

| # | Nội dung | Lý do / hướng xử lý |
|---|---|---|
| 1 | **iOS chưa build, chưa chạy thử** | Cần macOS + Xcode. Mã nguồn và thư mục `ios/` đã sẵn sàng; làm theo [BUILD_IOS.md](BUILD_IOS.md) |
| 2 | Không có push notification khi app tắt | Backend và Website chưa có (không có Firebase/APNs). App hỏi số thông báo chưa đọc mỗi 30 giây khi đang mở (badge trên tab Thông báo); danh sách thông báo kéo xuống để làm mới |
| 3 | Xác thực email đăng ký mở trên Website | Link trong email do backend sinh theo `APP_URL_CLIENT` (Web), chưa có App Links/Universal Links. Đặt lại mật khẩu: app có màn dán mã/đường dẫn từ email |
| 4 | Bản release ký bằng debug keystore | Đủ để cài demo; phát hành Google Play cần keystore riêng — [BUILD_ANDROID.md](BUILD_ANDROID.md) mục 4 |
| 5 | Backend dùng Render bản Free | App trỏ sẵn `https://student-management-back-end-gfrv.onrender.com`. Server tạm dừng sau 15 phút không dùng → lần gọi đầu chậm 30–60 giây (app chờ tối đa 60 giây). Render tự deploy từ nhánh `develop` của repo backend. **Đã merge bản sửa model Groq vào `develop`, Render deploy `359c7d7`; kiểm thử API trên Render đạt 50/51** (AI chấm 3–4 giây; mục duy nhất không đạt là "AI chấm lại bài đã có điểm" — backend cố ý chặn) — [DEPLOY_BACKEND.md](DEPLOY_BACKEND.md) |
| 6 | Không dùng offline | Dữ liệu cache trong bộ nhớ khi app mở; mất mạng thì hiện lỗi + nút Thử lại (không ghi tạm để đồng bộ sau) |
| 7 | Một số chức năng mới qua tsc/lint, chưa thao tác E2E trên thiết bị | Danh sách ở [TEST_REPORT.md](TEST_REPORT.md) mục 7 |
| 8 | Không chuyển khu vực Admin, quản lý user, các khối giao diện dữ liệu cứng của Web (lịch tháng giả, "Hoạt động gần đây", thành tích GV…) | Web không có nghiệp vụ/API thật cho các phần này; nhóm route admin có lỗ hổng (mục 3) |
| 9 | Xem trước PDF cần mạng để tải pdf.js từ CDN (jsDelivr, dự phòng unpkg) | Mất cả hai CDN thì app tự chuyển sang Google Docs Viewer; Google Viewer thỉnh thoảng trả trang trắng → app tự tải lại tối đa 3 lần, sau đó hiện "Thử lại" và "Tải về" |

## 2. Lỗi Website phát hiện khi audit (chưa sửa ở Web — ngoài phạm vi; Mobile đã làm đúng theo API)

| # | Lỗi | Vị trí |
|---|---|---|
| 1 | Gọi `POST /api/auth/logout`, `GET /api/auth/me` không tồn tại | services auth |
| 2 | Bảng điểm SV dùng `user._id` (không tồn tại, backend trả `id`) → không gọi API | `User/ClassDetail/GradesTab` |
| 3 | Tab Điểm GV đọc sai cấu trúc response, truyền id ghi danh thay id SV; `GradeConfig` thiếu import `Input` → crash | `Teacher/ClassDetail/GradesTab` |
| 4 | Trạng thái phúc khảo `REJECTED` không có ở backend; link `assignment.classroom` sai | `User/Feedback` |
| 5 | Form lớp học hiện ô nhập `lecturerId` thô | `CourseModal` |
| 6 | Đề cương học phần không có giao diện dù backend có API | — |
| 7 | Xuất danh sách SV tạo file ở trình duyệt thay vì dùng API `export-students` | `StudentsTab` |
| 8 | Cho chọn `.zip` khi nộp bài nhưng backend không nhận | `User/AssignmentSubmit` |
| 9 | Dữ liệu cứng: lịch Dashboard, "Sắp diễn ra", "Hoạt động gần đây", thông tin cá nhân GV | Dashboard, `Teacher/Profile` |
| 10 | Bỏ qua `submission.files[]` (chỉ đọc `fileUrl`) ở vài màn; nút AI chấm chỉ hiện với file `.txt` | `AssignmentDetail` |

## 3. Lỗi Backend (cần nhóm backend xử lý)

| # | Lỗi | Mức độ | Trạng thái |
|---|---|---|---|
| 1 | Groq gỡ model `llama-3.3-70b-versatile` → AI chấm bài lỗi 500 (cả Web và Mobile) | **Cao** | **Đã sửa**: merge `fix/groq-model` vào `develop`, Render đã deploy |
| 2 | `PUT /api/users/:id` nhận nguyên `req.body` → GV đổi được `role`/`password`/`email` của người khác | Cao (bảo mật) | Chưa sửa |
| 3 | `GET /api/users/admin` truyền thẳng `req.query` vào `User.find` (NoSQL injection theo field) | Cao (bảo mật) | Chưa sửa |
| 4 | `GET /api/users/:id`: ai đăng nhập cũng xem được thông tin người khác | Trung bình | Chưa sửa |
| 5 | `export-students`, nhập điểm: không kiểm tra GV chủ lớp / SV thuộc lớp | Trung bình | Chưa sửa |
| 6 | Không kiểm tra phạm vi điểm thành phần/cuối kỳ (0–10) | Trung bình | App đã chặn phía client |
| 7 | Lỗi nghiệp vụ trả HTTP 500 (VD sai mật khẩu) vì `throw new Error()` không gắn status | Thấp | App vẫn hiện đúng thông điệp |
| 8 | `GET` điểm tổng kết có tác dụng phụ (chuyên cần < 7 → ghi điểm cuối kỳ 0 và khóa) | Thấp (thiết kế) | Giữ nguyên nghiệp vụ, app hiển thị cảnh báo cấm thi |
| 9 | Rate limit 100 request/phút/IP — nhiều người dùng chung một Wi-Fi (cùng IP công khai) có thể chạm giới hạn | Thấp | App dùng cache để giảm request |
| 10 | AI không chấm lại được bài đã có điểm (400 "Bài nộp này đã được chấm điểm rồi") — nút "AI Chấm" của Web ở bài đã chấm luôn lỗi | Thấp | Mobile không hiện nút chấm lại; GV dùng "Điều chỉnh điểm" |
| 11 | Thông báo "Bài tập mới" ghi giờ hạn nộp theo UTC (VD hạn 22:47 hiện "15:47") vì server Render chạy múi giờ UTC | Thấp | Chưa sửa |
| 12 | AI đôi khi trả JSON hỏng (VD `"line": thirty‑four`) → backend lưu bài **0 điểm** và không cho chấm lại | Trung bình | **Đã sửa**: commit `bbfbaac` trên `develop`, Render tự deploy — bật `response_format: json_object`; nếu AI vẫn trả sai định dạng thì báo lỗi 502 để GV bấm chấm lại, không lưu 0 điểm |
