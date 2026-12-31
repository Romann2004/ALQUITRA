# Evidencia de la etapa 2: retoques y celular

Resultados del 29/12/2026 en la computadora de desarrollo, con datos inventados. Falta repetir el control sobre la versión publicada y en un celular real.

| Control | Etapa 1 | Etapa 2 |
| --- | --- | --- |
| Pruebas del backend | 190 de 190 | 275 de 275 |
| Mismas pruebas en hora argentina | 190 de 190 | 275 de 275 |
| Pruebas del frontend | 28 de 28 | 40 de 40 |
| Compilación de producción | 1,36 MB | 1,37 MB |
| Vulnerabilidades de producción, backend | 11 (3 críticas) | 5 moderadas |
| Vulnerabilidades de producción, frontend | 11 (6 altas) | 2 moderadas |

Se corrigió todo lo que no obligaba a cambiar de versión principal; Angular pasó de 21.2.15 a 21.2.28. Lo que queda no atiende pedidos de usuarios: en el backend es `semver`, que llega por `umzug` y se usa al migrar; en el frontend, `glob` y `minimatch`, que llegan por `jasmine`, una herramienta de pruebas. Los paquetes de desarrollo conservan avisos, ninguno crítico.

## Retoques

| Qué pasaba | Cómo quedó |
| --- | --- |
| Categorías y colores vivían en cada navegador | Están en la base y se comparten |
| 6 reservas con estados viejos no aparecían en ninguna pestaña | La migración `002` las convierte |
| Se aceptaban cantidades negativas o con decimales | Solo enteros de 1 o más |
| Un traje podía entregarse el mismo día en que volvía | El día de devolución queda ocupado |
| Los avisos quedaban detrás de los formularios y se frenaban con el mouse | Se ven adelante y se cierran solos |
| Al recargar se volvía al dashboard | Se conserva la página |
| El dashboard comparaba modelos con unidades | Las tres tarjetas cuentan unidades |
| Las ventanas cortaban campos y botones | El contenido se desplaza y los botones quedan a la vista |

## Recorrido en el navegador

Con un navegador automatizado: login, menú, listados y las ocho ventanas de alta, edición, talles, listas y disponibilidad. En cada una se controló que los botones se vean enteros, que se llegue al último campo y que nada se salga del ancho.

| Pantalla | Modo claro | Modo oscuro |
| --- | --- | --- |
| 375 × 720 (celular) | Bien | Bien |
| 768 × 1024 (tablet) | Bien | Bien |
| 1280 × 800 | Bien | Bien |
| 1366 × 600 (notebook baja) | Bien | Bien |

Este control mide tamaños, no colores. En modo oscuro, el calendario de disponibilidad y la pestaña inactiva de Reservas todavía se leen mal: queda para la etapa 4.

También se comprobaron la recarga en cada página, el aviso delante del formulario, el doble clic en las dos pestañas, los colores del calendario y el cierre de sesión.

## Migración

Se probó en una base vacía, en una con datos de prueba y en una copia de la base local. La copia conserva sus 29 reservas y 9 trajes, y repetir la migración no cambia nada.

## Archivos

Cada captura muestra el antes y el después, salvo las dos últimas.

- `clientes.jpg`, `tabla-de-talles.jpg`, `calendario.jpg`: ventanas en computadora.
- `celular-dashboard.jpg`, `celular-reservas.jpg`, `celular-trajes.jpg`, `celular-clientes.jpg`: pantallas a 375 px.
- `celular-menu.jpg`: menú abierto en celular.
- `aviso.jpg`: aviso de error con un formulario abierto.
