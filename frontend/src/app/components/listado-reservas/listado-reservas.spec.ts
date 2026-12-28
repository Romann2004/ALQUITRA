import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { of } from 'rxjs';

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
});
