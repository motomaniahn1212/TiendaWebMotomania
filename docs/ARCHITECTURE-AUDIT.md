# Auditoría de arquitectura

Fecha de revisión: **2026-07-30**.

## Veredicto

La arquitectura elegida es **correcta para el alcance declarado**: alrededor de
5,000 productos, miles de visitas mensuales, catálogo público sin login ni pago,
carrito local y cotización por WhatsApp.

La aprobación es **con condiciones de producción**. El código local demuestra
que la estructura y los controles principales existen, pero no demuestra todavía
que MySQL, SQL Server, almacenamiento/CDN, Hostinger, backups y restauración
funcionen juntos con los datos reales.

Esta auditoría no autoriza una publicación. La puerta de salida sigue siendo
[VALIDATION.md](VALIDATION.md).

## Cómo leer los estados

| Estado                  | Significado                                                  |
| ----------------------- | ------------------------------------------------------------ |
| decisión aprobada       | forma parte de la arquitectura obligatoria                   |
| implementado localmente | existe una implementación inspeccionable en este repositorio |
| pendiente externo       | requiere proveedor, credenciales o infraestructura real      |
| no validado             | no existe evidencia ejecutada suficiente para aprobarlo      |

“Implementado localmente” no equivale a “probado en producción”.

## Adecuación del stack

| Elección                                  | Evaluación             | Razón                                                                    |
| ----------------------------------------- | ---------------------- | ------------------------------------------------------------------------ |
| Node.js 24 LTS                            | correcta               | runtime soportado por el proyecto y por el hosting administrado previsto |
| Next.js 16 App Router + React 19          | correcta               | render en servidor, SEO, rutas dinámicas, API y caché en una aplicación  |
| TypeScript estricto + Zod                 | correcta               | reduce entradas ambiguas en web, sync y configuración                    |
| Tailwind CSS 4 + componentes selectivos   | correcta               | suficiente para un sistema visual reutilizable sin framework adicional   |
| Prisma 7 + MySQL/MariaDB                  | correcta               | réplica pública relacional, índices, transacciones y pool controlado     |
| `mssql` en un agente privado              | correcta               | mantiene SQL Server fuera de Internet y fuera del request web            |
| Sharp + archivos WebP/AVIF fuera de MySQL | correcta               | evita inflar la base y permite imágenes responsive e inmutables          |
| Vitest, Playwright, Axe y carga           | correcta               | cubre lógica, flujos, accesibilidad y capacidad                          |
| GitHub Actions + Hostinger administrado   | correcta con condición | operación simple para una sola aplicación; falta probar el entorno real  |

Cinco mil filas de producto no justifican por sí solas una plataforma de búsqueda
separada. MySQL dispone de índices B-tree y `FULLTEXT`, y el repositorio ya define
índices y búsqueda parametrizada. La decisión debe revisarse solo si mediciones
reales muestran que la relevancia o latencia no cumplen la puerta.

## Límites que hacen viable la solución

- la página principal consulta destacados, no el catálogo completo;
- los listados entregan 24 productos por defecto y nunca más de 48;
- las fichas son dinámicas y cacheables;
- la réplica contiene solo datos públicos;
- las imágenes son archivos externos y MySQL conserva metadatos;
- la aplicación usa un solo `PrismaClient` y un pool máximo de ocho conexiones;
- el carrito guarda IDs, variante y cantidad, y el servidor recalcula el precio;
- MotoBot recupera un máximo de 10 productos antes de llamar al modelo;
- el objetivo es miles de visitas mensuales, no miles de conexiones simultáneas.

Si cambia el último supuesto, se vuelve a medir antes de escalar infraestructura.

## Evidencia implementada en el repositorio

La inspección del código encontró:

- separación `src/app`, `components`, `features`, `server`, `config`, `lib`,
  `prisma`, `tools/catalog-sync` y `tests`;
- modelos e índices MySQL, incluido `FULLTEXT` para SKU, nombre y descripción;
- módulos de base y repositorio marcados `server-only`;
- una instancia compartida de Prisma y `connectionLimit: 8`;
- timeouts MySQL de 5 segundos y health con single-flight/caché de 10 segundos;
- `SELECT` explícito contra una vista SQL configurable, conexión cifrada y pool
  privado limitado;
- allowlist estricta, rechazo de claves desconocidas y de campos prohibidos;
- HMAC, timestamp, nonce persistido, comparación constante, rate limit, checksum
  y `requestId` determinista para reanudar sin duplicar una declaración;
