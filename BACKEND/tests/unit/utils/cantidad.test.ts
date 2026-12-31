import { validarCantidad } from '../../../src/utils/cantidad';

test.each([1, 25, '3'])('acepta %p', (cantidad) => {
    expect(validarCantidad(cantidad)).toBeNull();
});

test.each([0, -1, 1.5, '0', '-2', '', ' ', 'dos', NaN, Infinity, null, undefined, true, []])('rechaza %p', (cantidad) => {
    expect(validarCantidad(cantidad)).toBe('La cantidad debe ser un número entero de 1 o más.');
});
