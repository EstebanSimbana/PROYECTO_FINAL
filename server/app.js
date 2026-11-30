import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { fileURLToPath } from 'node:url';
import { env } from './config/env.js';
import { errors, limiter, requestId, restrictOrigin, sanitize } from './middleware/security.js';
import { apiRoutes } from './routes/index.js';
import { fail } from './utils/http.js';

export const app = express();
app.disable('x-powered-by');
if (process.env.RENDER === 'true') app.set('trust proxy', 1);
app.use(helmet({
  strictTransportSecurity: env.production ? undefined : false,
  contentSecurityPolicy: {
    directives: {
      imgSrc: ["'self'", 'https:'],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'"],
      connectSrc: ["'self'"],
      upgradeInsecureRequests: env.production ? [] : null
    }
  }
}));

const root = fileURLToPath(new URL('../', import.meta.url));
app.get('/', (_req, res) => res.sendFile('index.html', { root }));
for (const dir of ['assets', 'js']) app.use('/' + dir, express.static(root + dir));
app.use(['/api/v1', '/api'], requestId, (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
}, restrictOrigin, cors({
  origin: env.externalOrigins, methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Violetta-Request', 'Idempotency-Key'],
  exposedHeaders: ['X-Correlation-Id', 'Location']
}), limiter(500), express.json({ limit: '100kb' }), sanitize, apiRoutes);
app.use((_req, _res) => fail(404, 'Recurso no encontrado.'));
app.use(errors);
