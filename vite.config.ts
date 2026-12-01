import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

const ROOT = import.meta.dirname;
/** Pages besides the main app. On Vercel, "cleanUrls" serves /privacy from privacy.html. */
const PAGES = ['signin', 'privacy', 'terms', 'survey'];
/** Server-side environment variables loaded from .env.local (never exposed to the browser: no VITE_ prefix). */
const SERVER_ENV = /^(GEMINI_|AUTH_|SHEETS_)/;

/**
 * Local development only: serves api/*.ts at /api/* inside `npm run dev` (no Vercel CLI needed)
 * and maps /signin, /privacy, /terms, /survey to their HTML pages like Vercel does.
 */
function devServer(): Plugin {
  return {
    name: 'efl-dev-server',
    configureServer(server) {
      const env = loadEnv(server.config.mode, process.cwd(), '');
      for (const [k, v] of Object.entries(env)) {
        if (SERVER_ENV.test(k) && process.env[k] === undefined) process.env[k] = v;
      }

      server.middlewares.use((req, _res, next) => {
        const [pathname, query] = (req.url ?? '/').split('?');
        const page = pathname.replace(/^\/|\/$/g, '');
        if (PAGES.includes(page)) req.url = `/${page}.html${query ? `?${query}` : ''}`;
        next();
      });

      server.middlewares.use('/api', async (req, res) => {
        try {
          const name = (req.url ?? '/').split('?')[0].replace(/^\/+|\/+$/g, '');
          const file = path.join(ROOT, 'api', `${name}.ts`);
          if (!/^[a-z-]+$/.test(name) || !fs.existsSync(file)) {
            res.statusCode = 404;
            res.end();
            return;
          }
          const chunks: Buffer[] = [];
          for await (const chunk of req) chunks.push(chunk as Buffer);
          const method = req.method ?? 'GET';
          const headers: Record<string, string> = {};
          for (const h of ['content-type', 'cookie']) if (req.headers[h]) headers[h] = String(req.headers[h]);
          const request = new Request(`http://localhost${req.originalUrl ?? req.url}`, {
            method,
            headers,
            body: method === 'GET' || method === 'HEAD' ? undefined : Buffer.concat(chunks),
          });
          const mod = await server.ssrLoadModule(`/api/${name}.ts`); // reloads on every change
          const handler = mod[method] as ((r: Request) => Promise<Response> | Response) | undefined;
          const response = handler ? await handler(request) : new Response(null, { status: 405 });
          res.statusCode = response.status;
          response.headers.forEach((value, key) => res.setHeader(key, value));
          res.end(Buffer.from(await response.arrayBuffer()));
        } catch (err) {
          server.config.logger.error(`[efl-dev-server] ${(err as Error).stack ?? err}`);
          res.statusCode = 500;
          res.setHeader('content-type', 'application/json');
          res.end(JSON.stringify({ error: 'unavailable' }));
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), devServer()],
  build: {
    // The lazily loaded sensor data chunk (shared/data/test-engines.json) is
    // ~1.3 MB raw / ~0.4 MB gzipped. That is expected; app code stays small.
    chunkSizeWarningLimit: 1500,
    // The app, the 404 page Vercel shows for unknown addresses, and the other pages.
    rolldownOptions: {
      input: {
        main: path.resolve(ROOT, 'index.html'),
        notFound: path.resolve(ROOT, '404.html'),
        ...Object.fromEntries(PAGES.map((p) => [p, path.resolve(ROOT, `${p}.html`)])),
      },
    },
  },
});
