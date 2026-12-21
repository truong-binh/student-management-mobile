# Student Management — Mobile (React Native)

Ứng dụng di động **Android + iOS** của hệ thống quản lý học tập *Student Management*, chuyển đổi từ website (React + Vite) sang **React Native CLI + TypeScript** và **dùng lại nguyên backend hiện có** (Express + MongoDB Atlas). Không dùng WebView, không dữ liệu giả, không thay đổi nghiệp vụ.

| | |
|---|---|
| Vai trò | Sinh viên, Giảng viên (phân quyền theo `role` trong JWT) |
| Nền tảng | Android 7.0+ (minSdk 24) · iOS 15.1+ (cần macOS để build) |
| Backend | `student-management-back-end` (nhánh `develop`, cổng 5000) |
| Trạng thái | Hoàn thành chức năng, đã kiểm thử E2E trên Android Emulator với backend thật — xem [docs/TEST_REPORT.md](docs/TEST_REPORT.md) |

<p>
<img src="docs/screenshots/02-gv-tong-quan.jpg" width="180"/>
<img src="docs/screenshots/03-gv-chi-tiet-lop.jpg" width="180"/>
<img src="docs/screenshots/07-sv-nop-bai.jpg" width="180"/>
<img src="docs/screenshots/08-sv-ket-qua-ai.jpg" width="180"/>
</p>

## Ảnh màn hình

Chụp trên Android Emulator (Pixel 8, Android 16) với backend Render và [dữ liệu demo tháng 12](docs/DEMO_DATA.md).

**Giảng viên**

<table>
<tr>
<td align="center"><img src="docs/screenshots/02-gv-tong-quan.jpg" width="150"/><br/><sub>Tổng quan giảng viên</sub></td>
<td align="center"><img src="docs/screenshots/14-gv-danh-sach-lop.jpg" width="150"/><br/><sub>Danh sách lớp</sub></td>
<td align="center"><img src="docs/screenshots/03-gv-chi-tiet-lop.jpg" width="150"/><br/><sub>Chi tiết lớp</sub></td>
<td align="center"><img src="docs/screenshots/04-gv-import-sinh-vien.jpg" width="150"/><br/><sub>Import sinh viên từ Excel</sub></td>
<td align="center"><img src="docs/screenshots/15-gv-diem-danh.jpg" width="150"/><br/><sub>Điểm danh theo tuần</sub></td>
</tr>
<tr>
<td align="center"><img src="docs/screenshots/05-gv-quan-ly-bai-tap.jpg" width="150"/><br/><sub>Quản lý bài tập</sub></td>
<td align="center"><img src="docs/screenshots/16-gv-review-code-ai.jpg" width="150"/><br/><sub>Review code bằng AI</sub></td>
<td align="center"><img src="docs/screenshots/17-gv-phuc-khao.jpg" width="150"/><br/><sub>Phúc khảo</sub></td>
<td align="center"><img src="docs/screenshots/18-gv-cau-truc-diem.jpg" width="150"/><br/><sub>Cấu trúc điểm</sub></td>
<td align="center"><img src="docs/screenshots/10-gv-bang-diem.jpg" width="150"/><br/><sub>Bảng điểm sinh viên</sub></td>
</tr>
</table>

**Sinh viên**

<table>
<tr>
<td align="center"><img src="docs/screenshots/01-dang-nhap.jpg" width="150"/><br/><sub>Đăng nhập</sub></td>
<td align="center"><img src="docs/screenshots/24-dang-ky.jpg" width="150"/><br/><sub>Đăng ký tài khoản</sub></td>
<td align="center"><img src="docs/screenshots/06-sv-tong-quan.jpg" width="150"/><br/><sub>Tổng quan sinh viên</sub></td>
<td align="center"><img src="docs/screenshots/12-sv-lich.jpg" width="150"/><br/><sub>Lịch hạn nộp</sub></td>
<td align="center"><img src="docs/screenshots/19-sv-chi-tiet-lop.jpg" width="150"/><br/><sub>Chi tiết lớp</sub></td>
</tr>
<tr>
<td align="center"><img src="docs/screenshots/21-sv-bai-tap-lop.jpg" width="150"/><br/><sub>Bài tập của lớp</sub></td>
<td align="center"><img src="docs/screenshots/07-sv-nop-bai.jpg" width="150"/><br/><sub>Nộp bài</sub></td>
<td align="center"><img src="docs/screenshots/08-sv-ket-qua-ai.jpg" width="150"/><br/><sub>Kết quả chấm AI</sub></td>
<td align="center"><img src="docs/screenshots/09-sv-phuc-khao.jpg" width="150"/><br/><sub>Phúc khảo</sub></td>
<td align="center"><img src="docs/screenshots/20-sv-diem-danh.jpg" width="150"/><br/><sub>Điểm danh</sub></td>
</tr>
<tr>
<td align="center"><img src="docs/screenshots/11-sv-diem-hoc-phan.jpg" width="150"/><br/><sub>Điểm học phần</sub></td>
<td align="center"><img src="docs/screenshots/22-sv-thong-bao.jpg" width="150"/><br/><sub>Thông báo</sub></td>
<td align="center"><img src="docs/screenshots/23-sv-xem-de-cuong.jpg" width="150"/><br/><sub>Xem đề cương trong app</sub></td>
<td align="center"><img src="docs/screenshots/13-sv-ca-nhan-gpa.jpg" width="150"/><br/><sub>Cá nhân & GPA</sub></td>
</tr>
</table>

