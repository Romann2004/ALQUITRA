export const LARGO_MINIMO_CLAVE = 8;

export const validarCredenciales = (username: unknown, password: unknown): string | null => {
    if (typeof username !== 'string' || !username.trim()) {
        return 'El nombre de usuario es obligatorio.';
    }
    if (typeof password !== 'string' || password.length < LARGO_MINIMO_CLAVE) {
        return `La contraseña debe tener al menos ${LARGO_MINIMO_CLAVE} caracteres.`;
    }
    return null;
};
