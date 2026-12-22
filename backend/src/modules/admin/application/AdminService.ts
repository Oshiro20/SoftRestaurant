import { PrismaClient, Rol, CategoriaPlato } from '@prisma/client';
import { AppError } from '../../../shared/errors/AppError';
import { PasswordHasher } from '../../auth/domain/PasswordHasher';
import { PinValidator } from '../../auth/domain/PinValidator';

export interface CreatePlatoDTO {
  nombre: string;
  precio: number;
  categoria: CategoriaPlato;
  estacion?: string;
  disponible?: boolean;
}

export interface UpdatePlatoDTO {
  nombre?: string;
  precio?: number;
  categoria?: CategoriaPlato;
  estacion?: string;
  disponible?: boolean;
}

export interface RecetaItemDTO {
  ingredienteId: number;
  cantidad: number;
  unidadMedida: string;
  factorConversion?: number;
}

export interface CreateUsuarioDTO {
  nombre: string;
  email: string;
  password?: string;
  pinCode?: string;
  rol: Rol;
}

export interface UpdateUsuarioDTO {
  nombre?: string;
  email?: string;
  password?: string;
  pinCode?: string;
  rol?: Rol;
  activo?: boolean;
}

export class AdminService {
  constructor(private readonly prisma: PrismaClient) {}

  // --- KPIS Y RESUMEN DEL DÍA ---
  public async getKpis() {
    const inicioHoy = new Date();
    inicioHoy.setHours(0, 0, 0, 0);

    const finHoy = new Date();
    finHoy.setHours(23, 59, 59, 999);

    // 1. Ventas del día (Sumatoria de pagos recibidos hoy)
    const pagosHoy = await this.prisma.pago.aggregate({
      _sum: { monto: true },
      where: {
        fecha: { gte: inicioHoy, lte: finHoy }
      }
    });
    const ventasHoy = Number(pagosHoy._sum.monto || 0);

    // 2. Cantidad de comandas atendidas hoy
    const comandasHoyCount = await this.prisma.pedido.count({
      where: {
        fechaApertura: { gte: inicioHoy, lte: finHoy },
        estado: { in: ['CONFIRMADO', 'EN_PREPARACION', 'LISTO', 'ENTREGADO', 'CERRADO'] }
      }
    });

    // 3. Ocupación de mesas en tiempo real
    const totalMesas = await this.prisma.mesa.count();
    const mesasOcupadas = await this.prisma.mesa.count({
      where: { estado: { in: ['OCUPADA', 'PENDIENTE_PAGO'] } }
    });
    const tasaOcupacion = totalMesas > 0 ? Math.round((mesasOcupadas / totalMesas) * 100) : 0;

    // 4. Insumos en alerta crítica de stock
    const ingredientesCriticos = await this.prisma.ingrediente.findMany({
      where: {
        stockActual: { lte: this.prisma.ingrediente.fields.stockMinimo }
      },
      select: { id: true, nombre: true, stockActual: true, stockMinimo: true, unidadMedida: true }
    });

    return {
      ventasHoy,
      comandasHoyCount,
      totalMesas,
      mesasOcupadas,
      tasaOcupacion,
      ingredientesCriticosCount: ingredientesCriticos.length,
      ingredientesCriticos
    };
  }

  // --- GESTIÓN DE PLATOS Y MENÚ ---
  public async getPlatos() {
    return this.prisma.plato.findMany({
      include: {
        recetas: {
          include: { ingrediente: true }
        }
      },
      orderBy: { nombre: 'asc' }
    });
  }

  public async createPlato(data: CreatePlatoDTO) {
    if (!data.nombre || data.precio <= 0) {
      throw new AppError('El nombre es obligatorio y el precio debe ser mayor a 0', 400);
    }
    return this.prisma.plato.create({
      data: {
        nombre: data.nombre.trim(),
        precio: data.precio,
        categoria: data.categoria,
        estacion: data.estacion || 'cocina_caliente',
        disponible: data.disponible ?? true
      }
    });
  }

