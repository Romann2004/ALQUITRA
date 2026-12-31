import { aFechaISO } from './estados-reserva.util';

export interface ReservaOcupada {
  fechaRetiro: string; // AAAA-MM-DD
  fechaDevolucion: string;
  cantidad: number;
  Cliente?: { nombre: string };
}

export type EstadoDia = 'libre' | 'parcial' | 'completo';

// Las fechas se comparan como texto AAAA-MM-DD: así no intervienen horas ni zonas horarias.
// El día de la devolución cuenta como ocupado, igual que en el backend.
export const estadoDelDia = (fecha: Date, reservas: ReservaOcupada[], total: number): EstadoDia => {
  const dia = aFechaISO(fecha);
  const ocupadas = reservas
    .filter((r) => r.fechaRetiro <= dia && dia <= r.fechaDevolucion)
    .reduce((suma, r) => suma + Number(r.cantidad), 0);

  if (ocupadas === 0) return 'libre';
  return ocupadas < total ? 'parcial' : 'completo';
};

// Reservas que ocupan al menos un día del mes, aunque empiecen antes o terminen después.
export const reservasDelMes = (mes: Date, reservas: ReservaOcupada[]): ReservaOcupada[] => {
  const primero = aFechaISO(new Date(mes.getFullYear(), mes.getMonth(), 1));
  const ultimo = aFechaISO(new Date(mes.getFullYear(), mes.getMonth() + 1, 0));
  return reservas.filter((r) => r.fechaRetiro <= ultimo && r.fechaDevolucion >= primero);
};
