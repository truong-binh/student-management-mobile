# BÁO CÁO AUDIT — STUDENT MANAGEMENT (Web → Mobile)

> Phase 1 của kế hoạch chuyển đổi. Ngày lập: 17/12/2026.
> Phạm vi: đọc toàn bộ source code Frontend (React/Vite) và Backend (Node/Express/MongoDB), đối chiếu tính tương thích, liệt kê chức năng và API, đề xuất kiến trúc Mobile.

## 0. Kết luận nhanh

| Câu hỏi | Kết luận |
|---|---|
| Backend `truong-binh/student-management-back-end` (nhánh `master`) có phải backend của Frontend? | **KHÔNG.** Nhánh `master` chỉ có 1 commit `public` chứa bộ khung mẫu "June Edu" (admin / role / permission / seeders). Không có route `courses`, `assignments`, `submissions`… mà Frontend gọi. |
| Backend thật của Frontend ở đâu? | Nhánh `develop` của `HungTran-D23ptit/student-management-back-end` (153 commit, có đủ 13 nhóm route). Đã push nguyên lịch sử lên `truong-binh/student-management-back-end`, nhánh **`develop`**. Từ nay đây là backend chính thức. |
| README backend ghi "June Edu – Kindergarten" có nghĩa là sai dự án? | README là phần còn sót từ boilerplate (`package.json` vẫn tên `june-kids`). Code nghiệp vụ trên `develop` đúng là Student Management (`APP_NAME=Student Management System`, model `Course`, `Assignment`, `Submission`, `Attendance`, `StudentGrade`…). |
| Frontend và Backend (`develop`) có tương thích? | **Tương thích ở mức endpoint** (52/54 endpoint FE gọi đều tồn tại). Có 2 endpoint FE gọi nhưng BE không có (`GET /api/auth/me`, `POST /api/auth/logout`) và nhiều chỗ FE đọc sai shape dữ liệu (chi tiết mục 7). |
| Cấu hình URL/PORT | Lệch: FE `.env.example` → `VITE_API_URL=http://localhost:3001`, BE mặc định `PORT=5000` (`.env` cũng là 5000). Mobile dùng cấu hình riêng theo môi trường (mục 9). |
| Có thể chuyển sang Mobile mà không sửa Backend? | **Có.** Mọi chức năng đang hoạt động trên Web đều làm được bằng API hiện có. Không cần thêm API cho bản Mobile (mục 8.3). |

---

## 1. Tổng quan kiến trúc Frontend

- **Stack:** React 18 + Vite, React Router DOM v6 (data router + `loader`), Ant Design 5, SCSS modules + Tailwind, TanStack React Query 5, Zustand (persist `localStorage`), Axios, dayjs, chart.js, xlsx-js-style.
- **Cấu trúc:** `src/api/**` (gọi API, chia `admin/*` = nghiệp vụ chính, `user/*` = auth/thông báo/user), `src/hooks/**` (React Query hooks), `src/pages/{Auth,User,Teacher}`, `src/layouts/{User/MainLayout, Admin/*}`, `src/router/{route.js, rootLoader.js}`, `src/stores/authStore.js`.
- **HTTP client:** `api/rootApi.js` — `baseURL = VITE_API_URL`, interceptor gắn `Authorization: Bearer <localStorage.token>`; lỗi **không reject** mà resolve `{ success:false, message }`; 401 → logout + chuyển `/login`.
- **Xác thực:** token JWT ở `localStorage.token`, user ở `localStorage['auth-storage']` (zustand persist). Phân quyền: `role === 'LECTURER'` → giao diện Giảng viên, còn lại → Sinh viên. Guard ở `rootLoader.js`.
- **Thông báo:** polling `GET /api/notifications` mỗi 20 giây. Firebase có trong `package.json`/env nhưng **không có code nào sử dụng** (không có push notification).
- **Phần sót lại từ template:** `layouts/Admin/AdminLayout`, `routeMap.js`, `token_admin`, `pages/Home`, logo June Kids — không truy cập được.

## 2. Tổng quan kiến trúc Backend (`develop`)

- **Stack:** Node.js 20, Express 4 (Babel, alias `@/`), MongoDB Atlas qua Mongoose 8, JWT (`jsonwebtoken`), bcrypt, multer + `multer-storage-cloudinary` (Cloudinary, `resource_type: raw`), xlsx/exceljs (import/export Excel), node-cron (nhắc hạn nộp), Brevo (gửi mail), Groq API tương thích OpenAI (`llama-3.3-70b-versatile`) để **AI chấm bài**, Swagger tại `/api/docs`.
  > Cập nhật 17/12/2026: Groq đã gỡ model `llama-3.3-70b-versatile` → AI chấm bài lỗi 500. Sửa ở nhánh backend `fix/groq-model` (model cấu hình qua `GROQ_MODEL`, mặc định `openai/gpt-oss-120b`).
