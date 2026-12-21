# Đối chiếu chức năng Web ↔ Mobile

Nguồn: audit Website + Backend ([AUDIT.md](AUDIT.md) mục 5), cập nhật theo tên màn hình thực tế trong app.

- **Ghi chú Web**: HĐ = Web hoạt động đúng · 1P = Web lỗi/thiếu một phần (Mobile làm đúng theo API) · BE = chỉ có ở Backend, Web chưa có giao diện · UI = Web chỉ có giao diện/dữ liệu cứng.
- **Kiểm thử**: "✅ E2E" = đã thao tác thật trên Android Emulator với backend + MongoDB Atlas (xem [TEST_REPORT.md](TEST_REPORT.md)). "Chưa chạy E2E" = đã code + kiểm tra kiểu/lint, chưa thao tác trên thiết bị.

| STT | Chức năng trên Website | Trang Web | API | Màn hình Mobile | Ghi chú Web | Kiểm thử |
|---|---|---|---|---|---|---|
| 1 | Đăng nhập | `Auth/Login` | `POST /api/auth/login` | `LoginScreen` | HĐ | ✅ E2E |
| 2 | Đăng ký SV (email PTIT, mã SV) | `Auth/Register` | `POST /api/auth/register` | `RegisterScreen` | HĐ | ✅ E2E (báo lỗi trùng) |
| 3 | Xác thực email | `Auth/VerifyEmail` | `GET /api/auth/verify-email` | Link trong email mở trang Web (xem 8.2) | HĐ (Web) | Chưa chạy E2E |
| 4 | Quên mật khẩu | `Auth/ForgotPassword` | `POST /api/auth/forgot-password` | `ForgotPasswordScreen` | HĐ | ✅ E2E |
| 5 | Đặt lại mật khẩu bằng token | `Auth/ForgotPassword?token=` | `POST /api/auth/reset-password` | `ResetPasswordScreen` (dán mã/đường dẫn từ email) | HĐ | ✅ E2E (mã sai) |
| 6 | Đổi mật khẩu | `User/Profile`, `Teacher/Profile` | `POST /api/auth/change-password` | `ChangePasswordScreen` | HĐ | ✅ E2E (mật khẩu cũ sai) |
| 7 | Đăng xuất | Sidebar | `POST /api/auth/logout` (**không tồn tại**) | Xóa token khỏi Keychain/Keystore | 1P | ✅ E2E |
| 8 | Hồ sơ cá nhân | `User/Profile` | `GET /api/users/:id` | `AccountScreen` (cả 2 vai trò) | HĐ (GV: 1P – Web hiện dữ liệu giả) | ✅ E2E |
| 9 | Thông báo: danh sách, chưa đọc, tải thêm | `MainLayout` (chuông) | `GET /api/notifications` | `NotificationsScreen` + badge | HĐ | ✅ E2E |
| 10 | Đánh dấu đã đọc / tất cả | `MainLayout` | `PATCH /api/notifications/:id/read`, `/read-all` | `NotificationsScreen` | HĐ | ✅ E2E |
| 11 | Xóa thông báo | (hook, không có nút) | `DELETE /api/notifications/:id` | `NotificationsScreen` (giữ để xóa) | BE | ✅ E2E |
| 12 | Điều hướng từ thông báo | `MainLayout` | — | Deep link nội bộ theo `type` | HĐ (`GRADE_UPDATED` Web bỏ sót) | ✅ E2E |
| 13 | SV – Tổng quan: thống kê, hạn nộp gần, điểm mới | `User/Dashboard` | `GET /api/courses`, `/courses/:id/assignments`, `/my/submissions` | `StudentHomeScreen` | HĐ (lịch + "sắp diễn ra" là UI) | ✅ E2E |
| 14 | SV – Hạn nộp sắp tới (lọc 24h/3 ngày/7 ngày, tìm kiếm) | `User/UpcomingDeadlines` | như trên | `UpcomingDeadlinesScreen` | HĐ | ✅ E2E |
| 15 | SV – Tổng hợp điểm bài tập (lọc theo lớp) | `User/GradeOverview` | `GET /api/my/submissions` | `GradeOverviewScreen` | HĐ | ✅ E2E |
| 16 | SV – Danh sách lớp (tìm kiếm, lọc học kỳ, tiến độ) | `User/Classes` | `GET /api/courses` (+ bài tập, bài nộp) | `CoursesScreen` | HĐ | ✅ E2E |
| 17 | SV – Chi tiết lớp: tổng quan (thông báo, tài liệu, chuyên cần, tiến độ bài tập) | `User/ClassDetail/OverviewTab` | `GET /courses/:id`, `/announcements`, `/materials`, `/attendance/:id/me` | `StudentCourseScreen` › tab Tổng quan | HĐ | ✅ E2E |
| 18 | SV – Tải tài liệu | `OverviewTab` | `fileUrl` Cloudinary | Mở/tải file qua trình duyệt hệ thống | HĐ | ✅ E2E |
| 19 | SV – Toàn bộ thông báo lớp | `User/ClassAnnouncements` | `GET /courses/:id/announcements` | `AnnouncementsScreen` | HĐ | ✅ E2E |
| 20 | SV – Điểm danh cá nhân | `User/ClassDetail/AttendanceTab` | `GET /api/attendance/:id/me` | `StudentCourseScreen` › tab Điểm danh | HĐ | ✅ E2E |
| 21 | SV – Danh sách bài tập của lớp (lọc trạng thái) | `User/ClassDetail/AssignmentsTab` | `/courses/:id/assignments`, `/my/submissions` | `StudentCourseScreen` › tab Bài tập | 1P (Web đánh dấu sai "đã chấm") | ✅ E2E |
| 22 | SV – Bảng điểm học phần (điểm thành phần, tổng kết) | `User/ClassDetail/GradesTab` | `GET /courses/:id/grades/students/:sid/final` | `StudentCourseScreen` › tab Điểm | 1P (Web truyền `user._id` = undefined nên không gọi API) | ✅ E2E |
| 23 | SV – Nộp bài (nhiều file ≤10, đếm ngược hạn nộp) | `User/AssignmentSubmit` | `GET /assignments/:id`, `POST /assignments/:id/submissions` | `AssignmentSubmitScreen` | HĐ | ✅ E2E |
| 24 | SV – AI chấm bài tự động sau khi nộp | `useSubmission` | `POST /api/submissions/:id/grade/ai` | tự gọi sau khi nộp + nút "Chấm lại bằng AI" khi chưa có điểm | HĐ | ✅ E2E |
| 25 | SV – Xem kết quả & nhận xét AI | `User/AssignmentResult` | `GET /my/submissions` | `AssignmentResultScreen` | HĐ | ✅ E2E |
| 26 | SV – Gửi / thu hồi phúc khảo | `User/GradeFeedback` | `POST`/`DELETE /api/submissions/:id/feedback` | `GradeAppealScreen` | HĐ | ✅ E2E (gửi) |
| 27 | SV – Danh sách phúc khảo của tôi | `User/Feedback` | `GET /api/my/submissions` | `MyAppealsScreen` | 1P (Web link sai `classroom`, trạng thái `REJECTED` không tồn tại) | ✅ E2E |
| 28 | SV – Báo cáo GPA hệ 4 theo học kỳ (biểu đồ) | `User/Profile` | `/courses`, `/my/submissions` | `AccountScreen` › GPA | HĐ | ✅ E2E |
| 29 | SV – Lịch hạn nộp | `User/Schedule` | như Dashboard | `ScheduleScreen` (dùng chung 2 vai trò) | HĐ | ✅ E2E |
| 30 | GV – Tổng quan: thống kê, biểu đồ chấm bài theo lớp, hạn nộp, lớp gần đây | `Teacher/Dashboard` | `/courses`, `/courses/:id/students`, `/assignments`, `/assignments/:id/submissions` | `LecturerHomeScreen` | HĐ ("hoạt động gần đây", lịch là UI) | ✅ E2E |
| 31 | GV – Danh sách lớp, tìm kiếm | `Teacher/Classes` | `GET /api/courses?search` | `CoursesScreen` | HĐ (lọc trạng thái Web lỗi, không có trường status) | ✅ E2E |
| 32 | GV – Tạo / sửa / xóa lớp học phần | `CourseModal` | `POST`/`PUT`/`DELETE /api/courses` | `CourseFormScreen` + xác nhận xóa | HĐ | ✅ E2E |
| 33 | GV – Đăng / xóa thông báo lớp | `Teacher/ClassDetail/OverviewTab` | `POST`/`DELETE /courses/:id/announcements` | `LecturerCourseScreen` › tab Tổng quan | HĐ | ✅ E2E |
| 34 | GV – Tải lên / xóa tài liệu | `OverviewTab` | `POST`/`DELETE /courses/:id/materials` | `LecturerCourseScreen` › tab Tổng quan | HĐ | ✅ E2E |
| 35 | GV – Đổi tên tài liệu | `OverviewTab` (không có nút gọi) | `PATCH /courses/:id/materials/:mid` | menu tài liệu › Đổi tên | 1P | ✅ E2E |
| 36 | GV – Danh sách SV (tìm kiếm, phân trang server) | `StudentsTab` | `GET /courses/:id/students?page&limit&search` | `LecturerCourseScreen` › tab Sinh viên (cuộn vô hạn) | HĐ | ✅ E2E |
| 37 | GV – Thêm SV theo mã / xóa SV khỏi lớp | `StudentsTab` | `POST /courses/:id/students`, `DELETE .../students/:sid` | `LecturerCourseScreen` › tab Sinh viên | HĐ | ✅ E2E |
| 38 | GV – Import SV từ Excel | `StudentsTab` | `POST /courses/:id/import-students-excel` | `LecturerCourseScreen` › tab Sinh viên › chọn file .xlsx | HĐ | ✅ E2E |
| 39 | GV – Export danh sách SV Excel | `StudentsTab` (tạo file phía client) | (Mobile dùng `GET /courses/:id/export-students` có sẵn ở BE) | `LecturerCourseScreen` › tab Sinh viên › Xuất Excel (lưu + chia sẻ file) | HĐ | ✅ E2E |
| 40 | GV – Điểm danh theo tuần | `Teacher/.../AttendanceTab` | `GET /api/attendance/:id?week=` | `LecturerCourseScreen` › tab Điểm danh | HĐ | ✅ E2E |
| 41 | GV – Import điểm danh Excel | `AttendanceTab` | `POST /api/attendance/:id/import` | `LecturerCourseScreen` › tab Điểm danh | HĐ | ✅ E2E |
| 42 | GV – Danh sách bài tập (lọc, biểu đồ) | `Teacher/.../AssignmentsTab` | `/courses/:id/assignments` | `LecturerCourseScreen` › tab Bài tập | HĐ | ✅ E2E |
| 43 | GV – Tạo bài tập (hạn nộp, điểm tối đa, file đề) | `CreateAssignmentTab` | `POST /courses/:id/assignments` (multipart) | `AssignmentFormScreen` | HĐ (Web nuốt lỗi) | ✅ E2E |
| 44 | GV – Sửa / xóa bài tập | `AssignmentDetail` | `PUT`/`DELETE /api/assignments/:id` | `AssignmentFormScreen`, `AssignmentManageScreen` | HĐ | ✅ E2E |
| 45 | GV – Bài nộp của bài tập, SV chưa nộp, lọc, tìm kiếm | `AssignmentDetail` | `/assignments/:id/submissions`, `/submissions/not-submitted` | `AssignmentManageScreen` | HĐ (Web bỏ qua `files[]`) | ✅ E2E (bài đã nộp) |
| 46 | GV – AI chấm bài | `AssignmentDetail` | `POST /submissions/:id/grade/ai` | `SubmissionReviewScreen` | 1P (Web chỉ hiện với file .txt) | ✅ E2E |
| 47 | GV – Xem bài nộp, nhận xét AI, sửa điểm | `Teacher/GradeEdit` | `GET /submissions/:id`, `PATCH /submissions/:id/score` | `SubmissionReviewScreen` | HĐ | ✅ E2E |
| 48 | GV – Trả lời phúc khảo (kèm sửa điểm) | `GradeEdit` | `POST /submissions/:id/reply` | `SubmissionReviewScreen` | HĐ | ✅ E2E |
| 49 | GV – Danh sách phúc khảo (lọc lớp/bài/trạng thái) | `Teacher/Feedback` | `/assignments/:id/feedbacks` | `LecturerAppealsScreen` | HĐ | ✅ E2E |
| 50 | GV – Cấu trúc điểm (tổng 100%) | `Teacher/.../GradesTab` | `PATCH /courses/:id/grade-config` | `GradeConfigScreen` | 1P (Web crash: thiếu import `Input`) | ✅ E2E |
| 51 | GV – Nhập điểm thành phần / cuối kỳ, xem tổng kết | `Teacher/.../GradesTab` | `PATCH .../components/:cid`, `PATCH .../final`, `GET .../final` | `LecturerCourseScreen` › tab Điểm + `StudentGradeScreen` | 1P (Web đọc sai shape, truyền id ghi danh thay id SV) | ✅ E2E |
| 52 | GV – Lịch hạn nộp tất cả lớp | `Teacher/Schedule` | như Dashboard | `ScheduleScreen` | HĐ | ✅ E2E |
| 53 | GV – Thống kê giảng dạy (hồ sơ) | `Teacher/Profile` | fan-out như Dashboard | `AccountScreen` | HĐ (thông tin cá nhân Web dùng dữ liệu giả → Mobile lấy `GET /users/:id`) | ✅ E2E |
| 54 | Đề cương học phần (xem / tải lên / thay / xóa) | (không có giao diện) | `GET/POST/PATCH/DELETE /courses/:id/syllabus` | tab Tổng quan › Đề cương | BE | ✅ E2E |
| 55 | Review mã nguồn kiểu GitHub: từng dòng code, nhận xét "Reviewer AI" chèn dưới dòng lỗi (LỖI / CẢNH BÁO / GỢI Ý), "Gợi ý chỉnh sửa", "Tổng kết đánh giá" | `components/AICodeReview` | `fileUrl` (Cloudinary) + `aiFeedbackData.errors[].line` | `AssignmentResultScreen`, `SubmissionReviewScreen` › Nhận xét của AI | HĐ | ✅ E2E |
| 56 | GV – Xem "Nội dung mã nguồn" bài nộp khi chưa chấm | `Teacher/GradeEdit` | `fileUrl` | `SubmissionReviewScreen` (chỉ với file mã nguồn, bỏ qua PDF/Word) | HĐ | ✅ E2E |
| 57 | GV – Bấm "AI Chấm" lại bài đã có điểm | `AssignmentDetail` | `POST /submissions/:id/grade/ai` | **Không chuyển**: backend trả 400 "Bài nộp này đã được chấm điểm rồi"; GV dùng "Điều chỉnh điểm" | 1P | — |
| 58 | GV – Xếp loại theo điểm đang nhập, xác nhận "Điểm cũ → Điểm mới" | `Teacher/GradeEdit` | — | `SubmissionReviewScreen` › Điều chỉnh điểm | HĐ | ✅ E2E (không lưu) |
| 59 | GV – Trích nội dung phúc khảo trên từng bài nộp | `AssignmentDetail` | `/assignments/:id/submissions` | `AssignmentManageScreen` | HĐ | ✅ E2E |
| 60 | GV – "Thống kê bài tập" (biểu đồ) + lọc Tất cả / Đang mở / Quá hạn | `Teacher/.../AssignmentsTab` | `/courses/:id/assignments` | `LecturerCourseScreen` › tab Bài tập | HĐ | ✅ E2E |
| 61 | GV – Tổng quan: "Các lớp học phần" gần đây, thanh tiến độ nộp bài, "Xem tất cả" hạn nộp | `Teacher/Dashboard` | như Dashboard | `LecturerHomeScreen` | HĐ | ✅ E2E |
| 62 | GV – Lịch: "% đã nộp" và trạng thái "Hoàn tất" | `Teacher/Schedule` | như Dashboard | `ScheduleScreen` | HĐ | ✅ E2E |
| 63 | GV – Phúc khảo: lọc theo bài tập | `Teacher/Feedback` | `/assignments/:id/feedbacks` | `LecturerAppealsScreen` | HĐ | ✅ E2E |
| 64 | GV – Điểm danh: tìm sinh viên, hiện lớp hành chính | `Teacher/.../AttendanceTab` | `GET /api/attendance/:id?week=` | `LecturerCourseScreen` › tab Điểm danh | HĐ | ✅ E2E |
| 65 | SV – "Thông tin bài tập" (mô tả, tệp đề) ở trang kết quả | `User/AssignmentResult` | `GET /assignments/:id` | `AssignmentResultScreen` | HĐ | ✅ E2E |
| 66 | SV – "Trạng thái bài tập" (biểu đồ Đang mở / Đã nộp / Quá hạn) của lớp | `User/ClassDetail/OverviewTab` | `/courses/:id/assignments`, `/my/submissions` | `StudentCourseScreen` › tab Tổng quan | HĐ | ✅ E2E |
| 67 | SV – Sắp xếp Mới nhất / Gần hạn nhất, trích nhận xét AI trong danh sách bài tập | `User/ClassDetail/AssignmentsTab` | như trên | `StudentCourseScreen` › tab Bài tập | HĐ | ✅ E2E |
| 68 | SV – Lịch: "Ghi chú" (mô tả bài tập) | `User/Schedule` | như Dashboard | `ScheduleScreen` | HĐ | ✅ E2E |
| 69 | SV – Trang phúc khảo: tóm tắt nhận xét AI (tối đa 5 lỗi), liên kết bảng điểm học phần | `User/GradeFeedback` | `aiFeedbackData` | `GradeAppealScreen` | HĐ | ✅ E2E |
| 70 | Xem trước tệp ngay trong ứng dụng (đề bài, tài liệu, đề cương, bài nộp) | modal xem trước (Google Docs viewer) | `fileUrl` | `FilePreviewScreen`: PDF vẽ bằng pdf.js ngay trong app (không phụ thuộc Google); Word/Excel/PowerPoint qua Google Docs viewer, tự tải lại khi viewer trả trang trắng (tối đa 3 lần, rồi hiện Thử lại / Tải về); ảnh; mã nguồn theo dòng; nút tải riêng | HĐ | ✅ E2E |
| 71 | GV – Tải bài nộp ngay trên từng dòng danh sách | `AssignmentDetail` | `files[].fileUrl` | `AssignmentManageScreen` (nút tải ở mỗi dòng) | HĐ | ✅ E2E |
| — | Lịch tháng ở Dashboard, "Sắp diễn ra", "Hoạt động gần đây", liên kết nhanh (Phòng học online, Diễn đàn…), thành tích GV, "Thông báo học vụ", niên khóa, "Nhận xét GV" (`submission.feedback` không có trong backend), nút Cài đặt | nhiều trang | không có | **Không chuyển** (không có nghiệp vụ/dữ liệu) | UI | — |
| — | Khu vực Admin (role/permission) | `layouts/Admin/*` | không có | **Không chuyển** | UI | — |
| — | Quản lý user (`/users/admin`, đổi role/trạng thái) | (không có giao diện) | `GET /users/admin`, `PATCH /users/admin/:id/*` | **Không chuyển** (Web không có, có lỗ hổng phân quyền — mục 8.4) | BE | — |

