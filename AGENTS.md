# Motomanía Honduras — diccionario operativo para agentes

Este archivo es la memoria principal del proyecto. Cualquier IA o persona que abra
esta carpeta debe leerlo antes de modificar la web.

## 0. Puerta documental obligatoria

Esta regla es **obligatoria**, no opcional:

### Antes de trabajar

1. Leer `AGENTS.md`, `docs/README.md`, `docs/STATUS.md` y
   `docs/DECISIONS.md` completos.
2. Leer todos los documentos temáticos relacionados con la solicitud.
3. Si la solicitud cruza varias áreas o no está clara, leer toda la carpeta
   `docs/` antes de editar.
4. Comprobar el código real cuando la documentación y la implementación no
   coincidan.

### Durante y después de trabajar

1. Todo cambio de código, diseño, contenido, datos, API, seguridad o arquitectura
   debe actualizar la documentación afectada en la misma tarea.
2. Toda entrega material debe añadir una entrada a `docs/CHANGELOG.md`.
3. Todo cambio de estado o pendiente debe actualizar `docs/STATUS.md`.
4. Toda nueva regla de arquitectura debe actualizar `docs/DECISIONS.md`.
5. Si el tema no tiene un documento adecuado, la IA debe crear un `.md` nuevo,
   enlazarlo en `docs/README.md` y añadirlo a la tabla de lectura de este
   `AGENTS.md`.
6. Una tarea que modifica el proyecto **no está terminada** hasta que la memoria
   esté actualizada y sus enlaces hayan sido validados.

Una consulta de solo lectura puede terminar sin cambiar Markdown si no cambió el
proyecto ni se descubrió información nueva. No se deben inventar cambios
documentales solo para cumplir una formalidad.

Política completa: [docs/DOCUMENTATION-POLICY.md](docs/DOCUMENTATION-POLICY.md).

## 1. Objetivo del proyecto

Motomanía es un catálogo web de accesorios, cascos, guantes y repuestos para
motociclistas en Honduras. La web ayuda a:

- descubrir y buscar productos;
- comparar precio regular, precio dúo y precio mayorista;
- elegir talla cuando el producto lo requiere;
- preparar una cotización en el carrito y terminar por WhatsApp;
- solicitar compatibilidad para una moto;
- captar solicitudes de ventas al por mayor;
- mostrar ubicación, horario y redes;
- orientar con MotoBot y entregar la conversación a una persona solo cuando
  corresponde.

El estado actual es un prototipo local de diseño y desarrollo. No es todavía una
arquitectura de producción ni una tienda con pago en línea.

## 2. Lectura obligatoria al comenzar

1. Cumplir la puerta documental de la sección 0.
2. Abrir el documento de la parte que se vaya a tocar:

| Si la solicitud trata de… | Leer también |
| --- | --- |
| estructura general | [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) y [docs/PROJECT-STRUCTURE.md](docs/PROJECT-STRUCTURE.md) |
| inicio, ficha, carrito o responsive | [docs/FRONTEND.md](docs/FRONTEND.md), [docs/USER-FLOWS.md](docs/USER-FLOWS.md) y [docs/DESIGN-SYSTEM.md](docs/DESIGN-SYSTEM.md) |
| productos, precios, imágenes o RMS | [docs/DATA-CATALOG.md](docs/DATA-CATALOG.md) |
| servidor o API | [docs/SERVER-API.md](docs/SERVER-API.md) |
| bot o OpenAI | [docs/AI-BOT.md](docs/AI-BOT.md) |
| datos, credenciales o publicación | [docs/SECURITY.md](docs/SECURITY.md) |
| textos, teléfonos, enlaces o tono | [docs/CONTENT-GUIDE.md](docs/CONTENT-GUIDE.md) |
| ejecutar, probar o importar | [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) y [docs/TESTING.md](docs/TESTING.md) |
| decisiones históricas | [docs/DECISIONS.md](docs/DECISIONS.md) y [docs/CHANGELOG.md](docs/CHANGELOG.md) |
| crear o mantener documentación | [docs/DOCUMENTATION-POLICY.md](docs/DOCUMENTATION-POLICY.md) |

El índice completo está en [docs/README.md](docs/README.md).

## 3. Reglas que no deben romperse

### Producto y carrito

- Una tarjeta abre `producto.html?id=<id>`. La ficha es una página, no un modal ni
  una burbuja.
