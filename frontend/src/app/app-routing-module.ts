import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { Login } from './components/login/login';
import { GestionTrajesComponent } from './components/gestion-trajes/gestion-trajes.component';
import { authGuard, sinSesionGuard } from './guards/auth-guard';
import { GestionClientes } from './components/gestion-clientes/gestion-clientes';
import { ListadoReservas } from './components/listado-reservas/listado-reservas';

const routes: Routes = [
  { path: 'login', component: Login, canActivate: [sinSesionGuard] },
  {
    path: 'dashboard',
    canActivate: [authGuard],
    loadChildren: () => import('./components/dashboard/dashboard-module').then(m => m.DashboardModule)
  },
  { 
    path: 'gestion-trajes',
    component: GestionTrajesComponent,
    canActivate: [authGuard]  
  },
  { path: 'gestion-clientes', component: GestionClientes, canActivate: [authGuard] },
  { path: 'reservas', component: ListadoReservas, canActivate: [authGuard] },
  
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  { path: '**', redirectTo: 'dashboard' }
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }
