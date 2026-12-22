import { Request, Response, NextFunction } from 'express';
import { AuthService } from '../application/AuthService';
import { AuthenticatedRequest } from './AuthMiddleware';

export class AuthController {
  constructor(private readonly authService: AuthService) {}

  public loginWithEmail = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { email, password } = req.body;
      const result = await this.authService.loginWithEmail(email, password);
      res.status(200).json({ status: 'success', data: result });
    } catch (error) {
      next(error);
    }
  };

  public loginWithPin = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { pin } = req.body;
      const result = await this.authService.loginWithPin(pin);
      res.status(200).json({ status: 'success', data: result });
    } catch (error) {
      next(error);
    }
  };

  public getMe = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const user = await this.authService.getUserById(req.user!.userId);
      res.status(200).json({ status: 'success', data: user });
    } catch (error) {
      next(error);
    }
  };
}
