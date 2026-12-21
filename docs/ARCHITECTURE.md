# Kiến trúc ứng dụng Mobile

## 1. Tổng thể

```mermaid
flowchart LR
  subgraph Device["Điện thoại (Android / iOS)"]
    UI["Screens + components/ui"] --> Hooks["TanStack Query hooks<br/>(hooks/queries.ts, overview.ts)"]
    UI --> Forms["React Hook Form + Zod<br/>(validators)"]
    Hooks --> API["api/* (Axios client)"]
    Forms --> API
    Store["Zustand authStore"] --> API
    Store --> KC[("Keychain / Keystore<br/>JWT + user")]
    Cfg["config/serverConfig"] --> AS[("AsyncStorage<br/>địa chỉ máy chủ")]
    API --> Cfg
  end
  API -- "HTTPS (prod) / HTTP LAN (demo)<br/>Authorization: Bearer JWT" --> BE["Backend Express<br/>:5000 /api/*"]
  BE --> DB[("MongoDB Atlas")]
  BE --> CL[("Cloudinary<br/>file đề, bài nộp, tài liệu")]
  BE --> AI["Groq API<br/>AI chấm bài"]
  BE --> Mail["Brevo<br/>email xác thực / quên MK"]
```

- **Không có khóa bí mật trong app.** App chỉ biết địa chỉ API; mọi tích hợp (DB, Cloudinary, AI, email) do backend gọi.
- **Dùng lại 100% backend**: không thêm endpoint mới cho Mobile. Backend chỉ có 2 bản sửa phần AI chấm bài (đổi model bị Groq gỡ; bật JSON mode để không lưu 0 điểm khi AI trả sai định dạng), đã merge vào `develop` và sửa luôn cho Website.

## 2. Các lớp trong app

| Lớp | Thư mục | Trách nhiệm |
|---|---|---|
| Giao diện | `screens/`, `components/` | Màn hình theo vai trò; design system trong `components/ui` (Button, Card, Sheet, TextField, StatTile, Callout…) |
| Trạng thái server | `hooks/queries.ts` | Key factory `qk`, dữ liệu coi là mới trong 60 giây (`staleTime`), kéo xuống để làm mới; `invalidateQueries(['course', id])` làm mới toàn bộ dữ liệu lớp |
| Tổng hợp | `hooks/overview.ts` | Dashboard SV/GV: ghép khóa học + bài tập + bài nộp (giống Web, không gọi thêm API mới) |
| Trạng thái phiên | `store/authStore.ts` | Khôi phục phiên khi mở app, kiểm tra hạn JWT, đăng xuất khi 401 |
| Giao tiếp API | `api/` | Chuẩn hóa envelope, `ApiError` (network/timeout/http/config), upload multipart, timeout riêng cho AI (90s) |
| Kiểm tra dữ liệu | `validators/` | Zod schema khớp ràng buộc backend (mã lớp, tín chỉ 1–10, hạn nộp tương lai, điểm tối đa (0, 100], email PTIT ↔ mã SV…) |
| Tiện ích | `utils/` | Công thức điểm chuyên cần/GPA giống backend & Web, định dạng ngày giờ, sửa tên file tiếng Việt bị multer làm hỏng |

## 3. Điều hướng