- lectura SQL cerrada por `SYSUTCDATETIME()`, cursor persistido solo tras éxito y
  solapamiento incremental de cinco minutos;
- límites de 250 productos y 7 MiB por lote en el agente, con límite de flujo de
  8 MiB en la API sin confiar únicamente en `Content-Length`;
- headers y digest de sync autenticados antes del body; luego se limitan dos
  cuerpos y 30 segundos por proceso y se comprueba el SHA-256 real;
- staging, mutex transaccional, estado `PUBLISHING` y publicación dentro de una
  transacción serializable;
- guardia contra catálogos completos anormalmente pequeños y un override manual
  firmado que exige motivo y queda en `CatalogSyncRun`;
- ledger `ProductIdentity`, que impide reasignar un ID, SKU o slug observado
  previamente;
- invalidación `revalidateTag(..., "max")` solo después del commit;
- generación por hash de tamaños WebP/AVIF, límite de 25 MiB y 40 megapíxeles,
  deduplicación concurrente y verificación HTTP fail-closed de que cada URL
  pública existe antes de enviar el catálogo;
- arranque de producción que rechaza configuración incompleta o un fallback demo
  no autorizado;
- repositorio y health fail-closed sin MySQL, salvo demo explícito sobre
  loopback; la barrera no depende solo del wrapper;
- build reproducible de QA aislado del build productivo fail-closed;
- requisito operativo de fijar `NEXT_PUBLIC_SITE_URL` antes del build para no
  incorporar metadatos o enlaces locales;
- extracción de IP desde la derecha de una cadena de proxies configurada y
  validada, más cuotas/circuitos globales por 10 minutos: MotoBot 12/300,
  búsqueda 120/3,000 y carrito 60/1,500;
- timeout de body de 15 segundos y gates por operación completa: 24 para MotoBot
  y 64 para carrito, por proceso;
- serialización segura de JSON-LD y conjuntos responsive para imágenes;
- instrumentación productiva sin mensajes/paths concretos y Prisma sin logging
  directo fuera de desarrollo;
- CI con permisos mínimos, acciones fijadas por SHA, Gitleaks, auditoría,
  validación, E2E, carga, Lighthouse y Dependabot.

Esta lista acredita presencia de mitigaciones, no su funcionamiento con
proveedores reales.

## Riesgos y mitigaciones

| Riesgo                                     | Mitigación presente                                                 | Evidencia externa pendiente                    |
| ------------------------------------------ | ------------------------------------------------------------------- | ---------------------------------------------- |
| exposición de SQL Server                   | agente saliente, vista explícita, TLS y `SELECT`                    | permisos reales, certificado y red             |
| datos privados en la réplica               | allowlist, esquemas estrictos y lista prohibida                     | dry-run con la vista real                      |
| catálogo parcial por una sync interrumpida | staging, conteo, checksum, reanudación y transacción                | prueba integrada sobre MySQL real              |
| dos publicaciones concurrentes             | mutex persistido, estado `PUBLISHING` y transacción serializable    | concurrencia medida sobre MySQL real           |
| vaciado masivo válido en lo técnico        | mínimo, porcentaje máximo de caída y override con motivo            | umbrales aprobados con el catálogo real        |
| reasignación de ID, SKU o slug             | ledger histórico `ProductIdentity`                                  | migración y backfill sobre copia real          |
| replay o alteración de lotes               | HMAC, ventana temporal, nonce único y comparación constante         | reloj, HTTPS y persistencia reales             |
| carga lenta o DoS sobre la sync            | HMAC previa al body; 2 cuerpos, 8 MiB y 30 s por proceso            | proxy/WAF, allowlist o mTLS medidos en staging |
| saturación de MySQL                        | paginación, índices, caché, singleton y pool de ocho                | conexiones y consultas medidas en Hostinger    |
| URLs de imagen rotas                       | hashes, escritura atómica y puerta HTTP fail-closed                 | publicador y almacenamiento/CDN reales         |
| demo accidental en producción              | validación de entorno al arrancar                                   | comando de inicio real del proveedor           |
| IP falsa o rotación de identificadores     | saltos confiables, IP validada, cuota por cliente y circuito global | cadena de proxy/WAF medida en staging          |
| falsos `429` por CGNAT móvil               | cuotas actuales conservadas hasta medir                             | pruebas con redes hondureñas reales            |
| operaciones públicas lentas o acumuladas   | timeout 15 s y gates de 24/64 por proceso                           | límites equivalentes en proxy/WAF              |
| fuga servidor–cliente                      | `server-only`, DTO públicos y variables privadas                    | inspección del bundle desplegado               |
| XSS mediante JSON-LD sincronizado          | serializador que escapa caracteres de cierre                        | smoke test con contenido hostil                |
| dependencias o Actions manipuladas         | lockfile, auditoría, Gitleaks, SHA y Dependabot                     | reglas de rama y CI activas en GitHub          |
| respuesta sin cabeceras defensivas         | `nosniff`, anti-framing, referrer y permissions policy              | CSP diseñada y cabeceras verificadas por HTTPS |

