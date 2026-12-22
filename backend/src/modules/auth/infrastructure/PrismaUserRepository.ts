import { PrismaClient, Usuario } from '@prisma/client';
import { IUserRepository } from '../domain/IUserRepository';

export class PrismaUserRepository implements IUserRepository {
  constructor(private readonly prisma: PrismaClient) {}

  public async findByEmail(email: string): Promise<Usuario | null> {
    return this.prisma.usuario.findUnique({
      where: { email }
    });
  }

  public async findByPin(pin: string): Promise<Usuario | null> {
    return this.prisma.usuario.findFirst({
      where: { pinCode: pin, activo: true }
    });
  }

  public async findById(id: number): Promise<Usuario | null> {
    return this.prisma.usuario.findUnique({
      where: { id }
    });
  }
}
