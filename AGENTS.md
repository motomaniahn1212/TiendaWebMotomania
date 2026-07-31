# Motomanía Honduras — reglas obligatorias para personas e IA

Este archivo es la memoria operativa principal del proyecto. Aplica a todo el
workspace. Motomanía fue migrada localmente de un prototipo HTML/SQLite a una
aplicación Next.js preparada para usar una réplica pública MySQL.

## 0. Definición de terminado

Una IA **no puede declarar una tarea terminada** solo porque escribió código.
Antes de entregar debe:

1. leer la documentación obligatoria;
2. ejecutar las validaciones proporcionales al cambio;
3. revisar los flujos afectados;
4. actualizar la memoria documental;
5. comprobar que no expuso secretos ni datos internos;
6. informar los comandos ejecutados, su resultado y cualquier prueba no realizada.

Si una validación no puede ejecutarse, la entrega debe decir **“no validado”**,
explicar el motivo y mantenerlo como pendiente. Nunca se debe afirmar que “todo
funciona” sin evidencia.

La puerta completa está en [docs/VALIDATION.md](docs/VALIDATION.md) y la política
documental en
[docs/DOCUMENTATION-POLICY.md](docs/DOCUMENTATION-POLICY.md).

## 1. Lectura obligatoria antes de editar

Leer completos, en este orden:

1. `AGENTS.md`;
2. [docs/README.md](docs/README.md);
3. [docs/STATUS.md](docs/STATUS.md);
4. [docs/DECISIONS.md](docs/DECISIONS.md);
5. los documentos temáticos de la tabla siguiente.

Si la solicitud cruza varias áreas, cambia arquitectura o no está clara, leer
toda la carpeta `docs/` antes de editar. Cuando la documentación y el código no
coincidan, comprobar ambos y reportar la diferencia; no inventar cuál está bien.

| Tema                                  | Lectura adicional                                                                                                                                              |
| ------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| arquitectura o estructura             | [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/ARCHITECTURE-AUDIT.md](docs/ARCHITECTURE-AUDIT.md), [docs/PROJECT-STRUCTURE.md](docs/PROJECT-STRUCTURE.md) |
| interfaz, ficha, carrito o responsive | [docs/FRONTEND.md](docs/FRONTEND.md), [docs/USER-FLOWS.md](docs/USER-FLOWS.md), [docs/DESIGN-SYSTEM.md](docs/DESIGN-SYSTEM.md)                                 |
| productos, precios o MySQL            | [docs/DATABASE.md](docs/DATABASE.md), [docs/DATA-CATALOG.md](docs/DATA-CATALOG.md)                                                                             |
| SQL Server o sincronización           | [docs/CATALOG-SYNC.md](docs/CATALOG-SYNC.md), [docs/SECURITY.md](docs/SECURITY.md)                                                                             |
| servidor o API                        | [docs/SERVER-API.md](docs/SERVER-API.md), [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)                                                                         |
| MotoBot u OpenAI                      | [docs/AI-BOT.md](docs/AI-BOT.md), [docs/SECURITY.md](docs/SECURITY.md)                                                                                         |
| despliegue                            | [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md), [docs/SECURITY.md](docs/SECURITY.md)                                                                                 |
| desarrollo o pruebas                  | [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md), [docs/VALIDATION.md](docs/VALIDATION.md)                                                                           |
| contenido o contactos                 | [docs/CONTENT-GUIDE.md](docs/CONTENT-GUIDE.md)                                                                                                                 |
| decisiones o estado                   | [docs/DECISIONS.md](docs/DECISIONS.md), [docs/STATUS.md](docs/STATUS.md), [docs/CHANGELOG.md](docs/CHANGELOG.md)                                               |

## 2. Objetivo y alcance vigente

Motomanía es un catálogo público de accesorios, cascos, guantes y repuestos para
motociclistas en Honduras. La primera versión de producción:

- soportará aproximadamente 5,000 productos y miles de visitas al mes;
- permitirá buscar, filtrar, revisar precios y elegir variantes;
- mantendrá el carrito en el dispositivo;
- terminará la cotización por WhatsApp;
- no tendrá login, pagos en línea ni órdenes persistidas;
- usará MotoBot para orientar y hará handoff a una persona cuando corresponda.

Los precios y la disponibilidad son referencias para cotizar. Existencia, talla,
color, compatibilidad, instalación y precio final se confirman con una persona.

## 3. Arquitectura aprobada

Esta decisión reemplaza la arquitectura de producción basada en HTML nativo,
`server.js` y SQLite:

- Node.js 24 LTS, Next.js 16 App Router, React 19 y TypeScript estricto;
- Tailwind CSS 4 y componentes accesibles reutilizables;
- Next.js dinámico alojado en Hostinger Business;
- Prisma 7 con una réplica pública MySQL/MariaDB;
- SQL Server privado como sistema de origen, nunca consultado por el navegador ni
  por una petición pública;
- sincronizador privado con `mssql`, Zod y lotes de hasta 250/7 MiB cada
  15 minutos;