- **Triển khai:** Vercel serverless (`api/[[...slug]].js` + `vercel.json`) hoặc `node build/main.js`.
- **Pipeline request:** `cors` → `standardResponseHandler` (chuẩn hóa mọi `res.json` thành `{ status, success, message, data | error }`) → favicon/static → rate limit (`REQUESTS_LIMIT_PER_MINUTE`, mặc định 100/phút/IP) → helmet → body parser 50 MB → routes → 404 → error handler.
- **Xác thực:** `authMiddleware` đọc `Authorization: Bearer`, verify JWT (`JWT_SECRET`, type `USER_AUTHORIZATION`, hết hạn `LOGIN_EXPIRE_IN=7d`), gán `req.user = { id, email, role }`. Không có refresh token, không có endpoint logout (JWT stateless).
- **Phân quyền:** `authorize('LECTURER' | 'STUDENT' | 'ADMIN')` + kiểm tra quyền sở hữu trong service (GV chủ lớp, SV thuộc lớp). Role `ADMIN` có trong `authorize(...)` nhưng enum `User.role` chỉ có `STUDENT | LECTURER`.
- **CORS:** request không có header `Origin` (app native) **được chấp nhận** → Mobile gọi trực tiếp không bị chặn.

## 3. Công nghệ hiện tại

| Lớp | Công nghệ |
|---|---|
| Web | React 18, Vite 5, React Router 6, Ant Design 5, React Query 5, Zustand, Axios, dayjs, chart.js, SCSS, Tailwind |
| API | Node 20, Express 4, Babel, Mongoose 8, JWT, bcrypt, multer, Cloudinary, xlsx, exceljs, node-cron, Brevo, Groq (OpenAI-compatible) |
| Dữ liệu | MongoDB Atlas (DB `student_management`), Cloudinary (file `raw`) |
| Hạ tầng | Vercel (FE + BE serverless) |

## 4. Cấu trúc Database (MongoDB)

| Collection | Trường chính | Ghi chú |
|---|---|---|
| `users` | `userCode` (unique, regex `^B\d{2}[A-Z]{4}\d{3}$`), `email` (unique), `password` (bcrypt), `fullName`, `className`, `birthDate`, `role` (`STUDENT`/`LECTURER`), `status` (`ACTIVE`/`INACTIVE`), `emailVerified`, token xác thực/đặt lại mật khẩu | Đăng ký chỉ tạo `STUDENT`; GV được tạo trực tiếp trong DB |
| `courses` | `courseCode` (unique theo logic), `courseName`, `semester`, `credits` 1–10, `description`, `lecturerId → users`, `gradeComponents[] { _id, name, weight 1–100, type: ATTENDANCE/ASSIGNMENT/MIDTERM/FINAL_EXAM/OTHER, isMandatory }` | Tổng `weight` = 100, bắt buộc có ATTENDANCE + FINAL_EXAM |
| `coursestudents` | `course`, `student`, `joinedAt` | unique (course, student) |
| `assignments` | `courseId`, `title` ≤200, `description`, `fileUrl`, `dueDate` (phải ở tương lai), `maxScore` (0–10 theo schema) | API trả thêm `dueDateFormatted`, `status` ("Đang mở"/"Quá hạn") |
| `submissions` | `assignment`, `student`, `files[] { fileUrl, fileName }`, `status` (`NOT_SUBMITTED`/`SUBMITTED`/`LATE`/`GRADED`), `score` 0–10, `aiFeedback`, `aiFeedbackData { summary, strengths[], errors[] { location, line, snippet, issue, suggestion }, feedback }`, `gradedAt`, `studentFeedback { content ≤1000, submittedAt }`, `lecturerReply { content ≤1000, repliedAt }`, `feedbackStatus` (`NONE`/`PENDING`/`RESOLVED`) | unique (assignment, student) → mỗi SV nộp 1 lần |
| `attendances` | `course`, `student`, `status` (`PRESENT`/`ABSENT`/`EXCUSED`/`LATE`), `weekNumber` 1–20, `sessionDate`, `recordedAt` | unique (course, student, weekNumber) |
| `studentgrades` | `course`, `student`, `componentScores[] { componentId, score }`, `finalExamScore`, `isLocked`, `isExported` | Nhập điểm cuối kỳ → khóa điểm thành phần |
| `announcements` | `courseId`, `content` ≤2000 (escape `<>`), `createdBy` | |
| `materials` | `courseId`, `title`, `fileUrl`, `publicId`, `type` (đuôi file) | |
| `syllabi` | `courseId`, `title`, `fileUrl`, `publicId`, `version` | Mỗi lớp 1 đề cương |
| `notifications` | `user`, `type` (9 loại), `title`, `message`, `metadata { courseId, assignmentId, submissionId }`, `isRead` | |
| `files` | `submission`, `fileName`… | Không được sử dụng |

## 5. Danh sách chức năng hiện có & bảng đối chiếu Web → Mobile

