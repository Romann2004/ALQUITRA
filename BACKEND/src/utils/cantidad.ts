// Las unidades se cuentan de a una: se rechazan cero, negativos, decimales y textos.
export const validarCantidad = (cantidad: unknown): string | null => {
  const esNumero = typeof cantidad === 'number' || (typeof cantidad === 'string' && cantidad.trim() !== '');
  if (!esNumero || !Number.isSafeInteger(Number(cantidad)) || Number(cantidad) < 1) {
    return 'La cantidad debe ser un número entero de 1 o más.';
  }
  return null;
};
