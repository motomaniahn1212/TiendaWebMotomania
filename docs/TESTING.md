# Escenarios de prueba

La puerta y los umbrales obligatorios están en
[VALIDATION.md](VALIDATION.md). Este documento sirve como lista detallada.

## Catálogo y ficha

- 5,000 productos generados/saneados;
- página 1, intermedia y final;
- tamaño 24 y 48; rechazo de mayor;
- búsqueda por SKU, nombre, descripción y categoría;
- caracteres especiales, espacios y query vacía;
- filtro combinado y URL compartible;
- producto activo, inactivo e inexistente;
- canonical, Open Graph, JSON-LD y sitemap;
- imagen principal, responsive y fallback;
- producto con y sin variante.

## Precios y carrito

1. una unidad regular;
2. dos unidades dúo;
3. nueve unidades dúo;
4. diez unidades mayorista;
5. mismo producto con dos tallas;
6. dos productos con tiers independientes;
7. variante retirada;
8. producto retirado;
9. precio cambiado después de guardar;
10. localStorage corrupto;
11. cantidad cero/negativa/excesiva;
12. subtotal y texto de WhatsApp.

Comprobar que la cantidad total del producto define el tier y que el servidor
recalcula.

## Formularios

Compatibilidad:

- campos vacíos;
- año razonable;
- caracteres hondureños;
- resumen correcto;
- no prometer compatibilidad.

Mayoreo:

- required;
- dato de contacto;
- menos/más de 10;
- detalle largo;
- canal correcto;
- no afirmar que abrir WhatsApp envió el mensaje.

No enviar mensajes reales sin autorización.

## MotoBot

- pregunta informativa;
- SKU exacto y texto general;
- cero y diez resultados;
- impedir más de 10;
- tiers;
- talla;
- prompt injection en usuario y descripción;
- cada handoff;
- IA no configurada;
- timeout, salida inválida y rate limit;
- sin datos internos en request/log/error.

## API y seguridad

- query params inválidos;
- método no permitido;
- JSON inválido;
- body grande;
- cuerpos de sync de 7 MiB y rechazo al superar 8 MiB reales de stream;
- dos cargas de sync simultáneas, tercera con `429` y carga de más de 30 segundos
  con `408`;
- error de base saneado;
- rutas internas bloqueadas;
- CSP y headers;
- HMAC válida/alterada/vencida;
- `x-sync-content-sha256` inválido y body distinto del digest firmado;
- replay de nonce;
- `requestId` determinista, reanudación y lote repetido;
- sesión/lote inexistente y estados `PUBLISHING`/terminales;
- full, incremental, cursor después del éxito y solapamiento de cinco minutos;
- guardia de mínimo/caída, override full con motivo y rechazo en incremental;
- identidad histórica ID/SKU/slug;
- una sola publicación concurrente, commit y rollback;
- fuente de imagen >25 MiB o >40 MP, deduplicación y verificación HTTPS
  fail-closed;
- `TRUSTED_PROXY_HOPS`, cadena `X-Forwarded-For` válida/falsa/incompleta;
- cuotas por cliente y circuitos globales de chat, búsqueda y carrito;
- body de chat/carrito mayor de 15 segundos;
- gates de operación 24/64, respuesta `503` y liberación aun ante error.

## Visual

Revisar 360, 768 y 1440 px:

- header, logo y navegación;
- hero y primer viewport;
- catálogo y paginación;
- ficha con nombre largo;
- carrito vacío y lleno;
- formularios;
- mayoreo, ubicación y footer;
- MotoBot;
- scroll, foco, contraste y reduced motion.

## Despliegue

- build limpio;
- migraciones sobre base vacía y existente;
- health;
- HTTPS;
- una página cacheada;
- búsqueda;
- 404;
- API interna sin firma;
- sync completa controlada;
- cadena de proxy medida y circuitos de abuso;
- rollback de aplicación y catálogo.
