import { Request, Response, NextFunction } from 'express';
import { logger } from '../../config';
import { AppError, ValidationError } from '../../shared/errors';
import { sendError } from '../../shared/response';

export function errorHandler(
  err: Error,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  // Log the error
  if (err instanceof AppError && err.isOperational) {
    logger.warn(
      {
        err,
        method: req.method,
        url: req.originalUrl,
        statusCode: err.statusCode,
        code: err.code,
      },
      `Operational error: ${err.message}`
    );
  } else {
    logger.error(
      {
        err,
        method: req.method,
        url: req.originalUrl,
        stack: err.stack,
      },
      `Unexpected error: ${err.message}`
    );
  }

  // Handle known application errors
  if (err instanceof ValidationError) {
    sendError(res, err.statusCode, err.code, err.message, err.details);
    return;
  }

  if (err instanceof AppError) {
    sendError(res, err.statusCode, err.code, err.message);
    return;
  }

  // Handle unknown errors
  sendError(
    res,
    500,
    'INTERNAL_ERROR',
    process.env.NODE_ENV === 'production'
      ? 'An unexpected error occurred'
      : err.message
  );
}
