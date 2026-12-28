import { Request, Response } from 'express';
import { updateEstadoReserva } from '../../../src/controllers/ReservaController';
import Reserva from '../../../src/models/Reserva';
import { Log } from '../../../src/models/Log';
import { EstadoReserva } from '../../../src/models/Enums';

const mockResponse = () => {
    const res: any = {};
    res.status = jest.fn().mockReturnValue(res);
    res.json = jest.fn().mockReturnValue(res);
    return res as Response;
};

const pedido = (estado: string) => ({ params: { id: '1' }, body: { estado } } as unknown as Request);

describe('updateEstadoReserva', () => {
    let findByPkSpy: jest.SpyInstance;
    let logCreateSpy: jest.SpyInstance;
    let updateMock: jest.Mock;

    const reservaEn = (estado: EstadoReserva, activo = true) =>
        findByPkSpy.mockResolvedValue({
            estado, activo, update: updateMock, fechaRetiro: '2026-08-10', fechaDevolucion: '2026-08-15',
        });

    // El reloj queda en el 10/08/2026: el día del retiro.
    beforeEach(() => {
        jest.useFakeTimers({ now: new Date('2026-08-10T15:00:00Z') });
        updateMock = jest.fn().mockResolvedValue(true);
        findByPkSpy = jest.spyOn(Reserva, 'findByPk');
        logCreateSpy = jest.spyOn(Log, 'create').mockResolvedValue({} as any);
        jest.spyOn(console, 'error').mockImplementation(() => {});
    });

    afterEach(() => {
        jest.useRealTimers();
        jest.restoreAllMocks();
    });

    // --- CASO 1: Estado inválido ---
    // Debe cortar antes de siquiera buscar la reserva en la base de datos.
    test('debería responder 400 si el estado no es válido', async () => {
        const res = mockResponse();

        await updateEstadoReserva(pedido('INVALIDO'), res);

        expect(findByPkSpy).not.toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(400);
        expect(res.json).toHaveBeenCalledWith({ msg: 'Estado no válido' });
    });

    // --- CASO 2: Reserva inexistente o eliminada ---
    test('debería responder 404 si la reserva no existe', async () => {
        findByPkSpy.mockResolvedValue(null);
        const res = mockResponse();

        await updateEstadoReserva(pedido('RETIRADO'), res);

        expect(res.status).toHaveBeenCalledWith(404);
    });

    test('debería responder 400 si la reserva fue eliminada', async () => {
        reservaEn(EstadoReserva.PENDIENTE, false);
        const res = mockResponse();

        await updateEstadoReserva(pedido('RETIRADO'), res);

        expect(updateMock).not.toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(400);
    });

    // --- CASO 3: Retiro ---
    // Guarda la devolución pactada, que después limita cuánto se puede extender.
    test('debería pasar a RETIRADO y guardar la devolución pactada', async () => {
        reservaEn(EstadoReserva.PENDIENTE);
        const res = mockResponse();

        await updateEstadoReserva(pedido('RETIRADO'), res);

        expect(updateMock).toHaveBeenCalledWith({ estado: 'RETIRADO', fechaDevolucionPactada: '2026-08-15' });
        expect(logCreateSpy).toHaveBeenCalledWith(expect.objectContaining({ accion: 'ACTUALIZAR_ESTADO_RESERVA' }));
        expect(res.json).toHaveBeenCalledWith({ msg: 'Estado actualizado', estado: 'RETIRADO' });
    });

    // --- CASO 4: Cambios no permitidos ---
    test('debería rechazar un cambio que no corresponde a la fecha', async () => {
        reservaEn(EstadoReserva.PENDIENTE);
        const res = mockResponse();

        await updateEstadoReserva(pedido('COMPLETADO_A_TIEMPO'), res);

        expect(updateMock).not.toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(400);
    });

    test('debería rechazar cualquier cambio sobre un estado final', async () => {
        reservaEn(EstadoReserva.COMPLETADO_A_TIEMPO);
        const res = mockResponse();

        await updateEstadoReserva(pedido('RETIRADO'), res);

        expect(updateMock).not.toHaveBeenCalled();
        expect(res.json).toHaveBeenCalledWith({ msg: 'La reserva ya está en un estado final y no puede modificarse.' });
    });

    // --- CASO 5: Error interno ---
    test('debería responder 500 si ocurre un error inesperado', async () => {
        findByPkSpy.mockRejectedValue(new Error('DB caída'));
        const res = mockResponse();

        await updateEstadoReserva(pedido('RETIRADO'), res);

        expect(res.status).toHaveBeenCalledWith(500);
        expect(res.json).toHaveBeenCalledWith({ msg: 'Error al cambiar el estado de la reserva' });
    });
});
