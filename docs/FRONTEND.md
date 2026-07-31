# Frontend

## Modelo de aplicación

La nueva interfaz usa Next.js 16 App Router, React 19, TypeScript estricto y
Tailwind CSS 4.

Páginas:

- `/`: inicio, destacados, beneficios, respaldo de compra, mayoreo y ubicación;
- `/productos`: catálogo, búsqueda, filtros y paginación;
- `/productos/[slug]`: ficha dinámica con metadatos y 404 real.

El prototipo `index.html` / `producto.html?id=` fue retirado. Las URL antiguas se
redirigen/re-escriben hacia Next.js y `producto.html?id=` conserva una ruta de
compatibilidad que resuelve el producto por su repositorio.

## Orden del inicio

1. encabezado;
2. hero;
3. beneficios;
4. productos destacados;
5. respaldo y atención humana;
6. mayoreo;
7. ubicación;
8. canal de WhatsApp;
9. pie de página.

El orden debe existir en el árbol React; no se reordena el DOM después de cargar.

## Catálogo

- Render inicial en servidor para contenido y SEO.
- Estado de búsqueda/filtro/página reflejado en query params compartibles.
- 8 productos por página en la vista; la API conserva un máximo de 48.
- La paginación permite saltar directamente entre números de página y usa
  elipsis cuando el catálogo tiene muchas páginas.
- Búsqueda por SKU, nombre, descripción y categoría en servidor.
- Filtros por categorías provenientes de la base.
- Paginación accesible con URL real.
- Estado vacío y recuperación ante error.
- Skeleton solo donde evite saltos; no ocultar contenido ya renderizado.

Una tarjeta:

- enlaza a `/productos/[slug]`;
- muestra imagen optimizada, categoría, nombre, precio y disponibilidad pública;
- tiene foco visible y nombre accesible;
- permite “Agregar” directo solo si no requiere variante;
- mantiene el texto “Agregar”, pero lleva a la ficha si debe elegirse talla.

Nunca se descargan 5,000 productos para filtrar en JavaScript.

## Ficha

- título, descripción, canonical, Open Graph y datos estructurados;
- breadcrumb;
- galería responsive;
- categoría y estado público;
- precios regular, dúo y mayorista;
- variantes activas;
- las variantes de talla no se muestran en productos de la categoría `cascos`;
- cantidad y CTA;
- aviso de confirmación humana;
- relacionados limitados.

Un slug inexistente o inactivo devuelve 404. El CTA permanece deshabilitado
cuando falta una variante obligatoria.

## Carrito

El carrito vive en `localStorage`, no en MySQL.

Persistencia conceptual:

```ts
type CartLine = {
  productId: number;
  variant?: string;
  quantity: number;
};
```

La clave vigente es `localStorage["motomania-cart-v3"]` con
`{version: 3, lines}`. Al encontrar el formato heredado
`motomania-cart-v2`, el cliente migra `id/qty/size` a
`productId/quantity/variant` y descarta líneas inválidas.

- una línea por `productId + variant`;
- cantidad total por producto determina el nivel;
- datos corruptos se descartan de forma segura;
- precios y variantes se vuelven a consultar antes de cotizar;
- si un producto cambió, se muestra aviso;
- el subtotal es referencia;
- finalizar abre WhatsApp, no crea una orden.

El drawer es lateral en escritorio y pantalla completa en móvil. Requiere foco
contenido, cierre con Escape, retorno de foco, bloqueo de fondo y nombre
accesible.

## Formularios

El formulario mayorista no permite elegir asesor. Temporalmente prepara la
solicitud para el canal general; la asignación automática entre asesores
mayoristas queda pendiente de definir e implementar.

Compatibilidad:

- marca, modelo, año y necesidad;
- no promete compatibilidad;
- construye un mensaje a WhatsApp.

Mayoreo:

- datos mínimos de contacto y necesidad;
- 10+ unidades como referencia;
- no persiste el lead;
- abrir WhatsApp no significa que el mensaje fue enviado.

Validar cliente para experiencia y servidor cuando exista endpoint. Nunca guardar
datos personales en logs.

## MotoBot

El widget está disponible sin bloquear navegación. Debe:

- funcionar con teclado;
- no tapar carrito o CTA;
- cerrar con Escape;
- mostrar asesores solo después del handoff;
- tener estado claro cuando IA no está disponible.

El navegador envía consulta limitada; el servidor recupera máximo 10 productos.

## SEO

- metadatos globales y por ficha;
- `sitemap.ts` con productos públicos, generado de forma paginada;
- `robots.ts`;
- canonical consistente;
- JSON-LD de organización y producto;
- Open Graph con imagen de marca/producto;
- slugs estables;
- no indexar endpoints ni rutas internas.

## Responsive y accesibilidad

La sección de ubicación integra un mapa de Google Maps con título accesible,
carga diferida y enlace externo alternativo.

Anchos de validación obligatorios: 360, 768 y 1440 px.

Móvil:

- logo centrado;
- catálogo de dos columnas cuando no compromete legibilidad;
- formularios de una columna;
- carrito full screen;
- inputs de 16 px;
- safe areas;
- targets de al menos 44 px.

General:

- HTML semántico;
- navegación por teclado;
- foco visible;
- labels y errores asociados;
- contraste WCAG AA;
- regiones `aria-live` solo para cambios útiles;
- `prefers-reduced-motion`;
- imágenes con dimensiones para evitar salto de layout;
- sin errores de hidratación ni consola.

## Rendimiento

- Server Components por defecto; Client Components solo donde hay interacción.
- Imágenes responsive y lazy fuera del primer viewport.
- No importar Prisma, OpenAI ni sincronizador al bundle cliente.
- Evitar dependencias de UI completas por un solo componente.
- Cachear datos públicos y revalidar después de sync.
- Lighthouse móvil objetivo: rendimiento ≥90; accesibilidad, buenas prácticas y
  SEO ≥95.
