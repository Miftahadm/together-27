const config = {
  appId: 'app.together.workspace',
  appName: 'Together',
  webDir: 'dist',
  bundledWebRuntime: false,
  android: {
    allowMixedContent: false,
    buildOptions: {
      keystorePath: 'release-keystore.jks',
      releaseType: 'APK',
    },
  },
};

export default config;
