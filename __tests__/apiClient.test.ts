jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

import type { AxiosAdapter, InternalAxiosRequestConfig } from 'axios';
import { AxiosError } from 'axios';
import { ApiError, api, http, requestEnvelope, setTokenGetter, setUnauthorizedHandler } from '../src/api/client';
import { setApiBaseUrlOverride } from '../src/config/serverConfig';

type Reply = { status: number; data: unknown } | { error: 'network' | 'timeout' };
let reply: Reply;
let lastConfig: InternalAxiosRequestConfig | undefined;

const adapter: AxiosAdapter = async config => {
  lastConfig = config;
  if ('error' in reply) {
    throw new AxiosError(
      reply.error,
      reply.error === 'timeout' ? 'ECONNABORTED' : 'ERR_NETWORK',
      config,
    );
  }
  const response = { status: reply.status, statusText: '', headers: {}, config, data: reply.data };
  if (reply.status >= 400) {
    throw new AxiosError('fail', 'ERR_BAD_REQUEST', config, undefined, response);
  }
  return response;
};

beforeAll(async () => {
  http.defaults.adapter = adapter;
  await setApiBaseUrlOverride('http://api.test:5000/');
});

afterEach(() => {
  setTokenGetter(() => null);
  setUnauthorizedHandler(null);
});

describe('API client', () => {
  it('gắn base URL (đã chuẩn hóa) và Bearer token', async () => {
    setTokenGetter(() => 'jwt-123');
    reply = { status: 200, data: { success: true, data: { ok: 1 } } };
    await expect(api.get('/api/courses')).resolves.toEqual({ ok: 1 });
    expect(lastConfig?.baseURL).toBe('http://api.test:5000');
    expect(lastConfig?.headers.Authorization).toBe('Bearer jwt-123');
  });

  it('trả envelope khi cần message/pagination', async () => {
    reply = { status: 200, data: { success: true, message: 'OK', data: [], pagination: { total: 3 } } };
    const body = await requestEnvelope({ url: '/x' });
    expect(body.message).toBe('OK');
    expect(body.pagination).toEqual({ total: 3 });
  });

  it('success=false → ApiError với message của backend', async () => {
    reply = { status: 200, data: { success: false, message: 'Không hợp lệ' } };
    await expect(api.get('/x')).rejects.toMatchObject({ message: 'Không hợp lệ', kind: 'http' });
  });

  it('lỗi HTTP dùng message của backend, fallback theo status', async () => {
    reply = { status: 409, data: { success: false, message: 'Bạn đã nộp bài cho bài tập này rồi' } };
    await expect(api.post('/x')).rejects.toMatchObject({ status: 409, message: 'Bạn đã nộp bài cho bài tập này rồi' });
    reply = { status: 429, data: 'Too many' };
    await expect(api.get('/x')).rejects.toMatchObject({ status: 429, message: expect.stringMatching(/quá nhiều/) });
  });

  it('401 khi có token → gọi handler đăng xuất; không có token thì không', async () => {
    const handler = jest.fn();
    setUnauthorizedHandler(handler);
    reply = { status: 401, data: { message: 'Token hết hạn' } };
    await expect(api.post('/api/auth/login')).rejects.toBeInstanceOf(ApiError);
    expect(handler).not.toHaveBeenCalled();
    setTokenGetter(() => 'expired');
    await expect(api.get('/api/courses')).rejects.toMatchObject({ isUnauthorized: true });
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('phân loại lỗi mạng và timeout', async () => {
    reply = { error: 'network' };
    await expect(api.get('/x')).rejects.toMatchObject({ kind: 'network', status: 0 });
    reply = { error: 'timeout' };
    await expect(api.get('/x')).rejects.toMatchObject({ kind: 'timeout' });
  });
});
