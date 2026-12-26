module.exports = ({ config }) => {
  if (process.env.APP_VARIANT !== 'development') return config;

  return {
    ...config,
    name: 'GymSocial Dev',
    scheme: 'gymsocial-dev',
    android: { ...config.android, package: 'com.gymsocial.app.dev' },
  };
};
