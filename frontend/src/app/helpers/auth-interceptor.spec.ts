import { TestBed } from '@angular/core/testing';
import { HTTP_INTERCEPTORS, HttpClient } from '@angular/common/http';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { vi } from 'vitest';

import { authInterceptor } from './auth-interceptor';
import { AuthService } from '../services/auth.service';

describe('authInterceptor', () => {
  let http: HttpClient;
  let servidor: HttpTestingController;
  const authServiceSpy = { logout: vi.fn() };

  beforeEach(() => {
    authServiceSpy.logout.mockClear();
    sessionStorage.setItem('token', 'token-de-prueba');
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [
        { provide: HTTP_INTERCEPTORS, useClass: authInterceptor, multi: true },
        { provide: AuthService, useValue: authServiceSpy }
      ]
    });
    http = TestBed.inject(HttpClient);
    servidor = TestBed.inject(HttpTestingController);
  });

  afterEach(() => sessionStorage.clear());

  it('agrega el token a los pedidos', () => {
    http.get('/api/trajes').subscribe();
    const pedido = servidor.expectOne('/api/trajes');
    expect(pedido.request.headers.get('Authorization')).toBe('Bearer token-de-prueba');
    pedido.flush({});
    expect(authServiceSpy.logout).not.toHaveBeenCalled();
  });

  it('cierra la sesión si el backend responde 401', () => {
    http.get('/api/trajes').subscribe({ error: () => {} });
    servidor.expectOne('/api/trajes').flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(authServiceSpy.logout).toHaveBeenCalled();
  });

  it('no cierra la sesión por otros errores', () => {
    http.get('/api/trajes').subscribe({ error: () => {} });
    servidor.expectOne('/api/trajes').flush({}, { status: 500, statusText: 'Error' });
    expect(authServiceSpy.logout).not.toHaveBeenCalled();
  });
});