Trạng thái: **HĐ** = hoạt động với API thật · **1P** = có API nhưng Web lỗi/thiếu (Mobile sửa đúng theo API) · **UI** = chỉ giao diện/dữ liệu cứng trên Web (không chuyển, không có nghiệp vụ) · **BE** = Backend có nhưng Web chưa có giao diện.

| STT | Chức năng trên Website | Component Frontend | API sử dụng | Backend xử lý | Màn hình Mobile | Trạng thái |
|---|---|---|---|---|---|---|
| 1 | Đăng nhập | `Auth/Login` | `POST /api/auth/login` | `auth.controller.login` | `LoginScreen` | HĐ |
| 2 | Đăng ký SV (email PTIT, mã SV) | `Auth/Register` | `POST /api/auth/register` | `registerService` (kiểm tra email ↔ mã SV, gửi mail) | `RegisterScreen` | HĐ |
| 3 | Xác thực email | `Auth/VerifyEmail` | `GET /api/auth/verify-email` | `verifyEmailService` | Link trong email mở trang Web (xem 8.2) | HĐ (Web) |
| 4 | Quên mật khẩu | `Auth/ForgotPassword` | `POST /api/auth/forgot-password` | `forgotPasswordService` | `ForgotPasswordScreen` | HĐ |
| 5 | Đặt lại mật khẩu bằng token | `Auth/ForgotPassword?token=` | `POST /api/auth/reset-password` | `resetPasswordService` | `ResetPasswordScreen` (dán mã/đường dẫn từ email) | HĐ |
| 6 | Đổi mật khẩu | `User/Profile`, `Teacher/Profile` | `POST /api/auth/change-password` | `changePasswordService` | `ChangePasswordScreen` | HĐ |
| 7 | Đăng xuất | Sidebar | `POST /api/auth/logout` (**không tồn tại**) | — | Xóa token khỏi Keychain/Keystore | 1P |
| 8 | Hồ sơ cá nhân | `User/Profile` | `GET /api/users/:id` | `user.service.getUserById` | `ProfileScreen` (cả 2 vai trò) | HĐ (GV: 1P – Web hiện dữ liệu giả) |
| 9 | Thông báo: danh sách, chưa đọc, tải thêm | `MainLayout` (chuông) | `GET /api/notifications` | `getNotificationsService` | `NotificationsScreen` + badge | HĐ |
| 10 | Đánh dấu đã đọc / tất cả | `MainLayout` | `PATCH /api/notifications/:id/read`, `/read-all` | | `NotificationsScreen` | HĐ |
| 11 | Xóa thông báo | (hook, không có nút) | `DELETE /api/notifications/:id` | | `NotificationsScreen` (giữ để xóa) | BE |
| 12 | Điều hướng từ thông báo | `MainLayout` | — | `metadata` | Deep link nội bộ theo `type` | HĐ (`GRADE_UPDATED` Web bỏ sót) |
| 13 | SV – Tổng quan: thống kê, hạn nộp gần, điểm mới | `User/Dashboard` | `GET /api/courses`, `/courses/:id/assignments`, `/my/submissions` | course/assignment/submission service | `StudentDashboardScreen` | HĐ (lịch + "sắp diễn ra" là UI) |
| 14 | SV – Hạn nộp sắp tới (lọc 24h/3 ngày/7 ngày, tìm kiếm) | `User/UpcomingDeadlines` | như trên | | `UpcomingDeadlinesScreen` | HĐ |
| 15 | SV – Tổng hợp điểm bài tập (lọc theo lớp) | `User/GradeOverview` | `GET /api/my/submissions` | | `GradeOverviewScreen` | HĐ |
| 16 | SV – Danh sách lớp (tìm kiếm, lọc học kỳ, tiến độ) | `User/Classes` | `GET /api/courses` (+ bài tập, bài nộp) | `getAllCoursesService` | `CoursesScreen` | HĐ |
| 17 | SV – Chi tiết lớp: tổng quan (thông báo, tài liệu, chuyên cần, tiến độ bài tập) | `User/ClassDetail/OverviewTab` | `GET /courses/:id`, `/announcements`, `/materials`, `/attendance/:id/me` | | `CourseDetailScreen` › tab Tổng quan | HĐ |
| 18 | SV – Tải tài liệu | `OverviewTab` | `fileUrl` Cloudinary | | Mở/tải file qua trình duyệt hệ thống | HĐ |
| 19 | SV – Toàn bộ thông báo lớp | `User/ClassAnnouncements` | `GET /courses/:id/announcements` | | `AnnouncementsScreen` | HĐ |
| 20 | SV – Điểm danh cá nhân | `User/ClassDetail/AttendanceTab` | `GET /api/attendance/:id/me` | `getMyAttendanceService` | tab Điểm danh | HĐ |
| 21 | SV – Danh sách bài tập của lớp (lọc trạng thái) | `User/ClassDetail/AssignmentsTab` | `/courses/:id/assignments`, `/my/submissions` | | tab Bài tập | 1P (Web đánh dấu sai "đã chấm") |
| 22 | SV – Bảng điểm học phần (điểm thành phần, tổng kết) | `User/ClassDetail/GradesTab` | `GET /courses/:id/grades/students/:sid/final` | `calculateStudentFinalGrade` | tab Điểm | 1P (Web truyền `user._id` = undefined nên không gọi API) |
| 23 | SV – Nộp bài (nhiều file ≤10, đếm ngược hạn nộp) | `User/AssignmentSubmit` | `GET /assignments/:id`, `POST /assignments/:id/submissions` | `createSubmission` (Cloudinary) | `AssignmentSubmitScreen` | HĐ |
| 24 | SV – AI chấm bài tự động sau khi nộp | `useSubmission` | `POST /api/submissions/:id/grade/ai` | `gradeSubmissionAI` (Groq) | tự gọi sau khi nộp + nút "Chấm lại bằng AI" khi chưa có điểm | HĐ |
| 25 | SV – Xem kết quả & nhận xét AI | `User/AssignmentResult` | `GET /my/submissions` | | `AssignmentResultScreen` | HĐ |
| 26 | SV – Gửi / thu hồi phúc khảo | `User/GradeFeedback` | `POST`/`DELETE /api/submissions/:id/feedback` | `submitFeedback` / `revokeFeedback` | `GradeAppealScreen` | HĐ |
| 27 | SV – Danh sách phúc khảo của tôi | `User/Feedback` | `GET /api/my/submissions` | | `MyAppealsScreen` | 1P (Web link sai `classroom`, trạng thái `REJECTED` không tồn tại) |
| 28 | SV – Báo cáo GPA hệ 4 theo học kỳ (biểu đồ) | `User/Profile` | `/courses`, `/my/submissions` | (tính ở client) | `ProfileScreen` › GPA | HĐ |
| 29 | SV – Lịch hạn nộp | `User/Schedule` | như Dashboard | | `ScheduleScreen` (dùng chung 2 vai trò) | HĐ |
| 30 | GV – Tổng quan: thống kê, biểu đồ chấm bài theo lớp, hạn nộp, lớp gần đây | `Teacher/Dashboard` | `/courses`, `/courses/:id/students`, `/assignments`, `/assignments/:id/submissions` | | `TeacherDashboardScreen` | HĐ ("hoạt động gần đây", lịch là UI) |
| 31 | GV – Danh sách lớp, tìm kiếm | `Teacher/Classes` | `GET /api/courses?search` | | `CoursesScreen` | HĐ (lọc trạng thái Web lỗi, không có trường status) |
| 32 | GV – Tạo / sửa / xóa lớp học phần | `CourseModal` | `POST`/`PUT`/`DELETE /api/courses` | course.service (cấu trúc điểm mặc định) | `CourseFormScreen` + xác nhận xóa | HĐ |
| 33 | GV – Đăng / xóa thông báo lớp | `Teacher/ClassDetail/OverviewTab` | `POST`/`DELETE /courses/:id/announcements` | announcement.service (+ thông báo SV) | tab Tổng quan | HĐ |
| 34 | GV – Tải lên / xóa tài liệu | `OverviewTab` | `POST`/`DELETE /courses/:id/materials` | material.service (Cloudinary) | tab Tổng quan | HĐ |
| 35 | GV – Đổi tên tài liệu | `OverviewTab` (không có nút gọi) | `PATCH /courses/:id/materials/:mid` | | menu tài liệu › Đổi tên | 1P |
| 36 | GV – Danh sách SV (tìm kiếm, phân trang server) | `StudentsTab` | `GET /courses/:id/students?page&limit&search` | `getStudentsByCourseService` | tab Sinh viên (cuộn vô hạn) | HĐ |
| 37 | GV – Thêm SV theo mã / xóa SV khỏi lớp | `StudentsTab` | `POST /courses/:id/students`, `DELETE .../students/:sid` | | tab Sinh viên | HĐ |
| 38 | GV – Import SV từ Excel | `StudentsTab` | `POST /courses/:id/import-students-excel` | `importStudentsFromExcelService` | tab Sinh viên › chọn file .xlsx | HĐ |
| 39 | GV – Export danh sách SV Excel | `StudentsTab` (tạo file phía client) | (Mobile dùng `GET /courses/:id/export-students` có sẵn ở BE) | `exportStudentsToExcelService` | tab Sinh viên › Xuất Excel (lưu + chia sẻ file) | HĐ |
| 40 | GV – Điểm danh theo tuần | `Teacher/.../AttendanceTab` | `GET /api/attendance/:id?week=` | `getAttendanceByCourseService` | tab Điểm danh | HĐ |
| 41 | GV – Import điểm danh Excel | `AttendanceTab` | `POST /api/attendance/:id/import` | `importAttendanceService` | tab Điểm danh | HĐ |
| 42 | GV – Danh sách bài tập (lọc, biểu đồ) | `Teacher/.../AssignmentsTab` | `/courses/:id/assignments` | | tab Bài tập | HĐ |
| 43 | GV – Tạo bài tập (hạn nộp, điểm tối đa, file đề) | `CreateAssignmentTab` | `POST /courses/:id/assignments` (multipart) | `createAssignmentService` (+ thông báo SV) | `AssignmentFormScreen` | HĐ (Web nuốt lỗi) |
| 44 | GV – Sửa / xóa bài tập | `AssignmentDetail` | `PUT`/`DELETE /api/assignments/:id` | | `AssignmentFormScreen`, `TeacherAssignmentScreen` | HĐ |
| 45 | GV – Bài nộp của bài tập, SV chưa nộp, lọc, tìm kiếm | `AssignmentDetail` | `/assignments/:id/submissions`, `/submissions/not-submitted` | | `TeacherAssignmentScreen` | HĐ (Web bỏ qua `files[]`) |
| 46 | GV – AI chấm bài | `AssignmentDetail` | `POST /submissions/:id/grade/ai` | | `SubmissionReviewScreen` | 1P (Web chỉ hiện với file .txt) |
| 47 | GV – Xem bài nộp, nhận xét AI, sửa điểm | `Teacher/GradeEdit` | `GET /submissions/:id`, `PATCH /submissions/:id/score` | `adjustScore` | `SubmissionReviewScreen` | HĐ |
| 48 | GV – Trả lời phúc khảo (kèm sửa điểm) | `GradeEdit` | `POST /submissions/:id/reply` | `replyFeedback` (+ thông báo SV) | `SubmissionReviewScreen` | HĐ |
| 49 | GV – Danh sách phúc khảo (lọc lớp/bài/trạng thái) | `Teacher/Feedback` | `/assignments/:id/feedbacks` | `getFeedbacksByAssignment` | `TeacherAppealsScreen` | HĐ |
| 50 | GV – Cấu trúc điểm (tổng 100%) | `Teacher/.../GradesTab` | `PATCH /courses/:id/grade-config` | `updateGradeConfigService` | `GradeConfigScreen` | 1P (Web crash: thiếu import `Input`) |
| 51 | GV – Nhập điểm thành phần / cuối kỳ, xem tổng kết | `Teacher/.../GradesTab` | `PATCH .../components/:cid`, `PATCH .../final`, `GET .../final` | grade.service | tab Điểm + `StudentGradeScreen` | 1P (Web đọc sai shape, truyền id ghi danh thay id SV) |
| 52 | GV – Lịch hạn nộp tất cả lớp | `Teacher/Schedule` | như Dashboard | | `ScheduleScreen` | HĐ |
| 53 | GV – Thống kê giảng dạy (hồ sơ) | `Teacher/Profile` | fan-out như Dashboard | | `ProfileScreen` | HĐ (thông tin cá nhân Web dùng dữ liệu giả → Mobile lấy `GET /users/:id`) |
| 54 | Đề cương học phần (xem / tải lên / thay / xóa) | (không có giao diện) | `GET/POST/PATCH/DELETE /courses/:id/syllabus` | syllabus.service (+ thông báo `SYLLABUS_NEW`) | tab Tổng quan › Đề cương | BE |
| — | Lịch tháng ở Dashboard, "Sắp diễn ra", "Hoạt động gần đây", liên kết nhanh (Phòng học online, Diễn đàn…), thành tích GV, niên khóa, nút Cài đặt | nhiều trang | không có | không có | **Không chuyển** (không có nghiệp vụ/dữ liệu) | UI |
| — | Khu vực Admin (role/permission) | `layouts/Admin/*` | không có | không có (thuộc boilerplate) | **Không chuyển** | UI |
| — | Quản lý user (`/users/admin`, đổi role/trạng thái) | (không có giao diện) | `GET /users/admin`, `PATCH /users/admin/:id/*` | user.controller | **Không chuyển** (Web không có, có lỗ hổng phân quyền — mục 8.4) | BE |

