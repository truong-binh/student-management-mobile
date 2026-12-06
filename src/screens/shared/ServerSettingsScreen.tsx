import React, { useState } from 'react';
import { StyleSheet } from 'react-native';
import axios from 'axios';
import { Activity, RotateCcw, Save, Server } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { AppText } from '../../components/ui/AppText';
import { Button } from '../../components/ui/Button';
import { Callout } from '../../components/ui/Blocks';
import { Card } from '../../components/ui/Card';
import { Screen } from '../../components/ui/Layout';
import { TextField } from '../../components/ui/TextField';
import { APP_ENV, DEFAULT_API_BASE_URL } from '../../config/env';
import {
  getApiBaseUrl,
  hasCustomApiBaseUrl,
  isValidBaseUrl,
  normalizeBaseUrl,
  setApiBaseUrlOverride,
} from '../../config/serverConfig';
import { spacing } from '../../theme';
import { toast } from '../../utils/toast';

/**
 * Cấu hình địa chỉ backend khi chạy trên điện thoại thật (IP LAN của máy dev)
 * hoặc khi bản release chưa được gắn domain production.
 */
export function ServerSettingsScreen() {
  const navigation = useNavigation();
  const [url, setUrl] = useState(getApiBaseUrl());
  const [error, setError] = useState<string | undefined>();
  const [checking, setChecking] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; message: string } | null>(null);

  const check = async () => {
    if (!isValidBaseUrl(url)) {
      setError('Địa chỉ phải bắt đầu bằng http:// hoặc https://');
      return;
    }
    setError(undefined);
    setChecking(true);
    setStatus(null);
    try {
      const res = await axios.get(`${normalizeBaseUrl(url)}/`, { timeout: 8000 });
      const message = (res.data?.data?.message ?? res.data?.message ?? 'Máy chủ phản hồi') as string;
      setStatus({ ok: true, message });
    } catch {
      setStatus({ ok: false, message: 'Không kết nối được tới máy chủ này.' });
    } finally {
      setChecking(false);
    }
  };

  const save = async () => {
    if (!isValidBaseUrl(url)) {
      setError('Địa chỉ phải bắt đầu bằng http:// hoặc https://');
      return;
    }
    await setApiBaseUrlOverride(url);
    toast.success('Đã lưu địa chỉ máy chủ');
    navigation.goBack();
  };

  const reset = async () => {
    await setApiBaseUrlOverride(null);
    setUrl(DEFAULT_API_BASE_URL);
    setStatus(null);
    toast.info('Đã khôi phục mặc định');
  };

  return (
    <Screen keyboard edges={['bottom']}>
      <Card>
        <AppText variant="h3">Địa chỉ API backend</AppText>
        <AppText variant="caption" secondary style={styles.desc}>
          Môi trường: {APP_ENV === 'development' ? 'Development' : 'Production'} · Mặc định:{' '}
          {DEFAULT_API_BASE_URL || '(chưa cấu hình)'}
          {hasCustomApiBaseUrl() ? ' · Đang dùng địa chỉ tùy chỉnh' : ''}
        </AppText>
        <TextField
          label="URL máy chủ"
          icon={Server}
          value={url}
          onChangeText={text => {
            setUrl(text);
            setStatus(null);
          }}
          error={error}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          placeholder="http://192.168.1.10:5000"
        />
        {status ? (
          <Callout tone={status.ok ? 'success' : 'danger'} title={status.ok ? 'Kết nối thành công' : 'Kết nối thất bại'}>
            {status.message}
          </Callout>
        ) : null}
        <Button title="Kiểm tra kết nối" variant="outline" icon={Activity} onPress={check} loading={checking} style={styles.mt} />
        <Button title="Lưu" icon={Save} onPress={save} style={styles.mt} />
        <Button title="Khôi phục mặc định" variant="ghost" icon={RotateCcw} onPress={reset} style={styles.mt} />
      </Card>
      <Callout tone="info" title="Gợi ý">
        Android Emulator: http://10.0.2.2:5000 · iOS Simulator: http://localhost:5000 · Điện thoại thật: http://&lt;IP LAN máy
        chạy backend&gt;:5000 (cùng mạng Wi-Fi) hoặc dùng "adb reverse tcp:5000 tcp:5000" rồi http://localhost:5000. Bản
        production phải dùng HTTPS.
      </Callout>
    </Screen>
  );
}

const styles = StyleSheet.create({
  desc: { marginTop: spacing.xs, marginBottom: spacing.lg },
  mt: { marginTop: spacing.sm },
});
