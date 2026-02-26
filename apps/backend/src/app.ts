import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import { env } from './config';
import { swaggerSpec } from './config/swagger';
import { requestLogger, errorHandler, globalRateLimiter } from './http/middlewares';
import { securityHeaders, requestId, sanitizeInput } from './http/middlewares/security';
import { apiRoutes } from './http/routes';
import { sendError } from './shared/response';

const app = express();

// ─── Security ────────────────────────────────────────────────────────────────
app.use(helmet({
  contentSecurityPolicy: false, // Desabilitado - o frontend gerencia o CSP
  crossOriginEmbedderPolicy: false,
  crossOriginOpenerPolicy: false,
  crossOriginResourcePolicy: false,
}));
// CORS: em produção, use CORS_ORIGIN para restringir origens
// Formato: "https://admin.vortexpay.com,https://portal.vortexpay.com" ou "*"
const corsOrigin = process.env.CORS_ORIGIN || '*';
const allowedOrigins = corsOrigin === '*' ? '*' : corsOrigin.split(',').map(o => o.trim());

app.use(cors({
  origin: allowedOrigins === '*' ? true : allowedOrigins,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-Id', 'X-Idempotency-Key'],
}));

// ─── OWASP Security Headers ────────────────────────────────────────────────
// CSP desabilitado em dev para não bloquear o frontend em domínios dinâmicos
app.use((req, res, next) => {
  // Manter headers de segurança mas sem CSP restritivo
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.removeHeader('X-Powered-By');
  next();
});
app.use(requestId);

// ─── Body Parsing ────────────────────────────────────────────────────────────
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ─── Input Sanitization ─────────────────────────────────────────────────────
app.use(sanitizeInput);

// ─── Rate Limiting ───────────────────────────────────────────────────────────
app.use(globalRateLimiter);

// ─── Request Logging ─────────────────────────────────────────────────────────
app.use(requestLogger);

// ─── Swagger / OpenAPI Documentation ────────────────────────────────────────
app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  customCss: `
    .swagger-ui .topbar { display: none }
    .swagger-ui .info .title { font-size: 2em; }
  `,
  customSiteTitle: 'Plataforma Pix — API Docs',
  swaggerOptions: {
    persistAuthorization: true,
    docExpansion: 'list',
    filter: true,
    tryItOutEnabled: true,
  },
}));

// Serve raw OpenAPI JSON spec
app.get('/docs.json', (_req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.send(swaggerSpec);
});

// ─── Health Routes (no prefix) ───────────────────────────────────────────────
app.use('/', apiRoutes);

// ─── API Routes ──────────────────────────────────────────────────────────────
app.use(env.apiPrefix, apiRoutes);

// ─── 404 Handler ─────────────────────────────────────────────────────────────
app.use((_req, res) => {
  sendError(res, 404, 'NOT_FOUND', 'Route not found');
});

// ─── Error Handler ───────────────────────────────────────────────────────────
app.use(errorHandler);

export { app };
