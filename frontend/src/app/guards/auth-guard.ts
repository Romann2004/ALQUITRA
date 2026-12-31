import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';


export const authGuard: CanActivateFn = (route, state) => {
  const router = inject(Router);
  const token = sessionStorage.getItem('token')

  if (token) {
    return true; // Puede pasar
  } else {
    return router.createUrlTree(['/login']); // Lo devuelve al login
  }
};

// El login es solo para quien todavía no ingresó
export const sinSesionGuard: CanActivateFn = () =>
  sessionStorage.getItem('token') ? inject(Router).createUrlTree(['/dashboard']) : true;
