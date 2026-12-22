import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { PrismaUserRepository } from './PrismaUserRepository';
import { AuthService } from '../application/AuthService';
import { AuthController } from './AuthController';
import { authMiddleware } from './AuthMiddleware';

export function createAuthRouter(prisma: PrismaClient): Router {
  const router = Router();
  const repository = new PrismaUserRepository(prisma);
  const authService = new AuthService(repository);
  const controller = new AuthController(authService);

  router.post('/login', controller.loginWithEmail);
  router.post('/login-pin', controller.loginWithPin);
  router.get('/me', authMiddleware, controller.getMe);

  return router;
}
