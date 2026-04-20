import Constants from 'expo-constants';
import { Platform } from 'react-native';

const DEFAULT_PORT = '8080';
const DEFAULT_LAN_HOST = '192.168.0.127';

function normalizeBaseUrl(rawUrl: string) {
  return rawUrl.replace(/\/+$/, '');
}

function getExpoHost() {
  const expoConfig = Constants.expoConfig as { hostUri?: string } | null;
  const hostUri = expoConfig?.hostUri;

  if (!hostUri) {
    return null;
  }

  return hostUri.split(':')[0] ?? null;
}

function getDefaultHost() {
  if (Platform.OS === 'web') {
    return '127.0.0.1';
  }

  return getExpoHost() ?? DEFAULT_LAN_HOST;
}

export function getBackendBaseUrl() {
  const configuredUrl = process.env.EXPO_PUBLIC_TICKER_BACKEND_URL;

  if (configuredUrl) {
    return normalizeBaseUrl(configuredUrl);
  }

  return `http://${getDefaultHost()}:${DEFAULT_PORT}`;
}

export function getTickerWebSocketUrl() {
  const baseUrl = getBackendBaseUrl();
  const socketUrl = baseUrl.replace(/^http/, 'ws');

  return `${socketUrl}/ws`;
}
