const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

// Get the default config
const config = getDefaultConfig(__dirname);

// Add resolver for react-dom
if (!config.resolver) {
  config.resolver = {};
}
if (!config.resolver.extraNodeModules) {
  config.resolver.extraNodeModules = {};
}
config.resolver.extraNodeModules['react-dom'] = require.resolve('react-native');

// Apply NativeWind configuration
module.exports = withNativeWind(config, { input: './global.css' });