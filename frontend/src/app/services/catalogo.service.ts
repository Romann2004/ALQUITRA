import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export type TipoCatalogo = 'categorias' | 'colores';

export interface ElementoCatalogo {
  id: number;
  nombre: string;
  hex?: string; // solo los colores
}

// Categorías y colores de los trajes: los comparten todas las computadoras y celulares.
@Injectable({ providedIn: 'root' })
export class CatalogoService {
  constructor(private http: HttpClient) {}

  listar(tipo: TipoCatalogo): Observable<ElementoCatalogo[]> {
    return this.http.get<{ datos: ElementoCatalogo[] }>(this.url(tipo)).pipe(map((res) => res.datos));
  }

  crear(tipo: TipoCatalogo, elemento: { nombre: string; hex?: string }): Observable<ElementoCatalogo> {
    return this.http.post<{ dato: ElementoCatalogo }>(this.url(tipo), elemento).pipe(map((res) => res.dato));
  }

  eliminar(tipo: TipoCatalogo, id: number): Observable<unknown> {
    return this.http.delete(`${this.url(tipo)}/${id}`);
  }

  private url(tipo: TipoCatalogo): string {
    return `${environment.endpoint}api/${tipo}`;
  }
}
