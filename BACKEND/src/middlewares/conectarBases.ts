import { Request, Response, NextFunction } from 'express';
import { connectMongo } from '../config/db';

// En Vercel no hay un arranque único del servidor: la conexión se asegura en cada pedido
// (y se reutiliza si ya existe). PostgreSQL no lo necesita, Sequelize conecta solo.
const conectarBases = async (req: Request, res: Response, next: NextFunction) => {
    try {
        await connectMongo();
    } catch (error) {
        console.error('No se pudo conectar a MongoDB:', error);
        return res.status(503).json({ ok: false, msg: 'El sistema no está disponible en este momento.' });
    }
    next();
};

export default conectarBases;
