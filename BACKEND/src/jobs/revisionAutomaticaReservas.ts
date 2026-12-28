// Barrido automático de reservas: aplica las dos transiciones de estado que no requieren
// intervención humana (ver utils/estadosReserva.ts):
//   - PENDIENTE que ya pasó la fecha de devolución -> CANCELADO_FUERA_DE_TIEMPO
//   - RETIRADO que nunca se completó dentro del mes de gracia -> TRAJES_PERDIDOS
//     (en este caso, además, las unidades se descuentan del stock total del traje)
//
// En local se ejecuta al arrancar el servidor y todos los días a las 00:05 (ver arranque.ts).
// Publicado, lo llama Vercel una vez por día (ver vercel.json).

import { Op } from "sequelize";
import { sequelize } from "../config/db";
import Reserva from "../models/Reserva";
import { Traje } from "../models/Traje";
import { Log } from "../models/Log";
import { EstadoReserva } from "../models/Enums";
import { determinarTransicionAutomatica } from "../utils/estadosReserva";
import { hoyArgentina } from "../utils/fechas";

// Devuelve cuántas reservas cambiaron de estado.
export const revisarTransicionesAutomaticas = async (): Promise<number> => {
  const reservas = await Reserva.findAll({
    where: {
      activo: true,
      estado: { [Op.in]: [EstadoReserva.PENDIENTE, EstadoReserva.RETIRADO] },
    },
  });

  const hoy = hoyArgentina();
  let actualizadas = 0;

  for (const reserva of reservas as any[]) {
    const estadoActual = reserva.estado as EstadoReserva;
    const estadoNuevo = determinarTransicionAutomatica(
      estadoActual,
      reserva.fechaRetiro,
      reserva.fechaDevolucion,
      hoy
    );

    if (!estadoNuevo) continue;

    // El estado y el stock cambian juntos o no cambia ninguno. La condición sobre el estado
    // actual evita descontar dos veces si la tarea llega a ejecutarse dos veces a la vez.
    const cambio = await sequelize.transaction(async (transaction) => {
      const [filas] = await Reserva.update(
        { estado: estadoNuevo },
        { where: { id: reserva.id, estado: estadoActual }, transaction }
      );
      if (filas === 0) return false;

      if (estadoNuevo === EstadoReserva.TRAJES_PERDIDOS) {
        const traje = await Traje.findByPk(reserva.trajeId, { transaction, lock: transaction.LOCK.UPDATE });
        if (traje) {
          const cantidadRestante = Math.max(0, Number(traje.cantidad) - Number(reserva.cantidad));
          await traje.update({ cantidad: cantidadRestante }, { transaction });
        }
      }
      return true;
    });

    if (!cambio) continue;
    actualizadas++;

    await Log.create({
      accion: "CAMBIO_ESTADO_AUTOMATICO",
      descripcion: `Reserva #${reserva.id}: cambio automático de ${estadoActual} a ${estadoNuevo}`,
      metadata: { reservaId: reserva.id, estadoAnterior: estadoActual, estadoNuevo },
    });
  }

  return actualizadas;
};
