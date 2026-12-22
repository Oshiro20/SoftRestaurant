import { Usuario } from '@prisma/client';

export interface IUserRepository {
  findByEmail(email: string): Promise<Usuario | null>;
  findByPin(pin: string): Promise<Usuario | null>;
  findById(id: number): Promise<Usuario | null>;
}