La CSP sigue pendiente. Debe diseñarse y probarse sin asumir que una política con
nonce es gratuita: Next.js advierte que una CSP estricta basada en nonces puede
forzar render dinámico y reducir beneficios de caché.

## Imágenes: límite exacto de lo implementado

El sincronizador **optimiza** imágenes en un directorio y **comprueba** que las
URLs HTTPS correspondientes ya respondan como imagen. Esa puerta evita publicar
metadatos que apunten a archivos inexistentes.

Todavía no existe en el repositorio un adaptador que suba esos archivos a
Hostinger, un bucket o un CDN. Antes de producción se debe:

1. elegir el almacenamiento;
2. implementar o configurar el publicador desde el directorio generado;
3. publicar por hash sin sobrescrituras;
4. verificar las URLs desde fuera de la red del negocio;
5. ejecutar la sync solo después de esa publicación;
6. ensayar retención y limpieza de huérfanas.

Sin ese mecanismo, “CDN listo” es **no validado**.

## Recuperación: dos fallos diferentes

### Corrida fallida antes del commit

Está mitigada por staging y transacción. Una firma inválida, un lote incompleto,
un checksum distinto o un error durante la publicación no debe sustituir el
catálogo activo.

### Corrida válida con datos comercialmente incorrectos

No existe hoy una operación interna para “activar el snapshot anterior”. Tras un
commit correcto, la recuperación depende de una de estas vías:

1. corregir el origen y ejecutar una sync completa nueva; o
2. restaurar un backup de MySQL con el procedimiento del proveedor.

El historial `CatalogSyncRun` no conserva por sí solo una copia reactivable de
todos los productos. Backups, RPO, RTO y restauración deben probarse en el
proveedor antes del lanzamiento.

## Puertas externas pendientes

| Puerta                                   | Estado            | Evidencia necesaria                                      |
| ---------------------------------------- | ----------------- | -------------------------------------------------------- |
| MySQL limpio y existente                 | pendiente externo | migración, TLS, índices, pool, tamaño y consultas        |
| SQL Server autorizado                    | pendiente externo | vista, usuario `SELECT`, certificado, full e incremental |
| publicador de imágenes y CDN             | pendiente externo | subida por hash, 5,000 imágenes, URLs y caché            |
| capacidad del plan Hostinger vigente     | pendiente externo | límites de hPanel, Node 24, build/start y recursos       |
| dominio, HTTPS y reverse proxy           | pendiente externo | saltos, ingress/WAF, headers y cliente real              |
| caché persistente de una instancia       | pendiente externo | reinicio/redeploy e invalidación después de sync         |
| backup y restauración                    | pendiente externo | ensayo documentado con RPO/RTO                           |
| carga sobre la infraestructura destino   | no validado       | umbrales completos de [VALIDATION.md](VALIDATION.md)     |
| Lighthouse móvil en el destino           | no validado       | cuatro categorías sobre sus umbrales                     |
| MotoBot con servicio real                | pendiente externo | límites, máximo 10 productos, timeout y handoff          |
| rama protegida y despliegue desde GitHub | pendiente externo | checks requeridos, revisión y rollback                   |

## Evidencia local de la versión candidata

La ejecución local más reciente reportó:

| Comprobación                          | Resultado local candidato                                |
| ------------------------------------- | -------------------------------------------------------- |
| `npm run validate`                    | pasó; build de QA con Next.js 16.2.12                    |
| unitarias                             | 29 archivos, 108/108 pruebas                             |
| E2E                                   | 100 escenarios: 85 pasaron y 15 omisiones intencionales  |
| carga con 5,000 productos             | 100 páginas + 30 búsquedas, 0 errores                    |
| p95 local                             | páginas 397.4 ms; búsquedas 441.1 ms                     |
| Lighthouse móvil                      | 93 rendimiento, 100 accesibilidad, 96 prácticas, 100 SEO |
| Prisma                                | esquema válido                                           |
| escaneo de secretos                   | 0 hallazgos de alta confianza                            |
| auditoría de dependencias productivas | 0 vulnerabilidades                                       |

