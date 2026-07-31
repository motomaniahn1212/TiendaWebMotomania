# Sistema visual

## Personalidad

Motomanía debe sentirse:

- enérgica;
- directa;
- confiable;
- motociclista;
- hondureña;
- comercial sin verse genérica.

No imitar literalmente a Shopify ni a otra marca. La referencia es una tienda
moderna y rápida con identidad propia.

## Paleta

| Token conceptual | Valor actual | Uso |
| --- | --- | --- |
| rojo Motomanía | `#f01625` | CTA, tags, énfasis y estados activos |
| negro principal | `#050505` / `#0c0c0c` | headers, texto fuerte y fondos |
| blanco | `#ffffff` | superficies y contraste |
| papel | `#f3f3f0` / `#f6f6f3` | fondos suaves |
| texto muted | alrededor de `#72746e` | notas y descripciones |
| borde | alrededor de `#deded9` | separación |
| verde | tono de disponibilidad/WhatsApp | estado positivo, no CTA principal |

El rojo identifica acción. Evitar usarlo en superficies demasiado grandes salvo
mayoreo o una sección intencional.

## Tipografía

- **Barlow:** cuerpo, formularios, botones y UI.
- **Barlow Condensed:** títulos, precios, números y nombres de producto.

Patrones:

- títulos en mayúscula;
- peso 700–900;
- interlineado compacto;
- itálica roja para énfasis;
- labels con tracking amplio;
- cuerpo legible y menos comprimido.

Las fuentes se cargan desde Google Fonts. Si el proyecto se publica con requisitos
de privacidad o rendimiento, alojarlas localmente.

## Logo

- Archivo oficial: `logo-motomania.png`.
- Se usa como `background-image`, no como texto reconstruido.
- Header móvil: centrado.
- No colocar un PNG con fondo blanco dentro de una superficie negra.
- Mantener proporción; no estirar.
- El footer aplica una variante visual mediante filtro CSS.

## Componentes

### Botones

- primario: rojo con texto blanco;
- secundario: negro con texto blanco;
- alternativo: blanco/borde;
- altura táctil aproximada mínima: 44 px;
- copy corto y de acción;
- mantener estados de foco visibles.

### Tarjetas

- borde gris sutil;
- radio entre 12 y 14 px;
- imagen dominante;
- tag rojo arriba;
- nombre compacto;
- precio claro;
- estado verde;
- quick add negro que puede pasar a rojo.

### Formularios

- labels en mayúscula;
- inputs grandes;
- foco rojo;
- mensajes cerca del control;
- una columna en móvil;
- no depender solo del color para el error.

### Carrito

- header negro;
- contenido claro;
- stepper compacto;
- precio/tier juntos;
- CTA rojo al final;
- full screen en móvil.

### MotoBot

- verde se reserva para el canal de conversación/WhatsApp;
- el panel mantiene lenguaje visual propio, pero convive con rojo/negro;
- asesores ocultos antes del handoff;
- no tapar el CTA principal ni el carrito.

## Espaciado y formas

- secciones principales con aire;
- cards y paneles con radios 7–22 px;
- sombras suaves y oscuras;
- números 01/02/03 como recurso gráfico;
- diagonales rojas solo como acento;
- evitar sumar decoraciones sin función.

## Responsive

Regla móvil:

- contenido principal legible desde 360 px;
- catálogo en dos columnas;
- textos sin superposición;
- imágenes con `object-fit: cover`;
- logo realmente centrado, independiente del ancho de botones laterales;
- safe area inferior en CTA y chat;
- inputs de al menos 16 px para evitar zoom del navegador.

Regla escritorio:

- conservar máximo de ancho y alineación;
- no agrandar controles móviles sin revisar proporción;
- cuatro columnas de producto cuando hay espacio;
- dos columnas en bloques editoriales.

## Movimiento

- transiciones cortas;
- no usar animaciones que bloqueen;
- respetar `prefers-reduced-motion`;
- evitar smooth scroll forzado cuando perjudique navegación accesible.

## Revisión visual obligatoria

Al cambiar diseño comprobar:

- header, logo y badge;
- primer viewport;
- una tarjeta con imagen y otra con fallback;
- ficha con título largo;
- selector de talla;
- carrito vacío y con varios productos;
- mayoreo y ubicación;
- MotoBot cerrado/abierto;
- 360–390 px y escritorio amplio.

