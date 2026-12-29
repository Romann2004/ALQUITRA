import { ChangeDetectorRef, Component, OnInit, TemplateRef, ViewChild } from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, ValidationErrors, Validators } from '@angular/forms';
import { MatTableDataSource } from '@angular/material/table';
import { MatSort } from '@angular/material/sort';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { MatCalendarCellCssClasses } from '@angular/material/datepicker';
import { Observable } from 'rxjs';
import { startWith, map } from 'rxjs/operators';
import { TalleTraje, Traje } from '../../models/traje.model';
import { TrajeService } from '../../services/traje.service';
import { AlertService } from '../../services/alert.service';
import { CatalogoService, ElementoCatalogo, TipoCatalogo } from '../../services/catalogo.service';

interface MedidaTalle {
  talle: TalleTraje | string;
  pecho: string;
  cintura: string;
  cadera: string;
  largo: string;
}

@Component({
  selector: 'app-gestion-trajes',
  standalone: false,
  templateUrl: './gestion-trajes.component.html',
  styleUrls: ['./gestion-trajes.component.css']
})
export class GestionTrajesComponent implements OnInit {
  @ViewChild('trajeDialog') trajeDialog!: TemplateRef<any>;
  @ViewChild('disponibilidadDialog') disponibilidadDialog!: TemplateRef<any>;
  @ViewChild('medidasDialog') medidasDialog!: TemplateRef<any>;
  @ViewChild('nuevoElementoDialog') nuevoElementoDialog!: TemplateRef<any>;
  @ViewChild('eliminarElementoDialog') eliminarElementoDialog!: TemplateRef<any>;
  @ViewChild(MatSort) sort!: MatSort;

  trajes: Traje[] = [];
  trajeForm: FormGroup;
  dataSource = new MatTableDataSource<Traje>([]);

  columnasVisibles: string[] = [
    'codigo',
    'categoria',
    'talle',
    'color',
    'cantidad',
    'precio',
    'disponibilidad',
    'acciones',
  ];

  modoEdicion = false;
  trajeIdEnEdicion: number | null = null;

  // Listas que vienen de la base
  catalogos: Record<TipoCatalogo, ElementoCatalogo[]> = { categorias: [], colores: [] };
  tipoCatalogo: TipoCatalogo = 'categorias'; // cuál se está editando
  nuevoNombre = '';
  nuevoHex = '#4f46e5';
  tallesDisponibles = Object.values(TalleTraje);

  filteredCategorias!: Observable<ElementoCatalogo[]>;
  filteredColores!: Observable<ElementoCatalogo[]>;

  tablaMedidas: MedidaTalle[] = [
    { talle: 'XS', pecho: '84-88', cintura: '68-72', cadera: '84-88', largo: '68-70' },
    { talle: 'S', pecho: '88-92', cintura: '72-76', cadera: '88-92', largo: '70-72' },
    { talle: 'M', pecho: '92-98', cintura: '76-82', cadera: '92-98', largo: '72-74' },
    { talle: 'L', pecho: '98-104', cintura: '82-88', cadera: '98-104', largo: '74-76' },
    { talle: 'XL', pecho: '104-110', cintura: '88-96', cadera: '104-110', largo: '76-78' },
    { talle: 'XXL', pecho: '110-118', cintura: '96-104', cadera: '110-118', largo: '78-80' },
  ];

  trajeSeleccionado: Traje | null = null;
  reservasDisponibilidad: Array<{
    fechaRetiro: string;
    fechaDevolucion: string;
    cantidad: number;
    cliente?: { nombre: string };
    Cliente?: { nombre: string };
  }> = [];

  fechaActual = new Date();

  constructor(
    private fb: FormBuilder,
    private trajeService: TrajeService,
    private alertService: AlertService,
    private catalogoService: CatalogoService,
    private dialog: MatDialog,
    private cdr: ChangeDetectorRef
  ) {
    this.trajeForm = this.fb.group({
      codigoEtiqueta: ['', Validators.required],
      categoria: ['', [Validators.required, this.enCatalogo('categorias')]],
      talle: ['', Validators.required],
      color: ['', [Validators.required, this.enCatalogo('colores')]],
      cantidad: [1, [Validators.required, Validators.min(1)]],
      precioAlquilerBase: ['', [Validators.required, Validators.min(1)]],
    });
  }

  ngOnInit(): void {
    this.cargarCatalogo('categorias');
    this.cargarCatalogo('colores');
    this.configurarFiltro();
    this.cargarTrajes();
    this.configurarAutocompletado();
    this.configurarGeneracionCodigo();
  }

