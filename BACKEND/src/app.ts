import express from 'express';
import cors from 'cors';
import path from 'path';
import { env } from './config/env';
import validateToken from './middlewares/validateToken';
import validarCron from './middlewares/validarCron';
import conectarBases from './middlewares/conectarBases';
import { Login } from './controllers/AuthControllers';
import { ejecutarRevisionReservas } from './controllers/CronController';
import TrajeRoutes from './routes/TrajeRoutes';
import authRoutes from './routes/AuthRoutes';
import dashboardRoutes from './routes/DashboardRoutes';
import routerClientes from './routes/ClienteRoutes';
import ReservaRoutes from './routes/ReservaRoutes';
import { categoriasRoutes, coloresRoutes } from './routes/CatalogoRoutes';

// Este archivo solo arma la aplicación: es lo que usan Vercel y las pruebas.
// En local, el puerto y la tarea diaria los maneja arranque.ts.
const app = express();

app.use(express.json());
app.use(cors({ origin: env.origenesPermitidos }));

// Documentación Swagger, solo en desarrollo
if (!env.produccion) {
    const swaggerUi = require('swagger-ui-express');
    const YAML = require('yamljs');
    const swaggerDocument = YAML.load(path.join(__dirname, '../../Swagger'));
    app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));
}

// ---------- Rutas públicas ----------
app.get('/api/status', (req, res) => {
    res.json({
        status: 'ok',
        message: 'Servidor de Alquiler de Trajes funcionando'
    });
});
app.post('/api/auth/login', conectarBases, Login);
app.get('/api/cron/revision-reservas', validarCron, conectarBases, ejecutarRevisionReservas);

// ---------- Rutas privadas ----------
// Todo lo que se agregue debajo de esta línea exige sesión.
app.use('/api', validateToken, conectarBases);

app.use('/api/auth', authRoutes);
app.use('/api/trajes', TrajeRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/clientes', routerClientes);
app.use('/api/reservas', ReservaRoutes);
app.use('/api/categorias', categoriasRoutes);
app.use('/api/colores', coloresRoutes);

export default app;
