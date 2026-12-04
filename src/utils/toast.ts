import Toast from 'react-native-toast-message';

export function errorMessage(error: unknown, fallback = 'Đã xảy ra lỗi. Vui lòng thử lại.') {
  if (error instanceof Error && error.message) {
    return error.message;
  }
  if (typeof error === 'string' && error) {
    return error;
  }
  return fallback;
}

export const toast = {
  success(title: string, message?: string) {
    Toast.show({ type: 'success', text1: title, text2: message, visibilityTime: 2600 });
  },
  info(title: string, message?: string) {
    Toast.show({ type: 'info', text1: title, text2: message, visibilityTime: 3000 });
  },
  error(error: unknown, title = 'Không thành công') {
    Toast.show({ type: 'error', text1: title, text2: errorMessage(error), visibilityTime: 4000 });
  },
};
