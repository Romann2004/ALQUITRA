# Evidencia de la etapa 1: base

Resultados del 28/12/2026 en la computadora de desarrollo. La prueba en vivo usó la versión compilada, en modo producción y con datos inventados. Después se repitió sobre la versión publicada.

| Control | Antes | Después |
| --- | --- | --- |
| Pruebas del backend | 18 de 24 archivos con fallas; 17 pruebas fallan y 39 pasan | 26 archivos, 190 de 190 pasan |
| Mismas pruebas en hora argentina | No existían | 190 de 190 pasan |
| Pruebas del frontend | 1 de 13 falla, más 2 errores sueltos | 28 de 28 pasan |
| Compilación de producción | Falla | Compila: 1,36 MB, 267 kB comprimidos |
| Cobertura del backend | Sin medir | 95,98 % de sentencias y 86,44 % de ramas |
| Restricciones únicas en la base | 93 | 3, con los mismos datos |

## Recorrido en el navegador

| Paso | Resultado |
| --- | --- |
| Abrir `/reservas` sin sesión | Lleva al login |
| Ingresar | Abre el dashboard |
| Crear una reserva del 28/01 al 30/01/2027 | Se guarda con esas fechas exactas |
| Eliminar la reserva | La tabla pasa de 8 a 7 sin recargar |
| Usar una sesión vencida | Vuelve al login |
| Cerrar sesión | Vuelve al login y borra la sesión |

El recorrido mostró un error que las pruebas no detectaban: la tabla de reservas no se actualizaba después de un alta. Se corrigió ahí y en trajes, con una prueba para cada caso.

## Versión publicada

<https://alquitra-app.vercel.app>, con Vercel, Supabase y MongoDB Atlas.

| Control | Resultado |
| --- | --- |
| 13 pedidos a rutas privadas, sin sesión y con la clave anterior | Los 26 responden 401 |
| Abrir `/reservas` sin sesión | Lleva al login |
| Ingreso, listados, alta y baja de una reserva y cierre de sesión | Probado por Román en computadora y celular |

**Observación:** en el celular funciona, pero el diseño no se adapta bien a la pantalla. El RNF-02 lo pide y queda para la etapa 2.

## Archivos

- `antes-*.txt` y `despues-*.txt`: salidas de las pruebas y la compilación.
- `api-en-vivo.txt`: respuestas de la API sin sesión, con una sesión firmada con la clave anterior y con una válida.
- `publicado-sin-sesion.txt` y `publicado-login.jpg`: controles sobre la versión publicada.
- `dashboard.jpg`, `reservas.jpg`, `alta-de-reserva.jpg`, `trajes.jpg`: capturas.
