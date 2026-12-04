import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_API_BASE_URL } from './env';

const STORAGE_KEY = 'sm.apiBaseUrlOverride';

let overrideUrl: string | null = null;

/** Chuẩn hóa URL: bỏ khoảng trắng và dấu "/" ở cuối. */
export function normalizeBaseUrl(url: string): string {
  return url.trim().replace(/\/+$/, '');
}

export function isValidBaseUrl(url: string): boolean {
  return /^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(normalizeBaseUrl(url));
}

/** Địa chỉ API đang dùng: ưu tiên giá trị người dùng cấu hình, sau đó là mặc định theo môi trường. */
export function getApiBaseUrl(): string {
  return overrideUrl ?? DEFAULT_API_BASE_URL;
}

export function hasCustomApiBaseUrl(): boolean {
  return overrideUrl !== null;
}

export async function loadServerConfig(): Promise<void> {
  try {
    const saved = await AsyncStorage.getItem(STORAGE_KEY);
    overrideUrl = saved ? normalizeBaseUrl(saved) : null;
  } catch {
    overrideUrl = null;
  }
}

export async function setApiBaseUrlOverride(url: string | null): Promise<void> {
  if (url === null || normalizeBaseUrl(url) === normalizeBaseUrl(DEFAULT_API_BASE_URL)) {
    overrideUrl = null;
    await AsyncStorage.removeItem(STORAGE_KEY);
    return;
  }
  overrideUrl = normalizeBaseUrl(url);
  await AsyncStorage.setItem(STORAGE_KEY, overrideUrl);
}
