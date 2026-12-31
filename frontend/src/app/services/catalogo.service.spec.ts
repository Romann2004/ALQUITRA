import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { CatalogoService } from './catalogo.service';
import { environment } from '../../environments/environment';

describe('CatalogoService', () => {
  let service: CatalogoService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(CatalogoService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('debería listar, crear y eliminar en la ruta de cada catálogo', () => {
    let lista: unknown;
    service.listar('colores').subscribe((res) => (lista = res));
    http.expectOne(`${environment.endpoint}api/colores`).flush({ ok: true, datos: [{ id: 1, nombre: 'Negro' }] });
    expect(lista).toEqual([{ id: 1, nombre: 'Negro' }]);

    service.crear('categorias', { nombre: 'Gala' }).subscribe();
    const alta = http.expectOne(`${environment.endpoint}api/categorias`);
    expect(alta.request.method).toBe('POST');
    alta.flush({ ok: true, dato: { id: 2, nombre: 'Gala' } });

    service.eliminar('categorias', 2).subscribe();
    expect(http.expectOne(`${environment.endpoint}api/categorias/2`).request.method).toBe('DELETE');
  });
});
