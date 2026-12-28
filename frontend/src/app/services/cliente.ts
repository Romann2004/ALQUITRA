import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class Cliente {
  private apiUrl = `${environment.endpoint}api/clientes`;

  constructor(private http: HttpClient) { }

  getClientes(): Observable<any> {
    return this.http.get(this.apiUrl);
  }
  
  getCliente(id: number): Observable<any> {
    return this.http.get(`${this.apiUrl}/${id}`);
  }

  postCliente(cliente: any): Observable<any> {
    return this.http.post(this.apiUrl, cliente);
  }

  putCliente(id: number, cliente: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/${id}`, cliente);
  }

  patchCliente(id: number, cambios: any): Observable<any> {
    return this.http.patch(`${this.apiUrl}/${id}`, cambios);
  }

  deleteCliente(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`);
  }
}