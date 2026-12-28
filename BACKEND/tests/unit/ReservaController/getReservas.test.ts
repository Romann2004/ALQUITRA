import { Request, Response } from 'express';
import { Op } from 'sequelize';
import { getReservas } from '../../../src/controllers/ReservaController';
import Reserva from '../../../src/models/Reserva';
import Cliente from '../../../src/models/Cliente';
import { Traje } from '../../../src/models/Traje';
import { EstadoReserva } from '../../../src/models/Enums';
import { ESTADOS_TERMINALES } from '../../../src/utils/estadosReserva';

const mockResponse = () => {
    const res: any = {};
    res.status = jest.fn().mockReturnValue(res);
    res.json = jest.fn().mockReturnValue(res);
    return res as Response;
};

const pedido = (query: Record<string, string> = {}) => ({ query } as unknown as Request);

describe('getReservas', () => {
    let buscarSpy: jest.SpyInstance;

    beforeEach(() => {
        buscarSpy = jest.spyOn(Reserva, 'findAndCountAll').mockResolvedValue({ rows: [{ id: 1 }], count: 1 } as any);
        jest.spyOn(console, 'error').mockImplementation(() => {});
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    // --- CASO 1: Sin parámetros ---
    // Primera página de 25, solo reservas activas, con los datos de cliente y traje.
    test('debería devolver la primera página con los datos de cliente y traje', async () => {
        const res = mockResponse();

        await getReservas(pedido(), res);

        expect(buscarSpy).toHaveBeenCalledWith(expect.objectContaining({
            where: { activo: true },
            include: [
                { model: Cliente, attributes: ['nombre', 'dni'], required: false },
                { model: Traje, attributes: ['categoria', 'talle', 'color'], required: false },
            ],
            order: [['fechaRetiro', 'ASC']],
            limit: 25,
            offset: 0,
        }));
        expect(res.json).toHaveBeenCalledWith({ data: [{ id: 1 }], total: 1 });
    });

    // --- CASO 2: Pestañas ---
    test.each([
        ['en_proceso', [EstadoReserva.PENDIENTE, EstadoReserva.RETIRADO]],
        ['finalizadas', ESTADOS_TERMINALES],
    ])('debería filtrar los estados de la categoría %s', async (categoria, estados) => {
        await getReservas(pedido({ categoria }), mockResponse());

        expect(buscarSpy.mock.calls[0][0].where.estado).toEqual({ [Op.in]: estados });
    });

    // --- CASO 3: Paginado y orden ---
    test('debería calcular la página y el orden pedidos', async () => {
        await getReservas(pedido({ page: '3', pageSize: '10', sortField: 'senia', sortDirection: 'desc' }), mockResponse());

        expect(buscarSpy).toHaveBeenCalledWith(expect.objectContaining({ limit: 10, offset: 20, order: [['senia', 'DESC']] }));
    });

    // Un campo desconocido no llega a la consulta: se usa el orden por defecto.
    test('debería ignorar un campo de orden desconocido', async () => {
        await getReservas(pedido({ sortField: 'password' }), mockResponse());

        expect(buscarSpy.mock.calls[0][0].order).toEqual([['fechaRetiro', 'ASC']]);
    });

    // --- CASO 4: Error interno ---
    test('debería responder 500 si falla la consulta', async () => {
        buscarSpy.mockRejectedValue(new Error('DB caída'));
        const res = mockResponse();

        await getReservas(pedido(), res);

        expect(res.status).toHaveBeenCalledWith(500);
        expect(res.json).toHaveBeenCalledWith({ msg: 'Error al obtener reservas' });
    });
});
