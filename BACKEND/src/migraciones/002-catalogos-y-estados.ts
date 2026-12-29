import type { Sequelize } from 'sequelize';

const CATEGORIAS = ['De competencia', 'De entrenamiento', 'Gala'];

const COLORES: [string, string][] = [
    ['Negro', '#000000'], ['Blanco', '#ffffff'], ['Gris', '#808080'], ['Gris Oscuro', '#404040'],
    ['Gris Claro', '#d3d3d3'], ['Azul', '#0000ff'], ['Azul Marino', '#000080'], ['Celeste', '#87ceeb'],
    ['Rojo', '#ff0000'], ['Bordeaux', '#800000'], ['Vino', '#880000'], ['Chocolate', '#d2b48c'],
    ['Caqui', '#c3b091'], ['Beige', '#f5f5dc'], ['Crema', '#fffdd0'], ['Verde', '#008000'],
    ['Verde Oliva', '#808000'], ['Amarillo', '#ffff00'], ['Naranja', '#ffa500'], ['Marrón', '#8b4513'],
    ['Rosa', '#ffc0cb'], ['Violeta', '#ee82ee'], ['Turquesa', '#40e0d0'], ['Fucsia', '#ff00ff'],
    ['Damasco', '#ffd8b1'], ['Dorado', '#ffd700'], ['Plateado', '#c0c0c0'], ['Bronce', '#cd7f32'],
];

// Los estados viejos se comparan como texto porque solo existen en las bases creadas
// antes de las migraciones: en las demás, el tipo de la columna no los conoce.
const ESTADOS_VIEJOS = `
UPDATE "reservas" SET "estado" = 'COMPLETADO_A_TIEMPO' WHERE "estado"::text = 'COMPLETADO';
UPDATE "reservas" SET "estado" = 'CANCELADO_A_TIEMPO' WHERE "estado"::text = 'CANCELADO';
UPDATE "trajes" SET "estado" = 'Disponible' WHERE "estado"::text NOT IN ('Disponible', 'Baja');
`;

const TABLAS = `
CREATE TABLE "categorias" (
    "id" SERIAL PRIMARY KEY,
    "nombre" VARCHAR(50) NOT NULL CONSTRAINT "categorias_nombre_key" UNIQUE,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
    "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX "categorias_nombre_sin_mayusculas" ON "categorias" (lower("nombre"));

CREATE TABLE "colores" (
    "id" SERIAL PRIMARY KEY,
    "nombre" VARCHAR(50) NOT NULL CONSTRAINT "colores_nombre_key" UNIQUE,
    "hex" VARCHAR(7) NOT NULL DEFAULT '#cccccc',
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
    "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX "colores_nombre_sin_mayusculas" ON "colores" (lower("nombre"));
`;

// Suma al catálogo lo que ya usan los trajes y une cada traje con su nombre del catálogo.
// Si solo lo usan trajes dados de baja, entra inactivo: no se ofrece para trajes nuevos.
const vincular = (tabla: string, columna: string) => `
UPDATE "trajes" SET "${columna}" = NULLIF(trim("${columna}"), '');

INSERT INTO "${tabla}" ("nombre", "activo")
SELECT min("${columna}"), bool_or("estado" <> 'Baja')
FROM "trajes"
WHERE "${columna}" IS NOT NULL
GROUP BY lower("${columna}")
ON CONFLICT DO NOTHING;

UPDATE "trajes" SET "${columna}" = c."nombre"
FROM "${tabla}" c
WHERE lower("trajes"."${columna}") = lower(c."nombre") AND "trajes"."${columna}" <> c."nombre";

ALTER TABLE "trajes" ADD CONSTRAINT "trajes_${columna}_fkey"
    FOREIGN KEY ("${columna}") REFERENCES "${tabla}" ("nombre") ON UPDATE CASCADE;
`;

export const up = async ({ context }: { context: Sequelize }): Promise<void> => {
    await context.transaction(async (transaction) => {
        await context.query(ESTADOS_VIEJOS, { transaction });
        await context.query(TABLAS, { transaction });
        await context.query('INSERT INTO "categorias" ("nombre") VALUES ' + CATEGORIAS.map(() => '(?)').join(', '), {
            replacements: CATEGORIAS, transaction,
        });
        await context.query('INSERT INTO "colores" ("nombre", "hex") VALUES ' + COLORES.map(() => '(?, ?)').join(', '), {
            replacements: COLORES.flat(), transaction,
        });
        await context.query(vincular('categorias', 'categoria'), { transaction });
        await context.query(vincular('colores', 'color'), { transaction });
    });
};
