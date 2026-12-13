/* eslint-disable no-bitwise -- giải mã base64 payload JWT */
import { create } from 'zustand';
import * as Keychain from 'react-native-keychain';
import { setTokenGetter, setUnauthorizedHandler } from '../api/client';
import { authApi, LoginPayload } from '../api/auth';
import type { AuthUser, User } from '../types/models';

const KEYCHAIN_SERVICE = 'com.ptit.studentmanagement.session';

interface StoredSession {
  token: string;
  user: AuthUser;
}

export type AuthStatus = 'loading' | 'signedOut' | 'signedIn';

interface AuthState {
  status: AuthStatus;
  token: string | null;
  user: AuthUser | null;
  /** Hồ sơ đầy đủ (userCode, className…) lấy từ /api/users/:id. */
  profile: User | null;
  /** Lý do bị đăng xuất (VD: phiên hết hạn) để hiển thị ở màn hình đăng nhập. */
  signOutReason: string | null;
  hydrate: () => Promise<void>;
  signIn: (payload: LoginPayload) => Promise<AuthUser>;
  signOut: (reason?: string) => Promise<void>;
  refreshProfile: () => Promise<User | null>;
  clearSignOutReason: () => void;
}

async function saveSession(session: StoredSession) {
  await Keychain.setGenericPassword('session', JSON.stringify(session), {
    service: KEYCHAIN_SERVICE,
    accessible: Keychain.ACCESSIBLE.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
  });
}

async function readSession(): Promise<StoredSession | null> {
  const credentials = await Keychain.getGenericPassword({ service: KEYCHAIN_SERVICE });
  if (!credentials) {
    return null;
  }
  try {
    const parsed = JSON.parse(credentials.password) as StoredSession;
    return parsed?.token && parsed?.user?.id ? parsed : null;
  } catch {
    return null;
  }
}

async function clearSession() {
  await Keychain.resetGenericPassword({ service: KEYCHAIN_SERVICE });
}

/** Giải mã phần payload JWT để kiểm tra hạn dùng (không xác minh chữ ký — chỉ dùng phía client). */
export function getTokenExpiry(token: string): number | null {
  try {
    const payload = token.split('.')[1];
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeBase64(base64);
    const { exp } = JSON.parse(json) as { exp?: number };
    return typeof exp === 'number' ? exp * 1000 : null;
  } catch {
    return null;
  }
}

function decodeBase64(input: string): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=';
  let str = input.replace(/[=]+$/, '');
  let output = '';
  let buffer = 0;
  let bits = 0;
  for (let i = 0; i < str.length; i++) {
    const value = chars.indexOf(str.charAt(i));
    if (value < 0 || value === 64) {
      continue;
    }
    buffer = (buffer << 6) | value;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      output += String.fromCharCode((buffer >> bits) & 0xff);
    }
  }
  // UTF-8 decode
  try {
    return decodeURIComponent(
      output
        .split('')
        .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join(''),
    );
  } catch {
    return output;
  }
}

export const useAuthStore = create<AuthState>((set, get) => ({
  status: 'loading',
  token: null,
  user: null,
  profile: null,
  signOutReason: null,

  hydrate: async () => {
    try {
      const session = await readSession();
      if (!session) {
        set({ status: 'signedOut' });
        return;
      }
      const expiry = getTokenExpiry(session.token);
      if (expiry !== null && expiry <= Date.now()) {
        await clearSession();
        set({ status: 'signedOut', signOutReason: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.' });
        return;
      }
      set({ status: 'signedIn', token: session.token, user: session.user });
      // Xác minh phiên với backend ở nền; 401 sẽ tự đăng xuất qua interceptor.
      get()
        .refreshProfile()
        .catch(() => undefined);
    } catch {
      set({ status: 'signedOut' });
    }
  },

  signIn: async payload => {
    const result = await authApi.login({ email: payload.email.trim(), password: payload.password });
    await saveSession({ token: result.token, user: result.user });
    set({ status: 'signedIn', token: result.token, user: result.user, profile: null, signOutReason: null });
    get()
      .refreshProfile()
      .catch(() => undefined);
    return result.user;
  },

  signOut: async reason => {
    await clearSession().catch(() => undefined);
    set({ status: 'signedOut', token: null, user: null, profile: null, signOutReason: reason ?? null });
  },

  refreshProfile: async () => {
    const user = get().user;
    if (!user) {
      return null;
    }
    const profile = await authApi.getUser(user.id);
    set({ profile });
    return profile;
  },

  clearSignOutReason: () => set({ signOutReason: null }),
}));

setTokenGetter(() => useAuthStore.getState().token);
setUnauthorizedHandler(() => {
  const { status, signOut } = useAuthStore.getState();
  if (status === 'signedIn') {
    signOut('Phiên đăng nhập đã hết hạn hoặc không hợp lệ. Vui lòng đăng nhập lại.');
  }
});

export const isLecturer = (user: AuthUser | null | undefined) => user?.role === 'LECTURER';
