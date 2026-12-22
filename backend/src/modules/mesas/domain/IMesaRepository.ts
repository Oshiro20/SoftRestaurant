import { Mesa, EstadoMesa } from '@prisma/client';

export interface IMesaRepository {
  findAll(): Promise<Mesa[]>;
  findById(id: number): Promise<Mesa | null>;
  findByNumero(numero: number): Promise<Mesa | null>;
  updateEstado(id: number, estado: EstadoMesa): Promise<Mesa>;
  create(data: { numero: number; capacidad: number }): Promise<Mesa>;
}
