# Build Android (APK / AAB)

## 1. Chuẩn bị (Windows / macOS / Linux)

| Thành phần | Phiên bản đã dùng |
|---|---|
| Node.js | ≥ 20 (đã dùng 22) |
| JDK | 17 hoặc 21 (đã dùng 21) — biến `JAVA_HOME` trỏ tới JDK |
| Android SDK | Platform 36, Build-Tools 36, NDK 27.1 (Gradle tự tải nếu thiếu), CMake 3.22 |
| Biến môi trường | `ANDROID_HOME` = thư mục SDK (Windows: `%LOCALAPPDATA%\Android\Sdk`), thêm `platform-tools` vào `PATH` |

```bash
cd student-management-mobile
npm install
```

> **Windows — lỗi đường dẫn quá dài khi build C++ (CMake/Ninja):** đường dẫn dự án có dấu cách và sâu (`D:\CODE\manage student\...`) có thể vượt giới hạn 260 ký tự. Cách xử lý tạm: gán ổ ảo `subst M: "D:\CODE\manage student\student-management-mobile"`, build từ `M:\android`, xong gỡ bằng `subst M: /d` (ổ ảo chỉ là lối tắt, không chiếm dung lượng, mất khi khởi động lại máy). Cách lâu dài: đặt dự án ở đường dẫn ngắn như `D:\sm-mobile`. Metro (`npm start`) phải chạy từ đường dẫn thật, không chạy từ ổ ảo. Khi build **release** từ ổ ảo, thêm `-PjsRoot="<đường dẫn thật của dự án>"` để bước đóng gói JS chạy ở đường dẫn thật:
>
> ```bat
> subst M: "D:\CODE\manage student\student-management-mobile"
> cd /d M:\android
> gradlew.bat assembleRelease -PallowCleartext=true -PjsRoot="D:/CODE/manage student/student-management-mobile"
> subst M: /d
> ```

## 2. Bản debug (phát triển)

```bash
npm start                 # terminal 1: Metro
npm run android           # terminal 2: build + cài lên emulator/thiết bị đang kết nối
```

Chỉ build cho emulator x86_64 cho nhanh: `cd android && ./gradlew installDebug -PreactNativeArchitectures=x86_64`.

## 3. Bản release APK

```bash
cd android
# Bản chuẩn (chỉ HTTPS — dùng khi backend đã triển khai có domain HTTPS):
./gradlew assembleRelease

# Bản demo trong mạng LAN (cho phép http://192.168.x.x:5000):
./gradlew assembleRelease -PallowCleartext=true

# Giảm kích thước: chỉ build kiến trúc cần thiết (điện thoại thật = arm64-v8a, armeabi-v7a; emulator = x86_64)
./gradlew assembleRelease -PallowCleartext=true -PreactNativeArchitectures=arm64-v8a,armeabi-v7a,x86_64
```

Kết quả: `android/app/build/outputs/apk/release/app-release.apk` (Windows dùng `gradlew.bat`).

Bản release đóng gói sẵn JavaScript (không cần Metro). Địa chỉ backend mặc định của bản release là `https://student-management-back-end-gfrv.onrender.com` (`CONFIG.production.apiBaseUrl` trong `src/config/env.ts`) → cài xong đăng nhập được ngay. Vẫn đổi được ở màn **Cấu hình máy chủ** (xem [ENVIRONMENT.md](ENVIRONMENT.md)).

## 4. Ký bản phát hành thật (Google Play)

Hiện bản release được ký bằng **debug keystore** (đủ để cài thử/demo, **không** đưa lên Google Play). Khi phát hành:

1. Tạo keystore (giữ kín, không commit):
   ```bash
   keytool -genkeypair -v -storetype PKCS12 -keystore sm-upload.keystore -alias sm-upload -keyalg RSA -keysize 2048 -validity 10000
   ```
2. Đặt file vào `android/app/`, khai báo trong `~/.gradle/gradle.properties` (ngoài repo):
   ```properties
   SM_UPLOAD_STORE_FILE=sm-upload.keystore
   SM_UPLOAD_KEY_ALIAS=sm-upload
   SM_UPLOAD_STORE_PASSWORD=*****
   SM_UPLOAD_KEY_PASSWORD=*****
   ```
3. Trong `android/app/build.gradle` thêm `signingConfigs.release` đọc 4 biến trên và đổi `buildTypes.release.signingConfig` sang `signingConfigs.release` (theo hướng dẫn chính thức: https://reactnative.dev/docs/signed-apk-android).
4. Build gói cho Google Play: `./gradlew bundleRelease` → `android/app/build/outputs/bundle/release/app-release.aab`.

## 5. Cài APK

```bash
adb install -r android/app/build/outputs/apk/release/app-release.apk
```

Hoặc chép file APK sang điện thoại và mở — chi tiết ở [INSTALL_AND_DEMO.md](INSTALL_AND_DEMO.md).

## 6. Lỗi thường gặp

| Lỗi | Cách xử lý |
|---|---|
| `SDK location not found` | Tạo `android/local.properties` với `sdk.dir=...` hoặc đặt `ANDROID_HOME` |
| CMake/Ninja: `Filename longer than 260 characters` | Dùng `subst` như mục 1 hoặc chuyển dự án tới đường dẫn ngắn |
| Metro: `Failed to get the SHA-1` | Chạy Metro từ đường dẫn thật, không từ ổ `subst`; build release từ ổ `subst` thì thêm `-PjsRoot=<đường dẫn thật>` |
| Metro: lỗi biên dịch `export * as` (Zod 4) | Đã cấu hình `@babel/plugin-transform-export-namespace-from` trong `babel.config.js`; chạy `npm start -- --reset-cache` |
| App release báo "Không kết nối được máy chủ" với địa chỉ `http://` | Build lại với `-PallowCleartext=true` hoặc dùng HTTPS |
| `INSTALL_FAILED_UPDATE_INCOMPATIBLE` | Gỡ bản cũ (khác chữ ký): `adb uninstall com.ptit.studentmanagement` |
