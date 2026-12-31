import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatTableModule } from '@angular/material/table';
import { of, Subject } from 'rxjs';
import { vi } from 'vitest';

import { ListadoReservas } from './listado-reservas';
import { ReservaService } from '../../services/reserva.service';

describe('ListadoReservas', () => {
  let component: ListadoReservas;
  let fixture: ComponentFixture<ListadoReservas>;
  let reservaServiceSpy: any;
  let dialogSpy: any;

  beforeEach(async () => {
    reservaServiceSpy = {
      getReservas: () => of({ data: [{ id: 1, estado: 'PENDIENTE' }], total: 1 })
    };

    dialogSpy = { open: vi.fn(() => ({ afterClosed: () => of(false) })) };

    await TestBed.configureTestingModule({
      imports: [MatTableModule],
      declarations: [ListadoReservas],
      providers: [
        { provide: MatDialog, useValue: dialogSpy },
        { provide: ReservaService, useValue: reservaServiceSpy }
      ],
      schemas: [NO_ERRORS_SCHEMA]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ListadoReservas);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('debería cargar las dos pestañas al abrir', () => {
    for (const tabla of [component.tablas.en_proceso, component.tablas.finalizadas]) {
      expect(tabla.data.map((r) => r.id)).toEqual([1]);
      expect(tabla.total).toBe(1);
    }
  });

  it('debería abrir el formulario con doble clic en una fila, pero no sobre un botón', () => {
    const fila = fixture.nativeElement.querySelector('tr[mat-row]') as HTMLElement;

    fila.querySelector('button')!.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    expect(dialogSpy.open).not.toHaveBeenCalled();

    fila.querySelector('td')!.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    expect(dialogSpy.open.mock.calls[0][1].data).toEqual({ id: 1, estado: 'PENDIENTE' });
  });

  it('debería mostrar en pantalla los datos que llegan después de una recarga', async () => {
    const respuesta = new Subject<any>();
    reservaServiceSpy.getReservas = () => respuesta;
    component.cargarReservas('en_proceso');
    await fixture.whenStable();

    respuesta.next({ data: [{ id: 1, estado: 'PENDIENTE' }, { id: 2, estado: 'RETIRADO' }], total: 2 });
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent).toContain('Total en proceso: 2');
  });
});
