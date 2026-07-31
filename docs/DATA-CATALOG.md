# Contrato público del catálogo

## Alcance

La web trabaja con una proyección pública de aproximadamente 5,000 productos. El
contrato no representa toda la base comercial y nunca incluye datos internos.

Fuente de producción:

```text
SQL Server privado → sincronizador saneado → MySQL público → Next.js
```

La SQLite de 100 productos es solo una muestra heredada de desarrollo.

## Producto público

| Campo                 | Tipo conceptual | Regla                                           |
| --------------------- | --------------- | ----------------------------------------------- |
| `id`                  | entero          | estable, no se recicla                          |
| `sku`                 | texto           | público, único y buscable                       |
| `slug`                | texto           | URL canónica única                              |
| `name`                | texto           | nombre comercial saneado                        |
| `description`         | texto           | contenido público, nunca instrucciones internas |
| `category`            | objeto resumido | slug y nombre públicos                          |
| `status`              | enum            | `ACTIVE` o `INACTIVE`                           |
| `availability`        | enum            | estado para cotizar, no inventario exacto       |
| `variants`            | arreglo         | opciones activas como talla                     |
| `prices`              | arreglo         | regular, dúo y mayorista en centavos            |
| `images`              | arreglo         | URL, dimensiones, alt y orden                   |
| `featured`            | booleano        | selección editorial                             |
| `compareAtPriceCents` | entero o `null` | precio anterior opcional                        |
| `badge`               | texto o `null`  | etiqueta comercial autorizada                   |
| `sourceUpdatedAt`     | fecha           | cambio público en el origen                     |

Las respuestas de listado pueden omitir descripción completa, variantes
secundarias e imágenes adicionales. La ficha obtiene el detalle necesario.

## Dinero y niveles

Todos los importes se persisten como enteros en centavos de lempira:

```text
cantidad total del mismo productId
1 unidad   → precio regular
2 a 9      → precio dúo
10 o más   → precio mayorista
```

Variantes distintas del mismo producto comparten nivel. El carrito no aporta el
precio definitivo: el servidor vuelve a consultar y calcular antes de construir
la cotización.

## Variantes

- Un producto con variantes requiere seleccionar una activa.
- Las variantes `SIZE` de la categoría `cascos` no forman parte del producto
  público ni se solicitan en la ficha o el carrito; otras variantes se conservan.
- Cada `productId + variant` (código de variante) crea una línea distinta.
- La etiqueta visible no reemplaza al código estable.
- Una variante retirada invalida esa línea y pide al cliente elegir otra.
- Un producto sin variantes no debe inventar una opción “única”.

## Disponibilidad

La base pública usa estados generales como “disponible para cotizar” o “consultar”.
No publica unidades exactas, ubicaciones internas ni promesas de existencia. La
confirmación humana sigue siendo obligatoria.

## Listado y búsqueda

Entrada:

- texto de búsqueda limitado;
- categoría por slug;
- página positiva;
- tamaño 8 en la vista pública, máximo 48 en el contrato del repositorio;
- orden dentro de una lista permitida.

Salida:

- elementos públicos;
- página y tamaño;
- total o indicador de siguiente página;
- filtros aplicados.

Buscar contempla SKU, nombre, descripción y categoría con índices. El cliente no
descarga el catálogo completo para filtrar.

## Imágenes

- Los bytes viven en almacenamiento/CDN.
- MySQL conserva URL, hash, tamaño, dimensiones, alt y orden.
- Se generan WebP/AVIF responsive.
- El nombre derivado del hash permite caché inmutable.
- Una fuente no puede superar 25 MiB ni 40 megapíxeles.
- Operaciones concurrentes del mismo hash se deduplican y el archivo existente
  se valida antes de reutilizarlo.
- La publicación del catálogo falla si cada variante no está disponible por
  HTTPS bajo la base configurada y con tipo `image/*`.
- La UI debe tener proporción reservada, `loading` apropiado y fallback.
- No se reutiliza una URL mutable para contenido visual diferente.

## Allowlist y prohibiciones

Público:

- identidad comercial, descripción, categoría;
- precios de venta autorizados;
- variantes;
- imagen;
- estado público;
- metadatos editoriales.

Prohibido:

- costo, último costo o reposición;
- proveedor, margen o rentabilidad;
- stock exacto o ubicación interna;
- clientes, ventas, notas internas;
- host, usuario, contraseña o cualquier credencial.

Una clave desconocida en la importación se rechaza; no se ignora silenciosamente.

## Integridad

- IDs, SKU y slugs únicos;
- un ID no puede cambiar de SKU/slug y un SKU/slug histórico no puede pasar a
  otro ID; `ProductIdentity` conserva esa memoria aunque se retire el producto;
- textos no vacíos y con longitudes máximas;
- precios no negativos y relaciones de tier válidas;
- categorías conocidas;
- variantes únicas;
- referencias de imagen válidas;
- ningún campo sensible;
- conteo y checksum correctos antes de publicar.
- una full respeta el mínimo y la caída porcentual configurados; una excepción
  exige motivo explícito, firma y registro auditable.

El esquema relacional está en [DATABASE.md](DATABASE.md) y el proceso completo en
[CATALOG-SYNC.md](CATALOG-SYNC.md).
