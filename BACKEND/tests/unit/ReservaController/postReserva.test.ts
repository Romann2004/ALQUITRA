import { Request, Response } from 'express';
import { Op } from 'sequelize';
import { postReserva } from '../../../src/controllers/ReservaController';
import Reserva from '../../../src/models/Reserva';
import Cliente from '../../../src/models/Cliente';
import { Traje } from '../../../src/models/Traje';
import { Log } from '../../../src/models/Log';
import { EstadoReserva, EstadoTraje } from '../../../src/models/Enums';

const mockResponse = () => {
    const res: any = {};
    res.status = jest.fn().mockReturnValue(res);
    res.json = jest.fn().mockReturnValue(res);
    return res as Response;
};

// El reloj queda fijo en el 10/08/2026 al mediodía de Argentina.
const cuerpo = {
    fechaRetiro: '2026-08-15',
    fechaDevolucion: '2026-08-20',
    senia: 100,
    clienteId: 1,
    trajeId: 1,
    cantidad: 2,
};
const pedido = (cambios = {}) => ({ body: { ...cuerpo, ...cambios } } as Request);

describe('postReserva', () => {
    let createSpy: jest.SpyInstance;
    let reservasSpy: jest.SpyInstance;
    let trajeSpy: jest.SpyInstance;
    let clienteSpy: jest.SpyInstance;
    let logCreateSpy: jest.SpyInstance;

    // Por defecto todo está bien: 3 unidades a $1000, sin otras reservas y con el cliente activo.
    beforeEach(() => {
        jest.useFakeTimers({ now: new Date('2026-08-10T15:00:00Z') });
        logCreateSpy = jest.spyOn(Log, 'create').mockResolvedValue({} as any);
        createSpy = jest.spyOn(Reserva, 'create').mockResolvedValue({ id: 1 } as any);
        reservasSpy = jest.spyOn(Reserva, 'findAll').mockResolvedValue([]);
        trajeSpy = jest.spyOn(Traje, 'findByPk').mockResolvedValue(
            { cantidad: 3, precioAlquilerBase: '1000.00', estado: EstadoTraje.DISPONIBLE } as any
        );
        clienteSpy = jest.spyOn(Cliente, 'findByPk').mockResolvedValue({ get: () => true } as any);
        jest.spyOn(console, 'error').mockImplementation(() => {});
    });

    afterEach(() => {
        jest.useRealTimers();
        jest.restoreAllMocks();
    });

    const esperarRechazo = async (cambios: object, msg: string) => {
        const res = mockResponse();
        await postReserva(pedido(cambios), res);
        expect(res.json).toHaveBeenCalledWith({ msg });
        expect(res.status).toHaveBeenCalledWith(400);
        expect(createSpy).not.toHaveBeenCalled();
    };

    // --- CASO 1: Creación exitosa ---
    test('debería crear la reserva en PENDIENTE y registrar el log', async () => {
        const res = mockResponse();

        await postReserva(pedido(), res);

        expect(createSpy).toHaveBeenCalledWith({ ...cuerpo, estado: EstadoReserva.PENDIENTE });
        expect(logCreateSpy).toHaveBeenCalledWith(expect.objectContaining({ accion: 'CREAR_RESERVA' }));
        expect(res.json).toHaveBeenCalledWith({ msg: 'Reserva creada con éxito', reserva: { id: 1 } });
    });

    // --- CASO 2: Seña ---
    // El tope es la mitad del monto total: 2 unidades x $1000 / 2 = $1000.
    test('debería rechazar una seña negativa', () =>
        esperarRechazo({ senia: -1 }, 'La seña no puede ser negativa.'));

    test('debería rechazar una seña mayor a la mitad del monto total', () =>
        esperarRechazo({ senia: 1001 }, 'La seña no puede ser mayor a la mitad del monto total de la reserva.'));

    test('debería aceptar una seña igual a la mitad del monto total', async () => {
        await postReserva(pedido({ senia: 1000 }), mockResponse());
        expect(createSpy).toHaveBeenCalled();
    });

    // --- CASO 3: Fechas ---
    test('debería rechazar una devolución que no es posterior al retiro', () =>
        esperarRechazo({ fechaDevolucion: '2026-08-15' }, 'La fecha de devolución debe ser posterior al retiro.'));

    test('debería rechazar un retiro anterior a hoy', () =>
        esperarRechazo({ fechaRetiro: '2026-08-09' }, 'La fecha de retiro no puede ser anterior a hoy.'));

    // A las 22 h de Argentina el servidor en UTC ya está en el día siguiente.
    test('debería aceptar un retiro para hoy a las 22 h de Argentina', async () => {
        jest.setSystemTime(new Date('2026-08-11T01:00:00Z'));
        await postReserva(pedido({ fechaRetiro: '2026-08-10' }), mockResponse());
        expect(createSpy).toHaveBeenCalledWith(expect.objectContaining({ fechaRetiro: '2026-08-10' }));
    });

    // --- CASO 4: Stock ---
    test('debería rechazar más unidades que las del inventario', () =>
        esperarRechazo({ cantidad: 4 }, 'Stock insuficiente. El inventario total es de 3 unidades.'));

    test('debería rechazar si un día del período no quedan unidades suficientes', async () => {
        reservasSpy.mockResolvedValue([{ fechaRetiro: '2026-08-18', fechaDevolucion: '2026-08-25', cantidad: 2 }]);
        await esperarRechazo({}, 'Stock insuficiente para la fecha 18/08/2026. Solo quedan 1 unidades disponibles.');
    });

    // El día de la devolución las unidades siguen ocupadas.
    test('debería rechazar un retiro el mismo día en que se devuelven las unidades', async () => {
        reservasSpy.mockResolvedValue([{ fechaRetiro: '2026-08-10', fechaDevolucion: '2026-08-15', cantidad: 3 }]);
        await esperarRechazo({}, 'Stock insuficiente para la fecha 15/08/2026. Solo quedan 0 unidades disponibles.');
    });

    test('debería rechazar una devolución el mismo día en que otro cliente retira', async () => {
        reservasSpy.mockResolvedValue([{ fechaRetiro: '2026-08-20', fechaDevolucion: '2026-08-25', cantidad: 3 }]);
        await esperarRechazo({}, 'Stock insuficiente para la fecha 20/08/2026. Solo quedan 0 unidades disponibles.');
    });

    test('debería aceptar un retiro al día siguiente de la devolución', async () => {
        reservasSpy.mockResolvedValue([{ fechaRetiro: '2026-08-10', fechaDevolucion: '2026-08-14', cantidad: 3 }]);
        await postReserva(pedido(), mockResponse());
        expect(createSpy).toHaveBeenCalled();
    });

    test('debería buscar también las reservas que solo comparten el primer o el último día', async () => {
        await postReserva(pedido(), mockResponse());
        const { where } = reservasSpy.mock.calls[0][0];
        expect(where.fechaRetiro).toEqual({ [Op.lte]: '2026-08-20' });
        expect(where.fechaDevolucion).toEqual({ [Op.gte]: '2026-08-15' });
    });

    test.each([0, -2, 1.5, 'dos'])('debería rechazar la cantidad %p', (cantidad) =>
        esperarRechazo({ cantidad }, 'La cantidad debe ser un número entero de 1 o más.'));

    // --- CASO 5: Traje o cliente que no se pueden usar ---
    test('debería rechazar un traje inexistente o dado de baja', async () => {
        trajeSpy.mockResolvedValueOnce(null);
        await esperarRechazo({}, 'El traje no existe.');
        trajeSpy.mockResolvedValueOnce({ cantidad: 3, estado: EstadoTraje.BAJA });
        await esperarRechazo({}, 'El traje está dado de baja.');
    });

    test('debería rechazar un cliente dado de baja', async () => {
        clienteSpy.mockResolvedValue({ get: () => false });
        await esperarRechazo({}, 'El cliente no existe o está dado de baja.');
    });

    // --- CASO 6: Error interno ---
    test('debería responder 500 sin el detalle interno si falla la creación', async () => {
        createSpy.mockRejectedValue(new Error('DB caída'));
        const res = mockResponse();

        await postReserva(pedido(), res);

        expect(res.status).toHaveBeenCalledWith(500);
        expect(res.json).toHaveBeenCalledWith({ msg: 'Error al crear la reserva' });
    });
});