- imágenes optimizadas con Sharp y servidas desde almacenamiento/CDN;
- caché de catálogo que solo se invalida después de una sincronización
  publicada;
- MotoBot recupera como máximo 10 productos relevantes antes de llamar a OpenAI.

Flujo:

```text
SQL Server privado
        ↓ usuario SELECT sobre vista pública
sincronizador privado
        ↓ HTTPS + lotes firmados
API privada de sincronización
        ↓ publicación atómica
MySQL público + almacenamiento de imágenes
        ↓
Next.js dinámico y caché
        ↓
navegador
```

El prototipo HTML/CSS/JS, SQLite y los scripts RMS anteriores son material
heredado durante la migración. No deben convertirse en dependencias nuevas.

## 4. Reglas de producto y carrito

- La ruta canónica de una ficha es `/productos/[slug]`.
- En las tarjetas el CTA dice **Agregar**. Si requiere talla, ese CTA abre la
  ficha en vez de agregar una variante vacía.
- `id` y `sku` son estables; no se reciclan ni cambian por razones visuales.
- Un producto con variantes exige elegir una opción válida antes de agregarlo.
- Cada combinación `productId + variant` (código estable opcional) es una línea
  diferente.
- El nivel de precio usa la cantidad total del mismo producto:
  - 1 unidad: regular;
  - 2 a 9: dúo;
  - 10 o más: mayorista.
- Los precios se guardan y calculan como enteros en centavos de lempira.
- El servidor recalcula producto, variante y precio; nunca confía en totales del
  navegador.
- El carrito vive en `localStorage`; no crea una orden.
- “Finalizar” construye un mensaje de WhatsApp y una persona confirma la venta.
- La vista del catálogo entrega 8 productos por página; la API nunca admite más
  de 48 ni entrega los 5,000 en una sola respuesta.

## 5. Reglas de datos y sincronización

- SQL Server es privado y la web pública jamás se conecta a él.
- El usuario del sincronizador debe tener únicamente `SELECT`, idealmente sobre
  una vista preparada.
- Solo se admiten campos de la allowlist pública.
- Está prohibido copiar costo, último costo, reposición, proveedor, margen,
  clientes, notas internas o credenciales.
- Una sincronización usa tablas de preparación y se publica de forma atómica.
- Un lote fallido no modifica el catálogo visible.
- El agente usa `requestId` determinista, cursor posterior al éxito y
  solapamiento incremental de cinco minutos; la ventana se cierra con
  `SYSUTCDATETIME()` en el origen.
- Cada envío exige firma HMAC, fecha, identificador único y protección contra
  reenvíos.
- Cada lote admite hasta 250 productos/7 MiB; la API corta el stream al superar
  8 MiB.
- Cada request incluye `x-sync-content-sha256`: headers y digest se autentican
  antes del body. Después se consumen nonce/cuota, se permiten dos cuerpos por
  proceso durante 30 segundos y se verifica el hash real.
- El proxy/WAF debe imponer sus propios límites de ingress; evaluar allowlist o
  mTLS en staging.
- Solo una corrida puede estar `RECEIVING`/`PUBLISHING`; el mutex, publicación y
  liberación son transaccionales.
- `ProductIdentity` conserva ID, SKU y slug históricos: no se cambian ni
  reciclan.
- Una sync `FULL` respeta mínimo y caída máxima configurados. El override manual
  exige motivo explícito, firmado y auditable.
- Una sincronización incremental ocurre cada 15 minutos y una completa por la
  noche.
- Las imágenes no se guardan como binarios en MySQL.
- Cada imagen fuente admite como máximo 25 MiB y 40 megapíxeles; el optimizador
  deduplica operaciones concurrentes del mismo hash.
- Una publicación real falla si las URLs HTTPS de imagen no se verifican; el
  publicador externo todavía es una integración obligatoria.
- Antes de contratar o publicar, el diagnóstico completo debe comprobar:
  - datos sin imágenes menores de 1.5 GB;
  - imágenes optimizadas menores de 35 GB.
- Si se supera un límite, se mantiene la aplicación y se cambia el destino a
  Azure SQL/Blob; no se fuerza Hostinger.

## 6. Reglas de MotoBot

- La clave de OpenAI vive solo en el entorno del servidor.
- El navegador nunca recibe la clave ni llama a OpenAI directamente.
- El servidor busca primero y envía al modelo como máximo 10 productos públicos
  relevantes; está prohibido enviar el catálogo completo.
- El bot no inventa existencia, color, talla, compatibilidad, instalación,
  envío, descuento ni precio.
- El carrito recibido se valida y recalcula en servidor.
- Los asesores aparecen solo cuando la respuesta contiene `handoff: true`.
- El grupo de mayoreo aparece solo para un handoff mayorista.
- Toda ruta del bot debe tener límites de tamaño, frecuencia, tiempo y mensajes.

## 7. Diseño y accesibilidad

