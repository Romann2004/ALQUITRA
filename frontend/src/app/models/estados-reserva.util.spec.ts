import { EstadoReserva } from './reserva.model';
import { aFechaISO, hoyArgentina, normalizarFechaSoloDia, obtenerEstadosDisponibles, sumarMeses } from './estados-reserva.util';

// Mismos casos que BACKEND/tests/unit/utils: si las dos copias se separan, alguna falla.
describe('fechas', () => {
  it('hoyArgentina no se adelanta a la noche', () => {
    expect(aFechaISO(hoyArgentina(new Date('2026-09-01T01:00:00Z')))).toBe('2026-08-31');
    expect(aFechaISO(hoyArgentina(new Date('2026-09-01T03:00:00Z')))).toBe('2026-09-01');
  });

  it('sumarMeses respeta los meses cortos', () => {
    expect(aFechaISO(sumarMeses(normalizarFechaSoloDia('2026-01-31'), 1))).toBe('2026-02-28');
  });
});

describe('obtenerEstadosDisponibles', () => {
  const E = EstadoReserva;
  const casos: [EstadoReserva, string, EstadoReserva[]][] = [
    [E.PENDIENTE, '2026-08-08', [E.CANCELADO_A_TIEMPO]],
    [E.PENDIENTE, '2026-08-09', [E.CANCELADO_FUERA_DE_TIEMPO]],
    [E.PENDIENTE, '2026-08-10', [E.CANCELADO_FUERA_DE_TIEMPO, E.RETIRADO]],
    [E.PENDIENTE, '2026-08-16', []],
    [E.RETIRADO, '2026-08-14', []],
    [E.RETIRADO, '2026-08-17', [E.COMPLETADO_A_TIEMPO]],
    [E.RETIRADO, '2026-08-18', [E.COMPLETADO_FUERA_DE_TIEMPO]],
    [E.RETIRADO, '2026-09-19', []],
  ];

  for (const [estado, hoy, esperados] of casos) {
    it(`desde ${estado} el ${hoy}`, () => {
      expect(obtenerEstadosDisponibles(estado, '2026-08-10', '2026-08-15', normalizarFechaSoloDia(hoy))).toEqual(esperados);
    });
  }
});
