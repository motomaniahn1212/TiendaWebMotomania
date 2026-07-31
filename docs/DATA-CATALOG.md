# Catálogo y datos

## Estado de la copia de desarrollo

Durante la auditoría de 2026-07-30:

- 100 productos;
- 100 imágenes;
- 81 Accesorios;
- 17 Cascos;
- 2 Guantes;
- todos los cascos tienen al menos una talla;
- fuente reportada por el servidor: `sqlite-dev`.

Es una fotografía de desarrollo, no inventario en tiempo real.

## Contrato público de producto

Este es el único contrato permitido entre datos y navegador:

| Campo | Tipo | Uso |
| --- | --- | --- |
| `id` | número entero | clave estable, URL y carrito |
| `sku` | texto | búsqueda y referencia pública |
| `name` | texto | nombre comercial |
| `category` | texto | `Cascos`, `Guantes` o `Accesorios` |
| `sizes` | arreglo de texto opcional | tallas disponibles; su presencia obliga selección |
| `price` | número | precio regular unitario |
| `duo` | número | precio unitario desde 2 |
| `wholesale` | número | precio unitario desde 10 |
| `old` | número o `null` | precio anterior cuando hay oferta |
| `promo` | booleano | inclusión en filtro Ofertas |
| `tag` | texto | etiqueta como `OFERTA` |
| `description` | texto | detalle público y contexto para MotoBot |
| `image` | texto | ruta o URL pública |
| `stockStatus` | texto | mensaje de cotización, no stock exacto |

No añadir campos de costo, margen, proveedor, ubicación interna o credenciales.

## Reglas de precio

```text
cantidad total del mismo producto = suma de todas sus tallas

1 unidad      -> price
2 a 9        -> duo
10 o más     -> wholesale
```

Ejemplo: 1 casco talla M + 1 casco talla L usa precio dúo para ambas líneas.

El importador actual interpreta:

- precio de venta/oferta activo como `price`;
- una tarifa RMS pública como `duo`;
- otra tarifa RMS pública como `wholesale`;
- regular anterior como `old` cuando existe una oferta válida.

Esos mapeos son supuestos de negocio que se deben confirmar antes de producción.

## Tallas

- El frontend considera que un producto requiere talla cuando `sizes` es un
  arreglo.
- La ficha genera opciones desde el arreglo, no desde HTML fijo.
- El importador detecta `S`, `M`, `L`, `XL` y `XXL` en el texto del casco.
- Si un casco no contiene una talla detectable, usa `M`, `L`, `XL`.
- Productos sin talla deben omitir `sizes`; no usar un arreglo vacío en datos
  entregados al navegador.

## Categorías

La importación actual usa una heurística de nombre:

- empieza por `CASCO` -> Cascos;
- empieza por `GUANTE` -> Guantes;
- cualquier otro nombre -> Accesorios.

Esto puede clasificar mal productos con otra forma de nombrarse. Una futura
integración debe usar una categoría explícita o una tabla de mapeo validada.

## Esquema SQLite

Tabla `products`:

```sql
CREATE TABLE products (
  id INTEGER PRIMARY KEY,
  sku TEXT NOT NULL,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  sizes_json TEXT NOT NULL DEFAULT '[]',
  price REAL NOT NULL,
  duo REAL NOT NULL,
  wholesale REAL NOT NULL,
  old_price REAL,
  promo INTEGER NOT NULL DEFAULT 0 CHECK (promo IN (0, 1)),
  tag TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  image TEXT NOT NULL,
  stock_status TEXT NOT NULL DEFAULT 'Disponible para cotizar'
);
```

Índices:

- `products_category_index`;
- `products_name_index`.

Tabla `metadata`:

- `product_count`;
- `created_at`.

## Pipeline de importación

1. `scripts/import-rms-dev.ps1` hace un `SELECT` explícito.
2. Solo considera artículos activos, vendibles, con precio, cantidad e imagen.
3. Normaliza y limita textos.
4. Toma la primera imagen válida y la guarda en `assets/catalog/`.
5. Construye un objeto con la allowlist pública.
6. Guarda `.data/rms-public-products.json`.
7. Ejecuta `scripts/build-dev-catalog.js`.
8. El builder rechaza claves desconocidas o nombres sensibles.
9. Crea una SQLite temporal dentro de una transacción.
10. Sustituye la SQLite final solo al terminar.

## Datos que no se extraen

La consulta no debe incorporar:

- costo;
- último costo;
- costo de reposición;
- proveedor, supplier o vendor;
- margen;
- credenciales;
- notas internas.

La lista de campos de venta permitidos está en el código del importador y la
allowlist definitiva está en `build-dev-catalog.js`.

## Imágenes

- Ruta actual: `assets/catalog/<id>.<ext>`.
- Formatos actuales: JPG y PNG.
- El importador reconoce además WebP, GIF y BMP.
- Archivos con firma desconocida se omiten.
- Una imagen faltante se oculta en la interfaz y aparece el fondo de la tarjeta.

Pendiente: limpiar huérfanas y generar versiones optimizadas.

## Integridad requerida

Antes de aceptar una importación:

- cantidad esperada igual a la entregada;
- IDs enteros, únicos y estables;
- nombres no vacíos;
- precios numéricos y no negativos;
- `wholesale <= duo <= price`, salvo una excepción de negocio documentada;
- categorías conocidas;
- tallas solo donde corresponda;
- rutas de imagen existentes;
- ninguna clave fuera de la allowlist;
- ninguna palabra sensible en nombres de campos.

## Regeneración

El snapshot y la SQLite están ignorados por Git. Para construir desde un snapshot
ya saneado:

```powershell
node scripts/build-dev-catalog.js .data/rms-public-products.json
```

Después se reinicia `server.js`.

La importación completa se explica en [DEVELOPMENT.md](DEVELOPMENT.md) y sus
riesgos en [SECURITY.md](SECURITY.md).

