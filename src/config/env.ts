import { Platform } from 'react-native';

export type AppEnvironment = 'development' | 'production';

/**
 * Cấu hình theo môi trường.
 *
 * - development: Backend chạy trên máy dev (`npm run dev` / `babel-node src/main.js`, PORT=5000).
 *   + Android Emulator truy cập máy host qua 10.0.2.2.
 *   + iOS Simulator dùng localhost.
 *   + Điện thoại thật: dùng IP LAN của máy dev (đổi trong màn hình "Cấu hình máy chủ")
 *     hoặc `adb reverse tcp:5000 tcp:5000` rồi dùng http://localhost:5000.
 * - production: Backend đã triển khai có HTTPS. KHÔNG dùng localhost.
 *
 * Không đặt bất kỳ khóa bí mật nào (JWT_SECRET, MONGODB_URI, SMTP, Cloudinary…) trong app.
 */
const CONFIG: Record<AppEnvironment, { apiBaseUrl: string }> = {
  development: {
    apiBaseUrl: Platform.select({
      android: 'http://10.0.2.2:5000',
      default: 'http://localhost:5000',
    }),
  },
  production: {
    // Backend đã triển khai trên Render (xem docs/DEPLOY_BACKEND.md). Vẫn đổi được
    // trong màn hình "Cấu hình máy chủ" (VD trỏ về IP LAN khi demo không có Internet).
    apiBaseUrl: 'https://student-management-back-end-gfrv.onrender.com',
  },
};

export const APP_ENV: AppEnvironment = __DEV__ ? 'development' : 'production';

export const DEFAULT_API_BASE_URL = CONFIG[APP_ENV].apiBaseUrl;

/**
 * Thời gian chờ tối đa cho một request (ms). Bản Free của Render tạm dừng sau 15 phút
 * không dùng, lần gọi đầu tiên mất khoảng 30–60 giây để khởi động lại.
 */
export const REQUEST_TIMEOUT_MS = 60000;
export const AI_GRADING_TIMEOUT_MS = 90000;

/** Chu kỳ làm mới thông báo khi app đang mở (Web dùng 20 giây). */
export const NOTIFICATION_POLL_MS = 30000;
