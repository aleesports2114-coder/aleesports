import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

const LOCAL_API_ROUTES = {
  '/push-notifications/devices': '/api/push-notifications/devices.js',
  '/push-notifications/send': '/api/push-notifications/send.js',
  '/alert': '/api/alert.js',
  '/api/alert': '/api/alert.js',
  '/debug': '/api/debug.js',
  '/api/debug': '/api/debug.js',
  '/nested-content': '/api/nested/index.js',
  '/nested-content/': '/api/nested/index.js',
  '/api/nested': '/api/nested/index.js',
  '/api/dashboard': '/api/dashboard.js',
  '/api/categories': '/api/categories.js',
  '/api/subcategories': '/api/subcategories.js',
  '/api/videos': '/api/videos.js',
  '/api/alerts': '/api/alerts.js',
  '/api/ad-ids': '/api/ad-ids.js',
  '/api/ad-id': '/api/ad-id.js',
  '/ad-ids': '/api/ad-id.js',
};

function localApiPlugin() {
  return {
    name: 'local-api-handler',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const parsedUrl = new URL(req.url || '/', 'http://localhost');
        const pathname = parsedUrl.pathname.length > 1 ? parsedUrl.pathname.replace(/\/+$/, '') : parsedUrl.pathname;
        const modulePath = LOCAL_API_ROUTES[pathname];

        if (!modulePath) {
          return next();
        }

        try {
          req.query = Object.fromEntries(parsedUrl.searchParams.entries());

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

          res.status = (code) => {
            res.statusCode = code;
            return res;
          };
          res.json = (data) => {
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify(data));
            return res;
          };

          const mod = await server.ssrLoadModule(modulePath);
          return await mod.default(req, res);
        } catch (err) {
          console.error('Local API Error:', err);
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: err.message }));
        }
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
