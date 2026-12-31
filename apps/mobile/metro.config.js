const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');

const projectRoot = __dirname;
const monorepoRoot = path.resolve(projectRoot, '../..');

const config = getDefaultConfig(projectRoot);

config.watchFolders = [
  projectRoot,
  path.join(monorepoRoot, 'packages'),
];

config.resolver.blockList = [
  /[\\/]apps[\\/]mobile[\\/](android|ios)[\\/]/,
  /[\\/]apps[\\/]web[\\/]\.next[\\/]/,
  /[\\/]\.git[\\/]/,
  /[\\/]qa-artifacts[\\/]/,
  /[\\/]Brand[\\/]/,
];

module.exports = config;
