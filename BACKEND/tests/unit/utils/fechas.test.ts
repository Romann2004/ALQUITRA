import { aFechaISO, hoyArgentina, normalizarFechaSoloDia, sumarDias, sumarMeses } from '../../../src/utils/fechas';

describe('hoyArgentina', () => {
    // Argentina está 3 horas detrás de UTC: entre las 21 h y la medianoche, los días no coinciden.
    test.each([
        ['mediodía', '2026-08-10T15:00:00Z', '2026-08-10'],
        ['20:59', '2026-08-10T23:59:00Z', '2026-08-10'],
        ['21:00', '2026-08-11T00:00:00Z', '2026-08-10'],
        ['23:59', '2026-08-11T02:59:00Z', '2026-08-10'],
        ['medianoche', '2026-08-11T03:00:00Z', '2026-08-11'],
        ['22 h de fin de mes', '2026-09-01T01:00:00Z', '2026-08-31'],
        ['22 h de fin de año', '2027-01-01T01:00:00Z', '2026-12-31'],
    ])('a la hora %s devuelve el día de Argentina', (_hora, instante, esperado) => {
        expect(aFechaISO(hoyArgentina(new Date(instante)))).toBe(esperado);
    });
});

describe('normalizarFechaSoloDia y aFechaISO', () => {
    test('no corren el día al leer un texto AAAA-MM-DD', () => {
        expect(normalizarFechaSoloDia('2026-08-01').getDate()).toBe(1);
        expect(aFechaISO('2026-08-01')).toBe('2026-08-01');
    });

    test('ignoran la hora que venga en el texto', () => {
        expect(aFechaISO('2026-08-01T03:00:00.000Z')).toBe('2026-08-01');
    });
});

describe('sumarDias', () => {
    test('cruza de mes y de año', () => {
        expect(aFechaISO(sumarDias(normalizarFechaSoloDia('2026-12-30'), 3))).toBe('2027-01-02');
        expect(aFechaISO(sumarDias(normalizarFechaSoloDia('2026-03-01'), -1))).toBe('2026-02-28');
    });
});

describe('sumarMeses', () => {
    test.each([
        ['2026-05-15', 1, '2026-06-15'],
        ['2026-01-31', 1, '2026-02-28'],
        ['2028-01-31', 1, '2028-02-29'],
        ['2026-12-31', 1, '2027-01-31'],
        ['2026-03-31', -1, '2026-02-28'],
    ])('%s más %i mes(es) es %s', (fecha, meses, esperado) => {
        expect(aFechaISO(sumarMeses(normalizarFechaSoloDia(fecha), meses))).toBe(esperado);
    });
});