  public async updatePlato(id: number, data: UpdatePlatoDTO) {
    const existe = await this.prisma.plato.findUnique({ where: { id } });
    if (!existe) throw new AppError('Plato no encontrado', 404);

    return this.prisma.plato.update({
      where: { id },
      data: {
        ...(data.nombre && { nombre: data.nombre.trim() }),
        ...(data.precio !== undefined && { precio: data.precio }),
        ...(data.categoria && { categoria: data.categoria }),
        ...(data.estacion && { estacion: data.estacion }),
        ...(data.disponible !== undefined && { disponible: data.disponible })
      }
    });
  }

  public async deletePlato(id: number) {
    const existe = await this.prisma.plato.findUnique({ where: { id } });
    if (!existe) throw new AppError('Plato no encontrado', 404);

    return this.prisma.plato.delete({ where: { id } });
  }

  // --- GESTIÓN DE RECETAS ---
  public async guardarReceta(platoId: number, items: RecetaItemDTO[]) {
    const plato = await this.prisma.plato.findUnique({ where: { id: platoId } });
    if (!plato) throw new AppError('Plato no encontrado', 404);

    // Reemplazar receta existente por la nueva definición
    return this.prisma.$transaction(async (tx) => {
      await tx.receta.deleteMany({ where: { platoId } });

      if (items.length > 0) {
        await tx.receta.createMany({
          data: items.map((item) => ({
            platoId,
            ingredienteId: item.ingredienteId,
            cantidad: item.cantidad,
            unidadMedida: item.unidadMedida,
            factorConversion: item.factorConversion ?? 1.0
          }))
        });
      }

      return tx.receta.findMany({
        where: { platoId },
        include: { ingrediente: true }
      });
    });
  }

  // --- GESTIÓN DE USUARIOS Y PINES ---
  public async getUsuarios() {
    return this.prisma.usuario.findMany({
      select: {
        id: true,
        nombre: true,
        email: true,
        pinCode: true,
        rol: true,
        activo: true,
        createdAt: true
      },
      orderBy: { nombre: 'asc' }
    });
  }

  public async createUsuario(data: CreateUsuarioDTO) {
    if (!data.nombre || !data.email) {
      throw new AppError('Nombre y email son obligatorios', 400);
    }

    const emailExiste = await this.prisma.usuario.findUnique({ where: { email: data.email } });
    if (emailExiste) throw new AppError('El email ya se encuentra registrado', 400);

    if (data.pinCode) {
      if (!PinValidator.isValid(data.pinCode)) {
        throw new AppError('Formato de PIN inválido (debe ser numérico de 4 a 6 dígitos)', 400);
      }
      const pinExiste = await this.prisma.usuario.findFirst({ where: { pinCode: data.pinCode } });
      if (pinExiste) throw new AppError('El PIN asignado ya está en uso por otro empleado', 400);
    }

    const defaultPass = data.password || '123456';
    const passwordHash = await PasswordHasher.hash(defaultPass);

    return this.prisma.usuario.create({
      data: {
        nombre: data.nombre.trim(),
        email: data.email.trim().toLowerCase(),
        passwordHash,
        pinCode: data.pinCode || null,
        rol: data.rol,
        activo: true
      },
      select: {
        id: true,
        nombre: true,
        email: true,
        pinCode: true,
        rol: true,
        activo: true
      }
    });
  }

  public async updateUsuario(id: number, data: UpdateUsuarioDTO) {
    const usuario = await this.prisma.usuario.findUnique({ where: { id } });
    if (!usuario) throw new AppError('Usuario no encontrado', 404);

    if (data.pinCode && data.pinCode !== usuario.pinCode) {
      if (!PinValidator.isValid(data.pinCode)) {
        throw new AppError('Formato de PIN inválido (debe ser numérico de 4 a 6 dígitos)', 400);
      }
      const pinExiste = await this.prisma.usuario.findFirst({
        where: { pinCode: data.pinCode, id: { not: id } }
      });
      if (pinExiste) throw new AppError('El PIN asignado ya está en uso por otro empleado', 400);
    }

    let passwordHash = undefined;
    if (data.password) {
      passwordHash = await PasswordHasher.hash(data.password);
    }

    return this.prisma.usuario.update({
      where: { id },
      data: {
        ...(data.nombre && { nombre: data.nombre.trim() }),
        ...(data.email && { email: data.email.trim().toLowerCase() }),
        ...(data.pinCode !== undefined && { pinCode: data.pinCode || null }),
        ...(data.rol && { rol: data.rol }),
        ...(data.activo !== undefined && { activo: data.activo }),
        ...(passwordHash && { passwordHash })
      },
      select: {
        id: true,
        nombre: true,
        email: true,
        pinCode: true,
        rol: true,
        activo: true
      }
    });
  }

