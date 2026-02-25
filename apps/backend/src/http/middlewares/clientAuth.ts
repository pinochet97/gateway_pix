import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env';
import { sendError } from '../../shared/response';

export function authenticateClient(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return sendError(res, 401, 'UNAUTHORIZED', 'Token não fornecido');
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, env.jwtSecret) as any;
    if (decoded.type !== 'client') {
      return sendError(res, 401, 'UNAUTHORIZED', 'Token inválido para este portal');
    }
    (req as any).clientId = decoded.id;
    next();
  } catch {
    return sendError(res, 401, 'UNAUTHORIZED', 'Token inválido ou expirado');
  }
}
