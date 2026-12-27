import { defineConfig } from 'astro/config';
import vercel from '@astrojs/vercel';
import tailwindcss from '@tailwindcss/vite';
import fs from 'node:fs';
import procesarPago from './api/donaciones/procesar-pago.js';
import suscribir from './api/donaciones/suscribir.js';

// Cargar variables de entorno si no están cargadas
try {
  // @ts-ignore
  if (process.loadEnvFile) {
    if (fs.existsSync('.env')) {
      // @ts-ignore
      process.loadEnvFile('.env');
    } else if (fs.existsSync('../.env')) {
      // @ts-ignore
      process.loadEnvFile('../.env');
    }
  }
} catch (e) {}

// Las mismas funciones que Vercel publica desde api/
/** @type {Record<string, (req: any, res: any) => any>} */
const API_ROUTES = {
  '/api/donaciones/procesar-pago': procesarPago,
  '/api/donaciones/suscribir': suscribir,
};

/** @returns {import('vite').Plugin} */
function devApiPlugin() {
  return {
    name: 'dev-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const route = API_ROUTES[(req.url || '').split('?')[0]];
        if (!route) return next();

        let body = '';
        for await (const chunk of req) body += chunk;
        const response = Object.assign(res, {
          /** @param {number} code */
          status(code) {
            res.statusCode = code;
            return response;
          },
          /** @param {unknown} data */
          json(data) {
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify(data));
          },
        });
        await route(Object.assign(req, { body }), response);
      });
    },
  };
}

export default defineConfig({
  output: 'server',
  adapter: vercel(),
  vite: {
    plugins: [tailwindcss(), devApiPlugin()],
  },
});
