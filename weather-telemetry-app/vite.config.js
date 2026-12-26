import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

const API_ROUTES = new Map([
  ['/api/geocode', './api/geocode.js'],
  ['/api/weather', './api/weather.js'],
  ['/api/air-quality', './api/air-quality.js'],
]);

function createApiMiddleware(loader) {
  return async (req, res, next) => {
    const pathname = (req.url || '').split('?')[0];
    const modulePath = API_ROUTES.get(pathname);
    if (!modulePath) {
      next();
      return;
    }

    try {
      const mod = await loader(modulePath);
      const handler = mod.default;
      const wrappedRes = Object.assign(res, {
        status(code) {
          res.statusCode = code;
          return wrappedRes;
        },
        json(payload) {
          if (!res.headersSent) {
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
          }
          res.end(JSON.stringify(payload));
          return wrappedRes;
        },
      });
      await handler(req, wrappedRes);
    } catch {
      if (!res.headersSent) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(
          JSON.stringify({
            error: {
              code: 'PROXY_INTERNAL_ERROR',
              status: 500,
              message: 'Local API proxy encountered an error.',
            },
          }),
        );
      }
    }
  };
}

function localVercelApiPlugin() {
  return {
    name: 'local-vercel-api-proxy',
    configureServer(server) {
      const env = loadEnv(server.config.mode, process.cwd(), '');
      if (env.OPENWEATHER_API_KEY && !process.env.OPENWEATHER_API_KEY) {
        process.env.OPENWEATHER_API_KEY = env.OPENWEATHER_API_KEY;
      }
      server.middlewares.use(createApiMiddleware((modPath) => server.ssrLoadModule(modPath)));
    },
    configurePreviewServer(server) {
      const env = loadEnv('production', process.cwd(), '');
      if (env.OPENWEATHER_API_KEY && !process.env.OPENWEATHER_API_KEY) {
        process.env.OPENWEATHER_API_KEY = env.OPENWEATHER_API_KEY;
      }
      server.middlewares.use(
        createApiMiddleware((modPath) => import(new URL(modPath, import.meta.url).href)),
      );
    },
  };
}

export default defineConfig({
  plugins: [react(), localVercelApiPlugin()],
  build: {
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/recharts') || id.includes('node_modules/d3-')) {
            return 'charts';
          }
          if (id.includes('node_modules/lucide-react')) {
            return 'icons';
          }
          if (id.includes('node_modules/react')) {
            return 'react-vendor';
          }
        },
      },
    },
  },
});
