import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { of, Subject } from 'rxjs';

import { ListadoReservas } from './listado-reservas';
import { ReservaService } from '../../services/reserva.service';

describe('ListadoReservas', () => {
  let component: ListadoReservas;
  let fixture: ComponentFixture<ListadoReservas>;
  let reservaServiceSpy: any;

  beforeEach(async () => {
    reservaServiceSpy = {
      getReservas: () => of({ data: [{ id: 1 }], total: 1 })
    };

    await TestBed.configureTestingModule({
      declarations: [ListadoReservas],
      providers: [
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

  it('debería mostrar en pantalla los datos que llegan después de una recarga', async () => {
    const respuesta = new Subject<any>();
    reservaServiceSpy.getReservas = () => respuesta;
    component.cargarReservas('en_proceso');
    await fixture.whenStable();

    respuesta.next({ data: [{ id: 1 }, { id: 2 }], total: 2 });
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent).toContain('Total en proceso: 2');
  });
});