- En las tarjetas el botón debe seguir diciendo **Agregar**. En cascos, ese botón
  abre la ficha para elegir talla.
- Un producto con `sizes` exige talla antes de agregarse.
- Cada combinación `id + talla` es una línea distinta del carrito.
- El nivel de precio se calcula con la cantidad total del mismo `id`, aunque esté
  repartida entre tallas:
  - 1 unidad: precio regular;
  - 2 a 9: precio dúo;
  - 10 o más: precio mayorista.
- Los precios mostrados son una referencia para cotizar. Existencia, talla, color,
  compatibilidad y precio final se confirman con una persona.
- Los IDs del catálogo deben ser numéricos y estables. Cambiarlos rompe URLs y
  puede eliminar líneas guardadas del carrito.

### MotoBot y WhatsApp

- MotoBot ayuda primero dentro del chat.
- Los asesores se muestran solo si `/api/chat` devuelve `handoff: true`.
- El grupo de mayoreo se muestra solo para un `handoffType` mayorista.
- El bot no debe inventar existencia, compatibilidad, instalación, colores,
  envíos ni precios.
- La clave de OpenAI vive únicamente en `.env` y en el servidor. Nunca debe
  aparecer en HTML, JavaScript público, Markdown, capturas ni mensajes.
- Los números están hoy en código cliente. Ocultarlos visualmente antes del
  handoff es una regla de experiencia, no una medida de secreto.

### Diseño y responsive

- Prioridad móvil sin dañar escritorio.
- Conservar logo centrado en móvil, catálogo de dos columnas, carrito a pantalla
  completa y formularios de una columna.
- Conservar la identidad rojo, negro, blanco y gris; tipografías Barlow y Barlow
  Condensed; titulares compactos y voz hondureña.
- No reactivar bloques antiguos de categorías, promoción, historia o modal de
  producto solo porque aún exista CSS para ellos.
- No seguir agregando capas de CSS duplicadas. Si un cambio exige una regla
  puntual, revisar primero la cascada existente. Una consolidación grande debe
  ser una tarea separada con pruebas visuales.

### Inicio

- Una visita normal a `index.html` comienza arriba.
- Un hash o `?cart=open` sí debe llevar al destino correspondiente.
- El orden visible con JavaScript es: hero, beneficios, productos,
  compatibilidad, mayoreo, ubicación, canal de WhatsApp y footer.

## 4. Arquitectura que se debe preservar

- Frontend multipágina sin framework: HTML, CSS y JavaScript nativo.
- `server.js` sirve los archivos, el catálogo y el proxy privado de IA.
- `catalog.js` debe cargarse antes de `script.js` o `producto.js`.
- El servidor carga el catálogo una vez al iniciar:
  - usa `.data/motomania-dev.sqlite` si existe;
  - usa los 8 productos demo de `catalog.js` si no existe.
- `/catalog.js` es dinámico cuando lo sirve Node: inyecta los productos y después
  ejecuta el runtime compartido de catálogo.
- El navegador nunca se conecta a SQL Server ni a SQLite.
- La importación de RMS es una operación separada y de desarrollo, no una
  consulta en tiempo real.

Diagrama y detalles: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## 5. Fuentes de verdad

| Información | Fuente actual |
| --- | --- |
| estructura del inicio | `index.html` más el reordenamiento inicial de `script.js` |
| estilos del inicio/carrito | `styles.css` |
| comportamiento del inicio | `script.js` |
| ficha de producto | `producto.html`, `producto.css`, `producto.js` |
| asistente | `bot.js`, `bot.css` y `/api/chat` en `server.js` |
| contrato de catálogo y carrito | `catalog.js` |
| catálogo local de desarrollo | `.data/motomania-dev.sqlite` |
| imágenes importadas | `assets/catalog/` |
| snapshot público intermedio | `.data/rms-public-products.json` |
| importación RMS | `scripts/import-rms-dev.ps1` |
| construcción SQLite | `scripts/build-dev-catalog.js` |
| decisiones y estado | `docs/DECISIONS.md` y `docs/STATUS.md` |

`.data/` y `assets/catalog/` son generados. No se editan a mano.

## 6. Diccionario del proyecto

