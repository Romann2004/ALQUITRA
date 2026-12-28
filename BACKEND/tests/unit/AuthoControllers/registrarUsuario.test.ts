import { Request, Response } from 'express';
import * as bcrypt from 'bcrypt';
import { registrarUsuario } from '../../../src/controllers/AuthControllers';
import User from '../../../src/models/Users';
import { Log } from '../../../src/models/Log';

// bcrypt es un módulo nativo: sus funciones tienen descriptores de propiedad
// no configurables, por lo que jest.spyOn() falla con "Cannot redefine
// property". Por eso acá usamos jest.mock() para reemplazar el módulo
// completo (a diferencia de nuestros modelos Sequelize, bcrypt no tiene
// efectos secundarios al importarse, así que auto-mockearlo es seguro).
jest.mock('bcrypt');
const mockedBcrypt = bcrypt as jest.Mocked<typeof bcrypt>;

const mockResponse = () => {
    const res: any = {};
    res.status = jest.fn().mockReturnValue(res);
    res.json = jest.fn().mockReturnValue(res);
    return res as Response;
};

describe('registrarUsuario', () => {
    let userCreateSpy: jest.SpyInstance;
    let logCreateSpy: jest.SpyInstance;

    beforeEach(() => {
        mockedBcrypt.hash.mockResolvedValue('hashedPassword123' as never);
        logCreateSpy = jest.spyOn(Log, 'create').mockResolvedValue({} as any);
    });

    afterEach(() => {
        jest.restoreAllMocks();
        jest.clearAllMocks();
    });

    // --- CASO 1: Registro exitoso ---
    // Verifica el camino feliz completo: se encripta la contraseña, se crea
    // el usuario con el hash (nunca con la contraseña en texto plano), se
    // registra el log de éxito y se responde con los datos correctos.
    test('debería crear el usuario, encriptar la contraseña y responder con éxito', async () => {
        userCreateSpy = jest.spyOn(User, 'create').mockResolvedValue(
            { id: 1, username: 'manuel', password: 'hashedPassword123' } as any
        );

        const req = { body: { username: 'manuel', password: 'clave-larga' } } as Request;
        const res = mockResponse();

        await registrarUsuario(req, res);

        expect(mockedBcrypt.hash).toHaveBeenCalledWith('clave-larga', 10);
        expect(userCreateSpy).toHaveBeenCalledWith({ username: 'manuel', password: 'hashedPassword123' });
        expect(logCreateSpy).toHaveBeenCalledWith(expect.objectContaining({ accion: 'REGISTRO_EXITOSO' }));
        expect(res.json).toHaveBeenCalledWith({
            ok: true,
            msg: 'Usuario creado con éxito',
            usuario: 'manuel',
        });
    });

    // --- CASO 2: Falla la creación del usuario (ej. username duplicado) ---
    // Si User.create lanza un error, debe registrarse el log de fallo y
    // responder 500 sin filtrar detalles internos del error.
    test('debería registrar el log de fallo y responder 500 si falla la creación del usuario', async () => {
        userCreateSpy = jest.spyOn(User, 'create').mockRejectedValue(new Error('El username ya existe'));

        const req = { body: { username: 'manuel', password: 'clave-larga' } } as Request;
        const res = mockResponse();

        await registrarUsuario(req, res);

        expect(logCreateSpy).toHaveBeenCalledWith(expect.objectContaining({ accion: 'REGISTRO_FALLIDO' }));
        expect(res.status).toHaveBeenCalledWith(500);
        expect(res.json).toHaveBeenCalledWith({ ok: false, msg: 'Error al registrar el usuario' });
    });

    // --- CASO 3: Datos incompletos o contraseña corta ---
    // Debe cortar antes de encriptar o tocar la base.
    test.each([
        [{ username: '', password: 'clave-larga' }, 'El nombre de usuario es obligatorio.'],
        [{ username: 'manuel', password: 'corta' }, 'La contraseña debe tener al menos 8 caracteres.'],
        [{ username: 'manuel' }, 'La contraseña debe tener al menos 8 caracteres.'],
    ])('debería responder 400 con %j', async (body, msg) => {
        userCreateSpy = jest.spyOn(User, 'create');
        const res = mockResponse();

        await registrarUsuario({ body } as Request, res);

        expect(userCreateSpy).not.toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(400);
        expect(res.json).toHaveBeenCalledWith({ ok: false, msg });
    });
});
