// npm run datos-prueba: carga datos inventados en una base sin datos.
// Las fechas se calculan desde hoy, así siempre hay reservas en todas las etapas.
import { sequelize } from '../config/db';
import Cliente from '../models/Cliente';
import { Traje } from '../models/Traje';
import { Categoria } from '../models/Catalogos';
import Reserva from '../models/Reserva';
import { EstadoReserva, EstadoTraje } from '../models/Enums';
import { aFechaISO, hoyArgentina, sumarDias } from '../utils/fechas';

const trajes: [string, string, string, string, number, number][] = [
    // código, categoría, color, talle, cantidad, precio
    ['PRUEBA-001', 'Gala', 'Rojo', 'S', 6, 18000],
    ['PRUEBA-002', 'Gala', 'Rojo', 'M', 8, 18000],
    ['PRUEBA-003', 'Gala', 'Negro', 'M', 5, 20000],
    ['PRUEBA-004', 'Gala', 'Negro', 'L', 4, 20000],
    ['PRUEBA-005', 'Casual', 'Azul', 'XS', 10, 12000],
    ['PRUEBA-006', 'Casual', 'Azul', 'S', 10, 12000],
    ['PRUEBA-007', 'Casual', 'Blanco', 'M', 7, 12500],
    ['PRUEBA-008', 'Smokings', 'Negro', 'L', 3, 25000],
    ['PRUEBA-009', 'Smokings', 'Negro', 'XL', 2, 25000],
    ['PRUEBA-010', 'Smokings', 'Blanco', 'M', 1, 27000],
];

const nombres = [
    'Ana Ejemplo', 'Bruno Muestra', 'Carla Prueba', 'Diego Ficticio', 'Elena Demo',
    'Club Patín Ejemplo', 'Escuela Demo', 'Fabián Muestra', 'Gabriela Prueba', 'Hugo Ejemplo',
];

const { PENDIENTE, RETIRADO, COMPLETADO_A_TIEMPO, COMPLETADO_FUERA_DE_TIEMPO, CANCELADO_A_TIEMPO } = EstadoReserva;

const reservas: [number, number, number, number, number, EstadoReserva][] = [
    // cliente, traje, cantidad, días hasta el retiro, días hasta la devolución, estado
    [0, 0, 2, -150, -147, COMPLETADO_A_TIEMPO],
    [1, 1, 3, -120, -116, COMPLETADO_A_TIEMPO],
    [5, 4, 8, -95, -90, COMPLETADO_FUERA_DE_TIEMPO],
    [2, 2, 1, -80, -77, CANCELADO_A_TIEMPO],
    [6, 5, 6, -62, -58, COMPLETADO_A_TIEMPO],
    [5, 1, 5, -40, -36, COMPLETADO_A_TIEMPO],
    [3, 7, 1, -33, -30, COMPLETADO_FUERA_DE_TIEMPO],
    [6, 6, 4, -15, -11, COMPLETADO_A_TIEMPO],
    [4, 3, 2, -5, -1, RETIRADO],
    [5, 5, 7, -3, 0, RETIRADO],
    [7, 8, 1, -2, 1, RETIRADO],
    [0, 0, 2, 0, 3, PENDIENTE],
    [8, 9, 1, 2, 5, PENDIENTE],
    [6, 4, 10, 6, 10, PENDIENTE],
    [9, 2, 2, 12, 15, PENDIENTE],
];

const cargar = async () => {
    const existentes = (await Traje.count()) + (await Cliente.count()) + (await Reserva.count());
    if (existentes > 0) {
        throw new Error('La base ya tiene datos: no se cargó nada.');
    }

    const hoy = hoyArgentina();
    await sequelize.transaction(async (transaction) => {
        // Los colores de prueba ya vienen con la migración; las categorías, no todas.
        await Categoria.bulkCreate(
            [...new Set(trajes.map(([, categoria]) => categoria))].map((nombre) => ({ nombre })),
            { transaction, ignoreDuplicates: true }
        );
        const trajesCreados = await Traje.bulkCreate(
            trajes.map(([codigoEtiqueta, categoria, color, talle, cantidad, precioAlquilerBase]) => ({
                codigoEtiqueta, categoria, color, talle, cantidad, precioAlquilerBase,
                estado: EstadoTraje.DISPONIBLE,
            })),
            { transaction, returning: true }
        );
        const clientesCreados: any[] = await Cliente.bulkCreate(
            nombres.map((nombre, i) => ({
                nombre,
                dni: String(90000001 + i),
                telefono: `11000000${String(i).padStart(2, '0')}`,
                email: `cliente${i + 1}@example.com`,
                activo: true,
            })),
            { transaction, returning: true }
        );
        await Reserva.bulkCreate(
            reservas.map(([cliente, traje, cantidad, retiro, devolucion, estado]) => {
                const fechaDevolucion = aFechaISO(sumarDias(hoy, devolucion));
                return {
                    clienteId: clientesCreados[cliente].id,
                    trajeId: trajesCreados[traje].id,
                    cantidad,
                    estado,
                    fechaRetiro: aFechaISO(sumarDias(hoy, retiro)),
                    fechaDevolucion,
                    fechaDevolucionPactada: [PENDIENTE, CANCELADO_A_TIEMPO].includes(estado) ? null : fechaDevolucion,
                    senia: (trajes[traje][5] * cantidad) / 4,
                };
            }),
            { transaction }
        );
    });
    console.log(`Cargados ${trajes.length} trajes, ${nombres.length} clientes y ${reservas.length} reservas de prueba.`);
};

cargar()
    .catch((error) => {
        console.error(error.message);
        process.exitCode = 1;
    })
    .finally(() => sequelize.close());
