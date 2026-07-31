# Historial de cambios

Este archivo registra entregas materiales, no cada ajuste menor de CSS.

## 2026-07-30 — Memoria del proyecto

### Añadido

- `AGENTS.md` como diccionario raíz para chats futuros.
- carpeta `docs/` con arquitectura, estructura, catálogo, servidor, bot,
  seguridad, frontend, diseño, contenido, flujos, desarrollo, pruebas, decisiones,
  estado y guía de nuevo chat.

### Documentado

- estado de 100 productos y 100 imágenes;
- arquitectura RMS -> snapshot -> SQLite -> Node -> navegador;
- contrato público de productos;
- reglas regular/dúo/mayorista;
- tallas y líneas de carrito;
- flujos de compatibilidad, mayoreo, ubicación y WhatsApp;
- MotoBot y handoff;
- deuda técnica y seguridad antes de producción.

### Cambiado

- la lectura y actualización de la memoria pasan a ser una puerta obligatoria;
- una tarea con cambios no puede cerrarse sin actualizar documentación;
- si aparece un tema nuevo, la IA debe crear su Markdown y enlazarlo en los
  índices.

## Convención futura

Crear una sección por fecha con las categorías necesarias:

- `Añadido`;
- `Cambiado`;
- `Corregido`;
- `Datos`;
- `Seguridad`;
- `Documentación`;
- `Pendiente`.

Registrar:

- nuevas páginas o flujos;
- cambios de contrato;
- cambios de precios/tallas;
- cambios de persistencia;
- rutas o APIs;
- seguridad;
- decisiones visuales importantes.

No registrar:

- pruebas exploratorias sin cambio;
- mensajes de chat;
- secretos;
- credenciales;
- detalles internos de clientes.
