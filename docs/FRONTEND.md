# Frontend

## Modelo de aplicación

La web tiene dos páginas:

- `index.html`: inicio, catálogo, formularios, ubicación, carrito y MotoBot;
- `producto.html?id=<id>`: ficha independiente de producto y MotoBot.

No hay router ni framework. La navegación usa URLs y anchors normales.

## Orden visible del inicio

El orden escrito en `index.html` es:

1. hero;
2. beneficios;
3. compatibilidad;
4. mayoreo;
5. ubicación;
6. productos;
7. canal de WhatsApp;
8. footer.

Al iniciar, `script.js` mueve `#productos` antes de `#compatibilidad`. El orden
que ve el cliente con JavaScript es:

1. header;
2. hero;
3. beneficios;
4. productos;
5. compatibilidad;
6. mayoreo;
7. ubicación;
8. canal de WhatsApp;
9. footer.

No mover o eliminar esos nodos sin ajustar el script. Una mejora futura es poner
el orden definitivo directamente en HTML.

## Header y navegación

Escritorio:

- topbar hondureña;
- logo;
- búsqueda;
- enlaces a Productos, Para tu moto, Mayoreo y Ubicación;
- carrito con badge.

Móvil/tablet:

- botón hamburguesa;
- logo centrado;
- carrito compacto;
- búsqueda y enlaces dentro del panel negro.

El menú móvil:

- se posiciona debajo del header;
- recalcula su posición al hacer scroll o resize;
- cierra al tocar fuera;
- cierra al elegir un enlace;
- cierra con Escape.

## Posición inicial

`script.js` desactiva la restauración automática y lleva arriba una visita limpia.
No lo hace si:

- la URL tiene hash;
- la URL tiene `?cart=open`.

Así se evita volver a una posición intermedia al abrir el inicio, pero se respetan
enlaces directos y la apertura del carrito desde la ficha.

## Catálogo

### Estado

```text
activeFilter = "Todos"
search = ""
currentPage = 1
itemsPerPage = 4
```

Ese estado no se guarda en URL ni localStorage.

### Búsqueda

Busca en:

- nombre;
- SKU;
- categoría;
- descripción.

La búsqueda se actualiza mientras se escribe. Buscar cambia el filtro a Todos.
Elegir un filtro limpia ambos campos de búsqueda.

### Filtros

- Todos;
- Ofertas, donde `promo === true`;
- Cascos;
- Guantes;
- Accesorios.

### Paginación

- cuatro productos por página;
- flechas anterior/siguiente;
- primera y última página siempre visibles;
- radio de dos páginas en escritorio;
- radio de una página en móvil;
- elipsis entre grupos;
- scroll suave a `#productos` al cambiar.

### Tarjetas

La tarjeta completa:

- es enfocada con teclado;
- abre la ficha con clic, Enter o Espacio;
- muestra tag, imagen, categoría, nombre, precio y estado;
- escapa contenido de datos antes de usar `innerHTML`;
- oculta una imagen que falle.

Producto sin tallas:

- botón Agregar directo;
- al estar en carrito, stepper `− cantidad +`.

Producto con tallas:

- botón Agregar abre la ficha;
- nunca se añade con talla vacía desde la tarjeta.

## Carrito del inicio

El carrito es un drawer:

- lateral en escritorio;
- pantalla completa en móvil;
- overlay;
- bloqueo de scroll del body;
- cierre por botón, overlay o Escape;
- retorno de foco al botón de carrito en el cierre normal.

Contenido:

- imagen, categoría, nombre y talla;
- total de línea;
- nivel y precio unitario;
- stepper;
- quitar;
- dos sugerencias, una visible en móvil;
- subtotal;
- CTA de WhatsApp.

El badge:

- suma unidades, no líneas;
- muestra `99+` visualmente al superar 99;
- mantiene el total real en el texto accesible;
- se anima cuando cambia.

`index.html?cart=open#productos` abre el drawer al cargar y después elimina
`cart=open` del historial.

