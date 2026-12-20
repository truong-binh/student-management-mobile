# Build iOS (hướng dẫn)

> **Trạng thái: CHƯA build/chạy thử trên iOS.** Dự án được phát triển trên Windows; build iOS bắt buộc có **macOS + Xcode**. Mã nguồn là React Native thuần (không dùng API riêng Android), thư mục `ios/` do React Native CLI 0.81 tạo, các thư viện native đều hỗ trợ iOS — nhưng cần chạy thử thực tế trên máy Mac trước khi khẳng định hoạt động.

## 1. Chuẩn bị (trên Mac)

| Thành phần | Yêu cầu |
|---|---|
| macOS | 14 Sonoma trở lên |
| Xcode | 16.1 trở lên (kèm Command Line Tools, iOS Simulator) |
| Node.js | ≥ 20 |
| Ruby + Bundler | Ruby đi kèm macOS hoặc rbenv; `Gemfile` có sẵn trong dự án |
| CocoaPods | cài qua Bundler (bước 2) |
| iOS tối thiểu | 15.1 (`min_ios_version_supported` của React Native 0.81) |

## 2. Cài đặt

```bash
cd student-management-mobile
npm install
bundle install                 # cài CocoaPods theo Gemfile
cd ios && bundle exec pod install && cd ..
```

Thư viện native sẽ được liên kết tự động: `react-native-keychain`, `@react-native-async-storage/async-storage`, `react-native-screens`, `react-native-safe-area-context`, `react-native-svg`, `@react-native-documents/picker`, `@react-native-community/datetimepicker`, `react-native-blob-util`.

## 3. Chạy trên Simulator

```bash
npm start            # Metro
npm run ios          # hoặc: npx react-native run-ios --simulator "iPhone 16"
```

Bản debug trên Simulator dùng `http://localhost:5000` (chạy backend trên cùng máy Mac). `Info.plist` đã bật `NSAllowsLocalNetworking` nên gọi HTTP tới localhost/mạng LAN được trong lúc phát triển; `NSAllowsArbitraryLoads` giữ `false`.

## 4. Chạy trên iPhone thật

1. Mở `ios/StudentManagement.xcworkspace` bằng Xcode (không mở `.xcodeproj`).
2. Target **StudentManagement** → *Signing & Capabilities* → chọn Team (Apple ID cá nhân cũng được để cài thử 7 ngày).
3. Đổi *Bundle Identifier* nếu `com.ptit.studentmanagement` đã bị dùng.
4. Chọn thiết bị → **Run**. Lần đầu: trên iPhone vào *Cài đặt → Cài đặt chung → Quản lý VPN & thiết bị* để tin cậy nhà phát triển.
5. Trong app: **nhấn giữ logo PTIT** (khoảng 1 giây) ở màn Đăng nhập → nhập `http://<IP-LAN-của-máy>:5000` (iPhone và máy chạy backend cùng Wi-Fi). iOS sẽ hỏi quyền **Mạng cục bộ** — chọn Cho phép.

## 5. Bản phát hành (TestFlight / App Store)

1. Điền domain HTTPS của backend vào `CONFIG.production.apiBaseUrl` (`src/config/env.ts`) — App Store yêu cầu HTTPS.
2. Xcode → chọn *Any iOS Device (arm64)* → **Product › Archive**.
3. Organizer → **Distribute App** → App Store Connect → Upload (cần tài khoản Apple Developer trả phí).
4. Cập nhật `Info.plist`: `CFBundleDisplayName` (tên hiển thị), xóa khóa `NSLocationWhenInUseUsageDescription` rỗng nếu không dùng vị trí; khai báo quyền riêng tư trong `PrivacyInfo.xcprivacy` theo thư viện sử dụng.

## 6. Những điểm cần kiểm tra khi chạy thử lần đầu trên iOS

- Chọn file (đề bài, bài nộp, Excel) qua `@react-native-documents/picker` — iOS mở trình chọn Tệp.
- Lưu/chia sẻ file Excel xuất danh sách SV (`react-native-blob-util`).
- Chọn ngày giờ hạn nộp (`@react-native-community/datetimepicker`, giao diện iOS khác Android).
- Keychain lưu token: đăng nhập → tắt app → mở lại vẫn còn phiên.
- Bàn phím che ô nhập trong bottom sheet (dùng `KeyboardAvoidingView` behavior `padding` trên iOS).
- Safe area (tai thỏ / Dynamic Island) ở header và thanh tab.
