# Danh sách API Mobile sử dụng

Tất cả endpoint thuộc backend hiện có (`student-management-back-end`, nhánh `develop`). **Mobile không thêm endpoint mới.**

- Base URL: cấu hình trong app (`config/env.ts` + màn **Cấu hình máy chủ**), VD `http://10.0.2.2:5000` (emulator) hoặc `https://api.ten-mien.vn`.
- Xác thực: `Authorization: Bearer <JWT>` cho mọi endpoint trừ nhóm Auth công khai. JWT hết hạn sau 7 ngày (`LOGIN_EXPIRE_IN`).
- Response chuẩn: `{ status, success, message, data }`; lỗi `{ status, success: false, message, error }`. Danh sách sinh viên có thêm `pagination` ở cấp gốc.
- Giới hạn: 100 request/phút/IP (`REQUESTS_LIMIT_PER_MINUTE`).
- Mã nguồn gọi API: `src/api/*.ts` (cột "Hàm").

Ký hiệu quyền: **SV** sinh viên · **GV** giảng viên · **Mọi** mọi tài khoản đã đăng nhập · **Công khai** không cần token.

## Xác thực & người dùng — `api/auth.ts`

| Method | Endpoint | Quyền | Hàm | Màn hình |
|---|---|---|---|---|
| POST | `/api/auth/login` | Công khai | `authApi.login` | Đăng nhập |
| POST | `/api/auth/register` | Công khai | `authApi.register` | Đăng ký SV (email `@stu.ptit.edu.vn`, gửi email xác thực) |
| POST | `/api/auth/forgot-password` | Công khai | `authApi.forgotPassword` | Quên mật khẩu |
| POST | `/api/auth/reset-password` | Công khai | `authApi.resetPassword` | Đặt lại mật khẩu (dán mã/đường dẫn từ email) |
| POST | `/api/auth/change-password` | Mọi | `authApi.changePassword` | Đổi mật khẩu |
| GET | `/api/users/:id` | Mọi | `authApi.getUser` | Khôi phục phiên, Cá nhân (backend không có `/auth/me`) |

## Lớp học phần — `api/courses.ts`

| Method | Endpoint | Quyền | Hàm |
|---|---|---|---|
| GET | `/api/courses?page&limit&search` | Mọi (GV: lớp mình dạy, SV: lớp đã ghi danh) | `coursesApi.list` |
| GET | `/api/courses/:id` | Mọi | `coursesApi.get` |
| POST | `/api/courses` `{courseInfo, gradeComponents}` | GV | `coursesApi.create` |
| PUT | `/api/courses/:id` | GV | `coursesApi.update` |
| DELETE | `/api/courses/:id` | GV | `coursesApi.remove` |
| PATCH | `/api/courses/:id/grade-config` | GV (tổng 100%, có Điểm danh + Cuối kỳ, chưa có điểm SV) | `coursesApi.updateGradeConfig` |
| GET | `/api/courses/:id/students?page&limit&search&sortBy&sortOrder` | Mọi | `coursesApi.students` |
| POST | `/api/courses/:id/students` `{userCode}` | GV | `coursesApi.addStudent` |
| DELETE | `/api/courses/:id/students/:studentId` | GV | `coursesApi.removeStudent` |
| POST | `/api/courses/:id/import-students-excel` (file, cột "Mã người học") | GV | `coursesApi.importStudents` |
| GET | `/api/courses/:id/export-students` (file .xlsx) | GV | `coursesApi.exportStudentsPath` + tải bằng blob-util |
| GET / POST / DELETE | `/api/courses/:id/announcements[/:aid]` | GET Mọi · POST/DELETE GV | `coursesApi.announcements` / `postAnnouncement` / `deleteAnnouncement` |
| GET / POST / PATCH / DELETE | `/api/courses/:id/materials[/:mid]` (tối đa 10 file) | GET Mọi · còn lại GV | `coursesApi.materials` / `uploadMaterials` / `renameMaterial` / `deleteMaterial` |
| GET / POST / PATCH / DELETE | `/api/courses/:id/syllabus` (field `files`) | GET Mọi · còn lại GV | `coursesApi.syllabus` / `uploadSyllabus` / `deleteSyllabus` |

## Bài tập & bài nộp — `api/assignments.ts`

