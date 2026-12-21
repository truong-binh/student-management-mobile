# Test case & báo cáo kiểm thử

Ngày kiểm thử: 17/12/2026 · Phiên bản app: 1.0 (versionCode 1)

## 1. Môi trường

| Thành phần | Chi tiết |
|---|---|
| Thiết bị | Android Emulator, AVD Pixel (API 36, x86_64), 1080×2400 |
| App | Bản debug (Metro) cho E2E chức năng; bản release cho kiểm tra cài đặt (mục 5) |
| Backend | `student-management-back-end` chạy trên máy dev, cổng 5000, nhánh `fix/groq-model` (= `develop` + sửa model AI) |
| Cơ sở dữ liệu | MongoDB Atlas đang dùng của dự án; **dữ liệu thử có tiền tố `[TEST-MOBILE]` / `MTEST` / mã `B99TEST…`, đã xóa sau khi kiểm thử** (mục 6) |
| Dịch vụ ngoài | Cloudinary (upload thật), Groq (AI chấm thật) |
| Cách thao tác | Điều khiển emulator bằng `adb` + `uiautomator` (chạm, nhập, cuộn, chụp màn hình), đối chiếu log request của backend |

Tài khoản thử (đã xóa): 1 giảng viên `B99TEST901`, 2 sinh viên `B99TEST911`, `B99TEST912`; lớp `MTEST01`.

## 2. Kiểm tra tĩnh & unit test

| Lệnh | Kết quả |
|---|---|
| `npx tsc --noEmit` | ✅ Không lỗi |
| `npx eslint .` | ✅ Không lỗi |
| `npm test` (Jest) | ✅ **9 suite, 104 test — 104 đạt** |

| Suite | Số test | Nội dung |
|---|---|---|
| `grade.test.ts` | 26 | Xếp loại điểm hệ 10, GPA hệ 4, điểm chuyên cần (khớp công thức backend), báo cáo GPA theo tín chỉ, chữ viết tắt avatar |
| `validators.test.ts` | 17 | Schema đăng nhập, đăng ký (email PTIT ↔ mã SV), đặt lại/đổi mật khẩu, lớp học, bài tập (khớp ràng buộc backend) |
| `date.test.ts` | 10 | Hạn nộp, đếm ngược, thời gian tương đối |
| `file.test.ts` | 10 | Sửa tên file tiếng Việt bị multer làm hỏng, giới hạn định dạng/kích thước/số lượng file |
| `apiClient.test.ts` | 6 | Gắn base URL + token, envelope, lỗi backend, 401 → đăng xuất, lỗi mạng/timeout |
| `notificationTarget.test.ts` | 5 | Điều hướng từ thông báo theo loại + vai trò |
| `gradeComponents.test.ts` | 5 | Cấu trúc điểm tổng 100%, bắt buộc Điểm danh + Cuối kỳ |
| `codeReview.test.ts` | 6 | Mức độ nhận xét AI, đọc số dòng, gom nhận xét theo dòng, chọn file mã nguồn trong bài nộp, làm sạch gợi ý sửa code |
| `filePreview.test.ts` | 19 | Xem trước tệp: PDF bằng pdf.js (chạy thử script trong trang với DOM giả: vẽ đủ trang, CDN dự phòng, tệp hỏng → chuyển cách xem, tắt `isEvalSupported` chống CVE-2024-4367), Google Docs Viewer tự tải lại khi trang trắng (bỏ qua sự kiện của lần tải cũ), giới hạn số lần, nút Thử lại |

## 3. Kiểm thử E2E trên emulator với backend thật

Ảnh minh họa trong `docs/screenshots/`. Cột "Kết quả" chỉ ghi những gì đã quan sát được khi chạy.

### Xác thực

| ID | Kịch bản | Kết quả mong đợi | Kết quả thực tế | |
|---|---|---|---|---|
| E2E-01 | Đăng nhập bỏ trống / email sai định dạng | Báo lỗi tại ô nhập, không gọi API | Hiện lỗi dưới ô Email/Mật khẩu | ✅ |
| E2E-02 | Đăng nhập sai mật khẩu | Hiện thông điệp của backend | Hiện "Email hoặc mật khẩu không đúng" (backend trả HTTP 500 cho lỗi này — lỗi BE đã ghi nhận, app vẫn hiện đúng thông điệp) | ✅ |
| E2E-03 | Đăng nhập giảng viên | Vào Tổng quan GV | Vào Tổng quan GV, chào theo buổi, thống kê | ✅ |
| E2E-04 | Tắt hẳn app rồi mở lại | Giữ phiên (token trong Keystore) | Mở thẳng Tổng quan, không phải đăng nhập lại | ✅ |
| E2E-05 | Đăng xuất (có hộp xác nhận) | Về màn Đăng nhập | Về màn Đăng nhập | ✅ |

