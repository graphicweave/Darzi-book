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
      backgroundColor: '#4f46e5',
      showSpinner: false,
    },
    StatusBar: {
      backgroundColor: '#4f46e5',
    },
  },
};

export default config;
