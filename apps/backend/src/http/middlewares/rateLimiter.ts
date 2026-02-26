import rateLimit from 'express-rate-limit';
import { env } from '../../config';

export const globalRateLimiter = rateLimit({
  windowMs: env.rateLimitWindowMs,
  max: env.rateLimitMaxRequests,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => {
    // Isentar health checks do rate limiting (Render faz checks frequentes)
    return req.path === '/health' || req.path === '/health/live' || req.path === '/health/ready';
  },
  message: {
    success: false,
    error: {
      code: 'TOO_MANY_REQUESTS',
      message: 'Muitas requisições. Aguarde alguns minutos e tente novamente.',
    },
  },
});

export const authRateLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 minutos (era 15)
  max: 30, // 30 tentativas por janela (era 10)
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true, // Não conta requisições bem-sucedidas
  message: {
    success: false,
    error: {
      code: 'TOO_MANY_REQUESTS',
      message: 'Muitas tentativas de login. Aguarde 5 minutos e tente novamente.',
    },
  },
});
