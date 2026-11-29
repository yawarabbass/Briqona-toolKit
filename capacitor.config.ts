import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.briqona.toolkit',
  appName: 'Briqona Toolkit',
  webDir: 'dist',
  server: {
    androidScheme: 'https'
  }
};

export default config;
