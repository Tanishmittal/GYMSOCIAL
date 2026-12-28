const fs = require('fs');
const path = require('path');

module.exports = ({ config }) => {
  const isDev = process.env.APP_VARIANT === 'development';
  const localGoogleServices = path.resolve(__dirname, 'google-services.json');
  const googleServicesFile =
    process.env.GOOGLE_SERVICES_JSON ||
    (fs.existsSync(localGoogleServices) ? './google-services.json' : undefined);

  return {
    ...config,
    ...(isDev ? { name: 'GymSocial Dev', scheme: 'gymsocial-dev' } : {}),
    android: {
      ...config.android,
      ...(isDev ? { package: 'com.gymsocial.app.dev' } : {}),
      ...(googleServicesFile ? { googleServicesFile } : {}),
    },
  };
};
