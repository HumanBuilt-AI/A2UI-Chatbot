import { isIP } from 'node:net';
import { createComposer } from '../server/compose.mjs';

export default createComposer({
  apiKey: process.env.OPENAI_API_KEY,
  identify(req) {
    const host = req.headers.host;
    // On Vercel this header preserves the client address supplied by their edge.
    const ip = req.headers['x-vercel-forwarded-for'];
    if (typeof host === 'string' && /^[a-z0-9.-]+$/i.test(host) &&
        typeof ip === 'string' && isIP(ip))
      return { origin: `https://${host.toLowerCase()}`, ip };
  },
});
