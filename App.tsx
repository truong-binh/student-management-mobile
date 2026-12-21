/**
 * Student Management Mobile — React Native CLI + TypeScript.
 */
import React, { useEffect, useState } from 'react';
import { AppState, StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { DefaultTheme, NavigationContainer, Theme } from '@react-navigation/native';
import { focusManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import Toast from 'react-native-toast-message';
import { ApiError } from './src/api/client';
import { loadServerConfig } from './src/config/serverConfig';
import { RootNavigator } from './src/navigation/RootNavigator';
import { useAuthStore } from './src/store/authStore';
import { colors } from './src/theme';
import { toastConfig } from './src/components/ToastConfig';
import { DialogHost } from './src/components/ui/Dialogs';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60 * 1000,
      gcTime: 10 * 60 * 1000,
      // Không thử lại lỗi nghiệp vụ (4xx); chỉ thử lại lỗi mạng/5xx tối đa 2 lần.
      retry: (failureCount, error) => {
        if (error instanceof ApiError && error.status >= 400 && error.status < 500) {
          return false;
        }
        return failureCount < 2;
      },
    },
    mutations: { retry: false },
  },
});

// Làm mới dữ liệu khi app quay lại foreground.
focusManager.setEventListener(handleFocus => {
  const subscription = AppState.addEventListener('change', state => handleFocus(state === 'active'));
  return () => subscription.remove();
});

const navigationTheme: Theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: colors.primary,
    background: colors.background,
    card: colors.surface,
    text: colors.text,
    border: colors.border,
  },
};

export default function App() {
  const hydrate = useAuthStore(s => s.hydrate);
  const status = useAuthStore(s => s.status);
  const [configReady, setConfigReady] = useState(false);

  useEffect(() => {
    loadServerConfig()
      .finally(() => setConfigReady(true))
      .then(() => hydrate());
  }, [hydrate]);

  // Xóa cache khi đăng xuất để không lộ dữ liệu của người dùng trước.
  useEffect(() => {
    if (status === 'signedOut') {
      queryClient.clear();
    }
  }, [status]);

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
        <NavigationContainer theme={navigationTheme}>{configReady ? <RootNavigator /> : null}</NavigationContainer>
        <DialogHost />
        <Toast config={toastConfig} topOffset={56} />
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
