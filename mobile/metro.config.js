// Metro configurado para monorepo con npm workspaces.
// Sin esto, Metro no sigue el symlink de node_modules/@wtk/shared ni encuentra
// los archivos fuera de mobile/.
const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const projectRoot = __dirname;
const workspaceRoot = path.resolve(projectRoot, '..');

const config = getDefaultConfig(projectRoot);

// 1) Vigilar toda la raiz del monorepo para que los cambios en shared/ recarguen.
config.watchFolders = [workspaceRoot];

// 2) Buscar paquetes primero en mobile/ y despues en la raiz (donde npm hoistea).
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(workspaceRoot, 'node_modules')
];

// 3) IMPORTANTE: una sola instancia de React.
// npm deja react 19.2.3 en mobile/node_modules (Expo lo pinea exacto) y otra
// version en la raiz. @wtk/shared declara react como peer opcional, asi que sus
// hooks resolverian el React de la RAIZ mientras la app usa el de mobile/ →
// "Invalid hook call". Forzamos que todo el bundle use el de mobile/.
config.resolver.extraNodeModules = {
  react: path.resolve(projectRoot, 'node_modules/react'),
  'react-native': path.resolve(projectRoot, 'node_modules/react-native')
};

// 4) Evita que Metro suba por la jerarquia de node_modules de forma implicita:
//    con nodeModulesPaths explicito alcanza y es mas predecible.
config.resolver.disableHierarchicalLookup = true;

module.exports = config;
