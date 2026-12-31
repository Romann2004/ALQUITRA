import { Umzug, SequelizeStorage } from 'umzug';
import { sequelize } from '../config/db';
import * as inicial from './001-esquema-inicial';
import * as catalogos from './002-catalogos-y-estados';

// Cada cambio en las tablas es un archivo nuevo que se agrega al final de esta lista.
// Una migración ya aplicada no se modifica. Quedan registradas en la tabla SequelizeMeta.
export const migrador = new Umzug({
    migrations: [
        { name: '001-esquema-inicial', up: inicial.up },
        { name: '002-catalogos-y-estados', up: catalogos.up },
    ],
    context: sequelize,
    storage: new SequelizeStorage({ sequelize }),
    logger: undefined,
});

export type Migracion = typeof migrador._types.migration;
