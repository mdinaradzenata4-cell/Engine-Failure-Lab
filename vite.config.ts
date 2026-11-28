import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Local development only: serves api/chat.ts at /api/chat inside `npm run dev`,
 * so no Vercel CLI is needed locally. On Vercel the same file runs as a
 * serverless function. Reads GEMINI_* variables from .env.local (server side only;
 * they are never exposed to the browser because they lack the VITE_ prefix).
 */
function apiDevServer(): Plugin {
  return {
    name: 'api-dev-server',
    configureServer(server) {
      const env = loadEnv(server.config.mode, process.cwd(), '');
      for (const [k, v] of Object.entries(env)) {
        if (k.startsWith('GEMINI_') && process.env[k] === undefined) process.env[k] = v;
      }
      server.middlewares.use('/api/chat', async (req, res) => {
        try {
          const chunks: Buffer[] = [];
          for await (const chunk of req) chunks.push(chunk as Buffer);
          const method = req.method ?? 'GET';
          const request = new Request('http://localhost/api/chat', {
            method,
            headers: { 'content-type': String(req.headers['content-type'] ?? 'application/json') },
            body: method === 'POST' ? Buffer.concat(chunks) : undefined,
          });
          const mod = await server.ssrLoadModule('/api/chat.ts'); // reloads on every change
          const handler = mod[method] as ((r: Request) => Promise<Response> | Response) | undefined;
          const response = handler ? await handler(request) : new Response(null, { status: 405 });
          res.statusCode = response.status;
          response.headers.forEach((value, key) => res.setHeader(key, value));
          res.end(Buffer.from(await response.arrayBuffer()));
        } catch (err) {
          server.config.logger.error(`[api-dev-server] ${(err as Error).stack ?? err}`);
          res.statusCode = 500;
          res.setHeader('content-type', 'application/json');
          res.end(JSON.stringify({ error: 'unavailable' }));
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), apiDevServer()],
  build: {
    // The lazily loaded sensor data chunk (shared/data/test-engines.json) is
    // ~1.3 MB raw / ~0.4 MB gzipped. That is expected; app code stays small.
    chunkSizeWarningLimit: 1500,
  },
});