## 6. Danh sách API và cách Frontend sử dụng

Base URL: `VITE_API_URL` (Web) / `API_BASE_URL` (Mobile). Tất cả (trừ auth công khai) yêu cầu `Authorization: Bearer <token>`. Response chuẩn: `{ status, success, message, data }` hoặc `{ status, success:false, message, error }`.

| Method | Endpoint | Quyền | Request | Response (`data`) |
|---|---|---|---|---|
| POST | `/api/auth/register` | công khai | `{ userCode, userCodeYear, email, password, fullName, className?, birthDate? }` | `null` |
| GET | `/api/auth/verify-email?token=` | công khai | | `null` |
| POST | `/api/auth/login` | công khai | `{ email, password }` | `{ token, user { id, email, fullName, role } }` |
| POST | `/api/auth/forgot-password` | công khai | `{ email }` | `null` |
| POST | `/api/auth/reset-password` | công khai | `{ token, password }` | `null` |
| POST | `/api/auth/change-password` | đăng nhập | `{ oldPassword, newPassword }` | `null` |
| GET | `/api/users/:id` | đăng nhập | | user (không có password) |
| GET | `/api/notifications?page&limit&type&isRead` | đăng nhập | | `{ notifications[], unreadCount, pagination { page, limit, total, totalPages } }` |
| PATCH | `/api/notifications/read-all` | đăng nhập | | `{ modifiedCount }` |
| PATCH | `/api/notifications/:id/read` | đăng nhập | | notification |
| DELETE | `/api/notifications/:id` | đăng nhập | | `{ deleted: true }` |
| GET | `/api/courses?page&limit&search` | đăng nhập (lọc theo vai trò) | | `{ items[], pagination { totalItems, currentPage, itemsPerPage, totalPages } }` |
| POST | `/api/courses` | GV | `{ courseInfo { courseCode, courseName, semester, credits, description }, gradeComponents[] }` | course |
| GET / PUT / DELETE | `/api/courses/:id` | xem: GV chủ lớp/SV thuộc lớp; sửa/xóa: GV chủ lớp | PUT: `{ courseCode?, courseName?, semester?, credits?, description? }` | course (`lecturerId` populate) |
| PATCH | `/api/courses/:id/grade-config` | GV chủ lớp | `{ gradeComponents[] }` | `gradeComponents[]` |
| GET | `/api/courses/:id/students?page&limit&search&sortBy&sortOrder` | GV chủ lớp, SV thuộc lớp | | `data[] { id, courseId, student, joinedAt }` + `pagination { page, limit, total, totalPages }` ở cấp gốc |
| POST | `/api/courses/:id/students` | GV | `{ userCode }` | enrollment |
| DELETE | `/api/courses/:id/students/:studentId` | GV | | |
| POST | `/api/courses/:id/import-students-excel` | GV | multipart `file` (.xlsx/.xls ≤5MB, cột "Mã người học") | `{ totalInFile, totalFound, importedCount, skippedCount, notFoundUsers[], errors[] }` |
| GET | `/api/courses/:id/export-students` | GV | | file `.xlsx` (binary) |
| GET / POST | `/api/courses/:id/announcements` | xem: thành viên lớp; tạo: GV | `{ content ≤2000 }` | announcement[] / announcement |
| DELETE | `/api/courses/:id/announcements/:annoId` | GV | | |
| GET / POST | `/api/courses/:id/materials` | xem: thành viên; tạo: GV | multipart `attachments[]` ≤10, `title?` | material[] |
| PATCH / DELETE | `/api/courses/:id/materials/:materialId` | GV | `{ title }` | material |
| GET / POST / PATCH / DELETE | `/api/courses/:id/syllabus` | xem: thành viên; ghi: GV | multipart `files` (1 file), `title?` | syllabus hoặc `{}` |
| GET / POST | `/api/courses/:id/assignments` | xem: thành viên; tạo: GV | multipart `title, description?, dueDate (ISO, tương lai), maxScore?, file?` | GET: `{ courseName, assignments[] }`; POST: assignment |
| GET / PUT / DELETE | `/api/assignments/:id` | xem: thành viên; sửa/xóa: GV | PUT multipart như trên | assignment (+ `courseName`, `dueDateFormatted`, `status`) |
| POST | `/api/assignments/:id/submissions` | SV thuộc lớp | multipart `files[]` ≤10 | submission |
| GET | `/api/assignments/:id/submissions` | GV chủ lớp | | submission[] (`student` populate) |
| GET | `/api/assignments/:id/submissions/not-submitted` | GV | | user[] |
| GET | `/api/assignments/:id/feedbacks` | GV chủ lớp | | submission[] có phúc khảo |
| GET | `/api/submissions/:id` | GV chủ lớp | | submission (`assignment`, `student` populate) |
| POST | `/api/submissions/:id/grade/ai` | GV chủ lớp hoặc SV chủ bài | | submission đã chấm |
| PATCH | `/api/submissions/:id/score` | GV | `{ score }` (≤ maxScore, chỉ khi đã chấm) | `{ submission, adjusted { oldScore, newScore } }` |
| POST / DELETE | `/api/submissions/:id/feedback` | SV chủ bài | `{ content ≤1000 }` | submission |
| POST | `/api/submissions/:id/reply` | GV | `{ content ≤1000 }` | submission |
| GET | `/api/my/submissions` | SV | | submission[] (`assignment.courseId.lecturerId` populate) |
| POST | `/api/attendance/:courseId/import` | GV | multipart `file` (.xlsx/.xls ≤10MB) | `{ total, created, updated, errors[] }` |
| GET | `/api/attendance/:courseId?week=` | GV chủ lớp | | attendance[] (`student` populate) |
| GET | `/api/attendance/:courseId/me` | SV | | `{ summary { total, present, excused, absent, late }, records[] }` |
| PATCH | `/api/courses/:id/grades/students/:sid/components/:cid` | GV | `{ score 0–10 }` | studentGrade |
| PATCH | `/api/courses/:id/grades/students/:sid/final` | GV | `{ score 0–10 }` | studentGrade (khóa điểm) |
| GET | `/api/courses/:id/grades/students/:sid/final` | GV, SV (chỉ của mình) | | `{ status: COMPLETED/INCOMPLETE, finalScore?, message?, student, components[] }` hoặc `null` |