| Method | Endpoint | Quyền | Hàm |
|---|---|---|---|
| GET | `/api/courses/:id/assignments` | Mọi | `assignmentsApi.listByCourse` |
| GET | `/api/assignments/:id` | Mọi | `assignmentsApi.get` |
| POST | `/api/courses/:id/assignments` (multipart: title, description, dueDate, maxScore, file) | GV | `assignmentsApi.create` |
| PUT | `/api/assignments/:id` (multipart; chỉ gửi `dueDate` khi đổi) | GV | `assignmentsApi.update` |
| DELETE | `/api/assignments/:id` | GV | `assignmentsApi.remove` |
| POST | `/api/assignments/:id/submissions` (≤10 file, 1 lần/bài) | SV | `submissionsApi.submit` |
| GET | `/api/my/submissions` | SV | `submissionsApi.mine` |
| GET | `/api/assignments/:id/submissions` | GV | `submissionsApi.byAssignment` |
| GET | `/api/assignments/:id/submissions/not-submitted` | GV | `submissionsApi.notSubmitted` |
| GET | `/api/assignments/:id/feedbacks` | GV | `submissionsApi.feedbacks` |
| GET | `/api/submissions/:id` | GV | `submissionsApi.detail` |
| POST | `/api/submissions/:id/grade/ai` (timeout 90s) | SV chủ bài / GV | `submissionsApi.gradeAI` |
| PATCH | `/api/submissions/:id/score` `{score}` | GV (bài đã chấm, 0 ≤ điểm ≤ maxScore) | `submissionsApi.adjustScore` |
| POST / DELETE | `/api/submissions/:id/feedback` `{content}` | SV (gửi khi đã chấm; thu hồi khi chưa giải quyết) | `submissionsApi.sendFeedback` / `revokeFeedback` |
| POST | `/api/submissions/:id/reply` `{content}` | GV | `submissionsApi.reply` |

## Điểm danh, điểm, thông báo — `api/academic.ts`

| Method | Endpoint | Quyền | Hàm |
|---|---|---|---|
| GET | `/api/attendance/:courseId?week=1..20` | GV | `attendanceApi.byCourse` |
| GET | `/api/attendance/:courseId/me` | SV | `attendanceApi.mine` |
| POST | `/api/attendance/:courseId/import` (Excel: CM, P/CP, KP, MS) | GV | `attendanceApi.import` |
| PATCH | `/api/courses/:id/grades/students/:sid/components/:cid` `{score}` | GV | `gradesApi.inputComponent` |
| PATCH | `/api/courses/:id/grades/students/:sid/final` `{score}` (khóa đầu điểm khác) | GV | `gradesApi.inputFinal` |
| GET | `/api/courses/:id/grades/students/:sid/final` | GV · SV (chỉ của mình) | `gradesApi.final` |
| GET | `/api/notifications?page&limit&isRead` | Mọi | `notificationsApi.list` |
| PATCH | `/api/notifications/:id/read` · `/api/notifications/read-all` | Mọi | `notificationsApi.markRead` / `markAllRead` |
| DELETE | `/api/notifications/:id` | Mọi | `notificationsApi.remove` |

## Ràng buộc backend được kiểm tra trước ở app

| Ràng buộc | Nơi kiểm tra trong app |
|---|---|
| Mã lớp chỉ chữ + số, không trùng; tên ≤ 100; tín chỉ 1–10 | `courseSchema` |
| Tiêu đề bài ≤ 200; hạn nộp ở tương lai; 0 < điểm tối đa ≤ 100 | `assignmentSchema` |
| Tổng hệ số = 100%, bắt buộc Điểm danh + Cuối kỳ | `utils/gradeComponents.validateComponents` |
| Nộp ≤ 10 file, ≤ 5MB/file, đuôi file backend cho phép (không nhận .zip) | `FILE_RULES.submission` |
| Phúc khảo ≤ 1000 ký tự, chỉ khi đã chấm | `appealSchema` + trạng thái màn hình |
| Điểm điều chỉnh 0..maxScore (backend cũng kiểm tra); điểm thành phần / cuối kỳ 0..10 (backend KHÔNG kiểm tra — chỉ app chặn) | `scoreSchema`, `StudentGradeScreen` |
| Email PTIT khớp khóa/số thứ tự với mã SV | `registerSchema` |
