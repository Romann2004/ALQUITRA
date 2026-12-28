import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';

const validateToken = (req: Request, res: Response, next: NextFunction) => {
    const headerToken = req.headers['authorization'];

    // ¿Tiene el token en el header? (Viene como 'Bearer <token>')
    if (headerToken != undefined && headerToken.startsWith('Bearer ')) {
        try {
            const bearerToken = headerToken.slice(7); // Elimina 'Bearer ' para obtener solo el token
            
            jwt.verify(bearerToken, env.jwtSecret, { algorithms: ['HS256'] });

            next(); // El token es válido, puede pasar al controlador            
        } catch (error) {
            res.status(401).json({ msg: 'Token no válido' });
        }
    } else {
        res.status(401).json({ msg: 'Acceso denegado' });
    }
}

export default validateToken;