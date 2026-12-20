# Cài đặt APK & kịch bản demo (7–10 phút)

## 1. File cài đặt

| | |
|---|---|
| File | `EDU-PTIT-v1.1-release.apk` (bản build sẵn, ~48 MB) — hoặc tự build: [BUILD_ANDROID.md](BUILD_ANDROID.md) |
| Loại | Release, JS đóng gói sẵn (không cần Metro / máy tính khi chạy) |
| Mạng | Mặc định dùng backend `https://student-management-back-end-gfrv.onrender.com` (cần Internet). Vẫn cho phép `http://` để demo với backend chạy trên laptop trong mạng LAN |
| Thiết bị | Android 7.0 trở lên; điện thoại thật (arm64/armv7) và emulator (x86_64) |
| Đã kiểm tra | Cài mới trên Android Emulator API 36 → cấu hình máy chủ → đăng nhập ([TEST_REPORT.md](TEST_REPORT.md) mục 5) |

## 2. Cài lên điện thoại Android

**Cách 1 — chép file (không cần máy tính khi cài):**

1. Gửi file APK sang điện thoại (cáp USB, Google Drive, Zalo "Truyền file"…).
2. Mở file APK trên điện thoại (ứng dụng *Tệp* / *Files* → *Tải xuống*).
3. Điện thoại hỏi *"Cho phép cài ứng dụng không rõ nguồn gốc"* → **Cài đặt** → bật cho ứng dụng đang dùng để mở file → quay lại → **Cài đặt**.
4. Nếu Google Play Protect cảnh báo "ứng dụng không xác định" → **Thêm chi tiết → Vẫn cài đặt** (do APK ký bằng khóa thử nghiệm, chưa phát hành lên Play).

**Cách 2 — qua USB bằng adb:** bật *Tùy chọn nhà phát triển → Gỡ lỗi USB*, cắm cáp, rồi:

```bash
adb install -r EDU-PTIT-v1.1-release.apk
```

Nếu báo `INSTALL_FAILED_UPDATE_INCOMPATIBLE` (đã có bản khác chữ ký): `adb uninstall com.ptit.studentmanagement` rồi cài lại.

## 3. Chuẩn bị trước buổi demo (15 phút, làm trước)

**Cách nhanh — backend trên Render (mặc định của app):** điện thoại có Internet (4G/Wi-Fi) là đủ. Trước giờ demo 1–2 phút mở `https://student-management-back-end-gfrv.onrender.com` trên trình duyệt để server khởi động (bản Free ngủ sau 15 phút) → thấy `"Student Management API is running"` là được. Bỏ qua bước 1–5 bên dưới, chuyển thẳng tới bước 6.

**Cách dự phòng — backend trên laptop trong mạng LAN** (khi không có Internet):

1. **Backend** trên laptop (dùng nhánh `fix/groq-model` hoặc `develop` đã merge bản sửa — nếu không AI chấm bài sẽ lỗi 500):
   ```bash
   cd student-management-back-end
   git checkout fix/groq-model
   npm install
   npm run dev          # chờ dòng "Database connection successful"
   ```
2. **Mạng:** laptop và điện thoại cùng một Wi-Fi. Wi-Fi trường/quán cà phê thường chặn các máy kết nối với nhau → nên phát Wi-Fi từ một điện thoại khác hoặc dùng router riêng.
3. **IP laptop:** `ipconfig` → *Wireless LAN adapter Wi-Fi* → *IPv4 Address* (VD `192.168.1.23`). Lần đầu Windows hỏi tường lửa cho Node.js → **Allow** (Private).
4. **Kiểm tra từ điện thoại:** mở Chrome → `http://192.168.1.23:5000/api/docs` → thấy trang Swagger là được.
5. **Trong app:** **nhấn giữ logo PTIT** (khoảng 1 giây) ở màn Đăng nhập → nhập `http://192.168.1.23:5000` → **Kiểm tra kết nối** (phải báo *Kết nối thành công*) → **Lưu**.
6. **Tài khoản:** cần 1 tài khoản Giảng viên + 1 tài khoản Sinh viên **có sẵn** trên hệ thống (đang dùng với Website).
   - SV tự đăng ký được bằng email `@stu.ptit.edu.vn` (phải bấm link xác thực trong email).
   - GV **không** đăng ký qua app/Web được: tạo hoặc đổi `role` thành `LECTURER` trong MongoDB Atlas (người quản trị dữ liệu làm).
   - Không ghi mật khẩu vào tài liệu này; đăng nhập thử cả 2 tài khoản trước buổi demo.
7. **File demo** (trong `docs/demo-files/`) chép sẵn vào thư mục *Tải xuống* của điện thoại:
   - `de_bai_giai_thua.txt` — file đề bài (GV đính kèm khi tạo bài tập)
   - `bai_lam_giai_thua.js` — bài làm tốt (AI cho điểm cao)
   - `bai_lam_giai_thua_chua_tot.js` — bài làm thiếu điều kiện dừng (AI cho điểm thấp → có lý do phúc khảo)
   - `mau_import_sinh_vien.xlsx` — mẫu import, điền mã SV thật vào cột *Mã người học*