## Khác biệt có chủ đích so với Website

| Website | Mobile | Lý do |
|---|---|---|
| Gọi `POST /api/auth/logout` (không tồn tại → 404) | Xóa token khỏi Keychain/Keystore | Backend dùng JWT không trạng thái |
| Bảng điểm SV truyền `user._id` (undefined) nên không tải | Dùng `user.id` từ phiên đăng nhập | Sửa lỗi Web, đúng API |
| GV nhập điểm truyền id ghi danh, đọc sai cấu trúc response | Dùng id sinh viên, đọc `{status, finalScore, components[]}` | Đúng API |
| Xuất danh sách SV tạo file ở trình duyệt | Gọi `GET /courses/:id/export-students` của backend | Dùng API có sẵn |
| Trạng thái phúc khảo `REJECTED` | Chỉ `PENDING` / `RESOLVED` | Backend không có `REJECTED` |
| Cho chọn file `.zip` khi nộp bài | Chỉ đuôi backend chấp nhận | Tránh lỗi upload |
| Lịch tháng, "Sắp diễn ra", "Hoạt động gần đây", thành tích GV (dữ liệu cứng) | Không chuyển; Lịch Mobile hiển thị hạn nộp thật | Quy tắc "không dữ liệu giả" |
| Đề cương học phần: chưa có giao diện | Xem / tải lên / thay / xóa | Backend đã có API |
| Sửa đầu điểm thành phần sau khi có điểm Cuối kỳ (backend trả 403) | Hiện biểu tượng khóa, chỉ cho sửa Cuối kỳ | Khớp quy tắc khóa của backend |
