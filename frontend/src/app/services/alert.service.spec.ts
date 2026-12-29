import Swal from 'sweetalert2';
import { vi } from 'vitest';
import { AlertService } from './alert.service';

describe('AlertService', () => {
  beforeEach(() => {
    // jsdom no implementa matchMedia
    vi.stubGlobal('matchMedia', () => ({ addEventListener: vi.fn(), matches: false }));
  });

  afterEach(() => {
    Swal.close();
    vi.unstubAllGlobals();
  });

  it('no debería frenar el aviso al pasar el mouse por encima', () => {
    new AlertService().mostrarExito('Guardado');
    const aviso = Swal.getPopup()!;
    expect(aviso.textContent).toContain('Guardado');

    aviso.dispatchEvent(new MouseEvent('mouseenter'));
    aviso.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    expect(Swal.isTimerRunning()).toBe(true);
  });

  it('debería dejar los errores más tiempo que los éxitos', () => {
    const servicio = new AlertService();
    servicio.mostrarExito('Guardado');
    const exito = Swal.getTimerLeft()!;
    servicio.mostrarError('Falló');
    expect(Swal.getTimerLeft()!).toBeGreaterThan(exito);
  });
});
