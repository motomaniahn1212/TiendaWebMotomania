# Base de datos pública

## Propósito

MySQL/MariaDB contiene únicamente la réplica pública que necesita la web. SQL
Server sigue siendo el origen comercial privado. La réplica es reconstruible y
no contiene cuentas, pagos, órdenes ni datos de clientes.

Prisma 7 es la capa de acceso. `prisma/schema.prisma` y sus migraciones son la
fuente de verdad ejecutable; este documento explica su intención.

## Entidades

### `Category`

| Campo conceptual | Regla                          |
| ---------------- | ------------------------------ |
| `id`             | clave interna                  |
| `slug`           | único, estable y apto para URL |
| `name`           | nombre público                 |
| timestamps       | alta y actualización           |

### `Product`

| Campo conceptual                    | Regla                                                |
| ----------------------------------- | ---------------------------------------------------- |
| `id`                                | ID numérico estable del origen; no se recicla        |
| `sku`                               | único y buscable                                     |
| `slug`                              | único y canónico                                     |
| `name`                              | nombre público                                       |
| `description`                       | descripción pública saneada                          |
| `status`                            | `ACTIVE` o `INACTIVE`                                |
| `availability`                      | `AVAILABLE`, `LIMITED`, `ON_REQUEST` o `UNAVAILABLE` |
| `categoryId`                        | relación obligatoria                                 |
| `featured`                          | inclusión editorial en inicio                        |
| `compareAtPriceCents` / `badge`     | promoción pública opcional                           |
| `sourceUpdatedAt`                   | fecha de cambio del origen público                   |
| `publishedAt` / `publishedBySyncId` | trazabilidad de publicación                          |

### `ProductIdentity`

Ledger histórico separado del catálogo activo:

| Campo conceptual             | Regla                                                  |
| ---------------------------- | ------------------------------------------------------ |
| `productId`                  | ID público histórico; clave primaria                   |
| `sku`                        | único; nunca se reasigna a otro ID                     |
| `slug`                       | único; nunca se reasigna a otro ID                     |
| `firstSeenAt` / `lastSeenAt` | primera y última aparición en una publicación aceptada |

Una sync completa puede retirar un `Product`, pero no borra su
`ProductIdentity`. Antes de publicar, el servidor impide:

- cambiar SKU o slug de un ID ya conocido;
- reutilizar un SKU o slug histórico con otro ID;
- repetir SKU o slug entre IDs del mismo snapshot.

Esto protege URLs, carrito y referencias externas. El ledger no es un backup del
producto ni permite restaurar su contenido.

### `ProductVariant`

Representa talla u otra opción vendible.

| Campo conceptual | Regla                                 |
| ---------------- | ------------------------------------- |
| `id`             | clave interna                         |
| `productId`      | relación obligatoria                  |
| `code` / `label` | identificador estable y texto visible |
| `type`           | `SIZE`, `COLOR` u `OTHER`             |
| `availability`   | estado público de la variante         |
| `position`       | orden visible                         |

Una combinación `(productId, code)` debe ser única.

### `PriceTier`

| Campo conceptual | Regla                          |
| ---------------- | ------------------------------ |
| `productId`      | producto relacionado           |
| `tier`           | `REGULAR`, `DUO` o `WHOLESALE` |
| `minQuantity`    | 1, 2 o 10                      |
| `unitPriceCents` | entero no negativo             |

La combinación `(productId, tier)` es única. No usar `FLOAT` ni números decimales
de JavaScript para persistir dinero.

### `ProductImage`

| Campo conceptual   | Regla                                    |
| ------------------ | ---------------------------------------- |
| `productId`        | producto relacionado                     |
| `url`              | ruta pública en almacenamiento/CDN       |
| `contentHash`      | evita volver a subir una imagen idéntica |
| `width` / `height` | dimensiones positivas                    |
| `altText`          | texto alternativo público                |
| `format`           | `webp` o `avif`                          |
| `position`         | orden visible                            |

MySQL guarda metadatos, no bytes de imagen.

### `CatalogSyncRun`

Registra una importación sin copiar secretos ni el catálogo completo en logs.

| Campo conceptual                                        | Regla                                                        |
| ------------------------------------------------------- | ------------------------------------------------------------ |
| `id`                                                    | ID de sesión generado por la aplicación                      |
| `clientRequestId`                                       | UUID único para inicio idempotente                           |
| `mode`                                                  | `INCREMENTAL` o `FULL`                                       |
| `status`                                                | `RECEIVING`, `PUBLISHING`, `COMPLETED`, `FAILED` o `EXPIRED` |
| `schemaVersion`                                         | versión del contrato recibido                                |
| `expectedProductCount` / `receivedProductCount`         | control de productos                                         |
| `receivedBatchCount` / `publishedProductCount`          | control de lotes/publicación                                 |
| `expectedChecksum`                                      | resumen del contenido normalizado                            |
| `sourceGeneratedAt`, `createdAt`, `expiresAt` y finales | trazabilidad temporal                                        |
| `allowLargeCatalogDrop`                                 | override explícito para una reducción `FULL` excepcional     |
| `largeCatalogDropReason`                                | motivo auditable de 12–240 caracteres                        |
| `errorCode` / `errorMessage`                            | resumen saneado, sin payload ni credenciales                 |

