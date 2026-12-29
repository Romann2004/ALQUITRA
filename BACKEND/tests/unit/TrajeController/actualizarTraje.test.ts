import { Request, Response } from 'express';
import { actualizarTraje } from '../../../src/controllers/TrajeControllers';
import { Traje } from '../../../src/models/Traje';
import { Log } from '../../../src/models/Log';
import { Categoria, Color } from '../../../src/models/Catalogos';

const mockResponse = () => {
    const res: any = {};
    res.status = jest.fn().mockReturnValue(res);
    res.json = jest.fn().mockReturnValue(res);
    return res as Response;
};

describe('actualizarTraje', () => {
    let findByPkSpy: jest.SpyInstance;
    let logCreateSpy: jest.SpyInstance;

    beforeEach(() => {
        logCreateSpy = jest.spyOn(Log, 'create').mockResolvedValue({} as any);
        // Por defecto, la categoría y el color están en el catálogo
        jest.spyOn(Categoria, 'findOne').mockResolvedValue({ nombre: 'Gala', activo: true } as any);
        jest.spyOn(Color, 'findOne').mockResolvedValue({ nombre: 'Rojo', activo: true } as any);
        // Por defecto, ningún otro traje usa el mismo código
        jest.spyOn(Traje, 'findOne').mockResolvedValue(null);
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    // --- CASO 1: Traje inexistente ---
    test('debería responder 404 si el traje no existe', async () => {
        findByPkSpy = jest.spyOn(Traje, 'findByPk').mockResolvedValue(null);

        const req = { params: { id: '999' }, body: {} } as unknown as Request;
        const res = mockResponse();

        await actualizarTraje(req, res);

        expect(res.status).toHaveBeenCalledWith(404);
        expect(res.json).toHaveBeenCalledWith({ mensaje: 'Traje no encontrado' });
    });

    // --- CASO 2: Actualización exitosa (reemplazo completo) ---
    test('debería actualizar el traje con los campos del body y registrar el log', async () => {
        const updateMock = jest.fn().mockResolvedValue(true);
        findByPkSpy = jest.spyOn(Traje, 'findByPk').mockResolvedValue({ id: 1, update: updateMock } as any);

        const req = {
            params: { id: '1' },
            body: { codigoEtiqueta: 'XYZ789', talle: 'L', color: 'Rojo', categoria: 'Gala', cantidad: 4, precioAlquilerBase: 150 },
        } as unknown as Request;
        const res = mockResponse();

        await actualizarTraje(req, res);

        expect(updateMock).toHaveBeenCalledWith({
            codigoEtiqueta: 'XYZ789',
            talle: 'L',
            color: 'Rojo',
            categoria: 'Gala',
            cantidad: 4,
            precioAlquilerBase: 150,
        });
        expect(logCreateSpy).toHaveBeenCalledWith(expect.objectContaining({ accion: 'ACTUALIZAR_TRAJE' }));
        expect(res.json).toHaveBeenCalledWith(
            expect.objectContaining({ ok: true, mensaje: 'Traje actualizado' })
        );
    });

    // --- CASO 3: Código usado por otro traje ---
    test.each([
        ['Disponible', "El código 'XYZ789' ya está siendo usado por otro traje activo."],
        ['Baja', "El código 'XYZ789' ya pertenece a un traje que fue dado de baja. No podés usarlo."],
    ])('debería responder 400 si el código es de otro traje en estado %s', async (estado, msg) => {
        jest.spyOn(Traje, 'findOne').mockResolvedValue({ id: 2, estado } as any);
        findByPkSpy = jest.spyOn(Traje, 'findByPk');
        const res = mockResponse();

        await actualizarTraje({ params: { id: '1' }, body: { codigoEtiqueta: 'XYZ789' } } as unknown as Request, res);

        expect(findByPkSpy).not.toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(400);
        expect(res.json).toHaveBeenCalledWith({ msg });
    });

    // --- CASO 4: Error interno ---
    test('debería responder 500 si ocurre un error inesperado', async () => {
        findByPkSpy = jest.spyOn(Traje, 'findByPk').mockRejectedValue(new Error('DB caída'));

        const req = { params: { id: '1' }, body: {} } as unknown as Request;
        const res = mockResponse();

        await actualizarTraje(req, res);

        expect(res.status).toHaveBeenCalledWith(500);
        expect(res.json).toHaveBeenCalledWith({ ok: false, error: 'Error al actualizar' });
    });

    test.each([0, -1, 2.5])('debería responder 400 con la cantidad %p', async (cantidad) => {
        const guardar = jest.fn();
        jest.spyOn(Traje, 'findByPk').mockResolvedValue({ id: 1, update: guardar } as any);
        const res = mockResponse();

        await actualizarTraje({ params: { id: '1' }, body: { codigoEtiqueta: 'A', cantidad } } as unknown as Request, res);

        expect(guardar).not.toHaveBeenCalled();
        expect(res.json).toHaveBeenCalledWith({ ok: false, msg: 'La cantidad debe ser un número entero de 1 o más.' });
        expect(res.status).toHaveBeenCalledWith(400);
    });

    // --- Color o categoría fuera del catálogo ---
    test('debería responder 400 si el color no está en la lista', async () => {
        jest.spyOn(Color, 'findOne').mockResolvedValue(null);
        const guardar = jest.fn();
        jest.spyOn(Traje, 'findByPk').mockResolvedValue({ id: 1, update: guardar } as any);
        const res = mockResponse();

        await actualizarTraje({ params: { id: '1' }, body: { codigoEtiqueta: 'ABC123', color: 'Lila' } } as unknown as Request, res);

        expect(guardar).not.toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(400);
    });
});
