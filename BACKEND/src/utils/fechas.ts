// Utilidades de fechas compartidas (sin hora, solo día) para evitar desfases de zona horaria.
// Un "día" se representa como un Date a las 00:00 en la zona del servidor, sea cual sea.

export const ZONA_ARGENTINA = 'America/Argentina/Buenos_Aires';

export const normalizarFechaSoloDia = (fecha: string | Date): Date => {
  if (fecha instanceof Date) {
    return new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate());
  }

  const [anio, mes, dia] = fecha.slice(0, 10).split('-').map(Number);
  return new Date(anio, mes - 1, dia);
};

// El día de hoy en Argentina. Usar siempre esta función y no `new Date()`: en la nube el
// servidor está en UTC, donde desde las 21 h de Argentina ya es "mañana".
export const hoyArgentina = (ahora: Date = new Date()): Date => {
  // El formato en-CA devuelve AAAA-MM-DD
  const dia = new Intl.DateTimeFormat('en-CA', {
    timeZone: ZONA_ARGENTINA,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(ahora);
  return normalizarFechaSoloDia(dia);
};

// AAAA-MM-DD, como se guarda en la base.
export const aFechaISO = (fecha: string | Date): string => {
  const d = normalizarFechaSoloDia(fecha);
  const mes = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mes}-${dia}`;
};

export const sumarDias = (fecha: Date, dias: number): Date => {
  const resultado = new Date(fecha);
  resultado.setDate(resultado.getDate() + dias);
  return resultado;
};

// Si el mes de destino es más corto, usa su último día (31/01 + 1 mes = 28/02).
export const sumarMeses = (fecha: Date, meses: number): Date => {
  const ultimoDia = new Date(fecha.getFullYear(), fecha.getMonth() + meses + 1, 0).getDate();
  return new Date(fecha.getFullYear(), fecha.getMonth() + meses, Math.min(fecha.getDate(), ultimoDia));
};
