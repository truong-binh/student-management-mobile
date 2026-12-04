import { Linking, Platform } from 'react-native';
import {
  errorCodes,
  isErrorWithCode,
  keepLocalCopy,
  pick,
  types,
} from '@react-native-documents/picker';
import ReactNativeBlobUtil from 'react-native-blob-util';
import { getApiBaseUrl } from '../config/serverConfig';
import { useAuthStore } from '../store/authStore';
import type { PickedFile } from '../types/models';
import { mimeFromName, sanitizeFileName } from '../utils/file';

export type PickKind = 'any' | 'excel';

/**
 * Mở trình chọn file hệ thống. Trả về [] nếu người dùng hủy.
 * File được sao chép vào bộ nhớ đệm của app để upload ổn định (kể cả file từ Google Drive).
 */
export async function pickFiles(options: { multiple?: boolean; kind?: PickKind } = {}): Promise<PickedFile[]> {
  try {
    const results = await pick({
      allowMultiSelection: options.multiple ?? false,
      type: options.kind === 'excel' ? [types.xls, types.xlsx] : [types.allFiles],
    });
    const valid = results.filter(r => !r.error && r.uri);
    if (valid.length === 0) {
      return [];
    }
    const copies = await keepLocalCopy({
      files: valid.map(r => ({ uri: r.uri, fileName: r.name ?? 'file' })) as [
        { uri: string; fileName: string },
        ...{ uri: string; fileName: string }[],
      ],
      destination: 'cachesDirectory',
    });
    return valid.map((r, index) => {
      const copy = copies[index];
      const name = r.name ?? `file-${index + 1}`;
      return {
        uri: copy?.status === 'success' ? copy.localUri : r.uri,
        name,
        type: r.type || mimeFromName(name),
        size: r.size,
      };
    });
  } catch (error) {
    if (isErrorWithCode(error) && error.code === errorCodes.OPERATION_CANCELED) {
      return [];
    }
    throw error;
  }
}

/** Mở file công khai (Cloudinary) bằng trình duyệt/ứng dụng hệ thống. */
export async function openExternalUrl(url: string) {
  if (!url) {
    throw new Error('Không có đường dẫn file.');
  }
  await Linking.openURL(url);
}

/**
 * Tải file cần xác thực (VD: xuất danh sách SV .xlsx) bằng token hiện tại,
 * lưu vào thư mục Download (Android) / mở bảng chia sẻ (iOS).
 */
export async function downloadAuthorizedFile(path: string, fileName: string, mime: string) {
  const token = useAuthStore.getState().token;
  const safeName = sanitizeFileName(fileName, 'download');
  const dirs = ReactNativeBlobUtil.fs.dirs;
  const target = `${dirs.CacheDir}/${Date.now()}_${safeName}`;

  const response = await ReactNativeBlobUtil.config({ path: target, timeout: 60000 }).fetch(
    'GET',
    `${getApiBaseUrl()}${path}`,
    token ? { Authorization: `Bearer ${token}` } : {},
  );
  const status = response.info().status;
  if (status !== 200) {
    let message = `Tải file thất bại (mã ${status}).`;
    try {
      const text = await ReactNativeBlobUtil.fs.readFile(response.path(), 'utf8');
      const body = JSON.parse(text) as { message?: string };
      if (body?.message) {
        message = body.message;
      }
    } catch {
      // nội dung không phải JSON
    }
    await ReactNativeBlobUtil.fs.unlink(response.path()).catch(() => undefined);
    throw new Error(message);
  }

  if (Platform.OS === 'android') {
    let savedToDownloads = false;
    try {
      await ReactNativeBlobUtil.MediaCollection.copyToMediaStore(
        { name: safeName, parentFolder: '', mimeType: mime },
        'Download',
        response.path(),
      );
      savedToDownloads = true;
    } catch {
      savedToDownloads = false;
    }
    try {
      await ReactNativeBlobUtil.android.actionViewIntent(response.path(), mime);
    } catch {
      // Không có ứng dụng mở được loại file này — file vẫn nằm trong Download.
    }
    return { path: response.path(), savedToDownloads };
  }

  ReactNativeBlobUtil.ios.openDocument(response.path());
  return { path: response.path(), savedToDownloads: false };
}
