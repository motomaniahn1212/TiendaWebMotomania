# Estructura del proyecto

## Árbol objetivo

```text
motomania/
├─ src/
│  ├─ app/
│  │  ├─ api/                    health, catálogo, chat y sincronización
│  │  ├─ productos/              listado y ficha por slug
│  │  ├─ layout.tsx              shell, fuentes y metadatos globales
│  │  ├─ page.tsx                inicio
│  │  └─ sitemap.ts              URLs públicas
│  ├─ components/
│  │  ├─ ui/                     componentes accesibles de bajo nivel
│  │  └─ layout/                 header, navegación y footer
│  ├─ features/
│  │  ├─ catalog/                búsqueda, filtros, tarjetas y precios
│  │  ├─ cart/                   estado local, recálculo y WhatsApp
│  │  ├─ compatibility/          consulta de moto
│  │  ├─ wholesale/              solicitud mayorista
│  │  ├─ assistant/              MotoBot y handoff
│  │  └─ location/               tienda, horario y mapa
│  ├─ server/
│  │  ├─ database/               cliente Prisma y límites de conexión
│  │  ├─ repositories/           acceso intercambiable al catálogo
│  │  ├─ services/               reglas de negocio
│  │  ├─ security/               HMAC, rate limit y validaciones
│  │  └─ sync/                   staging, commit e invalidación
│  ├─ config/                    negocio y configuración pública validada
│  ├─ data/                      fixtures demo, nunca fuente productiva
│  ├─ generated/                 cliente Prisma generado; no editar
│  └─ lib/                       tipos, esquemas y utilidades
├─ prisma/
│  ├─ schema.prisma              modelo público
│  └─ migrations/                historial versionado
├─ tools/
│  └─ catalog-sync/              agente privado para SQL Server
├─ public/
│  ├─ brand/                     logo, favicon y activos editoriales
│  └─ products/                  imágenes derivadas generadas
├─ tests/
│  ├─ unit/
│  ├─ integration/
│  ├─ e2e/
│  └─ load/
├─ docs/                         memoria técnica
├─ AGENTS.md                     reglas obligatorias para IA
└─ README.md                     entrada sencilla
```

El árbol muestra responsabilidades, no obliga a crear carpetas vacías.

## Reglas de dependencia

```text
app/components → features → server repositories/services → Prisma/MySQL
                               ↑
                         lib/config compartidos
```

- `components/ui` no conoce productos ni base de datos.
- `features` contiene comportamiento de negocio y composición de UI.
- Solo código `server-only` puede importar Prisma, secretos, `mssql` u OpenAI.
- Los route handlers llaman servicios; no contienen consultas largas ni reglas
  de precio duplicadas.
- `tools/catalog-sync` es un programa separado. Nunca se empaqueta en el bundle
  público.
- `src/generated` y `public/products` se regeneran; no se editan a mano.
- Los tipos públicos se derivan de esquemas validados; no se exportan modelos
  completos de Prisma al navegador.

## Fuentes de verdad

| Información             | Fuente                                                              |
| ----------------------- | ------------------------------------------------------------------- |
| modelo e índices        | `prisma/schema.prisma` y migraciones                                |
| contrato público        | esquemas Zod/tipos de catálogo y [DATA-CATALOG.md](DATA-CATALOG.md) |
| reglas de precio        | servicio compartido de precios                                      |
| configuración comercial | `src/config/`, validada al iniciar                                  |
| sincronización          | `tools/catalog-sync/` y `src/server/sync/`                          |
| secretos                | variables del entorno autorizado                                    |
| decisiones y estado     | [DECISIONS.md](DECISIONS.md) y [STATUS.md](STATUS.md)               |

## Código heredado

El prototipo raíz HTML/CSS/JS y `server.js` fue retirado después de cubrir sus
flujos con la aplicación Next.js y las pruebas E2E. Sigue recuperable en el
commit de línea base `ee96a20`.

`.data/`, `assets/catalog/` y el importador RMS local permanecen ignorados por
Git como muestras privadas. No forman parte del build, de CI ni de producción.
