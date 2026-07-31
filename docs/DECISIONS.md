# Decisiones de arquitectura

Las decisiones se consideran vigentes hasta que otra entrada las reemplace.

## ADR-001 — Frontend sin framework

- **Estado:** aceptada.
- **Decisión:** conservar HTML, CSS y JavaScript nativo durante la fase de diseño.
- **Motivo:** la web ya funciona, es pequeña y no necesita una migración para cada
  ajuste visual.
- **Consecuencia:** el estado y DOM se mantienen manualmente.

## ADR-002 — Catálogo SQLite solo para desarrollo

- **Estado:** aceptada.
- **Decisión:** usar una SQLite local con campos públicos para diseñar con 100
  productos.
- **Motivo:** evita mantener conexión continua con RMS y reduce exposición.
- **Consecuencia:** no es inventario en tiempo real y requiere reimportar/reiniciar.

## ADR-003 — `/catalog.js` dinámico

- **Estado:** aceptada.
- **Decisión:** Node inyecta el arreglo SQLite antes del runtime existente.
- **Motivo:** conserva el contrato síncrono de `script.js`, `producto.js` y
  `bot.js` sin reescribirlos con `fetch`.
- **Consecuencia:** el catálogo completo se descarga como JavaScript público.

## ADR-004 — Fallback demo

- **Estado:** aceptada para desarrollo.
- **Decisión:** si no existe SQLite, usar los ocho productos de `catalog.js`.
- **Motivo:** la interfaz puede abrirse sin importar datos.
- **Consecuencia:** una copia incompleta puede parecer funcional con datos demo;
  siempre revisar `/api/health`.

## ADR-005 — Página independiente de producto

- **Estado:** aceptada.
- **Decisión:** cada producto abre `producto.html?id=<id>`.
- **Motivo:** mejor lectura móvil, enlace directo y espacio para talla/precios.
- **Consecuencia:** el modal anterior queda descontinuado aunque exista CSS.

## ADR-006 — Tallas basadas en datos

- **Estado:** aceptada.
- **Decisión:** la presencia de `product.sizes` activa selector obligatorio.
- **Motivo:** evitar agregar cascos sin variante.
- **Consecuencia:** `sizes` vacío o mal clasificado produce un flujo incorrecto.

## ADR-007 — Tres niveles de precio

- **Estado:** aceptada.
- **Decisión:** regular 1, dúo 2+, mayorista 10+ del mismo ID.
- **Motivo:** comunicar descuentos por volumen de forma consistente.
- **Consecuencia:** tallas distintas comparten tier, aunque sean líneas separadas.

## ADR-008 — Carrito local versión 2

- **Estado:** aceptada.
- **Decisión:** persistir `[{id, qty, size?}]` en
  `localStorage["motomania-cart-v2"]`.
- **Motivo:** soportar talla sin backend.
- **Consecuencia:** el carrito es por dispositivo y depende de IDs estables.

## ADR-009 — Cuatro productos por página

- **Estado:** aceptada.
- **Decisión:** usar 4 elementos con paginación compacta y elipsis.
- **Motivo:** evitar una lista inicial demasiado larga, especialmente en móvil.
- **Consecuencia:** con 100 productos existen 25 páginas en “Todos”.

## ADR-010 — MotoBot primero, persona después

- **Estado:** aceptada.
- **Decisión:** la IA orienta; contactos aparecen solo con `handoff: true`.
- **Motivo:** no convertir el widget en una lista de WhatsApp.
- **Consecuencia:** el servidor debe devolver motivo/tipo estructurado.

## ADR-011 — Sin conexión directa navegador–RMS

- **Estado:** obligatoria.
- **Decisión:** RMS solo participa en un importador controlado.
- **Motivo:** protección de credenciales, costos y proveedor.
- **Consecuencia:** producción necesitará una capa de datos propia.

## ADR-012 — Seguridad por allowlist de datos

- **Estado:** obligatoria.
- **Decisión:** solo los 15 campos públicos pueden construir SQLite.
- **Motivo:** impedir fuga accidental de campos internos.
- **Consecuencia:** todo cambio de contrato exige revisión coordinada.

## ADR-013 — Móvil primero, escritorio conservado

- **Estado:** aceptada.
- **Decisión:** optimizar desde 360 px sin degradar el layout ancho.
- **Motivo:** gran parte del uso y pruebas ocurre en celular.
- **Consecuencia:** toda mejora visual se revisa en al menos dos anchos.

## ADR-014 — Documentación como memoria de producto

- **Estado:** aceptada el 2026-07-30.
- **Decisión:** `AGENTS.md` es el diccionario raíz y `docs/` la memoria temática.
- **Motivo:** continuar entre chats sin reconstruir contexto.
- **Consecuencia:** toda IA debe cumplir la puerta de lectura antes de editar y
  toda modificación debe actualizar la memoria. Si un tema nuevo no tiene fuente
  de verdad, se crea un Markdown y se enlaza en ambos índices.

## Cómo añadir una decisión

Agregar:

- fecha;
- estado;
- decisión;
- motivo;
- consecuencias;
- archivos afectados;
- si reemplaza otra ADR.
