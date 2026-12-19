// Module hooks for local tests only (Forge bundles the app itself):
// - map '@forge/api' to an in-memory mock
// - resolve the extensionless relative imports the Forge bundler accepts
import { registerHooks } from 'node:module';

registerHooks({
  resolve(specifier, context, next) {
    if (specifier === '@forge/api') {
      return { url: new URL('./forge-api-mock.mjs', import.meta.url).href, shortCircuit: true };
    }
    if (/^\.\.?\//.test(specifier) && !/\.[mc]?js$/.test(specifier)) return next(`${specifier}.js`, context);
    return next(specifier, context);
  },
  load(url, context, next) {
    if (url.includes('/src/') && url.endsWith('.js')) return next(url, { ...context, format: 'module' });
    return next(url, context);
  },
});