### Giảng viên — lớp học, sinh viên, bài tập

| ID | Kịch bản | Kết quả mong đợi | Kết quả thực tế | |
|---|---|---|---|---|
| E2E-06 | Tạo lớp với mã có khoảng trắng | Chặn, báo lỗi | Báo "Mã chỉ gồm chữ cái và số, không khoảng trắng" | ✅ |
| E2E-07 | Tạo lớp hợp lệ (cấu trúc điểm mặc định) | 201, lớp xuất hiện | 201; backend viết hoa mã → `MTEST01` | ✅ |
| E2E-08 | Thêm SV theo mã không tồn tại | Hiện lỗi 404 của backend | Hiện "Không tìm thấy sinh viên với mã: …" | ✅ |
| E2E-09 | Thêm SV theo mã hợp lệ | Thêm vào danh sách | 201, danh sách cập nhật | ✅ |
| E2E-10 | Import Excel 2 dòng (1 mã có thật, 1 mã không tồn tại), import 2 lần | Kết quả từng nhóm | Lần 1: SV 912 được thêm vào lớp nhưng khung kết quả lỗi hiển thị (lỗi #6, mục 4) → sửa. Lần 2: "Trong file 2 · Tìm thấy 1 · Đã thêm 0 · Bỏ qua 1 · Không tìm thấy: Dòng 3: B99TEST998" | ✅ sau khi sửa |
| E2E-11 | Tạo bài tập có file đề (.txt), hạn 24/12 | 201, SV nhận thông báo | 201; file lên Cloudinary; thông báo `ASSIGNMENT_NEW` tới SV | ✅ |
| E2E-12 | Màn quản lý bài tập | Hạn nộp, số bài nộp, danh sách | Đúng dữ liệu | ✅ |

### Sinh viên — nộp bài, AI chấm, phúc khảo

| ID | Kịch bản | Kết quả mong đợi | Kết quả thực tế | |
|---|---|---|---|---|
| E2E-13 | Chạm thông báo "Bài tập mới" | Mở màn nộp bài đúng bài | Mở màn nộp bài, có đếm ngược hạn nộp | ✅ |
| E2E-14 | Chọn file `.js` và nộp | 201 | 201, file lên Cloudinary | ✅ |
| E2E-15 | AI chấm bài sau khi nộp | Điểm + nhận xét | **Lần 1: lỗi 500** (Groq gỡ model) → sửa backend nhánh `fix/groq-model` → **200, 10/10**, nhận xét có cấu trúc | ✅ sau khi sửa BE |
| E2E-16 | GPA ở màn Cá nhân | Quy đổi hệ 4 | 4.00 (10/10 → hệ 4) | ✅ |
| E2E-17 | Gửi phúc khảo | 200, GV nhận thông báo | 200; GV nhận `STUDENT_FEEDBACK` | ✅ |

### Giảng viên — chấm điểm, phúc khảo, bảng điểm

| ID | Kịch bản | Kết quả mong đợi | Kết quả thực tế | |
|---|---|---|---|---|
| E2E-18 | Chạm thông báo phúc khảo | Mở màn chấm bài của SV | Mở đúng bài nộp, có nhận xét AI + nội dung phúc khảo | ✅ |
| E2E-19 | Sửa điểm 11 (tối đa 10) | Chặn | Báo lỗi, không gọi API | ✅ |
| E2E-20 | Sửa điểm 9.5 | 200 | 200, điểm cập nhật | ✅ |
| E2E-21 | Trả lời phúc khảo | 200, trạng thái Đã giải quyết | 200, SV nhận `FEEDBACK_REPLIED` | ✅ |
| E2E-22 | Nhập 4 điểm thành phần + Cuối kỳ cho SV 911 | Điểm tổng kết theo trọng số | **8.32 – COMPLETED**, khớp tính tay theo trọng số | ✅ |
| E2E-23 | Sửa điểm thành phần sau khi đã có điểm Cuối kỳ | Không cho sửa (backend khóa, trả 403) | **Lần 1: app vẫn cho bấm** → sửa: hiện biểu tượng khóa, chỉ Cuối kỳ còn sửa được | ✅ sau khi sửa |
| E2E-24 | Thống kê ở màn Cá nhân GV | Số liệu thật | 1 lớp, 2 SV, 1/1 bài đã chấm, 0 phúc khảo chờ | ✅ |

### Sinh viên — kết quả

| ID | Kịch bản | Kết quả mong đợi | Kết quả thực tế | |
|---|---|---|---|---|
| E2E-25 | Chạm thông báo "Giảng viên đã phản hồi" | Mở phúc khảo, thấy trả lời | Điểm 9.5/10, trạng thái Đã giải quyết, nội dung trả lời | ✅ |
| E2E-26 | Tab Điểm của lớp | Điểm tổng kết | 8.32 – Giỏi, điểm từng thành phần | ✅ |
| E2E-27 | Tab Lịch | Hạn nộp trong tháng | Ngày 24/12/2026 có 1 hạn nộp | ✅ |
| E2E-28 | Danh sách lớp | Lớp + tiến độ nộp bài | `MTEST01`, Học kỳ 1 - 2027, tiến độ | ✅ |

### Xem trước tệp (bản release, backend Render, dữ liệu demo tháng 12)

| ID | Kịch bản | Kết quả mong đợi | Kết quả thực tế | |
|---|---|---|---|---|
| PRV-01 | Mở đề cương PDF ngay sau khi xóa cache WebView và mở lại app | Hiện bằng pdf.js | Hiện sau ~5 giây, đủ 2 trang | ✅ |
| PRV-02 | Mở lại cùng tệp 3–5 lần liên tiếp | Lần nào cũng hiện, không trang trắng | 5/5 lần hiện, ~2,3 giây/lần | ✅ |
| PRV-03 | Slide PDF khổ ngang, tệp đề bài PDF trong bài tập | Vừa chiều ngang màn hình | Hiện sau 3,3 và 3,7 giây | ✅ |
| PRV-04 | Tệp Word (`.docx`) qua Google Docs Viewer | Hiện; trang trắng thì tự tải lại | Bản đầu: Google trả trang trắng → app tự tải lại "lần 2/3" → hiện. Sau khi tăng tốc phát hiện: 3/3 lần hiện, 2,6–5,1 giây | ✅ |
| PRV-05 | Chế độ máy bay + cache trống, mở PDF | Không treo; báo lỗi có Thử lại / Tải về | Màn "Không xem trước được tệp này" sau 2,4 giây | ✅ |
| PRV-06 | Bật lại mạng, bấm "Thử lại" | PDF hiện | Hiện bằng pdf.js sau 4,1 giây | ✅ |

**Tổng: 28/28 kịch bản E2E đạt** (3 kịch bản E2E-10, E2E-15, E2E-23 chỉ đạt sau khi sửa lỗi — mục 4).

## 4. Lỗi phát hiện khi kiểm thử và đã sửa

| # | Lỗi | Nơi | Cách sửa |
|---|---|---|---|
| 1 | Metro không biên dịch được Zod 4 (`export * as`) — app không chạy | Build | Thêm `@babel/plugin-transform-export-namespace-from` |
| 2 | AI chấm bài lỗi 500 `model_not_found` (Groq gỡ `llama-3.3-70b-versatile`) — **lỗi cả Website** | Backend | Nhánh `fix/groq-model`: model mặc định `openai/gpt-oss-120b`, cấu hình qua `GROQ_MODEL` |
| 3 | Avatar hiện "9[" với tên có ký tự đặc biệt | `utils/entity.initials` | Chỉ lấy chữ cái |
| 4 | Tab trong chi tiết lớp bị co hẹp | `Controls.segmented` | `flexGrow` |
| 5 | Toast bị che sau bottom sheet | `Sheet` | Toast riêng trong Modal |
| 6 | Crash khi Callout chứa phần tử không phải chữ | `Blocks.Callout` | Chỉ bọc `AppText` với chuỗi/số |
| 7 | Nút ở chân bottom sheet không giãn hết chiều rộng | `Sheet` | Bố cục cột |
| 8 | Ô thống kê tràn chữ | `StatTile` | `minWidth: 0` |
| 9 | Hạn nộp bị lặp ("… (… )") | Quản lý bài tập, tab Bài tập SV | `relativeDeadline` chỉ thêm phần tương đối khi ≤ 7 ngày |
| 10 | Icon "Hạn nộp" dùng sai biểu tượng cúp | Kết quả bài tập | Đổi sang lịch-đồng hồ |
| 11 | Vẫn cho sửa điểm thành phần khi bảng điểm đã khóa (backend trả 403) | Bảng điểm SV (GV) | Hiện biểu tượng khóa |
| 12 | Xem trước tệp thỉnh thoảng ra trang trắng ở lần mở đầu (Google Docs Viewer trả rỗng, không báo lỗi) | `FilePreviewScreen` | PDF vẽ bằng pdf.js ngay trong app; định dạng khác qua Google Viewer có tự phát hiện trang trắng và tải lại (tối đa 3 lần), hết lượt thì hiện Thử lại / Tải về |
| 13 | Nút cố định cuối màn hình (Nộp bài, Lưu, Phúc khảo…) dính sát hai mép màn hình | `Screen` (6 màn) | Đặt nút trong thanh đáy cách hai mép 16dp, chừa vùng thanh điều hướng cử chỉ |
| 14 | Gợi ý sửa code của AI còn sót dòng `js` đứng riêng (backend xoá dấu ``` khi bóc JSON nhưng giữ tên ngôn ngữ) | Kết quả chấm AI, Review code | `cleanSuggestion` bỏ dòng chỉ có tên ngôn ngữ và dấu ``` còn lại |

## 5. Kiểm tra bản release APK

Build: `./gradlew assembleRelease -PallowCleartext=true -PjsRoot=… -PreactNativeArchitectures=arm64-v8a,armeabi-v7a,x86_64` → **BUILD SUCCESSFUL**.

| ID | Kiểm tra | Kết quả thực tế | |
|---|---|---|---|
| REL-01 | Nội dung APK | 47,7 MB; JS đóng gói sẵn dạng Hermes bytecode; có thư viện cho arm64-v8a, armeabi-v7a, x86_64; không bật `debuggable`; `usesCleartextTraffic=true` (bản demo LAN) | ✅ |
| REL-02 | Gỡ bản cũ, cài mới bằng `adb install` | Success | ✅ |
| REL-03 | Mở lần đầu (không cần Metro) | Màn Đăng nhập, dòng "Chưa cấu hình máy chủ — chạm để thiết lập" | ✅ |
| REL-04 | Cấu hình máy chủ `http://10.0.2.2:5000` → Kiểm tra kết nối → Lưu | "Kết nối thành công"; màn Đăng nhập hiện "Máy chủ: http://10.0.2.2:5000" | ✅ |
| REL-05 | Đăng nhập sinh viên trên bản release | Vào Tổng quan, đúng tên tài khoản | ✅ |

Chưa cài thử trên điện thoại thật (chỉ emulator).

## 6. Dọn dữ liệu thử

Sau kiểm thử đã xóa khỏi Atlas: tài khoản `B99TEST901/911/912`, lớp `MTEST01` cùng ghi danh, bài tập, bài nộp, thông báo, điểm; xóa file thử trên Cloudinary. Kiểm tra lại: 0 bản ghi còn sót.

## 7. Chưa kiểm thử E2E (đã code, đã qua tsc/lint)

Đăng ký / xác thực email / quên & đặt lại / đổi mật khẩu (cần gửi email thật) · điểm danh (xem, import Excel) · thông báo lớp, tài liệu, đề cương (đăng, đổi tên, xóa) · xóa thông báo, đánh dấu tất cả đã đọc · hạn nộp sắp tới, tổng hợp điểm SV, danh sách phúc khảo của tôi · thu hồi phúc khảo · sửa/xóa lớp, xóa SV khỏi lớp, xuất Excel · sửa/xóa bài tập, danh sách SV chưa nộp · danh sách phúc khảo (GV), cấu hình cấu trúc điểm · trường hợp SV bị cấm thi (chuyên cần < 7) · iOS (cần macOS).

Danh sách theo chức năng: [WEB_MOBILE_MAPPING.md](WEB_MOBILE_MAPPING.md) cột "Kiểm thử".
