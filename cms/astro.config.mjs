// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import react from '@astrojs/react';
import fs from 'node:fs';
import path from 'node:path';
import { loadLocalEnv } from './api/_lib/servidor.js';
import analytics from './api/analytics.js';
import recuperar from './api/recuperar.js';
import usuarios from './api/usuarios.js';

// Las mismas funciones que Vercel publica desde api/
/** @type {Record<string, (req: any, res: any) => any>} */
const API_ROUTES = {
  '/api/analytics': analytics,
  '/api/recuperar': recuperar,
  '/api/usuarios': usuarios,
};

const STORE_REGEX = /^[a-z_]+$/;
// Datos personales: no se copian a archivos del repositorio
const PRIVATE_STORES = ['mensajes', 'donaciones', 'usuarios'];

/** @returns {import('vite').Plugin} */
function devConfigApiPlugin() {
  return {
    name: 'dev-config-api',
    /** @param {import('vite').ViteDevServer} server */
    configureServer(server) {
      loadLocalEnv();
      process.env.CMS_URL ||= 'http://localhost:4322';
      /**
       * @param {import('node:http').IncomingMessage} req
       * @param {import('node:http').ServerResponse} res
       * @param {(err?: any) => void} next
       */
      server.middlewares.use(async (req, res, next) => {
        // 0. Funciones de api/
        const route = API_ROUTES[(req.url || '').split('?')[0]];
        if (route) {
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
          return;
        }

        // 1. Sync Config JSON
        if (req.url === '/api/config' && req.method === 'POST') {
          let body = '';
          req.on('data', (/** @type {any} */ chunk) => (body += chunk));
          req.on('end', () => {
            try {
              const config = JSON.parse(body);
              const jsonStr = JSON.stringify(config, null, 2) + '\n';
              const baseDir = process.cwd();
              const targetPaths = [
                path.resolve(baseDir, 'src/data/seeds/configuracion.json'),
                path.resolve(baseDir, '../web/src/data/seeds/configuracion.json'),
              ];
              for (const p of targetPaths) {
                try {
                  const dir = path.dirname(p);
                  if (fs.existsSync(dir)) {
                    if (fs.existsSync(p)) {
                      const current = fs.readFileSync(p, 'utf-8');
                      if (current === jsonStr) continue;
                    }
                    fs.writeFileSync(p, jsonStr, 'utf-8');
                  }
                } catch (e) {}
              }
              res.statusCode = 200;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ success: true }));
            } catch (err) {
              res.statusCode = 500;
              res.end(JSON.stringify({ error: String(err) }));
            }
          });
          return;
        }

        // 2. Sync Store JSON (galeria, horarios, avisos, etc.)
        if (req.url === '/api/sync-store' && req.method === 'POST') {
          let body = '';
          req.on('data', (/** @type {any} */ chunk) => (body += chunk));
          req.on('end', () => {
            try {
              const { store, data } = JSON.parse(body);
              if (STORE_REGEX.test(store) && !PRIVATE_STORES.includes(store) && data) {
                const jsonStr = JSON.stringify(data, null, 2) + '\n';
                const baseDir = process.cwd();
                const targetPaths = [
                  path.resolve(baseDir, `src/data/seeds/${store}.json`),
                  path.resolve(baseDir, `../web/src/data/seeds/${store}.json`),
                ];
                for (const p of targetPaths) {
                  try {
                    const dir = path.dirname(p);
                    if (fs.existsSync(dir)) {
                      if (fs.existsSync(p)) {
                        const current = fs.readFileSync(p, 'utf-8');
                        if (current === jsonStr) continue;
                      }
                      fs.writeFileSync(p, jsonStr, 'utf-8');
                    }
                  } catch (e) {}
                }
              }
              res.statusCode = 200;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ success: true }));
            } catch (err) {
              res.statusCode = 500;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ error: String(err) }));
            }
          });
          return;
        }

        next();
      });
    },
  };
}

export default defineConfig({
  redirects: { '/diseno': '/settings-web' },

  server: {
    port: 4322,
  },

  vite: {
    plugins: [tailwindcss(), devConfigApiPlugin()],
    // `astro build` y `astro check` usan otra caché: si no, rompen el servidor de desarrollo que esté abierto.
    cacheDir: process.argv.includes('dev') ? 'node_modules/.vite' : 'node_modules/.vite-build',
    // Si Vite descubre una dependencia recién al abrir una página, rehace la caché y esa página no carga.
    optimizeDeps: {
      include: [
        ...['avatar', 'button', 'dialog', 'input', 'menu', 'merge-props', 'select', 'separator', 'switch', 'tabs', 'tooltip', 'use-render'].map(
          (name) => `@base-ui/react/${name}`,
        ),
        '@hugeicons/react',
        '@supabase/supabase-js',
        'class-variance-authority',
        'clsx',
        'marked',
        'tailwind-merge',
      ],
      // Son archivos sueltos de un ícono cada uno
      exclude: ['@hugeicons/core-free-icons'],
    },
  },

  integrations: [react()],
});
