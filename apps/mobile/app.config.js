export default ({ config }) => {
  const googleMapsApiKey = process.env.GOOGLE_MAPS_API_KEY;
  return {
    ...config,
    android: {
      ...config.android,
      config: {
        ...config.android?.config,
        ...(googleMapsApiKey
          ? { googleMaps: { ...config.android?.config?.googleMaps, apiKey: googleMapsApiKey } }
          : {}),
      },
    },
  };
};
