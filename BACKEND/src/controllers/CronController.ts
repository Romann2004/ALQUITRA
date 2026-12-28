import { Request, Response } from 'express';
import { revisarTransicionesAutomaticas } from '../jobs/revisionAutomaticaReservas';

export const ejecutarRevisionReservas = async (req: Request, res: Response) => {
    try {
        const actualizadas = await revisarTransicionesAutomaticas();
        res.json({ ok: true, actualizadas });
    } catch (error) {
        console.error('Error en la revisión automática de estados de reservas:', error);
        res.status(500).json({ ok: false, msg: 'Error en la revisión automática de reservas' });
    }
};
