import { Router } from 'express';
import { categorias, colores } from '../controllers/CatalogoController';

const crearRutas = (controlador: typeof categorias) => {
    const router = Router();
    router.get('/', controlador.listar);
    router.post('/', controlador.crear);
    router.delete('/:id', controlador.eliminar);
    return router;
};

export const categoriasRoutes = crearRutas(categorias);
export const coloresRoutes = crearRutas(colores);
