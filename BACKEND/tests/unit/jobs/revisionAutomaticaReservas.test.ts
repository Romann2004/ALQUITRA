import { sequelize } from '../../../src/config/db';
import { revisarTransicionesAutomaticas } from '../../../src/jobs/revisionAutomaticaReservas';
import { EstadoReserva } from '../../../src/models/Enums';
import { Log } from '../../../src/models/Log';
import Reserva from '../../../src/models/Reserva';
import { Traje } from '../../../src/models/Traje';

describe('revisarTransicionesAutomaticas', () => {
    let reservaUpdateSpy: jest.SpyInstance;
    let trajeUpdateMock: jest.Mock;
    let logCreateSpy: jest.SpyInstance;

    const hay = (...reservas: object[]) =>
        jest.spyOn(Reserva, 'findAll').mockResolvedValue(
            reservas.map((r, i) => ({ id: i + 1, trajeId: 1, cantidad: 2, fechaRetiro: '2026-08-10', fechaDevolucion: '2026-08-15', ...r })) as any
        );

    beforeEach(() => {
        jest.useFakeTimers({ now: new Date('2026-10-01T15:00:00Z') });
        jest.spyOn(sequelize, 'transaction').mockImplementation(
            (async (tarea: any) => tarea({ LOCK: { UPDATE: 'UPDATE' } })) as any
        );
        reservaUpdateSpy = jest.spyOn(Reserva, 'update').mockResolvedValue([1] as any);
        trajeUpdateMock = jest.fn().mockResolvedValue(true);
        jest.spyOn(Traje, 'findByPk').mockResolvedValue({ cantidad: 5, update: trajeUpdateMock } as any);
        logCreateSpy = jest.spyOn(Log, 'create').mockResolvedValue({} as any);
    });

    afterEach(() => {
        jest.useRealTimers();
        jest.restoreAllMocks();
    });

    test('cancela las pendientes vencidas sin tocar el stock', async () => {
        hay({ estado: EstadoReserva.PENDIENTE });

        await expect(revisarTransicionesAutomaticas()).resolves.toBe(1);

        expect(reservaUpdateSpy.mock.calls[0][0]).toEqual({ estado: EstadoReserva.CANCELADO_FUERA_DE_TIEMPO });
        expect(trajeUpdateMock).not.toHaveBeenCalled();
        expect(logCreateSpy).toHaveBeenCalledTimes(1);
    });

    test('da por perdidos los trajes no devueltos y los descuenta del stock', async () => {
        hay({ estado: EstadoReserva.RETIRADO });

        await expect(revisarTransicionesAutomaticas()).resolves.toBe(1);

        expect(reservaUpdateSpy.mock.calls[0][0]).toEqual({ estado: EstadoReserva.TRAJES_PERDIDOS });
        expect(trajeUpdateMock.mock.calls[0][0]).toEqual({ cantidad: 3 });
    });

    // Si otra ejecución ya cambió la reserva, no debe descontar el stock por segunda vez.
    test('no descuenta dos veces si la reserva ya fue actualizada', async () => {
        hay({ estado: EstadoReserva.RETIRADO });
        reservaUpdateSpy.mockResolvedValue([0]);

        await expect(revisarTransicionesAutomaticas()).resolves.toBe(0);

        expect(trajeUpdateMock).not.toHaveBeenCalled();
        expect(logCreateSpy).not.toHaveBeenCalled();
    });

    // A las 22 h del 15/08 (día de la devolución) todavía no venció, aunque en UTC sea 16/08.
    test('no se adelanta un día a la noche', async () => {
        jest.setSystemTime(new Date('2026-08-16T01:00:00Z'));
        hay({ estado: EstadoReserva.PENDIENTE });

        await expect(revisarTransicionesAutomaticas()).resolves.toBe(0);
    });
});
