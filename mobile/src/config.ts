import Constants from 'expo-constants';

// Set this ONLY if auto-detection fails (e.g. tunnel mode). Example: 'http://192.168.1.10:3000'
const MANUAL_SERVER_URL = '';

// While `npx expo start` runs, Expo knows your computer's LAN IP (hostUri = "192.168.1.10:8081").
// The backend runs on the same computer, port 3000, so we reuse that IP.
function detectServerUrl(): string {
  if (MANUAL_SERVER_URL) return MANUAL_SERVER_URL;
  const hostUri = Constants.expoConfig?.hostUri;
  if (hostUri) return `http://${hostUri.split(':')[0]}:3000`;
  return 'http://localhost:3000';
}

export const SERVER_URL = detectServerUrl();
export const API_URL = `${SERVER_URL}/api`;
