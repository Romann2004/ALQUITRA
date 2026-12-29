# Pruebas unitarias del backend

29 archivos y 275 pruebas. No necesitan Docker ni `.env`: la base está simulada y las variables de prueba salen de `tests/entorno.ts`.

## 1. Cómo correrlas

```bash
cd BACKEND
npm install
npm test                  # en UTC, como el servidor publicado
npm run test:argentina    # las mismas, en hora argentina
npm run tipos             # revisión de tipos, que las pruebas no hacen
npm run test:cobertura
npx jest tests/unit/ReservaController   # solo un grupo
```

## 2. Organización

Un archivo por función, agrupados por módulo dentro de `tests/unit/`.

## 3. Qué prueba cada grupo

| Grupo | Qué cubre |
| --- | --- |
| AuthoControllers | Registro y login: contraseña cifrada, mismo mensaje si falla el usuario o la contraseña |
| ClienteController | Alta con DNI o email repetido, edición, baja lógica y listado sin inactivos |
| TrajeController | Alta, filtros, edición solo de campos permitidos y baja bloqueada con reservas en curso |
| CatalogoController | Alta, repetidos, reactivación y baja de categorías y colores, bloqueada si están en uso |
| ReservaController | Seña, fechas, superposición, stock y cambios de estado |
| DashboardController | Totales, histórico mensual, últimas reservas y clientes frecuentes |
| middlewares | Sesión ausente, mal formada, vencida y válida |
| rutas | Ninguna ruta privada responde sin sesión |
| jobs | Revisión diaria de reservas |
| utils | Fechas a las 21 h, el día 1 y a fin de mes, estados de reserva, cantidades y catálogos |

## 4. Decisiones técnicas importantes (para quien mantenga estos tests)

Estas dos son las más importantes a tener en cuenta si en el futuro agregan más tests o tocan estos archivos:

**1. `jest.spyOn` en vez de `jest.mock()` para los modelos de Sequelize propios (`Traje`, `Reserva`, `Cliente`, `User`).**
`jest.mock('.../Traje')` reemplaza la clase entera por un mock automático. El problema es que `Reserva.ts` define las asociaciones de Sequelize al cargarse (`Traje.hasMany(Reserva)`, `Reserva.belongsTo(Traje)`, etc.), y esas asociaciones necesitan que `Traje` siga siendo una subclase real de `Model`. Si se mockea el módulo completo, esas líneas explotan con `"belongsTo called with something that's not a subclass of Sequelize.Model"`. La solución en todos estos tests es usar `jest.spyOn(Traje, 'findByPk')` (o el método que corresponda), que solo pisa ese método puntual y deja la clase real intacta.

**2. `jest.mock()` completo sí para paquetes externos (`bcrypt`, `jsonwebtoken`).**
Estos paquetes exponen sus funciones con descriptores de propiedad no configurables (típico de bindings nativos), así que `jest.spyOn(bcrypt, 'hash')` falla con `"Cannot redefine property"`. Con paquetes externos no hay riesgo de asociaciones rotas, así que ahí sí se usa `jest.mock('bcrypt')` / `jest.mock('jsonwebtoken')` y se castea el módulo como `jest.Mocked<typeof bcrypt>`.

**3. Nada de fechas hardcodeadas para casos que dependen de "hoy".**
Un test viejo (`ValidarFechas`) usaba una fecha fija como "fecha futura" y dejó de pasar apenas esa fecha quedó en el pasado. Los tests que necesitan una fecha relativa a "hoy" la calculan dinámicamente con `new Date()` en vez de hardcodearla.

---

## 5. Fuera del alcance

Estas pruebas no reemplazan probar la app contra una base real. Las del frontend corren con `npx ng test --watch=false` desde `frontend`.