## Công nghệ

React Native 0.81 (New Architecture, Hermes) · TypeScript · React Navigation 7 (native-stack + bottom-tabs) · TanStack Query 5 · Zustand 5 · Axios · React Hook Form + Zod 4 · react-native-keychain (lưu token an toàn) · AsyncStorage (cấu hình máy chủ) · @react-native-documents/picker · react-native-blob-util · react-native-svg (biểu đồ) · lucide-react-native · Jest.

## Chạy nhanh (môi trường phát triển)

Yêu cầu: Node.js ≥ 20, JDK 17 hoặc 21 (đã build bằng JDK 21), Android Studio (SDK 36, emulator) — xem [docs/BUILD_ANDROID.md](docs/BUILD_ANDROID.md).

```bash
# 1. Backend (thư mục student-management-back-end, cần file .env — xem docs/ENVIRONMENT.md)
npm install && npm run dev            # http://localhost:5000

# 2. App
cd student-management-mobile
npm install
npm start                             # Metro
npm run android                       # build + cài lên emulator/thiết bị
```

Emulator Android truy cập backend trên máy qua `http://10.0.2.2:5000` (mặc định bản debug). Bản release trỏ sẵn backend trên Render. Muốn đổi (VD điện thoại thật dùng backend trên máy): **nhấn giữ logo PTIT** (khoảng 1 giây) ở màn Đăng nhập để mở **Cấu hình máy chủ** rồi nhập `http://<IP-LAN-của-máy>:5000`.

## Lệnh kiểm tra

```bash
npx tsc --noEmit        # kiểm tra kiểu
npm run lint            # ESLint
npm test                # 79 unit test (Jest)
```

## Cấu trúc thư mục

```
src/
  api/          # Axios client, envelope {status, success, message, data}, xử lý 401/timeout/mạng; module theo tài nguyên
  config/       # môi trường (dev/prod), địa chỉ máy chủ có thể đổi lúc chạy
  store/        # Zustand: phiên đăng nhập (token trong Keychain/Keystore)
  hooks/        # TanStack Query: queries.ts (key factory), overview.ts (tổng hợp dashboard)
  navigation/   # RootNavigator (Auth/App stack theo vai trò), notificationTarget (điều hướng từ thông báo)
  screens/      # auth/ · shared/ · student/ · lecturer/ (+ course/ các tab chi tiết lớp)
  components/   # ui/ (design system) + thành phần nghiệp vụ (CourseCard, GradeComponentsEditor…)
  validators/   # Zod schema khớp ràng buộc backend
  utils/        # điểm/GPA, ngày giờ, file, chuỗi tiếng Việt
__tests__/      # unit test
docs/           # tài liệu dự án
```

## Tài liệu

| Tài liệu | Nội dung |
|---|---|
| [MIGRATION_PROGRESS.md](MIGRATION_PROGRESS.md) | Tiến độ theo giai đoạn chuyển đổi |
| [docs/AUDIT.md](docs/AUDIT.md) | Audit Web + Backend trước khi chuyển đổi |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Kiến trúc, sơ đồ luồng |
| [docs/API.md](docs/API.md) | Danh sách API Mobile sử dụng |
| [docs/WEB_MOBILE_MAPPING.md](docs/WEB_MOBILE_MAPPING.md) | Đối chiếu chức năng Web ↔ Mobile |
| [docs/ENVIRONMENT.md](docs/ENVIRONMENT.md) | Biến môi trường, cấu hình máy chủ |
| [docs/TEST_REPORT.md](docs/TEST_REPORT.md) | Test case và kết quả kiểm thử |
| [docs/BUILD_ANDROID.md](docs/BUILD_ANDROID.md) · [docs/BUILD_IOS.md](docs/BUILD_IOS.md) | Hướng dẫn build |
| [docs/DEPLOY_BACKEND.md](docs/DEPLOY_BACKEND.md) | Triển khai backend cho app |
| [docs/INSTALL_AND_DEMO.md](docs/INSTALL_AND_DEMO.md) | Cài APK lên điện thoại + kịch bản demo 7–10 phút |
| [docs/KNOWN_ISSUES.md](docs/KNOWN_ISSUES.md) | Hạn chế, việc chưa làm, lỗi backend cần báo nhóm |

## Bảo mật

- App **không chứa** bất kỳ khóa bí mật nào (JWT_SECRET, MONGODB_URI, Cloudinary, SMTP, khóa AI) — tất cả nằm ở backend.
- Token JWT lưu trong Android Keystore / iOS Keychain; hết hạn (401) tự đăng xuất.
- Bản release chỉ cho HTTPS; HTTP chỉ bật khi build demo LAN bằng `-PallowCleartext=true`.
