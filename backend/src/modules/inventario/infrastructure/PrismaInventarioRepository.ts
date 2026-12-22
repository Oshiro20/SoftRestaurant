import { PrismaClient, Ingrediente, MovimientoInventario } from '@prisma/client';
import { IInventarioRepository, RegistrarMovimientoDTO } from '../domain/IInventarioRepository';

export class PrismaInventarioRepository implements IInventarioRepository {
  constructor(private readonly prisma: PrismaClient) {}

  public async findAll(): Promise<Ingrediente[]> {
    return this.prisma.ingrediente.findMany({
      orderBy: { nombre: 'asc' }
    });
  }

  public async findById(id: number): Promise<Ingrediente | null> {
    return this.prisma.ingrediente.findUnique({
      where: { id }
    });
  }

  public async registrarMovimiento(dto: RegistrarMovimientoDTO): Promise<MovimientoInventario> {
    return this.prisma.movimientoInventario.create({
      data: {
        ingredienteId: dto.ingredienteId,
        usuarioId: dto.usuarioId,
        tipo: dto.tipo,
        cantidad: dto.cantidad,
        motivo: dto.motivo
      }
    });
  }

  public async updateStock(id: number, nuevoStock: number): Promise<Ingrediente> {
    return this.prisma.ingrediente.update({
      where: { id },
      data: { stockActual: nuevoStock }
    });
  }

  public async findMovimientos(): Promise<any[]> {
    return this.prisma.movimientoInventario.findMany({
      orderBy: { fecha: 'desc' },
      take: 50,
      include: {
        ingrediente: { select: { nombre: true, unidadMedida: true } },
        usuario: { select: { nombre: true } }
      }
    });
  }
}