  // --- REPORTES HISTÓRICOS Y BI ---
  public async getReportes(fechaInicioStr?: string, fechaFinStr?: string) {
    const inicio = fechaInicioStr ? new Date(fechaInicioStr) : new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const fin = fechaFinStr ? new Date(fechaFinStr) : new Date();

    inicio.setHours(0, 0, 0, 0);
    fin.setHours(23, 59, 59, 999);

    // 1. Total Ventas y Pagos en el Rango
    const pagos = await this.prisma.pago.findMany({
      where: { fecha: { gte: inicio, lte: fin } },
      include: { usuario: true }
    });

    const totalVentas = pagos.reduce((sum, p) => sum + Number(p.monto), 0);
    const totalPagosCount = pagos.length;
    const ticketPromedio = totalPagosCount > 0 ? totalVentas / totalPagosCount : 0;

    // 2. Ranking de Platos Más Vendidos
    const detalles = await this.prisma.detallePedido.findMany({
      where: {
        horaPedido: { gte: inicio, lte: fin },
        estado: { not: 'CANCELADO' }
      },
      include: { plato: true }
    });

    const mapPlatos = new Map<number, { id: number; nombre: string; cantidad: number; totalRecaudado: number }>();
    for (const d of detalles) {
      const actual = mapPlatos.get(d.platoId) || {
        id: d.platoId,
        nombre: d.plato.nombre,
        cantidad: 0,
        totalRecaudado: 0
      };
      actual.cantidad += d.cantidad;
      actual.totalRecaudado += d.cantidad * Number(d.plato.precio);
      mapPlatos.set(d.platoId, actual);
    }

    const rankingPlatos = Array.from(mapPlatos.values())
      .sort((a, b) => b.cantidad - a.cantidad)
      .slice(0, 10);

    // 3. Ventas por Mozo
    const mapMozos = new Map<number, { mozoId: number; nombre: string; totalVendido: number; comandasCount: number }>();
    const pedidosAtendidos = await this.prisma.pedido.findMany({
      where: {
        fechaApertura: { gte: inicio, lte: fin },
        mozoId: { not: null }
      },
      include: { mozo: true, pagos: true }
    });

    for (const p of pedidosAtendidos) {
      if (!p.mozoId || !p.mozo) continue;
      const actual = mapMozos.get(p.mozoId) || {
        mozoId: p.mozoId,
        nombre: p.mozo.nombre,
        totalVendido: 0,
        comandasCount: 0
      };
      actual.comandasCount += 1;
      actual.totalVendido += p.pagos.reduce((s, pg) => s + Number(pg.monto), 0);
      mapMozos.set(p.mozoId, actual);
    }

    const ventasPorMozo = Array.from(mapMozos.values()).sort((a, b) => b.totalVendido - a.totalVendido);

    return {
      rango: { inicio, fin },
      totalVentas,
      totalPagosCount,
      ticketPromedio,
      rankingPlatos,
      ventasPorMozo
    };
  }

