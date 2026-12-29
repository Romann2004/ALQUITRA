import request from 'supertest';
import * as jwt from 'jsonwebtoken';
import app from '../../../src/app';
import * as db from '../../../src/config/db';
import * as revision from '../../../src/jobs/revisionAutomaticaReservas';
import { Traje } from '../../../src/models/Traje';

type Metodo = 'get' | 'post' | 'put' | 'patch' | 'delete';

const RUTAS_PRIVADAS: [Metodo, string][] = [
    ['post', '/api/auth/register'],
    ['get', '/api/trajes'], ['post', '/api/trajes'], ['put', '/api/trajes/1'],
    ['patch', '/api/trajes/1'], ['delete', '/api/trajes/1'], ['get', '/api/trajes/1/disponibilidad'],
    ['get', '/api/dashboard/stats'],
    ['get', '/api/clientes'], ['post', '/api/clientes'], ['get', '/api/clientes/1'],
    ['put', '/api/clientes/1'], ['patch', '/api/clientes/1'], ['delete', '/api/clientes/1'],
    ['get', '/api/reservas'], ['post', '/api/reservas'], ['put', '/api/reservas/1'],
    ['patch', '/api/reservas/1/estado'], ['delete', '/api/reservas/1'],
    ['get', '/api/categorias'], ['post', '/api/categorias'], ['delete', '/api/categorias/1'],
    ['get', '/api/colores'], ['post', '/api/colores'], ['delete', '/api/colores/1'],
    ['get', '/api/una-ruta-que-no-existe'],
];

const firmar = (clave: string, opciones = {}) => jwt.sign({ id: 1, username: 'prueba' }, clave, opciones);

describe('sesión obligatoria', () => {
    let conexionSpy: jest.SpyInstance;

    beforeEach(() => {
        conexionSpy = jest.spyOn(db, 'connectMongo').mockResolvedValue();
        jest.spyOn(console, 'error').mockImplementation(() => {});
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    // Tampoco debe abrir conexiones a las bases por un pedido sin sesión.
    test.each(RUTAS_PRIVADAS)('%s %s responde 401 sin token', async (metodo, ruta) => {
        const res = await request(app)[metodo](ruta).send({});
        expect(res.status).toBe(401);
        expect(conexionSpy).not.toHaveBeenCalled();
    });

    test.each([
        ['firmado con otra clave', firmar('una-clave-distinta-de-mas-de-32-caracteres')],
        ['vencido', firmar(process.env.JWT_SECRET!, { expiresIn: -10 })],
        ['sin firma', jwt.sign({ id: 1 }, '', { algorithm: 'none' })],
        ['mal formado', 'cualquier-cosa'],
    ])('rechaza un token %s', async (_caso, token) => {
        const res = await request(app).get('/api/trajes').set('Authorization', `Bearer ${token}`);
        expect(res.status).toBe(401);
    });

    test('deja pasar con un token válido', async () => {
        jest.spyOn(Traje, 'findAll').mockResolvedValue([]);
        const res = await request(app).get('/api/trajes').set('Authorization', `Bearer ${firmar(process.env.JWT_SECRET!)}`);
        expect(res.status).toBe(200);
        expect(res.body).toEqual({ ok: true, trajes: [] });
    });

    test('el estado del servidor es público', async () => {
        expect((await request(app).get('/api/status')).status).toBe(200);
    });

    test('responde 503 si la base no está disponible', async () => {
        conexionSpy.mockRejectedValue(new Error('sin conexión'));
        const res = await request(app).post('/api/auth/login').send({ username: 'a', password: 'b' });
        expect(res.status).toBe(503);
    });

    test('solo acepta pedidos del origen configurado', async () => {
        const permitido = await request(app).get('/api/status').set('Origin', 'http://localhost:4200');
        const ajeno = await request(app).get('/api/status').set('Origin', 'https://otro-sitio.example');
        expect(permitido.headers['access-control-allow-origin']).toBe('http://localhost:4200');
        expect(ajeno.headers['access-control-allow-origin']).toBeUndefined();
    });
});

describe('tarea diaria', () => {
    const RUTA = '/api/cron/revision-reservas';

    beforeEach(() => {
        jest.spyOn(db, 'connectMongo').mockResolvedValue();
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    test('exige su propia clave: no alcanza con una sesión', async () => {
        const revisar = jest.spyOn(revision, 'revisarTransicionesAutomaticas');
        expect((await request(app).get(RUTA)).status).toBe(401);
        expect((await request(app).get(RUTA).set('Authorization', `Bearer ${firmar(process.env.JWT_SECRET!)}`)).status).toBe(401);
        expect(revisar).not.toHaveBeenCalled();
    });

    test('ejecuta la revisión con la clave correcta', async () => {
        jest.spyOn(revision, 'revisarTransicionesAutomaticas').mockResolvedValue(2);
        const res = await request(app).get(RUTA).set('Authorization', `Bearer ${process.env.CRON_SECRET}`);
        expect(res.body).toEqual({ ok: true, actualizadas: 2 });
    });
});
