import { col, fn, ModelStatic, where } from 'sequelize';
import { Categoria, Color } from '../models/Catalogos';

// Busca sin distinguir mayúsculas: "gala" y "Gala" son la misma categoría.
export const buscarPorNombre = (Modelo: ModelStatic<any>, nombre: string): Promise<any> =>
    Modelo.findOne({ where: where(fn('lower', col('nombre')), nombre.trim().toLowerCase()) });

type Valores = { categoria?: string; color?: string };

// Controla que la categoría y el color de un traje estén en el catálogo, y devuelve los
// nombres tal como figuran ahí. Solo mira los campos que vienen en el pedido.
export const validarCatalogos = async (
    datos: { categoria?: unknown; color?: unknown }
): Promise<{ error: string | null; valores: Valores }> => {
    const valores: Valores = {};

    for (const [campo, Modelo, error] of [
        ['categoria', Categoria, 'La categoría no está en la lista. Agregala antes de guardar el traje.'],
        ['color', Color, 'El color no está en la lista. Agregalo antes de guardar el traje.'],
    ] as const) {
        const valor = datos[campo];
        if (valor === undefined) continue;

        const encontrado = typeof valor === 'string' && valor.trim() ? await buscarPorNombre(Modelo, valor) : null;
        if (!encontrado?.activo) {
            return { error, valores };
        }
        valores[campo] = encontrado.nombre;
    }

    return { error: null, valores };
};
