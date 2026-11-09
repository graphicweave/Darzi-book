import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.darzibook.app',
  appName: 'DarziBook',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  android: {
    allowMixedContent: true,
    appendUserAgent: 'DarziBook',
  },
};

export default config;