## 7. Kết quả đối chiếu Frontend – Backend

### 7.1 Tương thích
- 52/54 endpoint FE gọi có ở BE, đúng method và đường dẫn. FormData field (`files`, `attachments`, `file`) khớp cấu hình multer.
- Cơ chế xác thực khớp: FE gửi `Bearer` token, BE đọc `authorization`. Role `LECTURER`/`STUDENT` thống nhất.
- Quy trình nghiệp vụ thống nhất: GV tạo lớp → thêm/import SV → tạo bài tập → SV nộp → AI chấm → GV điều chỉnh điểm → SV phúc khảo → GV trả lời; thông báo sinh tự động ở BE.

### 7.2 Không tương thích / lỗi phát hiện

| # | Vấn đề | Nguyên nhân | Phương án |
|---|---|---|---|
| 1 | Repo BE chính thức (`master`) là boilerplate June Edu | Commit "public" tạo từ template, không phải code thật | Đã push backend thật lên nhánh `develop` của repo truong-binh. Mobile dùng nhánh này |
| 2 | Lệch cổng API (3001 ↔ 5000) | `.env.example` FE cũ | Mobile cấu hình `API_BASE_URL` theo môi trường; dev Android emulator `http://10.0.2.2:5000` |
| 3 | `GET /api/auth/me`, `POST /api/auth/logout` không tồn tại | FE viết trước BE | Mobile khôi phục phiên bằng `GET /api/users/:id` (đã có); đăng xuất = xóa token (JWT stateless). **Không thêm API** |
| 4 | User sau đăng nhập chỉ có `id` (không có `_id`) | `loginService` trả `id` | Mobile dùng thống nhất `user.id` |
| 5 | Lỗi nghiệp vụ trả HTTP 500 (VD sai mật khẩu) | Service `throw new Error()` không gắn `status` | Mobile hiển thị `message` của BE bất kể status; ghi nhận để sửa BE sau |
| 6 | FE đọc trường không tồn tại: `submission.feedback`, `assignment.classroom`, `course.room/schedule/status`, trạng thái `REJECTED` | FE dựng UI trước khi có API | Mobile chỉ dùng trường có thật (`aiFeedback`, `aiFeedbackData`, `lecturerReply`, `assignment.courseId`) |
| 7 | FE bỏ qua `submission.files[]` ở vài chỗ | BE đổi từ `fileUrl` → `files[]` | Mobile đọc `files[]`, fallback `fileUrl` |
| 8 | Định dạng file upload: FE cho phép `.zip`, mọi loại tài liệu; BE chỉ nhận `pdf, doc, docx, txt, md, json, js, ts, tsx, java, c, cpp, py` | `upload.middleware` giới hạn đuôi | Mobile kiểm tra đuôi file trước khi gửi, báo lỗi rõ ràng |
| 9 | Tab Điểm (GV) crash, đọc sai dữ liệu; tab Điểm (SV) không gọi API | Lỗi FE | Mobile triển khai lại đúng theo API grade |
| 10 | GET điểm tổng kết có side-effect (chuyên cần < 7 → ghi `finalExamScore = 0`, khóa) | Thiết kế BE | Giữ nguyên nghiệp vụ, hiển thị cảnh báo cấm thi |
| 11 | Rate limit 100 request/phút/IP, FE fan-out N+1 | Thiết kế | Mobile cache bằng React Query (staleTime), tải song song có kiểm soát, không polling dày |
| 12 | Link xác thực email / đặt lại mật khẩu trỏ về Web (`APP_URL_CLIENT`) | BE sinh link theo client Web | Mobile: xác thực email trên Web; đặt lại mật khẩu có màn hình nhập mã/dán link |

