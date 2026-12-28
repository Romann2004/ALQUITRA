import { Router } from "express";
import { postReserva, updateReserva, updateEstadoReserva, getReservas, deleteReserva } from "../controllers/ReservaController";

const router = Router();

router.post('/', postReserva);
router.get('/', getReservas);
router.put('/:id', updateReserva);
router.patch('/:id/estado', updateEstadoReserva);
router.delete('/:id', deleteReserva);
export default router;

