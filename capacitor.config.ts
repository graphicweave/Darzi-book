import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.darzibook.app',
  appName: 'DarziBook',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  android: {
    appendUserAgent: 'DarziBook',
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 2000,
      backgroundColor: '#059669',
      showSpinner: false,
    },
    StatusBar: {
      backgroundColor: '#059669',
    },
  },
};

export default config;
