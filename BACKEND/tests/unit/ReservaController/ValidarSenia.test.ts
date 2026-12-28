import { validarSenia } from '../../../src/controllers/ReservaController';

// El tope de la seña (la mitad del monto total) se prueba en postReserva.test.ts,
// porque depende del precio y la cantidad.
describe('validarSenia', () => {

    // --- CASO 1: Seña negativa ---
    test('debería rechazar si la seña es negativa', () => {
        expect(validarSenia(-100)).toBe('La seña no puede ser negativa.');
    });

    // --- CASO 2: Seña válida, en cero o no enviada ---
    test.each([[5000], [0], [undefined]])('debería aceptar una seña de %p', (senia) => {
        expect(validarSenia(senia)).toBeNull();
    });
});
