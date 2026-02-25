import { Request, Response, NextFunction } from 'express';
import { logger } from '../../config';
import { v4 as uuidv4 } from 'uuid';

declare global {
  namespace Express {
    interface Request {
      requestId?: string;
    }
  }
}

export function requestLogger(req: Request, res: Response, next: NextFunction): void {
  const requestId = (req.headers['x-request-id'] as string) || uuidv4();
  req.requestId = requestId;
  res.setHeader('X-Request-Id', requestId);

  const startTime = Date.now();

  // Log incoming request
  logger.info(
    {
      requestId,
      method: req.method,
      url: req.originalUrl,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    },
    `→ ${req.method} ${req.originalUrl}`
  );

  // Log response on finish
  res.on('finish', () => {
    const duration = Date.now() - startTime;
    const logData = {
      requestId,
      method: req.method,
      url: req.originalUrl,
      statusCode: res.statusCode,
      duration: `${duration}ms`,
    };

    if (res.statusCode >= 400) {
      logger.warn(logData, `← ${req.method} ${req.originalUrl} ${res.statusCode} (${duration}ms)`);
    } else {
      logger.info(logData, `← ${req.method} ${req.originalUrl} ${res.statusCode} (${duration}ms)`);
    }
  });

  next();
}
