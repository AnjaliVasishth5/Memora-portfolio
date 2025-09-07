// metro.config.js
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// 👇 ADD THIS LINE:
config.resolver.unstable_enablePackageExports = false;

module.exports = config;