## Formularios

### Compatibilidad

Solicita:

- marca;
- modelo;
- año;
- necesidad.

Valida presencia en cliente y abre un mensaje prellenado de WhatsApp. No guarda
la solicitud ni afirma compatibilidad.

### Mayorista

Solicita:

- nombre;
- negocio;
- ciudad;
- teléfono/WhatsApp;
- productos de interés;
- cantidad aproximada;
- asesor preferido;
- detalle opcional.

Usa validación nativa, muestra un status local y abre WhatsApp. Si el usuario no
envía el mensaje, el lead no llega a ningún backend.

## Ubicación

- dirección y horario;
- Google Maps;
- video de TikTok para llegar;
- mapa embebido lazy.

En móvil el iframe no recibe gestos para que no bloquee el scroll; la interacción
principal es el botón de Maps.

## Ficha de producto

Ruta canónica:

```text
producto.html?id=<id numérico>
```

Carga:

- título y meta description;
- breadcrumb;
- categoría y disponibilidad;
- imagen y tag;
- descripción;
- precio regular, dúo y mayorista;
- tallas cuando existen;
- CTA Agregar;
- Ver carrito;
- Consultar por WhatsApp;
- beneficios;
- hasta tres relacionados, priorizando categoría.

Para cascos:

- las tallas se generan desde `product.sizes`;
- el CTA está deshabilitado hasta elegir una;
- el status explica qué falta.

La ficha no contiene drawer. El carrito enlaza al inicio con `?cart=open`.

Un ID inexistente muestra una vista de “Producto no encontrado”, pero la respuesta
HTTP sigue siendo 200 porque el archivo es estático.

## Estado compartido

| Estado | Persistencia |
| --- | --- |
| carrito | localStorage `motomania-cart-v2` |
| filtro/búsqueda/página | memoria del inicio |
| selección de talla/tier | memoria de la ficha |
| conversación de MotoBot | memoria de la página |

La ficha escucha el evento `storage` para actualizar el badge entre pestañas. El
inicio todavía no sincroniza el carrito entre pestañas.

## Responsive

Breakpoints de comportamiento:

| Rango aproximado | Comportamiento |
| --- | --- |
| escritorio ancho | cuatro columnas y navegación completa |
| hasta 1300/1050 | navegación compacta o hamburguesa |
| 701–899 | catálogo de tres columnas |
| hasta 900 | ficha en una columna |
| hasta 800 | compatibilidad, mayoreo y ubicación en una columna |
| hasta 700 | modo móvil principal |
| hasta 360/370 | ajustes para pantallas muy estrechas |
| horizontal hasta 900 | ajustes de altura del hero |
| altura hasta 650 | panel de MotoBot más compacto |

Modo móvil conserva:

- logo centrado;
- tarjetas en dos columnas;
- filtros horizontales;
- inputs de 16 px;
- targets táctiles;
- carrito full screen;
- CTA de ficha visible;
- safe areas;
- `100dvh`;
- `prefers-reduced-motion`.

## Accesibilidad actual

Fortalezas:

- labels y nombres accesibles;
- `aria-live` en contador y status;
- tarjetas operables con teclado;
- carrito declarado como diálogo modal;
- Escape en overlays;
- `focus-visible`;
- reduced motion.

Pendientes:

- focus trap o `inert` en carrito, bot y menú;
- sincronizar estado semántico completo del menú;
- 404 HTTP real;
- retirar handlers inline de error para permitir CSP estricta.

## Deuda CSS

`styles.css` tiene muchas capas históricas. Hay:

- selectores repetidos;
- overrides posteriores;
- algunos `!important`;
- estilos antiguos del widget;
- CSS sin UI activa para categorías, promoción, historia y modal.

Regla: no reactivar o editar esos bloques por su nombre sin comprobar si el HTML
actual los usa. Una limpieza debe hacerse por componentes y validarse en varios
anchos.

