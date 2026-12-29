import { Request, Response } from 'express';
import { crearTraje } from '../../../src/controllers/TrajeControllers';
import { Traje } from '../../../src/models/Traje';
import { Log } from '../../../src/models/Log';
import { Categoria, Color } from '../../../src/models/Catalogos';
import { EstadoTraje } from '../../../src/models/Enums';

const mockResponse = () => {
    const res: any = {};
    res.status = jest.fn().mockReturnValue(res);
    res.json = jest.fn().mockReturnValue(res);
    return res as Response;
};

describe('crearTraje', () => {
    let createSpy: jest.SpyInstance;
    let logCreateSpy: jest.SpyInstance;

    beforeEach(() => {
        logCreateSpy = jest.spyOn(Log, 'create').mockResolvedValue({} as any);
        // Por defecto, la categoría y el color están en el catálogo
        jest.spyOn(Categoria, 'findOne').mockResolvedValue({ nombre: 'Gala', activo: true } as any);
        jest.spyOn(Color, 'findOne').mockResolvedValue({ nombre: 'Rojo', activo: true } as any);
        // Por defecto, el código de etiqueta está libre
        jest.spyOn(Traje, 'findOne').mockResolvedValue(null);
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    // --- CASO 1: Creación exitosa ---
    // El traje debe nacer siempre con estado DISPONIBLE, sin importar lo
    // que venga en el body, y debe registrarse el log correspondiente.
    test('debería crear el traje con estado DISPONIBLE y registrar el log', async () => {
        createSpy = jest.spyOn(Traje, 'create').mockResolvedValue(
            { id: 1, codigoEtiqueta: 'ABC123', estado: EstadoTraje.DISPONIBLE } as any
        );

        const req = {
            body: {
                codigoEtiqueta: 'ABC123',
                talle: 'M',
                color: 'Rojo',
                categoria: 'Gala',
                precioAlquilerBase: 100,
            },
        } as Request;
        const res = mockResponse();

        await crearTraje(req, res);

        expect(createSpy).toHaveBeenCalledWith({
            codigoEtiqueta: 'ABC123',
            talle: 'M',
            color: 'Rojo',
            categoria: 'Gala',
            cantidad: 1, // valor por defecto si no se envía
            precioAlquilerBase: 100,
            estado: EstadoTraje.DISPONIBLE,
        });
        expect(logCreateSpy).toHaveBeenCalledWith(expect.objectContaining({ accion: 'CREAR_TRAJE' }));
        expect(res.status).toHaveBeenCalledWith(201);
        expect(res.json).toHaveBeenCalledWith(
            expect.objectContaining({ ok: true, msg: 'Traje y Log registrados con éxito' })
        );
    });

    // --- CASO 2: Código repetido ---
    test.each([
        ['Disponible', "El código 'ABC123' ya se encuentra registrado en un traje activo."],
        ['Baja', "El código 'ABC123' ya pertenece a un traje que fue dado de baja del inventario. Por favor, utilizá un código nuevo."],
    ])('debería responder 400 si el código es de un traje en estado %s', async (estado, msg) => {
        jest.spyOn(Traje, 'findOne').mockResolvedValue({ id: 2, estado } as any);
        createSpy = jest.spyOn(Traje, 'create');
        const res = mockResponse();

        await crearTraje({ body: { codigoEtiqueta: 'ABC123' } } as Request, res);

        expect(createSpy).not.toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(400);
        expect(res.json).toHaveBeenCalledWith({ msg });
    });

    // --- CASO 3: Error interno ---
    // El detalle queda en el servidor, no se le muestra a quien usa el sistema.
    test('debería responder 500 sin el detalle interno si falla la creación', async () => {
        createSpy = jest.spyOn(Traje, 'create').mockRejectedValue(new Error('codigoEtiqueta ya existe'));

        const req = {
            body: { codigoEtiqueta: 'ABC123', talle: 'M', color: 'Rojo', categoria: 'Gala', precioAlquilerBase: 100 },
        } as Request;
        const res = mockResponse();

        await crearTraje(req, res);

        expect(res.status).toHaveBeenCalledWith(500);
        expect(res.json).toHaveBeenCalledWith({
            ok: false,
            msg: 'Error al crear el traje',
        });
    });

    test.each([0, -1, 2.5])('debería responder 400 con la cantidad %p', async (cantidad) => {
        const guardar = jest.spyOn(Traje, 'create');
        const res = mockResponse();

        await crearTraje({ body: { codigoEtiqueta: 'A', categoria: 'Gala', color: 'Rojo', cantidad } } as Request, res);

        expect(guardar).not.toHaveBeenCalled();
        expect(res.json).toHaveBeenCalledWith({ ok: false, msg: 'La cantidad debe ser un número entero de 1 o más.' });
        expect(res.status).toHaveBeenCalledWith(400);
    });

    // --- Color o categoría fuera del catálogo ---
    test('debería responder 400 si el color no está en la lista', async () => {
        jest.spyOn(Color, 'findOne').mockResolvedValue(null);
        const guardar = jest.spyOn(Traje, 'create');
        const res = mockResponse();

        await crearTraje({ body: { codigoEtiqueta: 'ABC123', categoria: 'Gala', color: 'Lila' } } as Request, res);

        expect(guardar).not.toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(400);
    });
});
