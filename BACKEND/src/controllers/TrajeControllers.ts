import { Request, Response } from 'express';
import { Traje } from '../models/Traje';
import Reserva from '../models/Reserva';
import Cliente from '../models/Cliente';
import { Log } from '../models/Log';
import { EstadoTraje, EstadoReserva } from '../models/Enums';
import { Op } from 'sequelize';
import { validarCatalogos } from '../utils/catalogos';
import { validarCantidad } from '../utils/cantidad';

export const crearTraje = async (req: Request, res: Response) => {
    try {
        // Extraemos los datos que vienen del frontend o Postman
        const { codigoEtiqueta, talle, color, categoria, cantidad, precioAlquilerBase } = req.body;
        const cantidadNormalizada = Number(cantidad ?? 1);

        // Detector de código duplicado
        const trajeExistente: any = await Traje.findOne({
            where: { codigoEtiqueta: codigoEtiqueta }
        });

        if (trajeExistente) {
            // Si el código existe pero el traje fue ELIMINADO (Soft Delete)
            if (trajeExistente.estado === 'Baja') {
                return res.status(400).json({
                    msg: `El código '${codigoEtiqueta}' ya pertenece a un traje que fue dado de baja del inventario. Por favor, utilizá un código nuevo.`
                });
            }

            // Si el código existe y el traje está ACTIVO
            return res.status(400).json({
                msg: `El código '${codigoEtiqueta}' ya se encuentra registrado en un traje activo.`
            });
        }

        const errorCantidad = validarCantidad(cantidad ?? 1);
        if (errorCantidad) return res.status(400).json({ ok: false, msg: errorCantidad });

        const { error: errorCatalogo, valores } = await validarCatalogos({ categoria: categoria ?? null, color: color ?? null });
        if (errorCatalogo) return res.status(400).json({ ok: false, msg: errorCatalogo });

        // Creamos el registro en PostgreSQL usando Sequelize
        const nuevoTraje = await Traje.create({
            codigoEtiqueta,
            talle,
            color: valores.color!,
            categoria: valores.categoria!,
            cantidad: cantidadNormalizada,
            precioAlquilerBase,
            estado: EstadoTraje.DISPONIBLE // Por defecto nace disponible
        });

        await Log.create({
            accion: 'CREAR_TRAJE',
            descripcion: `Se registró un nuevo traje: ${codigoEtiqueta}`,
            metadata: { trajeId: nuevoTraje.id },
        })

        res.status(201).json({
            ok: true,
            msg: 'Traje y Log registrados con éxito',
            traje: nuevoTraje
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            ok: false,
            msg: 'Error al crear el traje'
        });
    }
};

export const obtenerTrajes = async (req: Request, res: Response) => {
    try {
        // 1. Extraemos los posibles filtros de la query de la URL
        const { codigo, talle, color, categoria, estado } = req.query;

        // 2. Construimos el objeto de condiciones dinámicamente
        // Si el filtro no viene en la URL, Sequelize simplemente lo ignora
        const whereConditions: any = {
            estado: { [Op.ne]: EstadoTraje.BAJA } // Excluímos los trajes dados de baja
        };

        if (codigo) {
            whereConditions.codigoEtiqueta = { [Op.iLike]: `%${codigo}%` };
        }
        if (talle) {
            whereConditions.talle = talle; // Filtro exacto para talle
        }
        if (color) {
            whereConditions.color = { [Op.iLike]: `%${color}%` };
        }
        if (categoria) {
            whereConditions.categoria = { [Op.iLike]: `%${categoria}%` };
        }
        if (estado) {
            whereConditions.estado = estado; // Filtro exacto por ser Enum
        }

        // 3. Ejecutamos la búsqueda con el objeto 'where' dinámico
        const trajes = await Traje.findAll({
            where: whereConditions,
            order: [['id', 'ASC']]
        });

        // MSJ DE TOMI: Log opcional en MongoDB para trackear qué está buscando la gente, es decir, para futuros análisis de "más buscados"
        /* if (Object.keys(req.query).length > 0) {
            await Log.create({
                accion: 'FILTRAR_TRAJES',
                descripcion: `Búsqueda con filtros: ${JSON.stringify(req.query)}`,
                metadata: { filtros: req.query, resultadosEncontrados: trajes.length }
            });
        } */

        res.json({ ok: true, trajes });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            ok: false,
            msg: 'Error al obtener trajes con filtros'
        });
    }
};

export const obtenerDisponibilidadTraje = async (req: Request, res: Response) => {
    const rawId = req.params.id;
    const id = Array.isArray(rawId) ? rawId[0] : rawId;

    try {
        const traje = await Traje.findByPk(Number(id));
        if (!traje) {
            return res.status(404).json({ ok: false, msg: 'Traje no encontrado' });
        }

        const reservas = await Reserva.findAll({
            where: {
                trajeId: Number(id),
                activo: true,
                estado: {
                    [Op.in]: [EstadoReserva.PENDIENTE, EstadoReserva.RETIRADO],
                },
            },
            include: [
                {
                    model: Cliente,
                    attributes: ['nombre']
                }
            ],
            attributes: ['fechaRetiro', 'fechaDevolucion', 'cantidad'],
            order: [['fechaRetiro', 'ASC']],
        });

        res.json({ ok: true, traje, reservas });
    } catch (error) {
        console.error('Error al obtener disponibilidad:', error);
        res.status(500).json({ ok: false, msg: 'Error al obtener la disponibilidad del traje' });
    }
};

