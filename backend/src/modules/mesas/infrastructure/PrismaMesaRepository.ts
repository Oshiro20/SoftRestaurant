import { PrismaClient, Mesa, EstadoMesa } from '@prisma/client';
import { IMesaRepository } from '../domain/IMesaRepository';

export class PrismaMesaRepository implements IMesaRepository {
  constructor(private readonly prisma: PrismaClient) {}

  public async findAll(): Promise<Mesa[]> {
    return this.prisma.mesa.findMany({
      orderBy: { numero: 'asc' }
    });
  }

  public async findById(id: number): Promise<Mesa | null> {
    return this.prisma.mesa.findUnique({
      where: { id }
    });
  }

  public async findByNumero(numero: number): Promise<Mesa | null> {
    return this.prisma.mesa.findUnique({
      where: { numero }
    });
  }

  public async updateEstado(id: number, estado: EstadoMesa): Promise<Mesa> {
    return this.prisma.mesa.update({
      where: { id },
      data: { estado }
    });
  }

  public async create(data: { numero: number; capacidad: number }): Promise<Mesa> {
    return this.prisma.mesa.create({
      data: {
        numero: data.numero,
        capacidad: data.capacidad,
        estado: EstadoMesa.LIBRE
      }
    });
  }
}
