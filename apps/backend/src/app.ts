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
  contentSecurityPolicy: false, // Allow Swagger UI to load
  crossOriginEmbedderPolicy: false,
}));
app.use(cors({
  origin: env.isDevelopment ? '*' : ['http://localhost:5173'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-Id', 'X-Idempotency-Key'],
}));

// ─── OWASP Security Headers ────────────────────────────────────────────────
app.use(securityHeaders);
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
