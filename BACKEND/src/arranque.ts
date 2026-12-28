// Arranque local (npm run dev): conecta las bases, abre el puerto y programa la tarea diaria.
// No se llama server.ts porque Vercel lo tomaría como punto de entrada en lugar de app.ts.
import cron from 'node-cron';
import app from './app';
import { env } from './config/env';
import { sequelize, connectMongo } from './config/db';
import { migrador } from './migraciones/migrador';
import { revisarTransicionesAutomaticas } from './jobs/revisionAutomaticaReservas';
import { ZONA_ARGENTINA } from './utils/fechas';

async function arrancar() {
    try {
        await sequelize.authenticate();
        console.log('PostgreSQL conectado.');

        await connectMongo();
        console.log('MongoDB conectado.');

        const pendientes = await migrador.pending();
        if (pendientes.length > 0) {
            throw new Error(`Hay ${pendientes.length} migración(es) sin aplicar. Ejecutá: npm run migrar`);
        }

        // Una vez al arrancar (para ponerse al día si el server estuvo apagado)...
        await revisarTransicionesAutomaticas();

        // ...y luego todos los días a las 00:05 de Argentina.
        cron.schedule('5 0 * * *', () => {
            revisarTransicionesAutomaticas().catch((error) => {
                console.error('Error en la revisión automática de estados de reservas:', error);
            });
        }, { timezone: ZONA_ARGENTINA });

        app.listen(env.puerto, () => {
            console.log(`Servidor corriendo en http://localhost:${env.puerto}`);
        });
    } catch (error) {
        console.error('Error al iniciar el servidor:', error instanceof Error ? error.message : error);
        process.exit(1);
    }
}

arrancar();
