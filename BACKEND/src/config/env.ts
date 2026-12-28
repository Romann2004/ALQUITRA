// Único lugar donde se leen las variables de entorno. Si falta alguna obligatoria,
// el sistema no arranca: es preferible a funcionar con una clave conocida.
import dotenv from 'dotenv';

// ENV_FILE permite apuntar los scripts a otra base (ej.: ENV_FILE=.env.produccion).
dotenv.config({ path: process.env.ENV_FILE || '.env', quiet: true });

const obligatoria = (nombre: string): string => {
    const valor = process.env[nombre]?.trim();
    if (!valor) {
        throw new Error(`Falta la variable de entorno ${nombre}. Ver BACKEND/.env.example`);
    }
    return valor;
};

const produccion = process.env.NODE_ENV === 'production';

const jwtSecret = obligatoria('JWT_SECRET');
if (jwtSecret.length < 32) {
    throw new Error('JWT_SECRET debe tener al menos 32 caracteres.');
}

export const env = {
    produccion,
    puerto: Number(process.env.PORT) || 3000,
    db: {
        host: obligatoria('DB_HOST'),
        puerto: Number(process.env.DB_PORT) || 5432,
        nombre: obligatoria('DB_NAME'),
        usuario: obligatoria('DB_USER'),
        clave: obligatoria('DB_PASSWORD'),
        ssl: process.env.DB_SSL === 'true',
        // Certificado de la base. En un panel web los saltos de línea pueden llegar como "\n".
        certificado: process.env.DB_SSL_CA?.replace(/\\n/g, '\n'),
    },
    mongoUri: obligatoria('MONGO_URI'),
    jwtSecret,
    // Solo hace falta publicado: en local la revisión diaria la programa arranque.ts.
    cronSecret: produccion ? obligatoria('CRON_SECRET') : process.env.CRON_SECRET?.trim(),
    origenesPermitidos: (process.env.CORS_ORIGINS || (produccion ? '' : 'http://localhost:4200'))
        .split(',')
        .map((origen) => origen.trim())
        .filter(Boolean),
};
