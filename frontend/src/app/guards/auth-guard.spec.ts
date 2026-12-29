import { TestBed } from '@angular/core/testing';
import { Component } from '@angular/core';
import { provideRouter, Router } from '@angular/router';

import { authGuard, sinSesionGuard } from './auth-guard';

@Component({ template: '' })
class Vacio {}

describe('guardas de sesión', () => {
  let router: Router;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'login', component: Vacio, canActivate: [sinSesionGuard] },
          { path: 'dashboard', component: Vacio, canActivate: [authGuard] },
          { path: 'reservas', component: Vacio, canActivate: [authGuard] },
        ]),
      ],
    });
    router = TestBed.inject(Router);
  });

  afterEach(() => sessionStorage.clear());

  it('sin sesión, debería llevar al login', async () => {
    await router.navigateByUrl('/reservas');
    expect(router.url).toBe('/login');
  });

  it('con sesión, debería abrir la página pedida', async () => {
    sessionStorage.setItem('token', 'x');
    await router.navigateByUrl('/reservas');
    expect(router.url).toBe('/reservas');
  });

  it('con sesión, el login debería llevar al dashboard', async () => {
    sessionStorage.setItem('token', 'x');
    await router.navigateByUrl('/login');
    expect(router.url).toBe('/dashboard');
  });
});
