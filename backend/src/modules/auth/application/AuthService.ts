import jwt, { SignOptions } from 'jsonwebtoken';
import { IUserRepository } from '../domain/IUserRepository';
import { PasswordHasher } from '../domain/PasswordHasher';
import { PinValidator } from '../domain/PinValidator';
import { AppError } from '../../../shared/errors/AppError';
import { config } from '../../../shared/config';

export interface LoginResponse {
  token: string;
  usuario: {
    id: number;
    nombre: string;
    email: string;
    rol: string;
  };
}

export class AuthService {
  constructor(private readonly userRepository: IUserRepository) {}

  public async loginWithEmail(email: string, passwordHash: string): Promise<LoginResponse> {
    const user = await this.userRepository.findByEmail(email);
    if (!user || !user.activo) {
      throw new AppError('Credenciales inválidas', 401);
    }

    const isValid = await PasswordHasher.compare(passwordHash, user.passwordHash);
    if (!isValid) {
      throw new AppError('Credenciales inválidas', 401);
    }

    const token = this.generateToken(user.id, user.rol);
    return {
      token,
      usuario: { id: user.id, nombre: user.nombre, email: user.email, rol: user.rol }
    };
  }

  public async loginWithPin(pin: string): Promise<LoginResponse> {
    if (!PinValidator.isValid(pin)) {
      throw new AppError('Formato de PIN inválido (debe tener entre 4 y 6 dígitos)', 400);
    }

    const user = await this.userRepository.findByPin(pin);
    if (!user || !user.activo) {
      throw new AppError('PIN no registrado o usuario inactivo', 401);
    }

    const token = this.generateToken(user.id, user.rol);
    return {
      token,
      usuario: { id: user.id, nombre: user.nombre, email: user.email, rol: user.rol }
    };
  }

  private generateToken(userId: number, rol: string): string {
    const options: SignOptions = {
      expiresIn: '12h'
    };
    return jwt.sign({ userId, rol }, config.jwtSecret, options);
  }

  public async getUserById(userId: number): Promise<{ id: number; nombre: string; email: string; rol: string }> {
    const user = await this.userRepository.findById(userId);
    if (!user || !user.activo) {
      throw new AppError('Usuario no encontrado o inactivo', 404);
    }
    return { id: user.id, nombre: user.nombre, email: user.email, rol: user.rol };
  }
}
