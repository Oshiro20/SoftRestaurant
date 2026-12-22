import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const Rol = {
  ADMIN: 'ADMIN',
  MOZO: 'MOZO',
  COCINERO: 'COCINERO',
  CAJERO: 'CAJERO'
};

const EstadoMesa = {
  LIBRE: 'LIBRE',
  PRE_OCUPADA: 'PRE_OCUPADA',
  OCUPADA: 'OCUPADA',
  PENDIENTE_PAGO: 'PENDIENTE_PAGO'
};

const CategoriaPlato = {
  ENTRADAS: 'ENTRADAS',
  FONDOS: 'FONDOS',
  BEBIDAS: 'BEBIDAS',
  POSTRES: 'POSTRES'
};

async function main() {
  console.log('🌱 Iniciando sembrado de datos de prueba para SoftRestaurant...');

  // 1. Limpiar tablas en orden de dependencia
  await prisma.pago.deleteMany();
  await prisma.boleta.deleteMany();
  await prisma.detallePedido.deleteMany();
  await prisma.pedido.deleteMany();
  await prisma.receta.deleteMany();
  await prisma.plato.deleteMany();
  await prisma.movimientoInventario.deleteMany();
  await prisma.ingrediente.deleteMany();
  await prisma.cierreCaja.deleteMany();
  await prisma.mesa.deleteMany();
  await prisma.usuario.deleteMany();

  // 2. Usuarios por defecto (Clave: Admin2026! | PINs: 1111, 2222, 3333, 4444)
  const passwordHash = await bcrypt.hash('Admin2026!', 10);

  await prisma.usuario.create({
    data: {
      nombre: 'Administrador General',
      email: 'admin@softrestaurant.com',
      pinCode: '1111',
      passwordHash,
      rol: Rol.ADMIN as any
    }
  });

  await prisma.usuario.create({
    data: {
      nombre: 'Carlos (Mozo)',
      email: 'mozo@softrestaurant.com',
      pinCode: '2222',
      passwordHash,
      rol: Rol.MOZO as any
    }
  });

  await prisma.usuario.create({
    data: {
      nombre: 'Chef Roberto (Cocina)',
      email: 'cocina@softrestaurant.com',
      pinCode: '3333',
      passwordHash,
      rol: Rol.COCINERO as any
    }
  });

  await prisma.usuario.create({
    data: {
      nombre: 'Elena (Cajero)',
      email: 'caja@softrestaurant.com',
      pinCode: '4444',
      passwordHash,
      rol: Rol.CAJERO as any
    }
  });

  console.log('✅ Usuarios creados: Admin (PIN 1111), Mozo (PIN 2222), Cocinero (PIN 3333), Cajero (PIN 4444)');

  // 3. Mesas del Salón (1 a 8)
  for (let i = 1; i <= 8; i++) {
    await prisma.mesa.create({
      data: {
        numero: i,
        capacidad: i % 2 === 0 ? 4 : 2,
        estado: EstadoMesa.LIBRE as any
      }
    });
  }
  console.log('✅ 8 Mesas de salón creadas en estado LIBRE');

  // 4. Ingredientes de Inventario
  const lomo = await prisma.ingrediente.create({
    data: { nombre: 'Carne de Lomo Fino', unidadMedida: 'kg', stockActual: 10.0, stockMinimo: 3.0 }
  });
  const papa = await prisma.ingrediente.create({
    data: { nombre: 'Papa Amarilla', unidadMedida: 'kg', stockActual: 20.0, stockMinimo: 5.0 }
  });
  const cebolla = await prisma.ingrediente.create({
    data: { nombre: 'Cebolla Roja', unidadMedida: 'kg', stockActual: 15.0, stockMinimo: 3.0 }
  });
  const pescado = await prisma.ingrediente.create({
    data: { nombre: 'Filete de Corvina', unidadMedida: 'kg', stockActual: 8.0, stockMinimo: 2.0 }
  });

  console.log('✅ Ingredientes de inventario creados');

  // 5. Platos del Menú
  const lomoSaltado = await prisma.plato.create({
    data: {
      nombre: 'Lomo Saltado Criollo',
      precio: 38.0,
      categoria: CategoriaPlato.FONDOS as any,
      disponible: true,
      estacion: 'cocina_caliente'
    }
  });

  const ceviche = await prisma.plato.create({
    data: {
      nombre: 'Ceviche Mixto Tradicional',
      precio: 42.0,
      categoria: CategoriaPlato.ENTRADAS as any,
      disponible: true,
      estacion: 'cocina_fria'
    }
  });

  await prisma.plato.create({
    data: {
      nombre: 'Jarra Chicha Morada (1L)',
      precio: 15.0,
      categoria: CategoriaPlato.BEBIDAS as any,
      disponible: true,
      estacion: 'bar'
    }
  });

  // 6. Recetas
  await prisma.receta.createMany({
    data: [
      { platoId: lomoSaltado.id, ingredienteId: lomo.id, cantidad: 0.25, unidadMedida: 'kg', factorConversion: 1.0 },
      { platoId: lomoSaltado.id, ingredienteId: papa.id, cantidad: 0.2, unidadMedida: 'kg', factorConversion: 1.0 },
      { platoId: lomoSaltado.id, ingredienteId: cebolla.id, cantidad: 0.1, unidadMedida: 'kg', factorConversion: 1.0 },
      { platoId: ceviche.id, ingredienteId: pescado.id, cantidad: 0.3, unidadMedida: 'kg', factorConversion: 1.0 }
    ]
  });

  console.log('✅ Platos y Recetas asociadas creadas exitosamente');
  console.log('🎉 Sembrado completado con éxito!');
}

main()
  .catch((e) => {
    console.error('❌ Error en el sembrado:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
