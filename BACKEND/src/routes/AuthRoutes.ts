import { Router } from 'express';
import { registrarUsuario } from '../controllers/AuthControllers';

// El login es público y está en app.ts. Todas las rutas de esta carpeta exigen sesión:
// el control se aplica una sola vez, en app.ts.
const router = Router();

router.post('/register', registrarUsuario);

export default router;
