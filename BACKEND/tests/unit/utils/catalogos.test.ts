import { Categoria, Color } from '../../../src/models/Catalogos';
import { validarCatalogos } from '../../../src/utils/catalogos';

describe('validarCatalogos', () => {
    let categoriaSpy: jest.SpyInstance;
    let colorSpy: jest.SpyInstance;

    beforeEach(() => {
        categoriaSpy = jest.spyOn(Categoria, 'findOne').mockResolvedValue({ nombre: 'Gala', activo: true } as any);
        colorSpy = jest.spyOn(Color, 'findOne').mockResolvedValue({ nombre: 'Negro', activo: true } as any);
    });

    afterEach(() => jest.restoreAllMocks());

    test('devuelve los nombres como figuran en el catálogo', async () => {
        expect(await validarCatalogos({ categoria: 'gala', color: 'NEGRO' }))
            .toEqual({ error: null, valores: { categoria: 'Gala', color: 'Negro' } });
    });

    test('solo controla los campos que vienen', async () => {
        expect(await validarCatalogos({ color: 'Negro' })).toEqual({ error: null, valores: { color: 'Negro' } });
        expect(categoriaSpy).not.toHaveBeenCalled();
    });

    test('rechaza lo que no está, lo dado de baja y lo vacío', async () => {
        colorSpy.mockResolvedValue(null);
        expect((await validarCatalogos({ color: 'Lila' })).error).toMatch(/El color no está en la lista/);
        categoriaSpy.mockResolvedValue({ nombre: 'Gala', activo: false });
        expect((await validarCatalogos({ categoria: 'Gala' })).error).toMatch(/La categoría no está en la lista/);
        expect((await validarCatalogos({ categoria: ' ' })).error).not.toBeNull();
        expect((await validarCatalogos({ color: null })).error).not.toBeNull();
    });
});
