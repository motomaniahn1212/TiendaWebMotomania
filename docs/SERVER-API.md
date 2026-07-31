# Servidor y API

## Runtime

La aplicación usa route handlers y Server Components de Next.js 16 sobre Node.js
24 LTS. Prisma 7 consulta MySQL con un pool máximo de ocho conexiones. Solo
módulos `server-only` pueden importar Prisma, OpenAI, validadores HMAC o secretos.

## Rutas públicas

| Ruta                | Método | Propósito                             |
| ------------------- | ------ | ------------------------------------- |
| `/`                 | GET    | inicio y productos destacados         |
| `/productos`        | GET    | catálogo paginado                     |
| `/productos/[slug]` | GET    | ficha con 404 real si no existe       |
| `/api/products`     | GET    | búsqueda pública paginada             |
| `/api/catalog/cart` | POST   | revalidar líneas y recalcular precios |
| `/api/chat`         | POST   | MotoBot con contexto limitado         |
| `/api/health`       | GET    | salud sin secretos                    |

Las páginas consultan el repositorio en el servidor. `/productos` acepta búsqueda,
categoría y página en query params; la vista usa 8 productos y la API nunca más de 48.

`GET /api/products` expone el mismo contrato público para carga controlada y
consumidores aprobados. Acepta `q`, `category`, `page` y `pageSize`; rechaza
tamaños mayores de 48 y nunca devuelve el catálogo completo.

`/api/health` devuelve únicamente `{"status":"ok"}` cuando MySQL responde o
cuando el demo local tiene opt-in+loopback. Si falta/falla la base y el demo no
está permitido, responde `503` con `status: "unavailable"` y una fecha. Nunca
devuelve URL de base, modelos, claves, firmas o mensajes internos.

Cuando usa MySQL, health comparte una sola comprobación concurrente y conserva el
resultado 10 segundos por proceso, de modo que como máximo dispara un
`SELECT 1` por ventana. Los timeouts de adquisición, conexión y socket del pool
son de cinco segundos.

Las tres APIs públicas con trabajo variable usan límites en memoria por proceso,
en ventanas de 10 minutos:

| Ruta                | Por cliente | Circuito global |
| ------------------- | ----------: | --------------: |
| `/api/chat`         |          12 |             300 |
| `/api/products`     |         120 |           3,000 |
| `/api/catalog/cart` |          60 |           1,500 |

La clave de cliente es un HMAC de la IP seleccionada. En producción,
`TRUSTED_PROXY_HOPS` debe estar entre 1 y 5; la dirección se toma desde la
derecha de `X-Forwarded-For` y se valida como IPv4/IPv6. El número real de saltos
se confirma en staging. El circuito global reduce abuso con rotación de IP, pero
estos contadores de una instancia no sustituyen el proxy/WAF ni son coordinados
entre varias instancias.

Después de consumir la cuota, MotoBot adquiere uno de 24 cupos y el carrito uno
de 64. El cupo cubre toda la operación, desde la lectura del body hasta la
respuesta, y se libera siempre al terminar. Sin cupo se responde `503` con
`Retry-After`. Ambos bodies tienen timeout total de 15 segundos; sus máximos son
48 KiB para chat y 32 KiB para carrito; una carga lenta recibe `408`. Los gates
son por proceso y tampoco reemplazan el proxy/WAF.

La identidad actual puede agrupar clientes detrás de una IP compartida. Antes de
cambiar las cuotas se miden falsos `429` con CGNAT móvil hondureño. Un
identificador anónimo firmado combinado con IP es una alternativa futura, no un
comportamiento implementado.

### Recalcular carrito

`POST /api/catalog/cart` recibe como máximo 100 líneas con `productId`,
`quantity` de 1 a 99 y código `variant` opcional. La ruta:

- busca productos activos en servidor;
- valida variante y disponibilidad pública;
- agrupa cantidad por producto para aplicar el tier;
- devuelve importe en centavos, datos públicos y problemas por línea;
- usa `Cache-Control: no-store`;
- nunca confía en un precio enviado por el navegador.

## API privada de sincronización

| Ruta                                              | Método | Cuerpo principal                                              |
| ------------------------------------------------- | ------ | ------------------------------------------------------------- |
| `/api/internal/catalog-sync/start`                | POST   | modo, conteo, checksum, fecha y override excepcional opcional |
| `/api/internal/catalog-sync/[sessionId]/batch`    | POST   | número, checksum y lote limitado por productos y bytes        |
| `/api/internal/catalog-sync/[sessionId]/complete` | POST   | totales y checksum final                                      |

Cada request requiere:

```text
x-sync-timestamp: <Unix en milisegundos>
x-sync-nonce: <UUID único>
x-sync-content-sha256: <sha256 hexadecimal del body>
x-sync-signature: v1=<sha256 hexadecimal>
```

Cadena canónica, separada por saltos de línea:

```text
timestamp
nonce en minúsculas
MÉTODO
pathname
x-sync-content-sha256
```

El servidor acepta como máximo cinco minutos de desfase. Antes de leer el body,
valida timestamp, nonce y digest declarado, comprueba en tiempo constante la HMAC
de esos metadatos y consume el nonce/cuota autenticada. El secreto HMAC no viaja
en headers, logs ni documentación.

Cada endpoint exige `application/json` y UTF-8 válido. La API cuenta el stream y
rechaza más de **8 MiB** aunque `Content-Length` falte o sea falso. El agente deja
margen: cada lote contiene 1–250 productos y su JSON canónico no supera
**7 MiB**. Después de autenticar los headers, cada proceso admite como máximo dos
cuerpos simultáneos y corta la lectura completa a los 30 segundos. El tercero
recibe `429` y una carga lenta recibe `408`. Al terminar, compara en tiempo
constante el SHA-256 real con `x-sync-content-sha256` antes de parsear JSON.

