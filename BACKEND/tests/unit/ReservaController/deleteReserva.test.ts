import { Request, Response } from 'express';
import { deleteReserva } from '../../../src/controllers/ReservaController';
import Reserva from '../../../src/models/Reserva';
import { Log } from '../../../src/models/Log';
import { EstadoReserva } from '../../../src/models/Enums';

const mockResponse = () => {
    const res: any = {};
    res.status = jest.fn().mockReturnValue(res);
    res.json = jest.fn().mockReturnValue(res);
    return res as Response;
};

const pedido = { params: { id: '1' } } as unknown as Request;

describe('deleteReserva', () => {
    let logCreateSpy: jest.SpyInstance;

    beforeEach(() => {
        logCreateSpy = jest.spyOn(Log, 'create').mockResolvedValue({} as any);
        jest.spyOn(console, 'error').mockImplementation(() => {});
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    // --- CASO 1: Reserva inexistente ---
    test('debería responder 404 si la reserva no existe', async () => {
        jest.spyOn(Reserva, 'findByPk').mockResolvedValue(null);
        const res = mockResponse();

        await deleteReserva(pedido, res);

        expect(res.status).toHaveBeenCalledWith(404);
        expect(res.json).toHaveBeenCalledWith({ msg: 'No existe una reserva con ese id' });
    });

    // --- CASO 2: Reserva PENDIENTE ---
    // Es la única que se puede eliminar, y el borrado es lógico. Las unidades se liberan
    // solas, porque el stock se calcula con las reservas activas.
    test('debería hacer el borrado lógico si la reserva está PENDIENTE', async () => {
        const updateMock = jest.fn().mockResolvedValue(true);
        jest.spyOn(Reserva, 'findByPk').mockResolvedValue({ get: () => EstadoReserva.PENDIENTE, update: updateMock } as any);
        const res = mockResponse();

        await deleteReserva(pedido, res);

        expect(updateMock).toHaveBeenCalledWith({ activo: false });
        expect(logCreateSpy).toHaveBeenCalledWith(expect.objectContaining({ accion: 'ELIMINAR_RESERVA_LOGICA' }));
        expect(res.json).toHaveBeenCalledWith({ msg: 'Reserva eliminada con éxito' });
    });

    // --- CASO 3: Cualquier otro estado ---
    test.each(Object.values(EstadoReserva).filter((e) => e !== EstadoReserva.PENDIENTE))(
        'debería impedir el borrado si la reserva está %s',
        async (estado) => {
            const updateMock = jest.fn();
            jest.spyOn(Reserva, 'findByPk').mockResolvedValue({ get: () => estado, update: updateMock } as any);
            const res = mockResponse();

            await deleteReserva(pedido, res);

            expect(updateMock).not.toHaveBeenCalled();
            expect(res.status).toHaveBeenCalledWith(400);
        }
    );

    // --- CASO 4: Error interno ---
    test('debería responder 500 si ocurre un error inesperado', async () => {
        jest.spyOn(Reserva, 'findByPk').mockRejectedValue(new Error('DB caída'));
        const res = mockResponse();

        await deleteReserva(pedido, res);

        expect(res.status).toHaveBeenCalledWith(500);
        expect(res.json).toHaveBeenCalledWith({ msg: 'Error al eliminar la reserva' });
    });
});
