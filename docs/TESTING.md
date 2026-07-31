# Pruebas y validación

## Revisión rápida de sintaxis

```powershell
$files = @(
  'server.js',
  'catalog.js',
  'script.js',
  'producto.js',
  'bot.js',
  'scripts/build-dev-catalog.js'
)
$files | ForEach-Object { node --check $_ }
```

## Salud

```powershell
$health = Invoke-RestMethod http://localhost:8765/api/health
$health | ConvertTo-Json
```

Comprobar:

- `ok` verdadero;
- fuente esperada;
- cantidad esperada;
- estado de IA coherente, sin revelar la clave.

## Contrato público

```powershell
$catalog = Invoke-RestMethod http://localhost:8765/api/products
$allowed = @(
  'id','sku','name','category','sizes','price','duo','wholesale',
  'old','promo','tag','description','image','stockStatus'
)
$unexpected = foreach ($product in $catalog.products) {
  $product.PSObject.Properties.Name |
    Where-Object { $_ -notin $allowed }
}
$unexpected | Sort-Object -Unique
```

La salida de `$unexpected` debe estar vacía.

Comprobar también:

```powershell
$catalog.products.Count
$catalog.products | Group-Object category | Select-Object Name,Count
$catalog.products | Where-Object {
  $_.category -eq 'Cascos' -and -not $_.sizes
}
$catalog.products | Where-Object {
  -not (Test-Path -LiteralPath $_.image)
}
```

Las dos últimas consultas deben estar vacías para el catálogo actual.

## Seguridad de rutas

Antes de publicar o después de tocar `server.js`, comprobar que no se puedan
descargar:

- `.env`;
- SQLite y snapshot;
- `scripts/`;
- `server.js` con diferentes mayúsculas;
- `package.json` con diferentes mayúsculas;
- `AGENTS.md`;
- `docs/*.md`.

En el servidor local actual, Markdown todavía es accesible; está documentado como
pendiente y no contiene secretos.

## Matriz visual mínima

| Vista | Ancho sugerido |
| --- | --- |
| móvil pequeño | 360 px |
| móvil común | 390 o 430 px |
| tablet | 768 px |
| laptop | 1024 o 1280 px |
| escritorio | 1440 px o más |

En cada cambio de UI revisar:

- sin scroll horizontal;
- textos sin superposición;
- logo centrado;
- botón de carrito y badge;
- targets táctiles;
- teclado/foco;
- paneles no cortados;
- contraste;
- orientación horizontal si afecta hero/header.

## Inicio

- visita sin hash comienza arriba;
- `#productos`, `#mayoreo` y `#ubicacion` navegan;
- menú abre y cierra por botón, fuera, enlace y Escape;
- búsqueda escritorio y móvil;
- cada filtro;
- paginación inicial, intermedia y final;
- estado sin resultados;
- tarjeta por clic, Enter y Espacio;
- imagen fallida.

## Producto

Probar:

- ID válido sin talla;
- casco con M, L o XL;
- ID inválido;
- título largo;
- cada tier;
- CTA deshabilitado antes de talla;
- agregar talla;
- producto relacionado;
- volver, logo, carrito y WhatsApp.

## Carrito

Casos:

1. vacío;
2. una unidad regular;
3. dos unidades dúo;
4. diez unidades mayorista;
5. mismo casco con dos tallas;
6. bajar a cero;
7. quitar;
8. sugerencia normal;
9. sugerencia con talla;
10. subtotal y mensaje WhatsApp;
11. badge mayor de 99;
12. abrir desde `?cart=open`.

Verificar que el tier usa cantidad total del mismo producto.

## Formularios

Compatibilidad:

- campos vacíos;
- año límite;
- caracteres especiales;
- mensaje correcto.

Mayorista:

- required;
- teléfono;
- cada rango;
- asesor seleccionado;
- detalle con salto de línea;
- status local y URL generada.

No enviar mensajes reales durante una prueba si no está autorizado.

## MotoBot

- abrir/cerrar;
- tocar fuera y Escape;
- cerrar al abrir carrito;
- IA desactivada;
- pregunta informativa;
- cada handoff;
- grupo retail vs mayoreo;
- sugerencias rápidas;
- carrito/talla en contexto;
- rate limit;
- error y timeout;
- sin teléfonos antes de handoff en la interfaz.

## Regresión de documentación

Después de cambiar Markdown:

- todos los enlaces relativos existen;
- no hay rutas absolutas privadas;
- no hay contraseñas, claves o credenciales;
- `AGENTS.md`, `STATUS.md` y el documento temático coinciden.

