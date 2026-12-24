// Adds the Google Maps key to app.json. The key is never stored in the repo:
// scripts/build-apk.mjs passes it in. Expo Go works without it.
module.exports = ({ config }) => {
  const androidGoogleMapsApiKey = process.env.GOOGLE_MAPS_API_KEY;
  if (!androidGoogleMapsApiKey) return config;
  return {
    ...config,
    plugins: [...(config.plugins ?? []), ['react-native-maps', { androidGoogleMapsApiKey }]],
  };
};