- Mantener la identidad rojo, negro, blanco y gris.
- Usar Barlow para interfaz y Barlow Condensed para títulos y precios.
- Diseñar desde 360 px sin degradar escritorio.
- Mantener catálogo de dos columnas en móvil cuando el contenido lo permita.
- Carrito a pantalla completa y formularios de una columna en móvil.
- Usar HTML semántico, foco visible, teclado, contraste suficiente, targets de al
  menos 44 px y `prefers-reduced-motion`.
- No introducir colores, tipografías ni espaciados fuera de los tokens.
- No duplicar componentes o estilos para resolver una variante pequeña.

## 8. Seguridad obligatoria

- No abrir, imprimir, copiar ni documentar `.env`.
- No incluir valores reales de hosts, usuarios, claves o teléfonos privados en
  respuestas o Markdown.
- No usar `SELECT *`.
- No consultar tablas internas por comodidad.
- No exponer Prisma, MySQL o SQL Server al navegador.
- No registrar cuerpos completos de sincronización, conversaciones o datos
  personales.
- Validar todo input externo con Zod y límites explícitos.
- Mantener secretos separados entre desarrollo, CI y producción.
- `CATALOG_ALLOW_DEMO` jamás habilita un catálogo demo en una URL pública; el
  arranque de producción debe usar `npm start`.
- El repositorio y `/api/health` repiten la barrera: sin MySQL solo se admite
  demo con opt-in explícito y URL loopback; de otro modo health es `503`.
- Health usa single-flight/caché de 10 segundos y el pool corta
  adquisición/conexión/socket a 5 segundos.
- `NEXT_PUBLIC_SITE_URL` debe ser correcta durante el build de producción.
- `TRUSTED_PROXY_HOPS` es obligatorio y se fija solo después de medir la cadena
  real en staging; la IP se valida contando saltos desde la derecha.
- Chat, búsqueda y carrito usan cuota por cliente y circuito global en memoria.
  Este control es para una instancia y no reemplaza el proxy/WAF.
- Chat y carrito cortan bodies a 15 segundos y limitan toda la operación a
  24/64 ejecuciones simultáneas por proceso.
- No ajustar esas cuotas ni añadir identidad alternativa sin medir antes falsos
  `429` por CGNAT móvil hondureño en staging.
- No servir `docs/`, `AGENTS.md`, migraciones, scripts ni archivos fuente como
  contenido público.

## 9. Organización objetivo

```text
src/
├─ app/                  rutas, páginas, metadatos y API
├─ components/           UI y layout reutilizable
├─ features/             catálogo, carrito, compatibilidad, mayoreo y bot
├─ server/               base, repositorios, servicios, seguridad y sync
├─ config/               configuración pública validada
└─ lib/                  tipos y utilidades compartidas
prisma/                  esquema y migraciones MySQL
tools/catalog-sync/      agente privado de SQL Server
tests/                   unitarias, integración, E2E y carga
docs/                    memoria del proyecto
```

No añadir NestJS, microservicios, Redis, Docker, Kubernetes ni
Elasticsearch/OpenSearch sin una nueva ADR.

## 10. Flujo de trabajo y evidencia

Antes de trabajar:

1. revisar `git status` y conservar cambios ajenos;
2. leer la memoria obligatoria;
3. identificar fuentes de verdad y riesgos;
4. hacer el cambio mínimo coherente con la arquitectura.

Después:

1. ejecutar `npm run validate`;
2. ejecutar `npm run test:e2e` si cambió un flujo de usuario;
3. ejecutar `npm run test:load` si cambió catálogo, caché, búsqueda o base;
4. revisar 360, 768 y 1440 px si cambió interfaz;
5. revisar consola, accesibilidad y enlaces;
6. comprobar ausencia de secretos y campos prohibidos;
7. actualizar documentación y añadir una entrada a `docs/CHANGELOG.md`;
8. reportar una tabla breve de validaciones con comando, resultado y evidencia.

`npm run validate` debe cubrir, como mínimo, formato, lint, TypeScript, pruebas
unitarias y `build:validation`. Ese build usa demo loopback, su `.next` es solo
QA y no se despliega. Producción ejecuta `npm run build` de nuevo con variables
reales. `validate` no sustituye las pruebas E2E, visuales o de carga cuando
correspondan.

## 11. Memoria documental obligatoria

Todo cambio material debe actualizar en la misma tarea:

- el documento temático afectado;
- `docs/STATUS.md` si cambia el estado o los pendientes;
- `docs/DECISIONS.md` si cambia una regla arquitectónica;
- `docs/CHANGELOG.md`;
- `docs/README.md` y esta tabla si se crea un documento.

Todos los enlaces Markdown locales deben existir. Una consulta de solo lectura
puede terminar sin cambios documentales si no modificó el proyecto ni descubrió
información nueva.

## 12. Estado resumido

El stack está aprobado para el alcance y la implementación local existe; las
puertas de infraestructura real y el despliegue siguen pendientes. Antes de
afirmar que una capacidad está en producción, confirmarla en
[docs/ARCHITECTURE-AUDIT.md](docs/ARCHITECTURE-AUDIT.md),
[docs/STATUS.md](docs/STATUS.md), el código real y las validaciones
correspondientes.
