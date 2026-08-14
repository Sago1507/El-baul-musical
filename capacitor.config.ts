import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.sago.elbaulmusical',
  appName: 'El Baúl Musical',
  webDir: 'android-web',
  android: {
    allowMixedContent: false
  },
  plugins: {
    FirebaseAuthentication: {
      providers: ['google.com']
    }
  }
};

export default config;