```mermaid
flowchart TD
  Start((Mở app)) --> Load["Nạp cấu hình máy chủ<br/>+ khôi phục phiên (Keychain)"]
  Load -->|chưa đăng nhập / token hết hạn| Auth
  Load -->|đã đăng nhập| Tabs
  subgraph Auth["AuthStack"]
    Login --> Register
    Login --> Forgot["ForgotPassword"] --> Reset["ResetPassword"]
    Login --> Server["ServerSettings"]
  end
  subgraph Tabs["MainTabs (5 tab)"]
    Home["Tổng quan<br/>(SV / GV)"]
    Courses["Lớp học"]
    Schedule["Lịch"]
    Notif["Thông báo<br/>(badge chưa đọc, polling 30s)"]
    Account["Cá nhân"]
  end
  Tabs --> SV["Nhóm màn SV:<br/>StudentCourse, AssignmentSubmit, AssignmentResult,<br/>GradeAppeal, MyAppeals, UpcomingDeadlines, GradeOverview"]
  Tabs --> GV["Nhóm màn GV:<br/>LecturerCourse, CourseForm, AssignmentForm, AssignmentManage,<br/>SubmissionReview, LecturerAppeals, GradeConfig, StudentGrade"]
  Notif -->|notificationTarget(type, role)| SV
  Notif -->|notificationTarget(type, role)| GV
```

Nhóm màn hình được đăng ký theo vai trò (`AppStack.Group`), nên sinh viên không thể điều hướng tới màn của giảng viên và ngược lại. Backend vẫn là nơi kiểm soát quyền cuối cùng (403).

## 4. Luồng xác thực

```mermaid
sequenceDiagram
  participant U as Người dùng
  participant App
  participant KC as Keychain
  participant BE as Backend
  U->>App: email + mật khẩu
  App->>App: Zod validate
  App->>BE: POST /api/auth/login
  BE-->>App: { token (7 ngày), user{id, role…} }
  App->>KC: lưu token + user
  App->>BE: GET /api/users/:id (kiểm tra phiên khi mở lại app)
  Note over App,BE: Mọi request gắn Bearer token
  BE-->>App: 401 (token hết hạn/sai)
  App->>KC: xóa token
  App->>U: về màn Đăng nhập + thông báo phiên hết hạn
```

## 5. Luồng nghiệp vụ chính: bài tập → AI chấm → phúc khảo → điểm

```mermaid
sequenceDiagram
  participant GV as Giảng viên (app)
  participant SV as Sinh viên (app)
  participant BE as Backend
  participant AI as Groq
  GV->>BE: POST /courses/:id/assignments (multipart: đề bài)
  BE-->>SV: Notification ASSIGNMENT_NEW
  SV->>BE: POST /assignments/:id/submissions (≤10 file, ≤5MB/file)
  SV->>BE: POST /submissions/:id/grade/ai (timeout 90s)
  BE->>AI: chat/completions (đề + bài làm)
  AI-->>BE: JSON điểm + nhận xét
  BE-->>SV: Notification SUBMISSION_GRADED
  SV->>BE: POST /submissions/:id/feedback (phúc khảo ≤1000 ký tự)
  BE-->>GV: Notification STUDENT_FEEDBACK
  GV->>BE: PATCH /submissions/:id/score (0 ≤ điểm ≤ điểm tối đa)
  GV->>BE: POST /submissions/:id/reply → RESOLVED
  BE-->>SV: Notification FEEDBACK_REPLIED
  GV->>BE: PATCH …/grades/students/:sid/components/:cid · PATCH …/final (khóa bảng điểm)
  SV->>BE: GET …/grades/students/:sid/final → điểm tổng kết
```

Luồng trên đã được chạy thật trên emulator — xem [TEST_REPORT.md](TEST_REPORT.md) mục E2E.

## 6. Xử lý lỗi & trạng thái

- Mỗi màn có 4 trạng thái: đang tải (skeleton/spinner), lỗi (thông điệp backend + nút Thử lại), rỗng (EmptyState), có dữ liệu; kéo để làm mới.
- Lỗi mạng/timeout/máy chủ được phân loại trong `ApiError.kind` để hiển thị thông điệp phù hợp; không retry lỗi 4xx, retry tối đa 2 lần với lỗi khác.
- Thông báo (toast) hiển thị cả khi đang mở bottom sheet (Toast riêng trong Modal).
- Backend giới hạn 100 request/phút: dashboard dùng cache và tổng hợp từ dữ liệu đã tải (VD danh sách phúc khảo của GV) để không vượt giới hạn.
