import { Router } from 'express';
import { getClientes, postCliente, getClienteById, putCliente, deleteCliente, patchCliente } from '../controllers/ClienteController';

const router = Router();

router.get('/', getClientes);
router.post('/', postCliente);
router.get('/:id', getClienteById);
router.put('/:id', putCliente);
router.patch('/:id', patchCliente);
router.delete('/:id', deleteCliente);

export default router;