La cuota de 120 requests por minuto y el nonce se consumen después de validar la
firma pero antes de leer el cuerpo. No hay una cuota global preautenticación que
un tercero sin secreto pueda agotar. El proxy/WAF debe añadir su propia
protección de body, timeout, tasa y concurrencia; idealmente, allowlist o mTLS.

### Inicio

Request conceptual:

```json
{
  "requestId": "<UUID>",
  "mode": "FULL",
  "schemaVersion": 1,
  "expectedProductCount": 5000,
  "expectedChecksum": "<sha256>",
  "sourceGeneratedAt": "<fecha ISO>",
  "allowLargeCatalogDrop": false
}
```

`largeCatalogDropReason` es opcional únicamente cuando
`allowLargeCatalogDrop: true`, requiere 12–240 caracteres y solo se admite en
modo `FULL`.

El agente calcula `requestId` de forma determinista desde toda la declaración.
Reintentar el mismo snapshot devuelve la sesión y su estado: `RECEIVING` puede
continuar, `COMPLETED` termina con éxito y `PUBLISHING` solo se informa, sin
reabrir lotes ni lanzar otra publicación. Cambiar cualquier campo con el mismo ID
produce conflicto. Una sesión fallida/expirada es terminal.

### Lote

```json
{
  "batchNumber": 1,
  "batchChecksum": "<sha256>",
  "products": []
}
```

Máximo 250 productos y 7 MiB desde el agente. Un lote duplicado es idempotente
solo si su checksum y cantidad coinciden; contenido diferente con el mismo número
se rechaza.

### Finalización

```json
{
  "totalProducts": 5000,
  "totalBatches": 20,
  "checksum": "<sha256>"
}
```

La API valida conteos, continuidad, checksums, ledger de identidad y staging
antes del commit. Para una `FULL`, compara el tamaño con
`CATALOG_FULL_SYNC_MIN_PRODUCTS` y `CATALOG_FULL_SYNC_MAX_DROP_PERCENT`, salvo
override firmado y auditado.

Un mutex en MySQL permite una sola corrida activa. La transición a `PUBLISHING`,
reemplazo, actualización de `ProductIdentity`, estado `COMPLETED` y liberación
del lock ocurren dentro de la transacción. Solo después de publicar se invalidan
las etiquetas de caché.

## MotoBot

Request público conceptual:

```json
{
  "messages": [{ "role": "user", "content": "Busco un casco" }],
  "cart": [{ "productId": 123, "variant": "M", "quantity": 1 }],
  "page": { "path": "/productos/casco-ejemplo", "productId": 123 }
}
```

Respuesta:

```json
{
  "reply": "…",
  "handoff": false,
  "handoffType": "none",
  "handoffReason": "…",
  "suggestions": []
}
```

El servidor limita body, historial, mensajes, carrito, tasa y tiempo. Recalcula el
carrito y recupera como máximo 10 productos antes de llamar a OpenAI.

Límites actuales: 48 KiB/15 segundos para recibir el body, 8 mensajes de 500
caracteres, 50 líneas, 12 consultas por cliente y 300 globales cada 10 minutos,
24 operaciones simultáneas por proceso y timeout de 12 segundos para OpenAI.

## Errores

Formato público uniforme:

```json
{
  "error": {
    "code": "INVALID_REQUEST",
    "message": "No pudimos procesar la solicitud."
  }
}
```

No incluir stack traces, SQL, firmas, variables o payloads internos. Códigos
esperados:

- `400` validación;
- `408` timeout al cargar el body de sync;
- `401` firma ausente o inválida;
- `404` recurso o sesión inexistente;
- `409` nonce/lote duplicado o estado incompatible;
- `413` body o lote demasiado grande;
- `415` tipo de contenido no admitido;
- `422` contrato, conteo o checksum inválido;
- `426` HTTPS requerido en producción;
- `429` límite de frecuencia;
- `500` fallo interno saneado;
- `502` upstream inválido;
- `503` base o IA no disponible.

En producción, la instrumentación no registra `error.message` ni el path
concreto. Solo conserva nombre saneado, `code`/`digest` permitidos, método y
template/tipo de ruta. Prisma tampoco emite logs directos de error/warn fuera de
desarrollo.

## Caché

- HTML y consultas públicas usan etiquetas por catálogo/producto.
- La sync no invalida durante recepción ni validación.
- Un commit válido invalida catálogo, categorías, destacados y productos
  afectados.
- Un fallo deja la caché y el catálogo anterior utilizables.

## Pruebas obligatorias

- query pública válida, vacía y fuera de límites;
- paginación 24/48 y búsqueda indexada;
- ficha activa/inactiva/inexistente;
- carrito válido, producto retirado, variante inválida y tiers 1/2/10;
- HMAC correcto, alterado, vencido y nonce repetido;
- digest ausente/inválido y body cuyo hash no coincide con el digest firmado;
- lotes de 250/7 MiB, rechazo de 251 y body de más de 8 MiB;
- dos cuerpos de sync simultáneos, tercero ocupado y timeout de 30 segundos;
- requestId determinista, reanudación y lote repetido igual/diferente;
- full/incremental, cursor con solapamiento, interrupción y commit;
- lock, estado `PUBLISHING`, snapshot antiguo y publicación concurrente;
- guardia de tamaño, override con motivo e identidad ID/SKU/slug histórica;
- proxy confiable, XFF falso/inválido, cuotas por cliente y circuitos globales;
- body lento, gate de 24/64, rechazo `503` y liberación de cupos;
- chat sin IA, rate limit, timeout y máximo 10 productos;
- respuestas sin secretos ni campos prohibidos.
