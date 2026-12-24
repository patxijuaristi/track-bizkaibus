// Adds the Google Maps key to app.json. The key is never stored in the repo: it
// comes from an EAS environment variable. Expo Go works without it.
module.exports = ({ config }) => {
  const androidGoogleMapsApiKey = process.env.GOOGLE_MAPS_API_KEY;

  if (!androidGoogleMapsApiKey) {
    if (process.env.EAS_BUILD === 'true') {
      throw new Error('GOOGLE_MAPS_API_KEY is not set, so the map would be blank');
    }
    return config;
  }

  return {
    ...config,
    plugins: [...(config.plugins ?? []), ['react-native-maps', { androidGoogleMapsApiKey }]],
  };
};
