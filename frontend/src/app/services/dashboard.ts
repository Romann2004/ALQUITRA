import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class DashboardService {
  private apiUrl = `${environment.endpoint}api/dashboard/stats`;

  constructor(private http: HttpClient) { }

  getStats(): Observable<any> {
    return this.http.get(this.apiUrl);
  }
}
