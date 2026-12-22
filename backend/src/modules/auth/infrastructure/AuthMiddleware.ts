import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../../../shared/config';
import { AppError } from '../../../shared/errors/AppError';

export interface AuthenticatedRequest extends Request {
  user?: {
    userId: number;
    rol: string;
  };
}

export function authMiddleware(req: AuthenticatedRequest, _res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AppError('No se proporcionó un token de autenticación', 401));
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, config.jwtSecret) as { userId: number; rol: string };
    req.user = decoded;
    next();
  } catch (_error) {
    next(new AppError('Token inválido o expirado', 401));
  }
}

export function requireRole(allowedRoles: string[]) {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction): void => {
    if (!req.user || !allowedRoles.includes(req.user.rol)) {
      return next(new AppError('Acceso no autorizado para este rol', 403));
    }
    next();
  };
}