  cargarCatalogo(tipo: TipoCatalogo) {
    this.catalogoService.listar(tipo).subscribe({
      next: (lista) => {
        this.catalogos[tipo] = lista;
        this.controlDe(tipo).updateValueAndValidity(); // vuelve a filtrar y a validar
        this.cdr.markForCheck();
      },
      error: (err) => this.mostrarMensaje(err.error?.msg || 'No se pudo cargar la lista.', true),
    });
  }

  private controlDe(tipo: TipoCatalogo): AbstractControl {
    return this.trajeForm.get(tipo === 'categorias' ? 'categoria' : 'color')!;
  }

  private enCatalogo(tipo: TipoCatalogo) {
    return (control: AbstractControl): ValidationErrors | null => {
      const valor = String(control.value ?? '').trim().toLowerCase();
      if (!valor || this.catalogos[tipo].some((e) => e.nombre.toLowerCase() === valor)) return null;
      return { fueraDeLista: true };
    };
  }

  configurarAutocompletado() {
    const filtrar = (tipo: TipoCatalogo) =>
      this.controlDe(tipo).valueChanges.pipe(
        startWith(''),
        map((valor) => this.filtrarCatalogo(valor, this.catalogos[tipo]))
      );
    this.filteredCategorias = filtrar('categorias');
    this.filteredColores = filtrar('colores');
  }

  private filtrarCatalogo(valor: string | null, lista: ElementoCatalogo[]): ElementoCatalogo[] {
    const texto = (valor || '').trim().toLowerCase();
    // Con una opción ya elegida se muestra la lista completa, para poder cambiarla.
    if (lista.some((e) => e.nombre.toLowerCase() === texto)) return lista;
    return lista.filter((e) => e.nombre.toLowerCase().includes(texto));
  }

  configurarGeneracionCodigo() {
    this.trajeForm.get('categoria')?.valueChanges.subscribe(categoria => {
      // Solo autogenerar si no estamos en edición y el usuario eligió/escribió algo
      if (!this.modoEdicion && categoria && categoria.length >= 3) {
        const prefijo = categoria.substring(0, 4).toUpperCase();
        // Buscar el número más alto en trajes con este prefijo
        let maxNum = 0;
        this.trajes.forEach(t => {
          if (t.codigoEtiqueta && t.codigoEtiqueta.startsWith(prefijo + '-')) {
            const numPart = t.codigoEtiqueta.split('-')[1];
            if (numPart) {
              const num = parseInt(numPart, 10);
              if (!isNaN(num) && num > maxNum) {
                maxNum = num;
              }
            }
          }
        });
        const nextNum = (maxNum + 1).toString().padStart(3, '0');
        const currentCode = this.trajeForm.get('codigoEtiqueta')?.value;
        if (!currentCode || currentCode.startsWith(prefijo)) {
          this.trajeForm.patchValue({ codigoEtiqueta: `${prefijo}-${nextNum}` }, { emitEvent: false });
        }
      }
    });
  }

  cargarTrajes() {
    this.trajeService.getTrajes().subscribe({
      next: (res) => {
        this.trajes = (res.trajes || []).map((traje: any) => ({
          ...traje,
          cantidad: Number(traje.cantidad ?? 1),
        }));
        this.dataSource.data = this.trajes;

        // ORDENAMIENTO
        this.dataSource.sort = this.sort;
        this.dataSource.sortingDataAccessor = (item: any, property: string) => {
          switch (property) {
            case 'talle':
              const talleOrden: Record<string, number> = { XS: 1, S: 2, M: 3, L: 4, XL: 5, XXL: 6 };
              return talleOrden[String(item.talle).toUpperCase()] || 99;
            case 'precio': return Number(item.precioAlquilerBase);
            case 'cantidad': return Number(item.cantidad);
            case 'codigo': return item.codigoEtiqueta?.toLowerCase() || '';
            case 'disponibilidad': return item.estado?.toLowerCase() || '';
            default: return item[property];
          }
        };
        this.cdr.markForCheck(); // sin zone.js, la pantalla no se entera sola
      },
      error: (err) => console.error('Error al cargar trajes', err),
    });
  }

