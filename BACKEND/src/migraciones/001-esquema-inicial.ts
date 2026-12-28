import type { Sequelize } from 'sequelize';

// Sirve para una base vacía (crea todo) y para las que se crearon antes de usar
// migraciones: esas conservan sus datos y solo se les limpian las restricciones únicas
// repetidas, porque sync({ alter: true }) agregaba una más en cada arranque.
const SQL = `
DO $$ BEGIN
    CREATE TYPE "enum_trajes_estado" AS ENUM ('Disponible', 'Baja');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE "enum_reservas_estado" AS ENUM (
        'PENDIENTE', 'RETIRADO', 'CANCELADO_A_TIEMPO', 'CANCELADO_FUERA_DE_TIEMPO',
        'COMPLETADO_A_TIEMPO', 'COMPLETADO_FUERA_DE_TIEMPO', 'TRAJES_PERDIDOS'
    );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "Users" (
    "id" SERIAL PRIMARY KEY,
    "username" VARCHAR(255),
    "password" VARCHAR(255) NOT NULL,
    "createdAt" TIMESTAMPTZ NOT NULL,
    "updatedAt" TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS "clientes" (
    "id" SERIAL PRIMARY KEY,
    "nombre" VARCHAR(255) NOT NULL,
    "dni" VARCHAR(255) NOT NULL,
    "telefono" VARCHAR(255) NOT NULL,
    "email" VARCHAR(255),
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMPTZ NOT NULL,
    "updatedAt" TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS "trajes" (
    "id" SERIAL PRIMARY KEY,
    "codigoEtiqueta" VARCHAR(255) NOT NULL,
    "talle" VARCHAR(10) NOT NULL,
    "color" VARCHAR(50),
    "categoria" VARCHAR(50),
    "cantidad" INTEGER NOT NULL DEFAULT 1,
    "precioAlquilerBase" DECIMAL(10, 2) NOT NULL,
    "estado" "enum_trajes_estado" NOT NULL DEFAULT 'Disponible',
    "createdAt" TIMESTAMPTZ NOT NULL,
    "updatedAt" TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS "reservas" (
    "id" SERIAL PRIMARY KEY,
    "fechaReserva" TIMESTAMPTZ NOT NULL,
    "fechaRetiro" DATE NOT NULL,
    "fechaDevolucion" DATE NOT NULL,
    "fechaDevolucionPactada" DATE,
    "estado" "enum_reservas_estado" NOT NULL DEFAULT 'PENDIENTE',
    "cantidad" INTEGER NOT NULL DEFAULT 1,
    "senia" DECIMAL(10, 2) NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "clienteId" INTEGER REFERENCES "clientes" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    "trajeId" INTEGER REFERENCES "trajes" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    "createdAt" TIMESTAMPTZ NOT NULL,
    "updatedAt" TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS "reservas_estado" ON "reservas" ("estado");
CREATE INDEX IF NOT EXISTS "reservas_activo" ON "reservas" ("activo");
CREATE INDEX IF NOT EXISTS "reservas_fecha_retiro" ON "reservas" ("fechaRetiro");
CREATE INDEX IF NOT EXISTS "reservas_fecha_devolucion" ON "reservas" ("fechaDevolucion");
CREATE INDEX IF NOT EXISTS "reservas_cliente_id" ON "reservas" ("clienteId");
CREATE INDEX IF NOT EXISTS "reservas_traje_id" ON "reservas" ("trajeId");

DO $$
DECLARE r RECORD;
BEGIN
    FOR r IN
        SELECT conrelid::regclass AS tabla, conname
        FROM pg_constraint
        WHERE contype = 'u'
          AND conrelid IN ('"Users"'::regclass, 'clientes'::regclass, 'trajes'::regclass)
    LOOP
        EXECUTE format('ALTER TABLE %s DROP CONSTRAINT %I', r.tabla, r.conname);
    END LOOP;
END $$;

ALTER TABLE "Users" ADD CONSTRAINT "Users_username_key" UNIQUE ("username");
ALTER TABLE "clientes" ADD CONSTRAINT "clientes_dni_key" UNIQUE ("dni");
ALTER TABLE "trajes" ADD CONSTRAINT "trajes_codigoEtiqueta_key" UNIQUE ("codigoEtiqueta");
`;

export const up = async ({ context }: { context: Sequelize }): Promise<void> => {
    await context.transaction(async (transaction) => {
        await context.query(SQL, { transaction });
    });
};
