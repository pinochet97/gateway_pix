import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config';
import { requestLogger, errorHandler, globalRateLimiter } from './http/middlewares';
import { apiRoutes } from './http/routes';
import { sendError } from './shared/response';

const app = express();

// ─── Security ────────────────────────────────────────────────────────────────
app.use(helmet());
app.use(cors({
  origin: env.isDevelopment ? '*' : ['http://localhost:5173'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-Id', 'X-Idempotency-Key'],
}));

// ─── Body Parsing ────────────────────────────────────────────────────────────
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ─── Rate Limiting ───────────────────────────────────────────────────────────
app.use(globalRateLimiter);

// ─── Request Logging ─────────────────────────────────────────────────────────
app.use(requestLogger);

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
