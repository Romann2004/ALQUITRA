import { Request, Response, NextFunction } from 'express';
import { env } from '../config/env';

// La tarea diaria no tiene usuario: Vercel se identifica mandando CRON_SECRET.
// Sin una clave configurada, la ruta queda cerrada.
const validarCron = (req: Request, res: Response, next: NextFunction) => {
    if (!env.cronSecret || req.headers['authorization'] !== `Bearer ${env.cronSecret}`) {
        return res.status(401).json({ msg: 'Acceso denegado' });
    }
    next();
};

export default validarCron;
