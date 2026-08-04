// Metro para monorepo con npm workspaces.
// `expo/metro-config` ya detecta workspaces, pero dejamos las dos rutas
// explicitas para que sea evidente de donde salen los paquetes.
const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const projectRoot = __dirname;
const workspaceRoot = path.resolve(projectRoot, '..');

const config = getDefaultConfig(projectRoot);

// Vigilar la raiz del monorepo: asi los cambios en shared/ recargan la app.
config.watchFolders = [workspaceRoot];

// Buscar paquetes primero en mobile/ y despues en la raiz (donde npm hoistea).
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(workspaceRoot, 'node_modules')
];

// NOTA: antes aca habia un `extraNodeModules` que forzaba react/react-native a
// la copia de mobile/, y `disableHierarchicalLookup = true`. Los dos eran
// parches para un React duplicado (19.2.3 en mobile vs 19.2.8 en la raiz).
// Ahora el `overrides` del package.json raiz pinea react en 19.2.3 para todo el
// monorepo, hay UNA sola copia, y los parches ya no hacen falta
// (expo-doctor se quejaba de ellos).

module.exports = config;
