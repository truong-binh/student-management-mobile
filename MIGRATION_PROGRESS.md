# Tiến độ chuyển đổi Web → Mobile

Thời gian: 04/12/2026 – 17/12/2026 · Nhóm: truong-binh, kophaiezio, kietduong09 · Cập nhật lần cuối: 17/12/2026

| Giai đoạn | Trạng thái | Kết quả |
|---|---|---|
| 1. Audit Web + Backend | ✅ Xong | [docs/AUDIT.md](docs/AUDIT.md): 54 chức năng, API, lỗi Web/BE, lỗ hổng bảo mật |
| 2. Kiến trúc & UI/UX | ✅ Xong | RN CLI + TS, React Navigation, TanStack Query, Zustand, RHF + Zod; design system `components/ui` — [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) |
| 3. Phát triển | ✅ Xong | Toàn bộ chức năng có API thật của 2 vai trò — [docs/WEB_MOBILE_MAPPING.md](docs/WEB_MOBILE_MAPPING.md) |
| 4. Kiểm thử | ✅ Xong (Android) | 79 unit test đạt; 28 kịch bản E2E + 5 kiểm tra bản release trên emulator với backend thật; 11 lỗi phát hiện và đã sửa — [docs/TEST_REPORT.md](docs/TEST_REPORT.md) |
| 5. Đóng gói | ✅ APK · ⏳ iOS | APK release (demo LAN). iOS: chỉ có hướng dẫn, cần macOS — [docs/BUILD_ANDROID.md](docs/BUILD_ANDROID.md), [docs/BUILD_IOS.md](docs/BUILD_IOS.md) |
| 6. Tài liệu & demo | ✅ Xong | README, môi trường, API, triển khai backend, cài đặt + kịch bản demo — [docs/INSTALL_AND_DEMO.md](docs/INSTALL_AND_DEMO.md) |

## Theo module (giai đoạn 3)

Sau mỗi module đều chạy `tsc --noEmit` + `eslint`; unit test bổ sung theo module có logic nghiệp vụ.

| Module | Màn hình | Trạng thái | Kiểm thử |
|---|---|---|---|
| Nền tảng | API client, phiên đăng nhập (Keychain), cấu hình máy chủ, điều hướng theo vai trò, design system | ✅ | Unit (apiClient) + E2E |
| Xác thực | Đăng nhập, đăng ký SV, quên / đặt lại / đổi mật khẩu, đăng xuất | ✅ | Unit (validators) + E2E đăng nhập/đăng xuất |
| Thông báo | Danh sách, đã đọc, xóa, badge, điều hướng theo loại | ✅ | Unit (notificationTarget) + E2E |
| Lớp học | Danh sách, tạo/sửa/xóa, chi tiết lớp 2 vai trò, thông báo lớp, tài liệu, đề cương | ✅ | E2E tạo lớp |
| Sinh viên trong lớp | Thêm, xóa, import/xuất Excel | ✅ | E2E thêm + import |
| Bài tập & nộp bài | Tạo/sửa/xóa bài, nộp nhiều file, AI chấm, kết quả | ✅ | Unit (file, date) + E2E |
| Chấm bài & phúc khảo | Sửa điểm, trả lời / gửi / thu hồi phúc khảo, danh sách phúc khảo | ✅ | E2E (trừ thu hồi) |
| Điểm danh & điểm | Điểm danh tuần, import, cấu trúc điểm, nhập điểm thành phần/cuối kỳ, tổng kết, khóa | ✅ | Unit (grade, gradeComponents) + E2E nhập điểm |
| Tổng quan, Lịch, Cá nhân | Dashboard 2 vai trò, lịch hạn nộp, GPA, thống kê giảng dạy | ✅ | E2E |

## Backend

- Không thêm endpoint. Một bản sửa: nhánh **`fix/groq-model`** (model AI chấm bài bị Groq gỡ) — chờ review/merge.
- Lỗi và lỗ hổng chưa sửa: [docs/KNOWN_ISSUES.md](docs/KNOWN_ISSUES.md) mục 3.

## Việc còn lại

- Build và chạy thử iOS trên macOS.
- Triển khai backend HTTPS, điền domain vào `src/config/env.ts`, ký bản phát hành bằng keystore riêng.
- E2E các chức năng còn lại ([docs/TEST_REPORT.md](docs/TEST_REPORT.md) mục 7), cài thử trên điện thoại thật.