export const actualizarTraje = async (req: Request, res: Response) => {
    try {
        const id = Number(req.params.id);
        const { codigoEtiqueta, talle, color, categoria, cantidad, precioAlquilerBase } = req.body;

        const trajeDuplicado: any = await Traje.findOne({
            where: {
                codigoEtiqueta: codigoEtiqueta,
                id: { [Op.ne]: Number(id) } // Excluimos el traje actual
            }
        });

        if (trajeDuplicado) {
            if (trajeDuplicado.estado === 'Baja') {
                return res.status(400).json({
                    msg: `El código '${codigoEtiqueta}' ya pertenece a un traje que fue dado de baja. No podés usarlo.`
                });
            }
            return res.status(400).json({
                msg: `El código '${codigoEtiqueta}' ya está siendo usado por otro traje activo.`
            });
        }

        const traje = await Traje.findByPk(id);
        if (!traje) return res.status(404).json({ mensaje: 'Traje no encontrado' });

        // Si no viene la cantidad, se conserva la que tiene
        if (cantidad !== undefined) {
            const errorCantidad = validarCantidad(cantidad);
            if (errorCantidad) return res.status(400).json({ ok: false, msg: errorCantidad });
        }

        const { error: errorCatalogo, valores } = await validarCatalogos({ categoria, color });
        if (errorCatalogo) return res.status(400).json({ ok: false, msg: errorCatalogo });

        // Actualizamos en Postgre
        await traje.update({ codigoEtiqueta, talle, ...valores, cantidad: cantidad === undefined ? undefined : Number(cantidad), precioAlquilerBase });

        //Registramos el Log en Mongo
        await Log.create({
            accion: 'ACTUALIZAR_TRAJE',
            descripcion: `Se actualizó el traje con ID: ${id}`,
            metadata: { trajeId: id }
        });

        res.json({ ok: true, mensaje: 'Traje actualizado', traje });
    } catch (error) {
        console.error('Error al actualizar el traje:', error);
        res.status(500).json({ ok: false, error: 'Error al actualizar' })
    }
};

// El estado no se edita desde acá: la baja tiene su propia ruta, que controla las reservas.
const CAMPOS_EDITABLES = ['codigoEtiqueta', 'talle', 'color', 'categoria', 'cantidad', 'precioAlquilerBase'];

export const actualizarParcialTraje = async (req: Request, res: Response) => {
    try {
        const id = Number(req.params.id);
        const traje = await Traje.findByPk(id);

        if (!traje) return res.status(404).json({ ok: false, mensaje: 'No existe el traje' });

        // Solo actualizamos los campos editables que vienen en el body
        const cambios = Object.fromEntries(
            Object.entries(req.body ?? {}).filter(([campo]) => CAMPOS_EDITABLES.includes(campo))
        );
        if (Object.keys(cambios).length === 0) {
            return res.status(400).json({ ok: false, mensaje: 'No se envió ningún campo editable.' });
        }
        const errorCantidad = 'cantidad' in cambios ? validarCantidad(cambios.cantidad) : null;
        if (errorCantidad) return res.status(400).json({ ok: false, msg: errorCantidad });

        const { error: errorCatalogo, valores } = await validarCatalogos(cambios);
        if (errorCatalogo) return res.status(400).json({ ok: false, msg: errorCatalogo });

        await traje.update({ ...cambios, ...valores });

        await Log.create({
            accion: 'ACTUALIZAR_PARCIAL_TRAJE',
            descripcion: `Se actualizaron algunos campos del traje con ID: ${id}`,
            metadata: { trajeId: id, camposCambiados: Object.keys(cambios) }
        });

        res.json({ ok: true, mensaje: 'Traje actualizado (parcial)', traje });
    } catch (error) {
        console.error('Error al actualizar parcialmente el traje:', error);
        res.status(500).json({ ok: false, error: 'Error al actualizar parcialmente' })
    }

}

export const eliminarTraje = async (req: Request, res: Response) => {
    try {
        const id = Number(req.params.id);
        const traje = await Traje.findByPk(id);

        if (!traje) return res.status(404).json({ mensaje: 'No existe el traje' });

        // Lógica para verificar si el traje tiene reservas activas (pendientes o retirados)
        const reservasActivas = await Reserva.count({
            where: {
                trajeId: id,
                activo: true, // Que no estén borradas lógicamente
                estado: {
                    [Op.in]: [EstadoReserva.PENDIENTE, EstadoReserva.RETIRADO]
                }
            }
        });

        // Si hay reservas pendientes, impedimos el borrado
        if (reservasActivas > 0) {
            return res.status(400).json({
                ok: false,
                mensaje: 'No se puede eliminar: El traje tiene reservas pendientes o está alquilado.'
            });
        }

        // BORRADO LÓGICO: Cambiamos el estado en lugar de usar destroy()
        await traje.update({ estado: EstadoTraje.BAJA });

        //Registramos el log en mongo
        await Log.create({
            accion: 'ELIMINAR_TRAJE_LÓGICO',
            descripcion: `Se dio de baja el traje con ID: ${id}`,
            metadata: { trajeId: id }
        });

        res.json({ ok: true, mensaje: 'Traje dado de baja correctamente' });
    } catch (error) {
        console.error('Error al dar de baja el traje:', error);
        res.status(500).json({ ok: false, error: 'Error al dar de baja el traje' });
    }
};


