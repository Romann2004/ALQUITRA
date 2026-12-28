// Valores inventados: las pruebas no usan el .env ni se conectan a ninguna base.
Object.assign(process.env, {
    ENV_FILE: 'no-existe.env',
    NODE_ENV: 'test',
    DB_HOST: '127.0.0.1',
    DB_PORT: '1',
    DB_NAME: 'prueba',
    DB_USER: 'prueba',
    DB_PASSWORD: 'prueba',
    MONGO_URI: 'mongodb://127.0.0.1:1/prueba',
    JWT_SECRET: 'clave-solo-para-pruebas-de-mas-de-32-caracteres',
    CRON_SECRET: 'cron-solo-para-pruebas',
    CORS_ORIGINS: 'http://localhost:4200',
});