### 7.3 Upload / download / báo cáo / thống kê
- Upload: Cloudinary (bài nộp, tài liệu, đề cương, file đề bài) — hỗ trợ đầy đủ. Excel (import SV, import điểm danh) xử lý trong RAM — hỗ trợ.
- Download: file Cloudinary là URL công khai → Mobile mở bằng trình duyệt/ứng dụng hệ thống. Export SV Excel: endpoint BE trả binary → Mobile tải về thư mục ứng dụng và mở màn hình chia sẻ.
- Thống kê: tất cả tính ở client từ dữ liệu thật (Dashboard, GPA, biểu đồ) — Mobile tính lại tương tự.

## 8. Những vấn đề cần khắc phục trước/khi chuyển đổi

### 8.1 Bắt buộc (đã xử lý ở Mobile, không sửa BE)
Mục 7.2 #2, #3, #4, #6, #7, #8, #9, #11.

### 8.2 Giới hạn chấp nhận
- Xác thực email chỉ qua link Web (không có domain App Links). Mobile hướng dẫn người dùng mở email.
- Không có push notification (Web cũng không có; Firebase chưa cấu hình). Mobile dùng polling khi app đang mở + badge chưa đọc.

### 8.3 Không cần API mới
Toàn bộ chức năng Mobile dùng API sẵn có. Nếu sau này cần giảm số request của Dashboard, đề xuất (chưa triển khai, tương thích ngược):
- `GET /api/dashboard/student` → `{ courses[], upcomingAssignments[], recentGrades[], stats }`
- `GET /api/dashboard/lecturer` → `{ courses[{ studentCount, assignmentCount, graded, ungraded, feedbacks }], upcomingAssignments[] }`

