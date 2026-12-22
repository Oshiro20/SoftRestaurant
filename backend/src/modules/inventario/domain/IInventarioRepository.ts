import { Ingrediente, MovimientoInventario, TipoMovimiento } from '@prisma/client';

export interface RegistrarMovimientoDTO {
  ingredienteId: number;
  usuarioId: number;
  tipo: TipoMovimiento;
  cantidad: number;
  motivo: string;
}

export interface IInventarioRepository {
  findAll(): Promise<Ingrediente[]>;
  findById(id: number): Promise<Ingrediente | null>;
  registrarMovimiento(dto: RegistrarMovimientoDTO): Promise<MovimientoInventario>;
  updateStock(id: number, nuevoStock: number): Promise<Ingrediente>;
  findMovimientos(): Promise<any[]>;
}
