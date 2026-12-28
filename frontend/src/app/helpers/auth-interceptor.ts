import { HttpErrorResponse, HttpEvent, HttpHandler, HttpInterceptor, HttpRequest } from '@angular/common/http';
import { Injectable, Injector } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { AuthService } from '../services/auth.service';

@Injectable()
export class authInterceptor implements HttpInterceptor {
  // AuthService usa HttpClient, y HttpClient usa este interceptor: por eso no se
  // inyecta directo, sino que se pide recién cuando hace falta.
  constructor(private injector: Injector) {}

  intercept(request: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    const token = sessionStorage.getItem('token');

    if (token) {
      request = request.clone({
        setHeaders: {
          Authorization: `Bearer ${token}`
        }
      });
    }

    return next.handle(request).pipe(
      tap({
        error: (error: HttpErrorResponse) => {
          // La sesión venció o ya no es válida: se vuelve al login
          if (error.status === 401) this.injector.get(AuthService).logout();
        }
      })
    );
  }
};
