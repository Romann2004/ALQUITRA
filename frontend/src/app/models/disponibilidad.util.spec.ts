import { estadoDelDia, reservasDelMes } from './disponibilidad.util';

const reservas = [
  { fechaRetiro: '2027-01-10', fechaDevolucion: '2027-01-12', cantidad: 2 },
  { fechaRetiro: '2027-01-12', fechaDevolucion: '2027-01-14', cantidad: 1 },
];
const dia = (d: number) => new Date(2027, 0, d);

describe('estadoDelDia', () => {
  it('debería distinguir días libres, con unidades y sin unidades', () => {
    expect(estadoDelDia(dia(9), reservas, 3)).toBe('libre');
    expect(estadoDelDia(dia(10), reservas, 3)).toBe('parcial');
    expect(estadoDelDia(dia(12), reservas, 3)).toBe('completo'); // coinciden las dos: 2 + 1
    expect(estadoDelDia(dia(15), reservas, 3)).toBe('libre');
  });

  it('debería contar el día de la devolución como ocupado', () => {
    expect(estadoDelDia(dia(14), reservas, 1)).toBe('completo');
  });
});

describe('reservasDelMes', () => {
  it('debería incluir una reserva que empieza un año y termina el otro', () => {
    const larga = [{ fechaRetiro: '2026-11-20', fechaDevolucion: '2027-02-05', cantidad: 1 }];
    for (const mes of [new Date(2026, 10, 1), new Date(2026, 11, 1), new Date(2027, 0, 1), new Date(2027, 1, 1)]) {
      expect(reservasDelMes(mes, larga)).toEqual(larga);
    }
    expect(reservasDelMes(new Date(2027, 2, 1), larga)).toEqual([]);
    expect(reservasDelMes(new Date(2026, 9, 1), larga)).toEqual([]);
  });
});