  configurarFiltro() {
    this.dataSource.filterPredicate = (data: Traje, filter: string): boolean => {
      const filtro = filter.trim().toLowerCase();
      return [
        data.codigoEtiqueta,
        data.categoria,
        data.talle,
        data.color,
        data.estado,
        data.cantidad?.toString(),
        data.precioAlquilerBase?.toString(),
      ]
        .filter(Boolean)
        .some((valor) => String(valor).toLowerCase().includes(filtro));
    };
  }

  aplicarFiltro(event: Event) {
    const filterValue = (event.target as HTMLInputElement).value;
    this.dataSource.filter = filterValue.trim().toLowerCase();
  }

  abrirFormularioTraje(traje?: Traje) {
    this.resetearFormulario();

    if (traje) {
      this.modoEdicion = true;
      this.trajeIdEnEdicion = traje.id ?? null;

      this.trajeForm.patchValue({
        codigoEtiqueta: traje.codigoEtiqueta,
        categoria: traje.categoria,
        talle: traje.talle,
        color: traje.color,
        cantidad: Number(traje.cantidad ?? 1),
        precioAlquilerBase: Number(traje.precioAlquilerBase),
      });
    }

    this.dialog.open(this.trajeDialog, {
      width: '920px',
      maxWidth: '96vw',
      maxHeight: '90vh',
      backdropClass: 'blur-backdrop',
      autoFocus: false,
    });
  }

  guardarTraje() {
    if (this.trajeForm.invalid) {
      this.trajeForm.markAllAsTouched();
      this.mostrarMensaje('Revisá los campos del formulario.', true);
      return;
    }

    const datosTraje = {
      ...this.trajeForm.getRawValue(),
      cantidad: Number(this.trajeForm.get('cantidad')?.value ?? 1),
      precioAlquilerBase: Number(this.trajeForm.get('precioAlquilerBase')?.value ?? 0),
      estado: 'Disponible', // Lógica de estado inicial
    };

    if (this.trajeIdEnEdicion) {
      this.trajeService.actualizarTraje(this.trajeIdEnEdicion, datosTraje).subscribe({
        next: () => {
          this.finalizarOperacion('Traje actualizado con éxito');
        },
        error: (err) => {
          this.mostrarMensaje(err.error?.mensaje || err.error?.msg || 'Hubo un error al actualizar.', true);
        },
      });
    } else {
      this.trajeService.crearTraje(datosTraje).subscribe({
        next: () => {
          this.finalizarOperacion('Traje creado con éxito');
        },
        error: (err) => {
          this.mostrarMensaje(err.error?.mensaje || err.error?.msg || 'Hubo un error al guardar.', true);
        },
      });
    }
  }

  eliminarTraje(id: number) {
    this.alertService.confirmarAccion(
      '¿Eliminar traje?',
      'Esta acción no se puede deshacer.'
    ).then((confirmado) => {
      if (confirmado) {
        this.trajeService.eliminarTraje(id).subscribe({
          next: () => {
            this.mostrarMensaje('Traje eliminado con éxito');
            this.cargarTrajes();
          },
          error: (err) => {
            this.mostrarMensaje(err.error?.mensaje || err.error?.msg || 'Ocurrió un error al eliminar', true);
          }
        });
      }
    });
  }

  finalizarOperacion(mensaje: string) {
    this.mostrarMensaje(mensaje);
    this.cargarTrajes();
    this.cerrarFormulario();
  }

  cerrarFormulario() {
    this.dialog.closeAll();
    this.resetearFormulario();
  }

  resetearFormulario() {
    this.trajeForm.reset({
      codigoEtiqueta: '',
      categoria: '',
      talle: '',
      color: '',
      cantidad: 1,
      precioAlquilerBase: '',
    });
    this.modoEdicion = false;
    this.trajeIdEnEdicion = null;
    this.fechaActual = new Date();
  }

  // ==========================================
  // CALENDARIO DATECLASS Y MEDIDAS
  // ==========================================

  dateClass() {
    return (date: Date): MatCalendarCellCssClasses => {
      const d = new Date(date);
      d.setHours(0, 0, 0, 0);

      const isReserved = this.reservasDisponibilidad.some(r => {
        // Al agregar T00:00:00 forzamos a que se interprete en la zona horaria local
        const fInicio = new Date(r.fechaRetiro + 'T00:00:00');
        const fFin = new Date(r.fechaDevolucion + 'T00:00:00');
        fInicio.setHours(0, 0, 0, 0);
        fFin.setHours(0, 0, 0, 0);
        return d >= fInicio && d <= fFin;
      });

      return isReserved ? 'reserved-date' : '';
    };
  }

  dialogRefNuevoElemento?: MatDialogRef<unknown>;

