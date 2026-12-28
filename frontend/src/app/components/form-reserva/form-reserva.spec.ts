import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule, FormBuilder } from '@angular/forms';
import { MatSelectModule } from '@angular/material/select';
import { MatInputModule } from '@angular/material/input';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { FormReserva } from './form-reserva';
import { aFechaISO, hoyArgentina, sumarDias } from '../../models/estados-reserva.util';
import { ReservaService } from '../../services/reserva.service';
import { Cliente } from '../../services/cliente';
import { TrajeService } from '../../services/traje.service';
import { AlertService } from '../../services/alert.service';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { ChangeDetectorRef, NO_ERRORS_SCHEMA } from '@angular/core';

describe('FormReserva', () => {
  let component: FormReserva;
  let fixture: ComponentFixture<FormReserva>;
  let reservaServiceSpy: any;
  let clienteServiceSpy: any;
  let trajeServiceSpy: any;
  let alertServiceSpy: any;
  let dialogRefSpy: any;

  beforeEach(async () => {
    reservaServiceSpy = { addReserva: vi.fn() };
    clienteServiceSpy = { getClientes: vi.fn().mockReturnValue(of([])) };
    trajeServiceSpy = { getTrajes: vi.fn().mockReturnValue(of({ ok: true, trajes: [] } as any)) };
    alertServiceSpy = { mostrarExito: vi.fn(), mostrarError: vi.fn() };
    dialogRefSpy = { close: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [
        ReactiveFormsModule,
        MatSelectModule,
        MatInputModule,
        BrowserAnimationsModule,
        MatDatepickerModule,
        MatNativeDateModule
      ],
      declarations: [FormReserva],
      providers: [
        FormBuilder,
        ChangeDetectorRef,
        { provide: ReservaService, useValue: reservaServiceSpy },
        { provide: Cliente, useValue: clienteServiceSpy },
        { provide: TrajeService, useValue: trajeServiceSpy },
        { provide: AlertService, useValue: alertServiceSpy },
        { provide: MatDialogRef, useValue: dialogRefSpy },
        { provide: MAT_DIALOG_DATA, useValue: null }
      ],
      schemas: [NO_ERRORS_SCHEMA]
    }).compileComponents();

    fixture = TestBed.createComponent(FormReserva);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  // Las fechas viajan como AAAA-MM-DD. El estado no se envía: lo define el backend.
  it('debería crear una reserva exitosamente llamando a addReserva', () => {
    reservaServiceSpy.addReserva.mockReturnValue(of({ msg: 'Éxito' }));
    // Relativas a hoy: el formulario no acepta retiros en el pasado
    const retiro = sumarDias(hoyArgentina(), 5);
    const devolucion = sumarDias(hoyArgentina(), 9);
    
    component.form.patchValue({
      clienteId: 10,
      trajeId: 5,
      cantidad: 3,
      fechaRetiro: retiro,
      fechaDevolucion: devolucion,
      senia: 1500
    });

    component.guardar();

    expect(reservaServiceSpy.addReserva).toHaveBeenCalledWith({
      clienteId: 10,
      trajeId: 5,
      cantidad: 3,
      fechaRetiro: aFechaISO(retiro),
      fechaDevolucion: aFechaISO(devolucion),
      senia: 1500
    });
    
    expect(alertServiceSpy.mostrarExito).toHaveBeenCalledWith('Reserva creada con éxito');
    expect(dialogRefSpy.close).toHaveBeenCalledWith(true);
  });

  it('debería mostrar el error y no enviar nada si faltan datos', () => {
    // jsdom no implementa scrollTo
    component.dialogContent.nativeElement.scrollTo = vi.fn() as any;

    component.guardar();

    expect(reservaServiceSpy.addReserva).not.toHaveBeenCalled();
    expect(component.errorMensaje).toBe('Revisá los campos, hay errores de validación.');
    expect(dialogRefSpy.close).not.toHaveBeenCalled();
  });
});