Estos resultados prueban el candidato en el entorno local y son favorables, pero
no sustituyen las puertas externas de la tabla anterior. La auditoría que incluye
dependencias de desarrollo reporta además nueve vulnerabilidades altas
transitivas en la cadena ESLint/minimatch/brace-expansion. No están en el árbol
productivo; permanecen visibles para actualización compatible y no justifican
usar `npm audit fix --force`.

## Tecnologías que no se añaden ahora

| Tecnología               | Decisión actual | Cuándo reconsiderarla                                       |
| ------------------------ | --------------- | ----------------------------------------------------------- |
| NestJS                   | no añadir       | varios backends/equipos con una necesidad de dominio medida |
| microservicios           | no añadir       | límites de despliegue o escalado independientes demostrados |
| Redis                    | no añadir       | varias instancias que necesiten caché/rate limit coordinado |
| Docker                   | no exigir       | el proveedor o la reproducibilidad operativa lo requieran   |
| Kubernetes               | no añadir       | operación multiinstancia que justifique su costo            |
| Elasticsearch/OpenSearch | no añadir       | MySQL medido no cumpla relevancia, idioma o latencia        |

Una sola instancia iniciada mediante `npm start` y con disco persistente puede
usar la caché local de Next.js. Si el proveedor crea varias instancias, la
invalidación por etiquetas y los límites en memoria dejan de estar coordinados;
en ese momento sí se diseña un backend compartido y se crea una nueva ADR.

## Deuda no bloqueante y revisiones futuras

- `unstable_cache` está reemplazado por `use cache` en Next.js 16. La
  implementación actual puede mantenerse durante la primera salida, pero la
  migración debe planificarse y probarse, no hacerse durante un incidente.
- La política CSP debe definirse antes de producción.
- Los rate limits en memoria son adecuados para una instancia; no son una
  garantía multiinstancia.
- Las nueve alertas altas transitivas del toolchain de ESLint deben vigilarse y
  actualizarse cuando exista una resolución compatible, sin forzar una ruptura
  de versiones.
- Los límites y nombres comerciales de Hostinger cambian. El hPanel del plan
  contratado es la fuente final, no una captura de esta auditoría.

## Fuentes oficiales revisadas

Consultadas el **2026-07-30**:

- Next.js:
  [producción](https://nextjs.org/docs/app/guides/production-checklist),
  [self-hosting](https://nextjs.org/docs/app/guides/self-hosting),
  [actualización a v16](https://nextjs.org/docs/app/guides/upgrading/version-16),
  [CSP](https://nextjs.org/docs/app/guides/content-security-policy),
  [`revalidateTag`](https://nextjs.org/docs/app/api-reference/functions/revalidateTag),
  [`use cache`](https://nextjs.org/docs/app/api-reference/directives/use-cache) y
  [`unstable_cache`](https://nextjs.org/docs/app/api-reference/functions/unstable_cache);
- Prisma:
  [conexiones](https://www.prisma.io/docs/orm/prisma-client/setup-and-configuration/databases-connections) y
  [pool de conexiones](https://www.prisma.io/docs/orm/prisma-client/setup-and-configuration/databases-connections/connection-pool);
- MySQL:
  [índices y optimización](https://dev.mysql.com/doc/refman/8.4/en/optimization-indexes.html) y
  [FULLTEXT en InnoDB](https://dev.mysql.com/doc/refman/8.4/en/innodb-fulltext-index.html);
- Hostinger:
  [aplicaciones Node.js](https://www.hostinger.com/support/how-to-deploy-a-nodejs-website-in-hostinger/),
  [MySQL con Node.js](https://www.hostinger.com/support/connecting-a-hostinger-mysql-database-to-a-node-js-application/) y
  [límites de planes](https://www.hostinger.com/support/6976044-parameters-and-limits-of-hosting-plans-in-hostinger/);
- GitHub:
  [uso seguro de Actions](https://docs.github.com/en/actions/reference/security/secure-use),
  [Dependabot](https://docs.github.com/en/code-security/concepts/supply-chain-security/dependabot-security-updates) y
  [ramas protegidas](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches);
- OWASP:
  [ASVS 5.0.0](https://owasp.org/www-project-application-security-verification-standard/),
  [validación de entradas](https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html),
  [seguridad REST](https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html) y
  [gestión de secretos](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html).

Los enlaces de proveedor se deben volver a consultar inmediatamente antes de
contratar o desplegar.
