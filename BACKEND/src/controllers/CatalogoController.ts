import { Request, Response } from 'express';
import { ModelStatic, Op, UniqueConstraintError } from 'sequelize';
import { Categoria, Color } from '../models/Catalogos';
import { EstadoTraje } from '../models/Enums';
import { Log } from '../models/Log';
import { Traje } from '../models/Traje';
import { buscarPorNombre } from '../utils/catalogos';

const SOLO_LETRAS = /^[\p{L}\s]{1,50}$/u;
const HEX = /^#[0-9a-f]{6}$/i;

interface Catalogo {
    Modelo: ModelStatic<any>;
    campo: 'categoria' | 'color'; // columna de trajes que usa este catálogo
    accion: string;
    textos: { repetido: string; inexistente: string; enUso: string };
}

// Categorías y colores funcionan igual; el color, además, lleva su código hexadecimal.
const crearControlador = ({ Modelo, campo, accion, textos }: Catalogo) => ({
    listar: async (req: Request, res: Response) => {
        try {
            const datos = await Modelo.findAll({ where: { activo: true }, order: [['nombre', 'ASC']] });
            res.json({ ok: true, datos });
        } catch (error) {
            console.error(`Error al listar (${campo}):`, error);
            res.status(500).json({ ok: false, msg: 'Error al obtener la lista' });
        }
    },

    crear: async (req: Request, res: Response) => {
        try {
            const nombre = String(req.body?.nombre ?? '').trim().replace(/\s+/g, ' ');
            if (!SOLO_LETRAS.test(nombre)) {
                return res.status(400).json({ ok: false, msg: 'El nombre lleva solo letras y espacios, hasta 50.' });
            }

            const valores: Record<string, unknown> = { nombre, activo: true };
            if (campo === 'color') {
                if (!HEX.test(String(req.body?.hex ?? ''))) {
                    return res.status(400).json({ ok: false, msg: 'Elegí un color válido.' });
                }
                valores.hex = String(req.body.hex).toLowerCase();
            }

            const existente = await buscarPorNombre(Modelo, nombre);
            if (existente?.activo) return res.status(400).json({ ok: false, msg: textos.repetido });

            // Si estaba dado de baja se reactiva: el nombre es único.
            const dato = existente ? await existente.update(valores) : await Modelo.create(valores);

            await Log.create({
                accion: `CREAR_${accion}`,
                descripcion: `Se agregó a la lista: ${nombre}`,
                metadata: { id: dato.id },
            });
            res.status(201).json({ ok: true, dato });
        } catch (error) {
            // Dos altas del mismo nombre a la vez
            if (error instanceof UniqueConstraintError) {
                return res.status(400).json({ ok: false, msg: textos.repetido });
            }
            console.error(`Error al crear (${campo}):`, error);
            res.status(500).json({ ok: false, msg: 'Error al guardar' });
        }
    },

    eliminar: async (req: Request, res: Response) => {
        try {
            const dato = await Modelo.findByPk(Number(req.params.id));
            if (!dato?.activo) return res.status(404).json({ ok: false, msg: textos.inexistente });

            const enUso = await Traje.count({
                where: { [campo]: dato.nombre, estado: { [Op.ne]: EstadoTraje.BAJA } },
            });
            if (enUso > 0) return res.status(400).json({ ok: false, msg: textos.enUso });

            await dato.update({ activo: false });
            await Log.create({
                accion: `ELIMINAR_${accion}`,
                descripcion: `Se dio de baja de la lista: ${dato.nombre}`,
                metadata: { id: dato.id },
            });
            res.json({ ok: true });
        } catch (error) {
            console.error(`Error al eliminar (${campo}):`, error);
            res.status(500).json({ ok: false, msg: 'Error al eliminar' });
        }
    },
});

export const categorias = crearControlador({
    Modelo: Categoria,
    campo: 'categoria',
    accion: 'CATEGORIA',
    textos: {
        repetido: 'Esa categoría ya existe.',
        inexistente: 'No existe esa categoría.',
        enUso: 'No se puede eliminar: hay trajes con esa categoría.',
    },
});

export const colores = crearControlador({
    Modelo: Color,
    campo: 'color',
    accion: 'COLOR',
    textos: {
        repetido: 'Ese color ya existe.',
        inexistente: 'No existe ese color.',
        enUso: 'No se puede eliminar: hay trajes de ese color.',
    },
});
