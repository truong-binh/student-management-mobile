import type { PickedFile } from '../types/models';

/**
 * Thêm file vào FormData theo định dạng React Native ({ uri, name, type }).
 * Trên Android, uri `content://` được native networking đọc trực tiếp.
 */
export function appendFile(form: FormData, field: string, file: PickedFile) {
  form.append(field, {
    uri: file.uri,
    name: file.name,
    type: file.type || 'application/octet-stream',
  } as unknown as Blob);
}