8. **Thiết bị:** tốt nhất 2 điện thoại (GV và SV) chiếu song song. Chỉ có 1 máy thì đăng xuất/đăng nhập giữa các phần (mỗi lần ~20 giây).
9. Tạo sẵn 1 lớp học phần demo (VD `DEMO01`) và thêm SV vào lớp, để phần demo không phải gõ nhiều.

## 4. Kịch bản demo

| Thời gian | Vai trò | Thao tác | Điểm cần nói |
|---|---|---|---|
| 0:00–0:45 | — | Giới thiệu: app React Native (Android + iOS), dùng **chung backend và cơ sở dữ liệu** với Website, không WebView, không dữ liệu giả | Mở app, màn Đăng nhập (logo PTIT, giao diện giống Website) |
| 0:45–1:30 | — | Đăng nhập sai mật khẩu → thông báo lỗi; đăng nhập đúng tài khoản **GV** | Kiểm tra dữ liệu trước khi gửi; token lưu an toàn trong Keystore |
| 1:30–2:30 | GV | Tab **Tổng quan**: thống kê, biểu đồ chấm bài theo lớp, bài sắp hết hạn → tab **Lớp học** → mở lớp `DEMO01` | Số liệu tính từ dữ liệu thật |
| 2:30–3:30 | GV | Tab **Sinh viên**: tìm kiếm, **Import** file Excel → xem kết quả (đã thêm / bỏ qua / không tìm thấy) | Dùng API import có sẵn của backend |
| 3:30–4:30 | GV | Tab **Bài tập** → **Tạo bài tập**: tiêu đề, hạn nộp (chọn ngày giờ), điểm tối đa 10, đính kèm `de_bai_giai_thua.txt` → Lưu | SV nhận thông báo ngay |
| 4:30–6:00 | SV | Đăng nhập **SV** → chuông có badge → chạm thông báo "Bài tập mới" → màn nộp bài (đếm ngược hạn nộp) → chọn `bai_lam_giai_thua_chua_tot.js` → **Nộp bài** → AI chấm (5–20 giây) → điểm + nhận xét chi tiết | AI chấm qua backend (Groq), app không giữ khóa AI |
| 6:00–6:45 | SV | **Phúc khảo**: nhập lý do → Gửi. Mở tab **Cá nhân** → GPA hệ 4 | |
| 6:45–8:00 | GV | Đăng nhập lại **GV** → thông báo phúc khảo → màn chấm bài: xem bài nộp, nhận xét AI → **Sửa điểm** (thử nhập 11 → bị chặn, nhập 8) → **Trả lời phúc khảo** | Kiểm tra điểm không vượt điểm tối đa |
| 8:00–9:00 | GV | Lớp → tab **Điểm** → chọn SV → nhập điểm thành phần + **Cuối kỳ** → điểm tổng kết; các đầu điểm thành phần hiện **khóa** | Đúng quy tắc khóa bảng điểm của backend |
| 9:00–9:45 | SV | Đăng nhập **SV** → thông báo "Giảng viên đã phản hồi" → xem trả lời; tab **Điểm** của lớp → điểm tổng kết; tab **Lịch** | |
| 9:45–10:00 | — | Kết: so với Website — sửa các lỗi Web (bảng điểm, đăng xuất, đề cương…), tài liệu trong `docs/` | |

**Bản rút gọn 7 phút:** bỏ phần Import Excel (2:30–3:30) và phần GPA/Lịch.

## 5. Sự cố khi demo & cách xử lý nhanh

| Hiện tượng | Xử lý |
|---|---|
| "Không kết nối được máy chủ" | Kiểm tra backend còn chạy; điện thoại + laptop cùng Wi-Fi; IP laptop có đổi không (`ipconfig`); thử `/api/docs` trên Chrome điện thoại; tắt VPN |
| AI chấm bài báo lỗi | Backend chưa dùng nhánh `fix/groq-model`, hoặc hết hạn mức Groq → bỏ qua, GV chấm tay bằng "Sửa điểm" |
| Chọn file không thấy file demo | File phải nằm trong bộ nhớ máy (Tải xuống); đuôi được phép: pdf, doc, docx, txt, md, json, js, ts, tsx, java, c, cpp, py (không nhận .zip) |
| Sửa điểm thành phần bị khóa | Đúng nghiệp vụ: đã có điểm Cuối kỳ hoặc SV bị cấm thi (chuyên cần < 7) |
| "Phiên đăng nhập hết hạn" | Đăng nhập lại (token hết hạn sau thời gian cấu hình ở backend) |
| Quá nhiều yêu cầu (429) | Backend giới hạn 100 request/phút/IP — chờ 1 phút |

## 6. Gỡ cài đặt

Giữ biểu tượng app → **Gỡ cài đặt**, hoặc `adb uninstall com.ptit.studentmanagement`.
