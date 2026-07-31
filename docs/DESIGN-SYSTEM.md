# Sistema de diseño

## Principios

Motomanía debe sentirse enérgica, directa, confiable, motociclista y hondureña.
La interfaz prioriza encontrar y cotizar productos; la decoración no compite con
esa tarea.

Reglas:

- móvil primero sin degradar escritorio;
- decisiones visuales mediante tokens, no valores dispersos;
- componentes reutilizables con variantes explícitas;
- accesibilidad integrada, no corregida al final;
- estados de carga, vacío, error y éxito diseñados.

## Tokens

Los tokens viven como variables CSS conectadas a Tailwind. No duplicar el mismo
valor con nombres distintos.

### Color

| Token conceptual | Referencia inicial                    | Uso                                       |
| ---------------- | ------------------------------------- | ----------------------------------------- |
| `brand`          | `#f01625`                             | CTA, tags y estado activo                 |
| `ink`            | `#050505` / `#0c0c0c`                 | texto fuerte y superficies oscuras        |
| `surface`        | `#ffffff`                             | tarjetas y fondo principal                |
| `paper`          | `#f3f3f0` / `#f6f6f3`                 | secciones suaves                          |
| `muted`          | alrededor de `#72746e`                | texto secundario que aún cumple contraste |
| `border`         | alrededor de `#deded9`                | separación                                |
| `success`        | verde accesible                       | disponibilidad y WhatsApp                 |
| `danger`         | rojo semántico distinto si hace falta | errores destructivos                      |

El rojo de marca identifica acción. No usar únicamente color para comunicar
estado.

### Tipografía

- Barlow: cuerpo, controles, navegación y formularios.
- Barlow Condensed: títulos, nombres, precios y números.
- Cargar con `next/font` o archivos locales para evitar saltos y dependencias
  externas.
- Texto de input mínimo 16 px en móvil.
- Cuerpo con interlineado legible; títulos compactos sin cortar palabras.

### Espaciado y forma

- escala consistente basada en múltiplos pequeños;
- targets táctiles mínimos de 44 × 44 px;
- radios de 8–16 px para controles/tarjetas y mayores solo en paneles;
- sombras suaves reservadas para elevación real;
- ancho de contenido consistente por sección;
- `safe-area-inset-*` en controles inferiores móviles.

## Componentes base

Implementar variantes en `src/components/ui`, usando shadcn/ui solo cuando aporte
accesibilidad o comportamiento probado.

- `Button`: primary, secondary, outline, ghost y destructive.
- `Input`, `Textarea`, `Select`: label, ayuda, error y estado deshabilitado.
- `Dialog/Drawer`: foco contenido, Escape, retorno de foco y fondo inerte.
- `Badge`: promoción, categoría y estado.
- `ProductCard`: imagen, nombre, precio, disponibilidad y acción.
- `PriceTier`: regular/dúo/mayoreo con cantidad mínima.
- `Pagination`: enlaces reales, actual y estados disabled.
- `Skeleton`, `EmptyState`, `ErrorState`.
- `Toast` o status accesible para confirmaciones no críticas.

No crear un segundo componente si una variante del existente resuelve el caso sin
complicar su API.

## Patrones de producto

### Tarjeta

- proporción de imagen reservada;
- etiqueta sin tapar el producto;
- nombre con límite visual, pero accesible completo;
- precio y estado legibles;
- acción “Agregar”;
- si requiere talla, la acción conserva “Agregar” y abre la ficha.

### Ficha

- galería arriba en móvil y al lado en escritorio;
- precio y variante cerca del CTA;
- aviso de confirmación humana visible;
- CTA no habilitado sin variante;
- contenido relacionado después de la decisión principal.

### Carrito

- drawer lateral en escritorio;
- pantalla completa en móvil;
- stepper compacto;
- nivel y precio unitario juntos;
- subtotal descrito como referencia;
- CTA de WhatsApp al final;
- cambios de precio/variante explicados antes de continuar.

### MotoBot

- verde identifica conversación/WhatsApp, sin reemplazar el rojo principal;
- no tapa carrito, navegación o CTA;
- asesores ocultos antes del handoff;
- indicador claro de cargando, error y modo no disponible.

## Layout responsive

Validar como mínimo:

| Vista         | Ancho   |
| ------------- | ------- |
| móvil pequeño | 360 px  |
| tableta       | 768 px  |
| escritorio    | 1440 px |

Móvil:

- logo centrado;
- navegación compacta;
- catálogo de dos columnas si el ancho útil mantiene texto y target;
- formularios de una columna;
- carrito full screen.

Escritorio:

- navegación completa;
- máximo de ancho consistente;
- hasta cuatro columnas de catálogo;
- bloques editoriales de una o dos columnas según contenido.

No fijar breakpoints por un dispositivo concreto; usar el punto donde el
contenido deja de funcionar.

## Accesibilidad

- WCAG 2.2 AA como objetivo;
- orden DOM igual al orden visual;
- HTML semántico antes que roles ARIA;
- foco visible y lógico;
- teclado completo;
- labels y errores asociados;
- contraste de texto y controles;
- alt útil o vacío para imágenes decorativas;
- `prefers-reduced-motion`;
- no autofocus inesperado;
- `aria-live` solo para cambios breves;
- diálogos con foco contenido y fondo inerte.

## Movimiento

- transiciones cortas y funcionales;
- no animar propiedades costosas cuando se puede usar transform/opacidad;
- no bloquear acciones durante una animación;
- respetar reducción de movimiento;
- evitar scroll suave forzado.

## Revisión obligatoria

Después de cambiar UI:

- 360, 768 y 1440 px;
- header, logo, navegación y primer viewport;
- tarjeta con imagen/fallback y nombre largo;
- ficha con y sin variantes;
- carrito vacío, lleno y con dato cambiado;
- formularios y mensajes de error;
- MotoBot cerrado, abierto y con handoff;
- teclado, foco, contraste y consola;
- Lighthouse según [VALIDATION.md](VALIDATION.md).
