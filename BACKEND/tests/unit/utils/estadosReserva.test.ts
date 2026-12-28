import { EstadoReserva } from '../../../src/models/Enums';
import { determinarTransicionAutomatica, esTransicionValida, obtenerEstadosDisponibles } from '../../../src/utils/estadosReserva';
import { normalizarFechaSoloDia } from '../../../src/utils/fechas';

const {
    PENDIENTE, RETIRADO, CANCELADO_A_TIEMPO, CANCELADO_FUERA_DE_TIEMPO,
    COMPLETADO_A_TIEMPO, COMPLETADO_FUERA_DE_TIEMPO, TRAJES_PERDIDOS,
} = EstadoReserva;

// Reserva de ejemplo: retiro el 10/08 y devolución el 15/08.
const RETIRO = '2026-08-10';
const DEVOLUCION = '2026-08-15';
const dia = normalizarFechaSoloDia;

describe('obtenerEstadosDisponibles', () => {
    // Cada fila es un borde de las ventanas descriptas en utils/estadosReserva.ts
    test.each([
        [PENDIENTE, '2026-08-08', [CANCELADO_A_TIEMPO]],
        [PENDIENTE, '2026-08-09', [CANCELADO_FUERA_DE_TIEMPO]],
        [PENDIENTE, '2026-08-10', [CANCELADO_FUERA_DE_TIEMPO, RETIRADO]],
        [PENDIENTE, '2026-08-15', [CANCELADO_FUERA_DE_TIEMPO, RETIRADO]],
        [PENDIENTE, '2026-08-16', []],
        [RETIRADO, '2026-08-14', []],
        [RETIRADO, '2026-08-15', [COMPLETADO_A_TIEMPO]],
        [RETIRADO, '2026-08-17', [COMPLETADO_A_TIEMPO]],
        [RETIRADO, '2026-08-18', [COMPLETADO_FUERA_DE_TIEMPO]],
        [RETIRADO, '2026-09-18', [COMPLETADO_FUERA_DE_TIEMPO]],
        [RETIRADO, '2026-09-19', []],
        [COMPLETADO_A_TIEMPO, '2026-08-15', []],
    ])('desde %s el %s permite %j', (estado, hoy, esperados) => {
        expect(obtenerEstadosDisponibles(estado, RETIRO, DEVOLUCION, dia(hoy))).toEqual(esperados);
    });
});

describe('esTransicionValida', () => {
    test('nunca permite marcar trajes perdidos a mano', () => {
        expect(esTransicionValida(RETIRADO, TRAJES_PERDIDOS, RETIRO, DEVOLUCION, dia('2026-12-01'))).toBe(false);
    });
});

describe('determinarTransicionAutomatica', () => {
    test.each([
        [PENDIENTE, '2026-08-15', null],
        [PENDIENTE, '2026-08-16', CANCELADO_FUERA_DE_TIEMPO],
        [RETIRADO, '2026-09-18', null],
        [RETIRADO, '2026-09-19', TRAJES_PERDIDOS],
        [COMPLETADO_A_TIEMPO, '2026-12-01', null],
    ])('desde %s el %s pasa a %s', (estado, hoy, esperado) => {
        expect(determinarTransicionAutomatica(estado, RETIRO, DEVOLUCION, dia(hoy))).toBe(esperado);
    });
});
