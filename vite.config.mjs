import { defineConfig, loadEnv } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import { createComposer } from './server/compose.mjs';

export default defineConfig(({ mode }) => {
  const compose = createComposer({
    apiKey: loadEnv(mode, process.cwd(), 'OPENAI_API_KEY').OPENAI_API_KEY,
    identify(req) {
      const ip = req.socket.remoteAddress;
      const host = req.headers.host ?? '';
      if (['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(ip) &&
          /^(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/.test(host))
        return { ip, origin: `http://${host}` };
    },
  });
  const serve = (server) => { server.middlewares.use('/api/compose', compose); };
  return {
    build: {
      rollupOptions: {
        input: ['index.html', 'prototypes/figma/index.html'],
      },
    },
    plugins: [
      { name: 'local-card-planner', configureServer: serve, configurePreviewServer: serve },
      tailwindcss(),
    ],
  };
});
