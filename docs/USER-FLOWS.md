# Flujos de usuario

## 1. Descubrir un producto

```mermaid
flowchart LR
    I["Inicio"] --> C["Catálogo"]
    C --> F["Filtro o búsqueda"]
    F --> P["Página del producto"]
    P --> T{"¿Requiere talla?"}
    T -->|Sí| S["Elegir talla"]
    T -->|No| Q["Elegir nivel/cantidad"]
    S --> Q
    Q --> A["Agregar al carrito"]
```

Reglas:

- la tarjeta abre página, no modal;
- los cascos no se agregan sin talla;
- búsqueda y filtros no inventan disponibilidad.

## 2. Agregar rápido desde catálogo

Producto sin talla:

1. tocar Agregar;
2. aparece stepper;
3. aumentar o disminuir;
4. precio cambia al cruzar 2 o 10 unidades.

Producto con talla:

1. tocar Agregar;
2. abrir ficha;
3. elegir talla;
4. elegir regular, dúo o mayorista;
5. agregar.

## 3. Comprar/cotizar desde carrito

```mermaid
flowchart LR
    A["Productos agregados"] --> D["Abrir carrito"]
    D --> E["Editar cantidad o quitar"]
    E --> R["Revisar tier y subtotal"]
    R --> W["Finalizar por WhatsApp"]
    W --> H["Asesor confirma existencia y precio final"]
```

El mensaje incluye producto, talla, cantidad, nivel, precio unitario y subtotal.
No se solicitan nombre ni teléfono dentro del drawer.

## 4. Consultar compatibilidad

1. llegar a “¿Qué moto tenés?”;
2. ingresar marca, modelo, año y necesidad;
3. corregir campos faltantes;
4. abrir WhatsApp con el resumen;
5. un asesor confirma compatibilidad o instalación.

La web nunca debe declarar una pieza compatible por sí sola.

## 5. Solicitud mayorista

1. entrar desde Mayoreo/Solicitud mayorista;
2. leer mínimo de 10+ unidades;
3. completar datos del cliente y negocio;
4. indicar interés y cantidad;
5. elegir asesor;
6. abrir WhatsApp;
7. enviar el mensaje para que exista el lead.

El formulario no persiste datos. “Abrimos WhatsApp” no significa que el mensaje se
haya enviado.

## 6. Usar MotoBot

```mermaid
flowchart TD
    Q["Pregunta"] --> B["MotoBot responde"]
    B --> N{"¿Hace falta una persona?"}
    N -->|No| Q
    N -->|Sí, tienda| R["Mostrar grupo retail"]
    N -->|Sí, mayoreo| M["Mostrar grupo mayorista"]
    R --> W["WhatsApp con contexto"]
    M --> W
```

Handoff cuando:

- confirma stock, talla o color;
- finaliza compra;
- necesita compatibilidad o instalación;
- solicita mayoreo;
- tiene soporte/reclamo;
- pide hablar con una persona.

Antes de eso, los asesores permanecen ocultos.

## 7. Encontrar la tienda

1. abrir Ubicación;
2. leer dirección y horario;
3. usar Google Maps o video;
4. en móvil, no intentar mover el mapa embebido.

## 8. Volver desde una ficha

- Volver a productos -> `index.html#productos`.
- Logo -> inicio.
- Carrito -> `index.html?cart=open#productos`.
- Relacionado -> otra URL de producto.

## 9. Casos de error

| Caso | Respuesta actual |
| --- | --- |
| búsqueda sin resultado | mensaje vacío del catálogo |
| producto no existente | UI de producto no encontrado |
| imagen faltante | se oculta y queda placeholder |
| IA no configurada | mensaje dentro de MotoBot |
| IA tarda/falla | error recuperable y reintento manual |
| formulario incompleto | validación nativa o mensaje local |
| carrito inválido almacenado | se sanea al leer |

