import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

function localApiPlugin() {
  return {
    name: 'local-api-handler',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = req.url?.split('?')[0];
        if (
          url === '/push-notifications/devices' ||
          url === '/push-notifications/send' ||
          url === '/alert' ||
          url === '/nested-content' ||
          url === '/nested-content/'
        ) {
          try {
            // Read JSON body for POST/PUT/PATCH
            let body = {};
            if (req.method === 'POST' || req.method === 'PUT' || req.method === 'PATCH') {
              const chunks = [];
              for await (const chunk of req) chunks.push(chunk);
              const raw = Buffer.concat(chunks).toString('utf8');
              if (raw && raw.trim()) {
                try {
                  body = JSON.parse(raw);
                } catch {
                  body = {};
                }
              }
            }
            req.body = body;

            // Add standard res helper methods expected by Vercel handlers
            res.status = (code) => {
              res.statusCode = code;
              return res;
            };
            res.json = (data) => {
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify(data));
              return res;
            };

            if (url === '/push-notifications/devices') {
              const mod = await server.ssrLoadModule('/api/push-notifications/devices.js');
              return await mod.default(req, res);
            } else if (url === '/push-notifications/send') {
              const mod = await server.ssrLoadModule('/api/push-notifications/send.js');
              return await mod.default(req, res);
            } else if (url === '/alert') {
              const mod = await server.ssrLoadModule('/api/alert.js');
              return await mod.default(req, res);
            } else if (url === '/nested-content' || url === '/nested-content/') {
              const mod = await server.ssrLoadModule('/api/nested/index.js');
              return await mod.default(req, res);
            }
          } catch (err) {
            console.error('Local API Error:', err);
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: err.message }));
            return;
          }
        }
        next();
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), localApiPlugin()],
  server: {
    headers: {
      'Content-Security-Policy': [
        "default-src 'self'",
        "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.gstatic.com https://*.googleapis.com",
        "connect-src 'self' https://*.googleapis.com https://*.google.com https://fcmregistrations.googleapis.com wss:",
        "worker-src 'self' blob:",
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
        "font-src 'self' https://fonts.gstatic.com",
        "img-src 'self' data: https:",
      ].join('; '),
    },
  },
})
