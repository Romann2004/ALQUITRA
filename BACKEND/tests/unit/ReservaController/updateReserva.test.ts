import { Request, Response } from 'express';
import { updateReserva } from '../../../src/controllers/ReservaController';
import Reserva from '../../../src/models/Reserva';
import { Traje } from '../../../src/models/Traje';
import { Log } from '../../../src/models/Log';
import { EstadoTraje } from '../../../src/models/Enums';

const mockResponse = () => {
    const res: any = {};
    res.status = jest.fn().mockReturnValue(res);
    res.json = jest.fn().mockReturnValue(res);
    return res as Response;
};

const pedido = (body: object) => ({ params: { id: '1' }, body } as unknown as Request);

describe('updateReserva', () => {
    let findByPkSpy: jest.SpyInstance;
    let findAllSpy: jest.SpyInstance;
    let trajeSpy: jest.SpyInstance;
    let logCreateSpy: jest.SpyInstance;
    let updateMock: jest.Mock;

    const reservaCon = (cambios = {}) => {
        const datos: Record<string, any> = {
            id: 1, trajeId: 1, cantidad: 1, estado: 'PENDIENTE',
            fechaRetiro: '2026-08-15', fechaDevolucion: '2026-08-20', ...cambios,
        };
        findByPkSpy.mockResolvedValue({ ...datos, get: (campo: string) => datos[campo], update: updateMock });
    };

    // El reloj queda en el 10/08/2026. Hay 3 unidades a $1000 y ninguna otra reserva.
    beforeEach(() => {
        jest.useFakeTimers({ now: new Date('2026-08-10T15:00:00Z') });
        updateMock = jest.fn().mockResolvedValue(true);
        findByPkSpy = jest.spyOn(Reserva, 'findByPk');
        findAllSpy = jest.spyOn(Reserva, 'findAll').mockResolvedValue([]);
        trajeSpy = jest.spyOn(Traje, 'findByPk').mockResolvedValue(
            { cantidad: 3, precioAlquilerBase: '1000.00', estado: EstadoTraje.DISPONIBLE } as any
        );
        logCreateSpy = jest.spyOn(Log, 'create').mockResolvedValue({} as any);
        jest.spyOn(console, 'error').mockImplementation(() => {});
        reservaCon();
    });

    afterEach(() => {
        jest.useRealTimers();
        jest.restoreAllMocks();
    });

    const esperarRechazo = async (body: object, msg: string) => {
        const res = mockResponse();
        await updateReserva(pedido(body), res);
        expect(res.json).toHaveBeenCalledWith({ msg });
        expect(res.status).toHaveBeenCalledWith(400);
        expect(updateMock).not.toHaveBeenCalled();
    };

    // --- CASO 1: Reserva inexistente ---
    test('debería responder 404 si la reserva no existe', async () => {
        findByPkSpy.mockResolvedValue(null);
        const res = mockResponse();

        await updateReserva(pedido({}), res);

        expect(res.status).toHaveBeenCalledWith(404);
        expect(res.json).toHaveBeenCalledWith({ msg: 'No existe esa reserva' });
    });

    // --- CASO 2: Edición de una reserva PENDIENTE ---
    // El estado no se cambia por esta vía, aunque venga en el pedido.
    test('debería actualizar los datos sin tocar el estado', async () => {
        const res = mockResponse();

        await updateReserva(pedido({
            fechaRetiro: '2026-08-16', fechaDevolucion: '2026-08-21', senia: 500, trajeId: 2, cantidad: 2, estado: 'RETIRADO',
        }), res);

        expect(trajeSpy).toHaveBeenCalledWith(2);
        expect(updateMock).toHaveBeenCalledWith({
            fechaRetiro: '2026-08-16', fechaDevolucion: '2026-08-21', senia: 500, trajeId: 2, cantidad: 2,
        });
        expect(logCreateSpy).toHaveBeenCalledWith(expect.objectContaining({ accion: 'ACTUALIZAR_RESERVA' }));
        expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ msg: 'Reserva actualizada' }));
    });

    // --- CASO 3: Validaciones ---
    test.each([0, -2, 1.5])('debería rechazar la cantidad %p', (cantidad) =>
        esperarRechazo({ cantidad }, 'La cantidad debe ser un número entero de 1 o más.'));

    test('debería rechazar una seña negativa', () =>
        esperarRechazo({ senia: -50 }, 'La seña no puede ser negativa.'));

    test('debería rechazar una seña mayor a la mitad del monto total', () =>
        esperarRechazo({ senia: 501 }, 'La seña no puede ser mayor a la mitad del monto total de la reserva.'));

    test('debería rechazar una devolución que no es posterior al retiro', () =>
        esperarRechazo(
            { fechaRetiro: '2026-08-20', fechaDevolucion: '2026-08-15' },
            'La fecha de devolución debe ser posterior al retiro.'
        ));

    test('debería rechazar si otra reserva ocupa las unidades', async () => {
        findAllSpy.mockResolvedValue([{ fechaRetiro: '2026-08-15', fechaDevolucion: '2026-08-20', cantidad: 3 }]);
        await esperarRechazo(
            { fechaRetiro: '2026-08-15', fechaDevolucion: '2026-08-20' },
            'Stock insuficiente para la fecha 15/08/2026. Solo quedan 0 unidades disponibles.'
        );
    });

    test('debería impedir cambiar la fecha de retiro cuando ya llegó el día', async () => {
        reservaCon({ fechaRetiro: '2026-08-10' });
        await esperarRechazo(
            { fechaRetiro: '2026-08-12', fechaDevolucion: '2026-08-20' },
            'No se puede modificar la fecha de retiro: la fecha pactada (10/08/2026) ya llegó o pasó.'
        );
    });

    // --- CASO 4: Reserva RETIRADA ---
    // Solo se puede extender la devolución, hasta 7 días desde lo pactado al retirar.
    test('debería extender la devolución hasta 7 días desde lo pactado', async () => {
        reservaCon({ estado: 'RETIRADO', fechaDevolucion: '2026-08-22', fechaDevolucionPactada: '2026-08-20' });

        await updateReserva(pedido({ fechaDevolucion: '2026-08-27', cantidad: 3 }), mockResponse());

        expect(updateMock).toHaveBeenCalledWith({ fechaDevolucion: '2026-08-27' });
    });

    test('debería rechazar una extensión hasta el día en que otro cliente retira', async () => {
        reservaCon({ estado: 'RETIRADO', fechaDevolucionPactada: '2026-08-20' });
        findAllSpy.mockResolvedValue([{ fechaRetiro: '2026-08-22', fechaDevolucion: '2026-08-25', cantidad: 3 }]);
        await esperarRechazo(
            { fechaDevolucion: '2026-08-22' },
            'Stock insuficiente para la fecha 22/08/2026. Solo quedan 0 unidades disponibles.'
        );
    });

    test('debería rechazar una extensión de más de 7 días', async () => {
        reservaCon({ estado: 'RETIRADO', fechaDevolucion: '2026-08-22', fechaDevolucionPactada: '2026-08-20' });
        await esperarRechazo(
            { fechaDevolucion: '2026-08-28' },
            'No se puede extender la devolución más allá del 27/08/2026 (máximo 7 días desde la fecha pactada).'
        );
    });

    // --- CASO 5: Reserva finalizada ---
    test('debería impedir la edición de una reserva finalizada', async () => {
        reservaCon({ estado: 'COMPLETADO_A_TIEMPO' });
        await esperarRechazo(
            { senia: 100 },
            'La reserva ya fue retirada o finalizada, y no puede editarse. Solo se puede cambiar su estado.'
        );
    });

    // --- CASO 6: Error interno ---
    test('debería responder 500 si ocurre un error inesperado', async () => {
        findByPkSpy.mockRejectedValue(new Error('DB caída'));
        const res = mockResponse();

        await updateReserva(pedido({}), res);

        expect(res.status).toHaveBeenCalledWith(500);
        expect(res.json).toHaveBeenCalledWith({ msg: 'Error al actualizar la reserva' });
    });
});
