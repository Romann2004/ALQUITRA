// frontend/src/app/app.ts
import { Component, inject, OnInit, signal, ViewChild, TemplateRef } from '@angular/core';
import { BreakpointObserver } from '@angular/cdk/layout';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { AuthService } from './services/auth.service';
import { MatDialog } from '@angular/material/dialog'; // 1. Importamos el servicio de modales

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
  standalone: false,
  styleUrl: './app.css'
})
export class App implements OnInit {
  // 2. Capturamos la referencia del modal de confirmación
  @ViewChild('logoutDialog') logoutDialog!: TemplateRef<any>;

  mostrarMenu: boolean = false;
  isDarkMode: boolean = false; 
  protected readonly title = signal('frontend');

  // En el celular el menú queda oculto y se abre por encima. Mismo corte que en styles.css.
  protected readonly esCelular = toSignal(
    inject(BreakpointObserver).observe('(max-width: 767.98px)').pipe(map((estado) => estado.matches)),
    { initialValue: false }
  );
  protected readonly menuAbierto = signal(false);
  
  constructor(
    private authService: AuthService,
    private dialog: MatDialog // 3. Inyectamos el servicio en el constructor
  ) {}

  ngOnInit() {
    const temaGuardado = localStorage.getItem('theme');
    if (temaGuardado === 'dark') {
      this.isDarkMode = true;
      this.aplicarClaseTema();
    }

    this.authService.isLoggedIn$.subscribe(res => {
      this.mostrarMenu = res;

      // Acá no se redirige. Al abrir o recargar lo resuelven las guardas de las rutas, y al
      // cerrar la sesión, AuthService. Navegar también desde acá pisaba la página pedida.
      if (!res) this.dialog.closeAll(); // si la sesión venció con un formulario abierto
    });
  }

  toggleDarkMode() {
    this.isDarkMode = !this.isDarkMode;
    this.aplicarClaseTema();
  }

  private aplicarClaseTema() {
    if (this.isDarkMode) {
      document.documentElement.classList.add('dark-theme');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark-theme');
      localStorage.setItem('theme', 'light');
    }
  }

  // 4. MODIFICADO: Ahora el botón del menú abre primero el diálogo de confirmación
  logout() {
    this.dialog.open(this.logoutDialog, {
      width: '400px',
      backdropClass: 'blur-backdrop', // <-- Reutilizamos el desenfoque global robusto
      autoFocus: false
    });
  }

  // 5. NUEVO MÉTODO: Se ejecuta solo si el usuario presiona "Salir" en el modal
  confirmarLogout() {
    this.dialog.closeAll(); // Cerramos el modal flotante
    this.authService.logout(); // Limpiamos la sesión definitivamente a través del servicio
  }
}