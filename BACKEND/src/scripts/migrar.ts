// npm run migrar: aplica los cambios de estructura que le falten a la base.
import { sequelize } from '../config/db';
import { migrador } from '../migraciones/migrador';

migrador.up()
    .then((aplicadas) => {
        aplicadas.forEach((m) => console.log(`Aplicada: ${m.name}`));
        console.log(aplicadas.length ? 'Base actualizada.' : 'La base ya estaba al día.');
    })
    .catch((error) => {
        console.error('No se pudo migrar la base:', error.message);
        process.exitCode = 1;
    })
    .finally(() => sequelize.close());
