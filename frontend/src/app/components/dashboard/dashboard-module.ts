import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { NgApexchartsModule } from 'ng-apexcharts';
import { Dashboard } from './dashboard';

// Va en un módulo aparte para que la librería de gráficos se descargue
// recién al entrar al dashboard, y no en la carga inicial.
@NgModule({
  declarations: [Dashboard],
  imports: [
    CommonModule,
    RouterModule.forChild([{ path: '', component: Dashboard }]),
    MatButtonModule,
    MatCardModule,
    MatDialogModule,
    MatIconModule,
    NgApexchartsModule
  ]
})
export class DashboardModule { }