  abrirNuevoElemento(tipo: TipoCatalogo) {
    this.tipoCatalogo = tipo;
    this.nuevoNombre = '';
    this.nuevoHex = '#4f46e5';
    this.dialogRefNuevoElemento = this.dialog.open(this.nuevoElementoDialog, {
      width: '400px',
      backdropClass: 'blur-backdrop',
    });
  }

  guardarNuevoElemento() {
    const tipo = this.tipoCatalogo;
    const nombre = this.nuevoNombre.trim();
    if (!/^[\p{L}\s]{1,50}$/u.test(nombre)) {
      this.mostrarMensaje('Escribí un nombre con letras y espacios.', true);
      return;
    }

    const elemento = tipo === 'colores' ? { nombre, hex: this.nuevoHex } : { nombre };
    this.catalogoService.crear(tipo, elemento).subscribe({
      next: (creado) => {
        this.catalogos[tipo] = [...this.catalogos[tipo], creado].sort((a, b) => a.nombre.localeCompare(b.nombre));
        this.controlDe(tipo).setValue(creado.nombre); // queda elegido en el traje
        this.mostrarMensaje(tipo === 'colores' ? 'Color agregado' : 'Categoría agregada');
        this.dialogRefNuevoElemento?.close();
        this.cdr.markForCheck();
      },
      error: (err) => this.mostrarMensaje(err.error?.msg || 'No se pudo guardar.', true),
    });
  }

  abrirEliminarElemento(tipo: TipoCatalogo) {
    this.tipoCatalogo = tipo;
    this.dialog.open(this.eliminarElementoDialog, {
      width: '400px',
      backdropClass: 'blur-backdrop',
      autoFocus: false,
    });
  }

  eliminarElemento(elemento: ElementoCatalogo) {
    const tipo = this.tipoCatalogo;
    this.catalogoService.eliminar(tipo, elemento.id).subscribe({
      next: () => {
        this.catalogos[tipo] = this.catalogos[tipo].filter((e) => e.id !== elemento.id);
        const control = this.controlDe(tipo);
        if (control.value === elemento.nombre) control.setValue('');
        else control.updateValueAndValidity();
        this.mostrarMensaje(tipo === 'colores' ? 'Color eliminado' : 'Categoría eliminada');
        this.cdr.markForCheck();
      },
      error: (err) => this.mostrarMensaje(err.error?.msg || 'No se pudo eliminar.', true),
    });
  }

  abrirTablaMedidas() {
    this.dialog.open(this.medidasDialog, {
      width: '600px',
      backdropClass: 'blur-backdrop',
      autoFocus: false,
    });
  }

  // ==========================================
  // DISPONIBILIDAD
  // ==========================================

  verDisponibilidad(traje: Traje) {
    if (!traje.id) return;

    this.trajeService.obtenerDisponibilidadTraje(traje.id).subscribe({
      next: (res) => {
        this.trajeSeleccionado = res.traje || traje;
        this.reservasDisponibilidad = res.reservas || [];

        this.dialog.open(this.disponibilidadDialog, {
          width: '800px',
          maxWidth: '96vw',
          maxHeight: '90vh',
          backdropClass: 'blur-backdrop',
          autoFocus: false,
        });
      },
      error: (err) => {
        this.mostrarMensaje(err.error?.msg || 'Error al cargar la disponibilidad del traje', true);
      },
    });
  }

  getReservasDelMes(activeDate: Date | null) {
    if (!activeDate || !this.reservasDisponibilidad) return [];

    const year = activeDate.getFullYear();
    const month = activeDate.getMonth();

    return this.reservasDisponibilidad.filter(r => {
      const fInicio = new Date(r.fechaRetiro + 'T00:00:00');
      const fFin = new Date(r.fechaDevolucion + 'T00:00:00');

      // Chequear si la reserva toca el mes activo
      const inicioEnMes = fInicio.getFullYear() === year && fInicio.getMonth() === month;
      const finEnMes = fFin.getFullYear() === year && fFin.getMonth() === month;
      const cruzaMes = fInicio.getFullYear() <= year && fInicio.getMonth() < month &&
        fFin.getFullYear() >= year && fFin.getMonth() > month;

      return inicioEnMes || finEnMes || cruzaMes;
    });
  }

  mostrarMensaje(mensaje: string, esError: boolean = false) {
    if (esError) {
      this.alertService.mostrarError(mensaje);
    } else {
      this.alertService.mostrarExito(mensaje);
    }
  }
}