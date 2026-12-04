import axios, { AxiosError, AxiosRequestConfig } from 'axios';
import { REQUEST_TIMEOUT_MS } from '../config/env';
import { getApiBaseUrl } from '../config/serverConfig';

/** Body chuẩn của backend (standard-response.handler.js). */
export interface ApiEnvelope<T> {
  status?: number;
  success: boolean;
  message?: string;
  data: T;
  error?: unknown;
  /** Một số endpoint (danh sách SV có phân trang) trả pagination ở cấp gốc. */
  pagination?: unknown;
}

export type ApiErrorKind = 'network' | 'timeout' | 'http' | 'config' | 'unknown';

export class ApiError extends Error {
  readonly status: number;
  readonly kind: ApiErrorKind;
  readonly details?: unknown;

  constructor(message: string, status: number, kind: ApiErrorKind, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.kind = kind;
    this.details = details;
  }

  get isUnauthorized() {
    return this.status === 401;
  }

  get isForbidden() {
    return this.status === 403;
  }

  get isNotFound() {
    return this.status === 404;
  }
}

const DEFAULT_MESSAGES: Record<number, string> = {
  400: 'Dữ liệu không hợp lệ.',
  401: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
  403: 'Bạn không có quyền thực hiện thao tác này.',
  404: 'Không tìm thấy dữ liệu.',
  409: 'Dữ liệu đã tồn tại.',
  413: 'File quá lớn.',
  429: 'Có quá nhiều yêu cầu. Vui lòng thử lại sau ít phút.',
  500: 'Máy chủ gặp lỗi. Vui lòng thử lại sau.',
  502: 'Máy chủ không phản hồi.',
  503: 'Máy chủ đang bảo trì.',
};

let tokenGetter: () => string | null = () => null;
let unauthorizedHandler: (() => void) | null = null;

/** Store xác thực đăng ký hàm lấy token (tránh import vòng). */
export function setTokenGetter(getter: () => string | null) {
  tokenGetter = getter;
}

/** Gọi khi backend trả 401 cho request có token → đăng xuất. */
export function setUnauthorizedHandler(handler: (() => void) | null) {
  unauthorizedHandler = handler;
}

export const http = axios.create({
  timeout: REQUEST_TIMEOUT_MS,
  headers: { Accept: 'application/json' },
});

http.interceptors.request.use(config => {
  const baseURL = getApiBaseUrl();
  if (!baseURL) {
    throw new ApiError(
      'Chưa cấu hình địa chỉ máy chủ. Vào "Cấu hình máy chủ" để nhập địa chỉ API.',
      0,
      'config',
    );
  }
  config.baseURL = baseURL;
  const token = tokenGetter();
  if (token) {
    config.headers.set('Authorization', `Bearer ${token}`);
  }
  return config;
});

http.interceptors.response.use(
  response => response,
  error => Promise.reject(toApiError(error)),
);

function readMessage(body: unknown): string | undefined {
  if (body && typeof body === 'object' && 'message' in body) {
    const message = (body as { message?: unknown }).message;
    if (typeof message === 'string' && message.trim()) {
      return message;
    }
  }
  return undefined;
}

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) {
    return error;
  }
  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError;
    if (axiosError.code === 'ECONNABORTED' || axiosError.code === 'ETIMEDOUT') {
      return new ApiError('Máy chủ phản hồi quá lâu. Vui lòng thử lại.', 0, 'timeout');
    }
    if (!axiosError.response) {
      return new ApiError(
        'Không thể kết nối tới máy chủ. Kiểm tra kết nối mạng hoặc địa chỉ máy chủ.',
        0,
        'network',
      );
    }
    const { status, data } = axiosError.response;
    const hadToken = Boolean(axiosError.config?.headers?.Authorization);
    if (status === 401 && hadToken) {
      unauthorizedHandler?.();
    }
    const details =
      data && typeof data === 'object' && 'error' in data ? (data as { error?: unknown }).error : undefined;
    return new ApiError(readMessage(data) ?? DEFAULT_MESSAGES[status] ?? 'Đã xảy ra lỗi.', status, 'http', details);
  }
  if (error instanceof Error) {
    return new ApiError(error.message, 0, 'unknown');
  }
  return new ApiError('Đã xảy ra lỗi không xác định.', 0, 'unknown');
}

/** Gửi request và trả về toàn bộ envelope (cần khi dùng `message` hoặc `pagination`). */
export async function requestEnvelope<T>(config: AxiosRequestConfig): Promise<ApiEnvelope<T>> {
  const response = await http.request<ApiEnvelope<T>>(config);
  const body = response.data;
  if (body && typeof body === 'object' && body.success === false) {
    throw new ApiError(readMessage(body) ?? 'Thao tác không thành công.', body.status ?? response.status, 'http');
  }
  return body;
}

/** Gửi request và chỉ trả về `data`. */
export async function request<T>(config: AxiosRequestConfig): Promise<T> {
  const body = await requestEnvelope<T>(config);
  return body.data;
}

export const api = {
  get: <T>(url: string, params?: Record<string, unknown>) => request<T>({ method: 'GET', url, params }),
  post: <T>(url: string, data?: unknown) => request<T>({ method: 'POST', url, data }),
  put: <T>(url: string, data?: unknown) => request<T>({ method: 'PUT', url, data }),
  patch: <T>(url: string, data?: unknown) => request<T>({ method: 'PATCH', url, data }),
  delete: <T>(url: string, data?: unknown) => request<T>({ method: 'DELETE', url, data }),
  /** Upload multipart/form-data. Giữ nguyên FormData để XHR native tự thêm boundary. */
  upload: <T>(method: 'POST' | 'PUT' | 'PATCH', url: string, form: FormData, timeout?: number) =>
    requestEnvelope<T>({
      method,
      url,
      data: form,
      headers: { 'Content-Type': 'multipart/form-data' },
      transformRequest: payload => payload,
      timeout: timeout ?? REQUEST_TIMEOUT_MS * 2,
    }),
};