### 8.4 Lỗi bảo mật Backend cần báo nhóm (ngoài phạm vi Mobile)
- `GET /api/users/:id`: mọi người dùng đăng nhập đều xem được thông tin người khác.
- `PUT /api/users/:id` (GV): nhận nguyên `req.body` → có thể đổi `role`, `password`, `email` của bất kỳ ai.
- `GET /api/users/admin`: truyền thẳng `req.query` vào `User.find` (NoSQL injection theo field).
- `GET /api/courses/:id/export-students`: không kiểm tra GV có phải chủ lớp.
- `POST /api/courses/:id/grades/...`: không kiểm tra GV chủ lớp, không kiểm tra SV thuộc lớp.

## 9. Kiến trúc Mobile đề xuất

- **React Native CLI 0.81.5 + TypeScript** (bản khớp đúng toolchain trên máy: Android SDK 36, build-tools 36.0.0, NDK 27.1.12297006; New Architecture bật mặc định).
- **Điều hướng:** React Navigation 7 — Native Stack + Bottom Tabs, tách `AuthStack`, `StudentTabs`, `LecturerTabs` theo vai trò.
- **Dữ liệu:** Axios client tập trung (interceptor gắn token, chuẩn hóa lỗi thành `ApiError`, 401 → đăng xuất) + TanStack React Query (cache, retry, refetch khi quay lại app).
- **Trạng thái:** Zustand (`authStore`) — token lưu bằng **react-native-keychain** (Android Keystore / iOS Keychain), không lưu AsyncStorage.
- **Form:** React Hook Form + Zod.
- **UI:** design system riêng (theme màu, typography, spacing), `react-native-vector-icons` (MaterialDesignIcons), `react-native-safe-area-context`, toast `react-native-toast-message`.
- **Native khác:** `@react-native-documents/picker` (chọn file), `react-native-blob-util` (tải file Excel có token), `@react-native-community/datetimepicker` (hạn nộp), `react-native-svg` (biểu đồ tự vẽ nhẹ).
- **Môi trường:** `src/config/env.ts` — `development` (emulator `10.0.2.2:5000`, máy thật dùng IP LAN) và `production` (URL HTTPS của backend đã triển khai); không hardcode localhost cho production.

