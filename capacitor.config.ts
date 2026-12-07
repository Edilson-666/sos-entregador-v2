import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.base6a92d23cb8ce7d30fdafdfdb.app',
  appName: 'SOS Entregador',
  webDir: 'dist',
  plugins: {
    PushNotifications: {
      presentationOptions: ['badge', 'sound', 'alert', 'banner', 'list'],
    },
  },
  android: {
    backgroundColor: '#0b0b0f',
  },
};

export default config;
