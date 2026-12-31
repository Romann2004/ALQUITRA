import { Request, Response } from 'express';
import { actualizarParcialTraje } from '../../../src/controllers/TrajeControllers';
import { Traje } from '../../../src/models/Traje';
import { Log } from '../../../src/models/Log';
import { Categoria, Color } from '../../../src/models/Catalogos';

const mockResponse = () => {
    const res: any = {};
    res.status = jest.fn().mockReturnValue(res);
    res.json = jest.fn().mockReturnValue(res);
    return res as Response;
};

describe('actualizarParcialTraje', () => {
    let findByPkSpy: jest.SpyInstance;
    let logCreateSpy: jest.SpyInstance;

    beforeEach(() => {
        logCreateSpy = jest.spyOn(Log, 'create').mockResolvedValue({} as any);
        // Por defecto, la categoría y el color están en el catálogo
        jest.spyOn(Categoria, 'findOne').mockResolvedValue({ nombre: 'Gala', activo: true } as any);
        jest.spyOn(Color, 'findOne').mockResolvedValue({ nombre: 'Rojo', activo: true } as any);
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    // --- CASO 1: Traje inexistente ---
    test('debería responder 404 si el traje no existe', async () => {
        findByPkSpy = jest.spyOn(Traje, 'findByPk').mockResolvedValue(null);

        const req = { params: { id: '999' }, body: {} } as unknown as Request;
        const res = mockResponse();

        await actualizarParcialTraje(req, res);

        expect(res.status).toHaveBeenCalledWith(404);
        expect(res.json).toHaveBeenCalledWith({ ok: false, mensaje: 'No existe el traje' });
    });

    // --- CASO 2: Actualización parcial exitosa ---
    // Debe actualizar solo los campos editables que vinieron y loguear cuáles
    // cambiaron. El estado y el id no se pueden cambiar por esta vía.
    test('debería actualizar solo los campos enviados y registrar cuáles cambiaron', async () => {
        const updateMock = jest.fn().mockResolvedValue(true);
        findByPkSpy = jest.spyOn(Traje, 'findByPk').mockResolvedValue({ id: 1, update: updateMock } as any);

        const req = { params: { id: '1' }, body: { color: 'Rojo', estado: 'Baja', id: 99 } } as unknown as Request;
        const res = mockResponse();

        await actualizarParcialTraje(req, res);

        expect(updateMock).toHaveBeenCalledWith({ color: 'Rojo' });
        expect(logCreateSpy).toHaveBeenCalledWith(
            expect.objectContaining({
                accion: 'ACTUALIZAR_PARCIAL_TRAJE',
                metadata: expect.objectContaining({ trajeId: 1, camposCambiados: ['color'] }),
            })
        );
        expect(res.json).toHaveBeenCalledWith(
            expect.objectContaining({ ok: true, mensaje: 'Traje actualizado (parcial)' })
        );
    });

    // --- CASO 3: Nada para actualizar ---
    test('debería responder 400 si no viene ningún campo editable', async () => {
        const updateMock = jest.fn();
        findByPkSpy = jest.spyOn(Traje, 'findByPk').mockResolvedValue({ id: 1, update: updateMock } as any);
        const res = mockResponse();

        await actualizarParcialTraje({ params: { id: '1' }, body: { estado: 'Baja' } } as unknown as Request, res);

        expect(updateMock).not.toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(400);
    });

    // --- CASO 4: Error interno ---
    test('debería responder 500 si ocurre un error inesperado', async () => {
        findByPkSpy = jest.spyOn(Traje, 'findByPk').mockRejectedValue(new Error('DB caída'));

        const req = { params: { id: '1' }, body: {} } as unknown as Request;
        const res = mockResponse();

        await actualizarParcialTraje(req, res);

        expect(res.status).toHaveBeenCalledWith(500);
        expect(res.json).toHaveBeenCalledWith({ ok: false, error: 'Error al actualizar parcialmente' });
    });

    test.each([0, -1, 2.5])('debería responder 400 con la cantidad %p', async (cantidad) => {
        const guardar = jest.fn();
        jest.spyOn(Traje, 'findByPk').mockResolvedValue({ id: 1, update: guardar } as any);
        const res = mockResponse();

        await actualizarParcialTraje({ params: { id: '1' }, body: { cantidad } } as unknown as Request, res);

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

        await actualizarParcialTraje({ params: { id: '1' }, body: { color: 'Lila' } } as unknown as Request, res);

        expect(guardar).not.toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(400);
    });
});