```text
student-management-mobile/
├── android/ ios/
├── src/
│   ├── api/            # axios client + module theo domain (auth, courses, assignments…)
│   ├── components/     # UI dùng chung (Button, Card, Input, EmptyState, ErrorState…)
│   ├── config/         # env
│   ├── constants/      # enum, nhãn trạng thái, giới hạn file
│   ├── hooks/          # React Query hooks
│   ├── navigation/     # stacks, tabs, linking nội bộ
│   ├── screens/        # auth / student / lecturer / shared
│   ├── store/          # zustand
│   ├── theme/          # màu, chữ, khoảng cách
│   ├── types/          # kiểu dữ liệu API
│   ├── utils/          # format ngày, điểm, file, GPA…
│   └── validators/     # zod schema
├── __tests__/
└── docs/
```

## 10. Lộ trình triển khai

| Phase | Nội dung | Đầu ra |
|---|---|---|
| 1 – Audit | Báo cáo này | `docs/AUDIT.md` |
| 2 – Architecture & UI/UX | Khởi tạo RN CLI, cấu trúc thư mục, theme, component nền, điều hướng theo vai trò | khung app chạy được |
| 3 – Development | Auth → Thông báo → Lớp học (2 vai trò) → Bài tập/Nộp bài/AI → Chấm/Phúc khảo → Điểm danh/Điểm → Dashboard/Lịch/Hồ sơ | đủ 54 chức năng mục 5 |
| 4 – Testing | `tsc`, ESLint, Jest (utils, validators, API client), kiểm thử API thật, chạy trên Android emulator | `docs/TEST_CASES.md` |
| 5 – Deployment | Build APK release, hướng dẫn AAB, iOS (macOS), triển khai backend | `docs/BUILD_ANDROID.md`, `docs/BUILD_IOS.md`, `docs/DEPLOY_BACKEND.md` |
| 6 – Docs & Demo | README, kiến trúc, luồng, kịch bản demo | `docs/*` |
