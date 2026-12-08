// O app tem lockfile próprio (fora dos workspaces npm da raiz, para não misturar React Native no build da web).
// O pacote compartilhado (../../packages/shared) é lido direto do código-fonte.
const { getDefaultConfig } = require("expo/metro-config");
const path = require("path");

const config = getDefaultConfig(__dirname);
const shared = path.resolve(__dirname, "../../packages/shared");
config.watchFolders = [...(config.watchFolders ?? []), shared];
config.resolver.extraNodeModules = { ...(config.resolver.extraNodeModules ?? {}), "@claquete/shared": shared };
config.resolver.nodeModulesPaths = [path.resolve(__dirname, "node_modules")];
module.exports = config;
