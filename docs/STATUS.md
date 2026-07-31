# Estado actual

Última auditoría: **2026-07-30**, zona horaria de Honduras.

## Resumen verificable

| Área | Estado |
| --- | --- |
| etapa | diseño y desarrollo local |
| servidor | activo con Node en `http://localhost:8765` durante la auditoría |
| fuente de catálogo | `sqlite-dev` |
| productos | 100 |
| imágenes importadas | 100: 79 JPG y 21 PNG |
| distribución | 81 Accesorios, 17 Cascos, 2 Guantes |
| cascos con tallas | 17 de 17 |
| paginación | 4 productos por página; 25 páginas en “Todos” |
| carrito | localStorage `motomania-cart-v2` |
| IA | interfaz lista; `aiConfigured: false` durante la auditoría |
| producción | no preparada ni publicada |

El catálogo y MotoBot se cargan al iniciar `server.js`. Si cambian los datos o
`.env`, se debe reiniciar el servidor.

## Funciones terminadas

- inicio responsive con logo centrado en móvil;
- catálogo real de desarrollo con búsqueda, filtros y paginación compacta;
- tarjetas completas que abren una página de producto;
- página independiente de producto;
- precios regular, dúo y mayorista;
- tallas generadas desde datos y obligatorias en cascos;
- carrito persistente con stepper, subtotal, niveles de precio y sugerencias;
- checkout por WhatsApp sin pedir nombre ni teléfono dentro del carrito;
- formulario de compatibilidad;
- formulario visible de solicitud mayorista;
- ubicación, horario, mapa y video de llegada;
- MotoBot en inicio y producto, con handoff condicional;
- servidor local para PC y celular en la misma red;
- importación de 100 productos a una SQLite pública y saneada;
- memoria persistente en `AGENTS.md` y `docs/`, con lectura y actualización
  obligatorias para tareas futuras.

## Comportamientos que se deben preservar

- ficha independiente, no modal;
- botón “Agregar” también para cascos; la talla se elige en la ficha;
- regular 1, dúo 2+, mayorista 10+ del mismo producto;
- visita limpia al inicio comienza arriba;
- asesores ocultos hasta que MotoBot recomiende handoff;
- confirmación humana de existencia, talla, compatibilidad y precio final;
- experiencia móvil prioritaria sin romper escritorio.
- ninguna modificación se cierra sin actualizar la documentación relacionada.

## Deuda técnica conocida

### Prioridad alta antes de producción

1. El servidor local escucha en `0.0.0.0`, no tiene TLS ni autenticación y no debe
   exponerse a Internet.
2. La conexión de importación pide intención de solo lectura, pero la garantía
   real debe ser un usuario SQL con permisos `SELECT` mínimos y una vista pública.
3. La lista de archivos bloqueados en `server.js` debe normalizar mayúsculas y
   minúsculas en Windows.
4. Mover todos los identificadores de conexión fuera del script de importación.
5. Evitar servir documentación y archivos Markdown como estáticos.
6. Confirmar con el negocio el significado real de las tarifas RMS usadas como
   dúo y mayorista.

### Mantenimiento de interfaz

1. `styles.css` acumula muchas capas de overrides y CSS sin uso.
2. Queda CSS antiguo para modal de producto, categorías, promoción e historia.
3. `styles.css` aún contiene estilos viejos del widget y `bot.css` los redefine.
4. El orden visible de secciones depende de que `script.js` mueva `#productos`.
5. `searchPanel` y `searchClose` no tienen un flujo funcional.
6. Falta focus trap o `inert` en carrito, menú y bot.
7. La página de producto no devuelve un 404 HTTP real para un ID inexistente.
8. El año máximo del formulario de compatibilidad está fijado en 2026.

### Datos y rendimiento

1. Las imágenes importadas ocupan aproximadamente 28.6 MB y todavía no se
   optimizan en un pipeline.
2. El importador puede dejar imágenes huérfanas o parciales si la importación
   falla.
3. El builder debe validar con más rigor categorías, rangos de precios e imágenes.
4. El catálogo solo se recarga al reiniciar el servidor.
5. MotoBot incorpora el catálogo completo en sus instrucciones; eso no escala a
   miles de productos.
6. No hay pruebas automáticas, lint ni build de producción.

## Archivos legacy o no activos

- `Nuevo Documento de texto.html`: prototipo antiguo, no enlazado desde la web
  actual. No modificar ni reactivar salvo solicitud explícita.
- bloques `.product-modal*` en `styles.css`: interfaz anterior reemplazada por
  `producto.html`.
- estilos de categorías, promoción e historia sin HTML activo.

## Próximas mejoras recomendadas

1. Consolidar contactos públicos en una configuración única.
2. Limpiar y modularizar CSS en una tarea dedicada.
3. Optimizar las 100 imágenes a WebP/AVIF y generar tamaños responsive.
4. Añadir pruebas automáticas de catálogo, precios, carrito y rutas.
5. Endurecer servidor e importación antes de cualquier publicación.
6. Diseñar la arquitectura de producción separada de RMS.
7. Activar y probar MotoBot únicamente cuando se decida continuar con IA.

## Cómo comprobar que este estado sigue vigente

```powershell
Invoke-RestMethod http://localhost:8765/api/health
```

El resultado esperado en este punto incluye:

```json
{
  "ok": true,
  "aiConfigured": false,
  "catalogSource": "sqlite-dev",
  "catalogProducts": 100
}
```

`aiConfigured` puede cambiar cuando se active la clave privada. No copiar ni
inspeccionar esa clave para verificarlo.
