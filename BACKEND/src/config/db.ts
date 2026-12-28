import { Sequelize } from 'sequelize';
import mongoose from 'mongoose';
import pg from 'pg';
import { env } from './env';

// Con DB_SSL=true la conexión va cifrada. Si además se carga el certificado
// (DB_SSL_CA), se verifica que el servidor sea realmente el de la base.
const opcionesSsl = env.db.ssl
    ? { ssl: { require: true, rejectUnauthorized: !!env.db.certificado, ca: env.db.certificado } }
    : {};

// Configuración de Sequelize para PostgreSQL. No conecta hasta la primera consulta.
export const sequelize = new Sequelize(env.db.nombre, env.db.usuario, env.db.clave, {
    host: env.db.host,
    port: env.db.puerto,
    dialect: 'postgres',
    dialectModule: pg, // explícito: Vercel no detecta el require dinámico de Sequelize
    dialectOptions: opcionesSsl,
    pool: { max: 5, min: 0, idle: 10000 },
    logging: false, // Cambiar a console.log para ver las consultas SQL
    define: {
        timestamps: true //Activa el createdAt y updatedAt globalmente
    }
});

// La promesa se guarda para que todos los pedidos compartan la misma conexión.
// Si falla se descarta, así el próximo pedido vuelve a intentar.
let conexionMongo: Promise<unknown> | null = null;

export const connectMongo = async (): Promise<void> => {
    if (!conexionMongo) {
        conexionMongo = mongoose
            .connect(env.mongoUri, { serverSelectionTimeoutMS: 8000 })
            .catch((error) => {
                conexionMongo = null;
                throw error;
            });
    }
    await conexionMongo;
};
