import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule, FormBuilder } from '@angular/forms';
import { of, Subject, throwError } from 'rxjs';
import { vi } from 'vitest';
import { GestionTrajesComponent } from './gestion-trajes.component';
import { TrajeService } from '../../services/traje.service';
import { CatalogoService } from '../../services/catalogo.service';
import { AlertService } from '../../services/alert.service';
import { MatDialog } from '@angular/material/dialog';
import { ChangeDetectorRef, NO_ERRORS_SCHEMA } from '@angular/core';

describe('GestionTrajesComponent', () => {
  let component: GestionTrajesComponent;
  let fixture: ComponentFixture<GestionTrajesComponent>;
  let trajeServiceSpy: any;
  let alertServiceSpy: any;
  let dialogSpy: any;
  let catalogoSpy: any;

  beforeEach(async () => {
    trajeServiceSpy = {
      getTrajes: vi.fn().mockReturnValue(of({ ok: true, trajes: [] } as any)),
      crearTraje: vi.fn()
    };
    catalogoSpy = {
      listar: vi.fn((tipo: string) => of(tipo === 'colores' ? [{ id: 1, nombre: 'Negro', hex: '#000000' }] : [{ id: 1, nombre: 'De competencia' }])),
      crear: vi.fn(),
      eliminar: vi.fn(),
    };
    alertServiceSpy = {
      mostrarExito: vi.fn(),
      mostrarError: vi.fn()
    };
    dialogSpy = {
      open: vi.fn(),
      closeAll: vi.fn()
    };

    await TestBed.configureTestingModule({
      imports: [ReactiveFormsModule],
      declarations: [GestionTrajesComponent],
      providers: [
        FormBuilder,
        ChangeDetectorRef,
        { provide: TrajeService, useValue: trajeServiceSpy },
        { provide: CatalogoService, useValue: catalogoSpy },
        { provide: AlertService, useValue: alertServiceSpy },
        { provide: MatDialog, useValue: dialogSpy }
      ],
      schemas: [NO_ERRORS_SCHEMA]
    }).compileComponents();

    fixture = TestBed.createComponent(GestionTrajesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('debería crear un traje exitosamente llamando a crearTraje', () => {
    trajeServiceSpy.crearTraje.mockReturnValue(of({ ok: true, traje: {} } as any));

    component.modoEdicion = false;
    component.trajeForm.setValue({
      codigoEtiqueta: 'CMP-1234',
      categoria: 'De competencia',
      talle: 'L',
      color: 'NEGRO',
      cantidad: 2,
      precioAlquilerBase: 50000
    });

    component.guardarTraje();

    expect(trajeServiceSpy.crearTraje).toHaveBeenCalledWith({
      codigoEtiqueta: 'CMP-1234',
      categoria: 'De competencia',
      talle: 'L',
      estado: 'Disponible',
      color: 'NEGRO',
      cantidad: 2,
      precioAlquilerBase: 50000
    });
    expect(alertServiceSpy.mostrarExito).toHaveBeenCalledWith('Traje creado con éxito');
    expect(dialogSpy.closeAll).toHaveBeenCalled();
  });

  it('debería rechazar una categoría o un color que no están en la lista', () => {
    component.trajeForm.patchValue({ categoria: 'Inventada', color: 'negro' });
    expect(component.trajeForm.get('categoria')?.hasError('fueraDeLista')).toBe(true);
    expect(component.trajeForm.get('color')?.valid).toBe(true); // sin distinguir mayúsculas
  });

  it('debería agregar un color a la base y dejarlo elegido', () => {
    catalogoSpy.crear.mockReturnValue(of({ id: 9, nombre: 'Lila', hex: '#aa88ff' }));
    component.abrirNuevoElemento('colores');
    component.nuevoNombre = ' Lila ';
    component.nuevoHex = '#aa88ff';
    component.guardarNuevoElemento();

    expect(catalogoSpy.crear).toHaveBeenCalledWith('colores', { nombre: 'Lila', hex: '#aa88ff' });
    expect(component.catalogos.colores.map((c) => c.nombre)).toEqual(['Lila', 'Negro']);
    expect(component.trajeForm.get('color')?.value).toBe('Lila');
    expect(component.trajeForm.get('color')?.valid).toBe(true);
  });

  it('debería conservar la categoría en la lista si el backend no deja eliminarla', () => {
    catalogoSpy.eliminar.mockReturnValue(throwError(() => ({ error: { msg: 'Hay trajes' } })));
    component.abrirEliminarElemento('categorias');
    component.eliminarElemento(component.catalogos.categorias[0]);

    expect(component.catalogos.categorias.length).toBe(1);
    expect(alertServiceSpy.mostrarError).toHaveBeenCalledWith('Hay trajes');
  });

  it('debería actualizar el total del inventario cuando llega la respuesta', async () => {
    const respuesta = new Subject<any>();
    trajeServiceSpy.getTrajes.mockReturnValue(respuesta);
    component.cargarTrajes();
    await fixture.whenStable();

    respuesta.next({ ok: true, trajes: [{ id: 1 }, { id: 2 }] });
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent).toContain('Total de trajes en inventario: 2');
  });
});