`CatalogImportProduct` y `CatalogImportBatch` aíslan staging por corrida.
`SyncRequestNonce` persiste nonces usados durante 10 minutos para impedir replay.
Staging fallido o expirado se conserva 7 días para diagnóstico y después se
limpia. Ninguna de estas tablas se consulta desde el catálogo público.

### `CatalogSyncLock`

Mutex de una sola fila para impedir dos publicaciones simultáneas. Conserva el
`activeSyncRunId` y cuándo se adquirió. Se toma/repara dentro de una transacción
serializable; acompaña los estados `RECEIVING` y `PUBLISHING` y se libera con el
commit `COMPLETED` o al marcar un fallo. No se edita manualmente.

## Índices mínimos

- únicos en `Product.sku`, `Product.slug` y `Category.slug`;
- únicos en `ProductIdentity.sku` y `ProductIdentity.slug`;
- `Product(categoryId, status)`;
- `Product(status, sourceUpdatedAt)` y `Product(featured, status)`;
- índices de búsqueda sobre SKU, nombre y descripción según soporte real de
  MySQL;
- `ProductVariant(productId, position)`;
- `PriceTier(productId, minQuantity)`;
- `ProductImage(productId, position)` y `ProductImage(contentHash)`;
- staging por `syncRunId` y clave del producto.

Todo índice nuevo debe justificarse con una consulta real y medirse; no se
duplican índices “por si acaso”.

## Consultas públicas

- Listado visible: 8 por página; máximo 48 por consulta del repositorio.
- Detalle: por `slug` único y estado visible.
- Destacados: límite pequeño y orden estable.
- Búsqueda de MotoBot: máximo 10.
- Recalculo de carrito: solo IDs solicitados y campos necesarios.

El navegador nunca recibe modelos Prisma completos. Los repositorios transforman
registros a DTO públicos validados.

## Pool y tiempo de respuesta

La aplicación usa como máximo ocho conexiones de base. Destino y credenciales
viven en el entorno; los límites operativos viven en código. El adaptador limita
adquisición, conexión y socket a cinco segundos. Evitar crear un `PrismaClient`
por request; reutilizar una instancia por proceso.

Objetivos:

- página cacheada p95 menor de 800 ms;
- búsqueda p95 menor de 1.5 s;
- menos de 1% de errores bajo la carga acordada.

## Migraciones

Orden vigente:

1. `20260730000000_production_catalog`: catálogo, staging, nonces e índice
   `FULLTEXT`;
2. `20260730010000_catalog_sync_lock`: mutex y búsqueda de corridas por fecha de
   origen;
3. `20260730020000_full_catalog_size_guard`: autorización y motivo de reducción
   excepcional;
4. `20260730030000_product_identity_ledger`: ledger histórico y carga inicial
   desde `Product`.

Después de aplicar la cuarta migración, `ProductIdentity` se convierte en parte
de la integridad del catálogo. Backup y restore deben incluirlo junto con
`Product`, `CatalogSyncRun` y las demás tablas.

1. Cambiar `schema.prisma`.
2. Crear y revisar una migración en desarrollo.
3. Probarla con datos representativos.
4. Ejecutar `npm run validate`.
5. Respaldar antes de producción.
6. Aplicar con `prisma migrate deploy` durante el despliegue.
7. Verificar salud, consulta y rollback de aplicación.

Las migraciones de producción deben ser compatibles con la versión anterior
durante el despliegue. Una migración destructiva requiere una ADR y plan de
respaldo/restauración.

## Capacidad

Antes de contratar el entorno definitivo se ejecuta una exportación completa:

- la réplica sin imágenes debe ocupar menos de 1.5 GB;
- las imágenes optimizadas deben ocupar menos de 35 GB.

El diagnóstico informa filas, tamaño de tablas/índices e imágenes, sin incluir
datos privados. Superar un umbral bloquea el despliegue en Hostinger y activa la
evaluación de Azure SQL/Blob.

## Respaldo y restauración

- respaldo administrado de MySQL antes de migraciones y publicaciones mayores;
- conservar el último catálogo publicado mientras una sync está en preparación;
- ensayar una restauración antes del lanzamiento;
- documentar RPO/RTO reales cuando Hostinger esté contratado;
- no considerar un archivo SQL sin prueba de restauración como respaldo válido.
