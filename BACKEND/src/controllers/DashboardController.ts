import { Request, Response } from 'express';
import { Traje } from '../models/Traje';
import Reserva from '../models/Reserva'; 
import Cliente from '../models/Cliente'; 
import { Op } from 'sequelize';          
import { sequelize } from '../config/db';
import { EstadoTraje, EstadoReserva } from '../models/Enums'; 
import { aFechaISO, hoyArgentina } from '../utils/fechas';

export const getDashboardStats = async (req: Request, res: Response) => {
try {
        // Todo se cuenta en unidades: un traje cargado con cantidad 6 son 6 unidades.
        const [total, alquilados] = await Promise.all([
            Traje.sum('cantidad', { 
                where: {
                    estado: { [Op.ne]: EstadoTraje.BAJA } // Excluimos las Bajas del conteo total
                }
             }).then(val => Number(val) || 0), 
            Reserva.sum('cantidad', {
                where: { 
                    estado: EstadoReserva.RETIRADO,
                    activo: true
                }
            }).then(val => Number(val) || 0)
        ]);

        // El gráfico cubre seis meses completos: el actual y los cinco anteriores
        const hoy = hoyArgentina();
        const inicioBusqueda = new Date(hoy.getFullYear(), hoy.getMonth() - 5, 1);
        const finBusqueda = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0);

        // Histórico mensual para el gráfico
        const reservasRecientes = await Reserva.findAll({
            where: {
                activo: true, // Solo reservas activas
                fechaRetiro: {
                    [Op.gte]: aFechaISO(inicioBusqueda),
                    [Op.lte]: aFechaISO(finBusqueda)
                }
            },
            include: [
                {model: Cliente, attributes: ['nombre']},
                {model: Traje, attributes: ['categoria', 'talle', 'color']}
            ],
            order: [['fechaRetiro', 'DESC']]
        });

        // Últimos 4 alquileres con sus relaciones
        const ultimasReservas = await Reserva.findAll({
            where: { activo: true },
            limit: 4,
            order: [['id', 'DESC']], 
            include: [
                { model: Cliente, attributes: ['id', 'nombre'] },
                { model: Traje, attributes: ['id', 'categoria', 'color', 'talle'] }
            ]
        });

        // --- SOLUCIÓN PARA POSTGRESQL (GROUP BY) ---
        // 1. Conseguimos los IDs agrupados de forma pura y limpia
        const topReservas = await Reserva.findAll({
            where: { activo: true }, // Solo reservas activas
            attributes: [
                'clienteId',
                [sequelize.fn('COUNT', sequelize.col('id')), 'totalAlquileres']
            ],
            group: ['clienteId'],
            order: [[sequelize.fn('COUNT', sequelize.col('id')), 'DESC']],
            limit: 3,
            raw: true
        });

        // 2. Mapeamos los IDs para traer los nombres en paralelo sin romper la consulta
        const clientesFieles = await Promise.all(
            topReservas.map(async (item: any) => {
                const cliente = await Cliente.findByPk(item.clienteId, { attributes: ['nombre'] });
                return {
                    id: item.clienteId,
                    nombre: cliente ? (cliente as any).nombre : 'Cliente Anónimo',
                    totalAlquileres: parseInt(item.totalAlquileres, 10) || 0
                };
            })
        );

        // Procesamiento del mapa de meses
        const nombresMeses = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
        // Clave AAAA-MM, tomada del texto de la fecha para no pasar por zonas horarias
        const historicoMap = new Map<string, number>();

        for (let i = 5; i >= 0; i--) {
            const mes = new Date(hoy.getFullYear(), hoy.getMonth() - i, 1);
            historicoMap.set(aFechaISO(mes).slice(0, 7), 0);
        }

        reservasRecientes.forEach((reserva: any) => {
            const mes = reserva.fechaRetiro.slice(0, 7);
            if (historicoMap.has(mes)) historicoMap.set(mes, historicoMap.get(mes)! + 1);
        });

        res.json({
            ok: true,
            stats: {
                totalTrajes: total,
                disponibles: Math.max(0, total - alquilados),
                alquilados
            },
            historico: {
                categorias: [...historicoMap.keys()].map((mes) => nombresMeses[Number(mes.slice(5)) - 1]),
                datos: [...historicoMap.values()],
                rawReservas: reservasRecientes 
            },
            ultimasReservas,
            clientesFieles
        });

    } catch (error) {
        console.error("Error crítico en Dashboard:", error);
        res.status(500).json({ ok: false, msg: 'Error al obtener estadísticas' });
    }
};