  // --- TRAZABILIDAD Y REPORTES DETALLADOS POR MOZO ---
  public async getReporteDetalladoMozos(fechaInicioStr?: string, fechaFinStr?: string) {
    const inicio = fechaInicioStr ? new Date(fechaInicioStr) : new Date();
    inicio.setHours(0, 0, 0, 0);

    const fin = fechaFinStr ? new Date(fechaFinStr) : new Date();
    fin.setHours(23, 59, 59, 999);

    const mozos = await this.prisma.usuario.findMany({
      select: { id: true, nombre: true, email: true, pinCode: true, activo: true }
    });

    const reportesMozos = [];

    for (const mozo of mozos) {
      const pedidos = await this.prisma.pedido.findMany({
        where: {
          mozoId: mozo.id,
          fechaApertura: { gte: inicio, lte: fin }
        },
        include: {
          mesa: { select: { numero: true } },
          detalles: {
            include: { plato: { select: { nombre: true, precio: true } } }
          },
          pagos: true
        },
        orderBy: { fechaApertura: 'desc' }
      });

      const totalVendido = pedidos.reduce((acc, p) => {
        const montoPedido = p.pagos.reduce((sum, pg) => sum + Number(pg.monto), 0);
        return acc + montoPedido;
      }, 0);

      const mesasSet = new Set<number>();
      pedidos.forEach((p) => mesasSet.add(p.mesa.numero));

      reportesMozos.push({
        mozoId: mozo.id,
        nombre: mozo.nombre,
        email: mozo.email,
        pinCode: mozo.pinCode,
        totalVendido,
        totalComandas: pedidos.length,
        mesasAtendidas: Array.from(mesasSet).sort((a, b) => a - b),
        ticketPromedio: pedidos.length > 0 ? totalVendido / pedidos.length : 0,
        pedidos: pedidos.map((p) => {
          const montoTotalPedido = p.detalles.reduce((sum, d) => sum + Number(d.plato.precio) * d.cantidad, 0);
          return {
            id: p.id,
            mesaNumero: p.mesa.numero,
            estado: p.estado,
            fechaApertura: p.fechaApertura,
            montoTotal: montoTotalPedido,
            platosCount: p.detalles.reduce((sum, d) => sum + d.cantidad, 0),
            platos: p.detalles.map((d) => ({
              nombre: d.plato.nombre,
              cantidad: d.cantidad,
              precioUnitario: Number(d.plato.precio)
            }))
          };
        })
      });
    }

    return reportesMozos.sort((a, b) => b.totalVendido - a.totalVendido);
  }

  // --- GESTIÓN DE MESAS DE SALÓN ---
  public async crearMesa(numero: number, capacidad: number) {
    if (numero <= 0 || capacidad <= 0) {
      throw new AppError('Número de mesa y capacidad deben ser mayores a 0', 400);
    }

    const existe = await this.prisma.mesa.findUnique({ where: { numero } });
    if (existe) throw new AppError(`La Mesa N° ${numero} ya se encuentra registrada`, 400);

    return this.prisma.mesa.create({
      data: {
        numero,
        capacidad,
        estado: 'LIBRE'
      }
    });
  }

  public async actualizarMesa(id: number, data: { capacidad?: number; estado?: any }) {
    const mesa = await this.prisma.mesa.findUnique({ where: { id } });
    if (!mesa) throw new AppError('Mesa no encontrada', 404);

    return this.prisma.mesa.update({
      where: { id },
      data: {
        ...(data.capacidad && { capacidad: data.capacidad }),
        ...(data.estado && { estado: data.estado })
      }
    });
  }

  public async eliminarMesa(id: number) {
    const mesa = await this.prisma.mesa.findUnique({ where: { id }, include: { pedidos: true } });
    if (!mesa) throw new AppError('Mesa no encontrada', 404);

    const tienePedidosActivos = mesa.pedidos.some(
      (p) => p.estado !== 'CERRADO' && p.estado !== 'CANCELADO'
    );
    if (tienePedidosActivos) {
      throw new AppError('No se puede eliminar una mesa que tiene comandas activas o pendientes', 400);
    }

    return this.prisma.mesa.delete({ where: { id } });
  }

  public async liberarTodasLasMesas() {
    await this.prisma.$transaction([
      this.prisma.pedido.updateMany({
        where: { estado: { notIn: ['CERRADO', 'CANCELADO'] } },
        data: { estado: 'CANCELADO' }
      }),
      this.prisma.mesa.updateMany({
        data: { estado: 'LIBRE' }
      })
    ]);
    return { message: 'Todas las mesas han sido liberadas exitosamente' };
  }

  public async resetDemoData() {
    await this.prisma.$transaction([
      this.prisma.pago.deleteMany({}),
      this.prisma.boleta.deleteMany({}),
      this.prisma.detallePedido.deleteMany({}),
      this.prisma.pedido.deleteMany({}),
      this.prisma.movimientoInventario.deleteMany({}),
      this.prisma.cierreCaja.deleteMany({}),
      this.prisma.mesa.updateMany({ data: { estado: 'LIBRE' } })
    ]);
    return { message: 'Sistema reiniciado desde cero. Todas las pruebas anteriores han sido limpiadas.' };
  }
}