| Término | Significado en Motomanía |
| --- | --- |
| catálogo público | únicamente datos que pueden llegar al navegador: producto, SKU, descripción, precios de venta, promoción, talla, imagen y estado público |
| RMS | base comercial externa usada solo como origen de una importación controlada |
| snapshot | JSON público y saneado generado por el importador antes de construir SQLite |
| SQLite de desarrollo | copia local, saneada y de solo lectura para diseñar con productos reales |
| catálogo inyectado | arreglo que `server.js` coloca temporalmente en `window.__MOTOMANIA_PRODUCTS__` |
| runtime de catálogo | helpers publicados como `window.MotomaniaCatalog` |
| regular | precio unitario para una unidad |
| dúo | precio unitario desde dos unidades del mismo producto |
| mayorista | precio unitario desde diez unidades del mismo producto |
| talla | variante validada contra `product.sizes`; en la importación se usa sobre todo para cascos |
| línea de carrito | combinación única de producto y talla |
| handoff | recomendación del bot para pasar a atención humana |
| retail | atención normal de tienda |
| wholesale / mayoreo | atención para compras desde diez unidades |
| visita limpia | entrada al inicio sin hash y sin `?cart=open` |
| fuente demo | ocho productos dentro de `catalog.js` usados si no hay SQLite |
| archivo legacy | archivo que permanece en la carpeta, pero no participa en el flujo actual |

## 7. Datos y seguridad

Clasificación mínima:

- **Público:** campos permitidos del catálogo, imágenes, precios de venta,
  ubicación, horario y enlaces comerciales.
- **Privado:** `.env`, credenciales, host y usuario de base, archivos internos,
  snapshots y SQLite.
- **Prohibido publicar o copiar:** costo, último costo, costo de reposición,
  proveedor, márgenes, credenciales y datos internos de RMS.

Reglas:

- No leer ni imprimir `.env`.
- No guardar contraseñas en scripts, documentación, commits o respuestas.
- No ampliar el `SELECT` de importación sin revisar la lista pública permitida.
- La intención de conexión de solo lectura no sustituye permisos reales: el
  usuario SQL debe tener únicamente `SELECT`, idealmente sobre una vista pública.
- No exponer este servidor local a Internet: escucha en la red para probar en
  celular, pero no tiene TLS ni autenticación.
- La documentación no contiene secretos. Aun así, antes de producción conviene
  bloquear `docs/`, `AGENTS.md` y archivos `.md` en el servidor estático.

Leer [docs/SECURITY.md](docs/SECURITY.md) antes de cualquier trabajo con datos.

## 8. Forma de trabajar

1. Inspeccionar el estado real y conservar cambios existentes del usuario.
2. Hacer la modificación más pequeña que resuelva la solicitud.
3. No cambiar de framework ni de modelo de datos sin una decisión explícita.
4. Validar inicio, ficha, carrito y móvil/escritorio cuando el cambio los toque.
5. Actualizar la memoria como requisito de cierre:
   - `docs/STATUS.md` si cambia el estado o los pendientes;
   - `docs/DECISIONS.md` si cambia una regla arquitectónica;
   - `docs/CHANGELOG.md` si se entrega una mejora material;
   - el documento temático correspondiente si cambió su contrato.
6. Crear y enlazar un documento nuevo si el tema aún no tiene una fuente de
   verdad.
7. Validar los enlaces Markdown.
8. Al terminar, explicar el resultado en español sencillo.

## 9. Verificación mínima

Antes de dar por terminada una modificación:

- ejecutar revisión de sintaxis de los JavaScript tocados;
- comprobar `/api/health` si se tocó servidor, catálogo o bot;
- verificar que cada imagen del catálogo apuntada exista si se tocaron datos;
- probar al menos un producto con talla y otro sin talla si se tocó carrito;
- revisar un ancho móvil y uno de escritorio si cambió interfaz;
- confirmar que no se añadió ningún campo sensible o secreto.

La lista detallada está en [docs/TESTING.md](docs/TESTING.md).

## 10. Estado resumido

A fecha de la última auditoría:

- catálogo local activo: 100 productos y 100 imágenes;
- categorías: 81 Accesorios, 17 Cascos y 2 Guantes;
- paginación: 4 productos por página;
- fuente del servidor: `sqlite-dev`;
- MotoBot visible, pero la IA no está activada en el servidor local;
- sitio en fase de diseño/desarrollo, no de producción.

No asumir que estos números siguen iguales: confirmarlos en
[docs/STATUS.md](docs/STATUS.md) y con `/api/health`.
