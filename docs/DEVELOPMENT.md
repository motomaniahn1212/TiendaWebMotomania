# Desarrollo local

## Requisitos

- Node.js 24 LTS.
- npm.
- MySQL/MariaDB de desarrollo.
- Navegador moderno.
- Windows o un entorno compatible para el agente privado si debe leer SQL
  Server.

No se necesita acceso a SQL Server para desarrollar la interfaz. Usar fixtures o
una réplica local saneada.

Si `DATABASE_URL` no está definida, el repositorio solo puede usar
`src/data/demo-products.ts` cuando se configuran explícitamente
`CATALOG_ALLOW_DEMO=true` y una `NEXT_PUBLIC_SITE_URL` loopback. Copiar
`.env.example` y dejar `CATALOG_ALLOW_DEMO=false` falla cerrado a propósito.
Producción siempre usa `false`.

## Primer inicio

Para revisar temporalmente la interfaz desde otro dispositivo de la misma red,
el servidor puede escuchar en `0.0.0.0` y `DEV_ALLOWED_ORIGINS` debe contener
únicamente la IP LAN explícita usada por ese dispositivo. Esta opción es solo de
desarrollo y no autoriza un catálogo demo en una URL pública.

```powershell
npm install
Copy-Item .env.example .env.local
```

Completar valores únicamente en el equipo autorizado, sin pegarlos en un chat.
Si todavía no hay MySQL local, cambiar únicamente para esa prueba:

```dotenv
NEXT_PUBLIC_SITE_URL=http://127.0.0.1:3000
CATALOG_ALLOW_DEMO=true
```

Luego:

```powershell
npx prisma generate
npx prisma migrate dev
npm run dev
```

Abrir la URL local que muestre Next.js.

Si la migración todavía no terminó y falta alguno de estos scripts, registrarlo
como pendiente; no volver a ampliar el servidor heredado para simular producción.

## Variables

`.env.example` documenta nombres y propósito. Los valores reales viven en un
archivo ignorado o en el almacén del entorno.

Separación:

- aplicación: MySQL, OpenAI y configuración web;
- agente privado: SQL Server, HMAC y endpoint de sync;
- CI: solo secretos necesarios para pruebas/despliegue.

No leer o imprimir un `.env` para diagnosticar. Comprobar presencia con mensajes
booleanos saneados.

Nombres actuales de la aplicación:

- `NEXT_PUBLIC_SITE_URL`, `CATALOG_ALLOW_DEMO` y `CATALOG_DEMO_SIZE`;
- `DATABASE_URL`;
- `CATALOG_SYNC_SECRET`;
- `CATALOG_FULL_SYNC_MIN_PRODUCTS` y
  `CATALOG_FULL_SYNC_MAX_DROP_PERCENT`;
- `TRUSTED_PROXY_HOPS` y `RATE_LIMIT_SALT`;
- `OPENAI_API_KEY`;
- `OPENAI_MODEL`;
- `ASSISTANT_SAFETY_SALT`.

Nombres actuales exclusivos del agente:

- `RMS_SQL_SERVER`, `RMS_SQL_PORT`, `RMS_SQL_DATABASE`, `RMS_SQL_USER`,
  `RMS_SQL_PASSWORD` y `RMS_SQL_PUBLIC_VIEW`;
- `RMS_IMAGE_SOURCE_ROOT`, `CATALOG_IMAGE_OUTPUT_DIR` y
  `CATALOG_IMAGE_PUBLIC_BASE_URL`;
- `CATALOG_IMAGE_PUBLICATION_MODE`, `CATALOG_SYNC_BASE_URL`,
  `CATALOG_SYNC_CURSOR_FILE` y `CATALOG_SYNC_SECRET`.

Los nombres se pueden documentar; sus valores reales no.

Next.js local carga `.env.local`. `tsx tools/catalog-sync/index.ts` **no** carga
ese archivo automáticamente: PowerShell, la tarea programada o el almacén de
secretos del equipo debe inyectar las variables del agente en el proceso.

`NEXT_PUBLIC_SITE_URL` queda incorporada durante el build. En producción se
define antes de `npm run build`. `TRUSTED_PROXY_HOPS` es obligatorio fuera del
modo demo y el valor real se mide en staging; `1` en `.env.example` es solo una
muestra.

## Build de validación y build real

`npm run validate` termina con `build:validation`: ejecuta Next.js con demo
explícito, URL loopback y sin DB/OpenAI para ser reproducible. El directorio
`.next` que deja es solo QA y **no se despliega**.

El proveedor debe ejecutar un build nuevo:

```powershell
npm run build
```

Ese comando usa las variables reales, queda fail-closed y debe ejecutarse con
`NEXT_PUBLIC_SITE_URL` definitiva, MySQL y demás configuración productiva.

## Prisma

Después de modificar el esquema:

```powershell
npx prisma format
npx prisma validate
npx prisma migrate dev --name <nombre_descriptivo>
npm run validate
```

Revisar el SQL generado. No editar una migración ya aplicada en producción.

## Agente de catálogo

Ubicación: `tools/catalog-sync/`.

Modos previstos:

```powershell
npm run catalog:dry-run
npm run catalog:sync -- --full
npm run catalog:sync -- --incremental --since=<fecha-ISO>
npm run catalog:sync -- --full --allow-large-catalog-drop="<motivo explícito>"
```

- `--dry-run`: lee, sanea, valida y reporta; no publica.
- `--full`: snapshot completo, normalmente nocturno.
- `--incremental --since=<ISO>`: primera ventana incremental explícita si aún no
  existe cursor.
- `--allow-large-catalog-drop=<motivo>`: excepción manual solo para full; exige
  12–240 caracteres y queda firmada/auditada.

El agente consulta solo la vista pública configurada en el entorno, con conexión
cifrada y usuario `SELECT`. Cierra la lectura con `SYSUTCDATETIME()`, envía lotes
de máximo 250 y 7 MiB y avanza el cursor únicamente tras publicación correcta.
Los incrementales con cursor solapan cinco minutos. No escribir credenciales como
argumentos.

## Datos de prueba

Mantener fixtures:

- producto sin variante;
- casco con varias tallas;
- tres niveles de precio;
- imagen válida y fallback;
- producto inactivo;
- texto largo y caracteres hondureños;
- catálogo generado de 5,000 productos.

Los fixtures no contienen copias privadas ni datos de clientes.

## Añadir una función

1. Identificar la feature propietaria.
2. Definir esquema Zod y tipos de entrada/salida.
3. Mantener Prisma y secretos en servidor.
4. Reutilizar componentes/tokens.
5. Añadir pruebas unitarias e integración.
6. Añadir E2E si cambia un flujo.
7. Ejecutar la puerta de validación.
8. Actualizar memoria y changelog.

## Cambios sensibles

Producto/precio:

- esquema Prisma y migración;
- allowlist de sync;
- DTO/API;
- servicio de precios;
- UI, bot y pruebas.

Categoría:

- modelo y sync;
- filtros y URL;
- búsqueda, sitemap y pruebas.

Contacto:

- configuración pública única;
- header, formularios, WhatsApp, bot y footer;
- no duplicar números en documentación.

## Cierre

Seguir [VALIDATION.md](VALIDATION.md). El reporte final debe incluir:

| Verificación       | Resultado                        |
| ------------------ | -------------------------------- |
| `npm run validate` | pasó/falló/no ejecutado + motivo |
| E2E                | escenarios y resultado           |
| visual             | anchos revisados                 |
| seguridad          | secretos/campos prohibidos       |
| documentación      | archivos y enlaces               |

Una tarea no está terminada si el reporte oculta validaciones faltantes.
