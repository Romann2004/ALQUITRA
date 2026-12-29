import { Request, Response } from 'express';
import { UniqueConstraintError } from 'sequelize';
import { categorias, colores } from '../../../src/controllers/CatalogoController';
import { Categoria, Color } from '../../../src/models/Catalogos';
import { Traje } from '../../../src/models/Traje';
import { Log } from '../../../src/models/Log';

const mockResponse = () => {
    const res: any = {};
    res.status = jest.fn().mockReturnValue(res);
    res.json = jest.fn().mockReturnValue(res);
    return res as Response;
};

const CASOS = [
    { nombre: 'categorías', controlador: categorias, Modelo: Categoria as any, accion: 'CATEGORIA', campo: 'categoria', extra: {} },
    { nombre: 'colores', controlador: colores, Modelo: Color as any, accion: 'COLOR', campo: 'color', extra: { hex: '#00aa11' } },
];

describe.each(CASOS)('catálogo de $nombre', ({ controlador, Modelo, accion, campo, extra }) => {
    let logSpy: jest.SpyInstance;
    let createSpy: jest.SpyInstance;
    let findOneSpy: jest.SpyInstance;

    beforeEach(() => {
        logSpy = jest.spyOn(Log, 'create').mockResolvedValue({} as any);
        createSpy = jest.spyOn(Modelo, 'create').mockResolvedValue({ id: 7 } as any);
        findOneSpy = jest.spyOn(Modelo, 'findOne').mockResolvedValue(null as any);
        jest.spyOn(console, 'error').mockImplementation(() => {});
    });

    afterEach(() => jest.restoreAllMocks());

    const crear = async (body: object) => {
        const res = mockResponse();
        await controlador.crear({ body } as Request, res);
        return res;
    };
    const eliminar = async () => {
        const res = mockResponse();
        await controlador.eliminar({ params: { id: '3' } } as unknown as Request, res);
        return res;
    };

    test('lista solo los activos, por nombre', async () => {
        const findAll = jest.spyOn(Modelo, 'findAll').mockResolvedValue([{ id: 1 }] as any);
        const res = mockResponse();
        await controlador.listar({} as Request, res);
        expect(findAll).toHaveBeenCalledWith({ where: { activo: true }, order: [['nombre', 'ASC']] });
        expect(res.json).toHaveBeenCalledWith({ ok: true, datos: [{ id: 1 }] });
    });

    test('crea con el nombre sin espacios de más y registra el log', async () => {
        const res = await crear({ nombre: '  Verde   Agua ', ...extra });
        expect(createSpy).toHaveBeenCalledWith({ nombre: 'Verde Agua', activo: true, ...extra });
        expect(logSpy).toHaveBeenCalledWith(expect.objectContaining({ accion: `CREAR_${accion}` }));
        expect(res.status).toHaveBeenCalledWith(201);
    });

    test.each([undefined, '', '   ', 'Gala 2', '<b>', 'a'.repeat(51)])('rechaza el nombre %p', async (nombre) => {
        const res = await crear({ nombre, ...extra });
        expect(res.status).toHaveBeenCalledWith(400);
        expect(createSpy).not.toHaveBeenCalled();
    });

    test('rechaza un nombre que ya existe', async () => {
        findOneSpy.mockResolvedValue({ activo: true });
        expect((await crear({ nombre: 'Gala', ...extra })).status).toHaveBeenCalledWith(400);
        expect(createSpy).not.toHaveBeenCalled();
    });

    test('rechaza el nombre si otro pedido lo creó en el mismo momento', async () => {
        createSpy.mockRejectedValue(new UniqueConstraintError({}));
        expect((await crear({ nombre: 'Gala', ...extra })).status).toHaveBeenCalledWith(400);
    });

    test('reactiva uno dado de baja en lugar de duplicarlo', async () => {
        const update = jest.fn().mockResolvedValue({ id: 3 });
        findOneSpy.mockResolvedValue({ activo: false, update });
        const res = await crear({ nombre: 'Gala', ...extra });
        expect(update).toHaveBeenCalledWith({ nombre: 'Gala', activo: true, ...extra });
        expect(createSpy).not.toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(201);
    });

    test('da de baja uno sin uso, sin borrarlo', async () => {
        const update = jest.fn().mockResolvedValue(true);
        jest.spyOn(Modelo, 'findByPk').mockResolvedValue({ id: 3, nombre: 'Gala', activo: true, update } as any);
        const count = jest.spyOn(Traje, 'count').mockResolvedValue(0 as any);
        const res = await eliminar();
        expect((count.mock.calls[0][0] as any).where[campo]).toBe('Gala');
        expect(update).toHaveBeenCalledWith({ activo: false });
        expect(logSpy).toHaveBeenCalledWith(expect.objectContaining({ accion: `ELIMINAR_${accion}` }));
        expect(res.json).toHaveBeenCalledWith({ ok: true });
    });

    test('no da de baja uno que usan los trajes', async () => {
        const update = jest.fn();
        jest.spyOn(Modelo, 'findByPk').mockResolvedValue({ nombre: 'Gala', activo: true, update } as any);
        jest.spyOn(Traje, 'count').mockResolvedValue(2 as any);
        expect((await eliminar()).status).toHaveBeenCalledWith(400);
        expect(update).not.toHaveBeenCalled();
    });

    test.each([null, { activo: false }])('responde 404 si no existe o ya está de baja (%p)', async (dato) => {
        jest.spyOn(Modelo, 'findByPk').mockResolvedValue(dato as any);
        expect((await eliminar()).status).toHaveBeenCalledWith(404);
    });

    test('responde 500 si falla la base', async () => {
        jest.spyOn(Modelo, 'findAll').mockRejectedValue(new Error('DB caída'));
        jest.spyOn(Modelo, 'findByPk').mockRejectedValue(new Error('DB caída'));
        findOneSpy.mockRejectedValue(new Error('DB caída'));
        const res = mockResponse();
        await controlador.listar({} as Request, res);
        expect(res.status).toHaveBeenCalledWith(500);
        expect((await crear({ nombre: 'Gala', ...extra })).status).toHaveBeenCalledWith(500);
        expect((await eliminar()).status).toHaveBeenCalledWith(500);
    });
});

test.each([undefined, 'rojo', '#fff', 'red;'])('un color nuevo exige un código válido (%p)', async (hex) => {
    const createSpy = jest.spyOn(Color, 'create');
    const res = mockResponse();
    await colores.crear({ body: { nombre: 'Lila', hex } } as Request, res);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(createSpy).not.toHaveBeenCalled();
});
