# Historial de cambios

Este archivo registra entregas materiales. No incluye secretos ni cada ajuste
menor.

## 2026-07-30 — Endurecimiento final de sync, identidad y APIs

- hecho reanudable el sincronizador con `requestId` determinista, lotes de hasta
  250/7 MiB, límite servidor de 8 MiB, cursor posterior al éxito y solapamiento
  incremental de cinco minutos;
- añadido `x-sync-content-sha256`: se autentican headers/digest y se consumen
  nonce/cuota antes del body; solo después se permiten dos cargas simultáneas de
  hasta 8 MiB/30 segundos y se compara el hash real en tiempo constante;
- cerrada cada extracción con `SYSUTCDATETIME()` y añadidos mutex transaccional,
  estado `PUBLISHING` y publicación serializable;
- añadida la barrera configurable contra full vacías o caídas anormales, con
  override manual exclusivo de full, motivo firmado y registro auditable;
- añadido `ProductIdentity` y su migración/backfill para impedir reasignar ID,
  SKU o slug históricos;
- limitadas las imágenes fuente a 25 MiB/40 MP, deduplicadas las operaciones por
  hash y convertida la verificación pública en una puerta HTTPS fail-closed;
- hecho obligatorio `TRUSTED_PROXY_HOPS` en producción, con selección y
  validación de IP desde la derecha de `X-Forwarded-For`;
- añadidas cuotas por cliente y circuitos globales por proceso: MotoBot 12/300,
  búsqueda 120/3,000 y carrito 60/1,500 por 10 minutos;
- añadido timeout total de body de 15 segundos y gates sobre toda la operación:
  24 simultáneas para MotoBot y 64 para carrito por proceso;
- añadida la puerta de staging para medir falsos `429` por CGNAT móvil en
  Honduras; cuotas o identidad anónima firmada no se cambian sin evidencia;
- documentado que `NEXT_PUBLIC_SITE_URL` debe fijarse antes del build, que el
  valor de proxy se mide en staging y que estos límites no reemplazan un WAF ni
  coordinan varias instancias;
- saneada la observabilidad de producción: sin mensajes ni paths concretos de
  error, solo nombre/código/digest permitidos y template de ruta; Prisma no emite
  logs directos en producción;
- reforzado el bloqueo demo dentro del repositorio y health, no solo en el
  wrapper: sin MySQL y sin demo explícito+loopback, el catálogo falla cerrado y
  `/api/health` responde `503`;
- configurados E2E, Lighthouse y carga local para declarar el demo de forma
  explícita;
- separado `build:validation` cross-platform del build real: QA usa demo
  loopback aislado y su `.next` no se despliega; producción recompila con
  variables reales y fail-closed;
- protegido health con single-flight y caché de 10 segundos, y configurados
  timeouts de adquisición, conexión y socket MySQL de 5 segundos;
- evidencia local candidata final: `npm run validate` pasó con 29 archivos,
  108/108 unitarias y build Next.js 16.2.12; 100 E2E con 85 aprobados, 15
  omisiones intencionales, 0 fallos y sin warning LCP visible; Lighthouse móvil
  93/100/96/100; carga demo de 5,000 productos, 100/100 páginas y 30/30
  búsquedas, 0 errores y p95 de 397.4/441.1 ms;
- esquema Prisma válido y escaneo de secretos con 0 hallazgos de alta confianza;
- auditoría productiva con 0 vulnerabilidades; se mantienen visibles 9 altas
  transitivas del toolchain ESLint/minimatch/brace-expansion y se prohíbe
  resolverlas con `npm audit fix --force`;
- toda la evidencia anterior es local; MySQL, SQL Server, publicador/CDN,
  Hostinger, cadena de proxy, límites WAF/ingress y backup/restore reales siguen
  pendientes.

## 2026-07-30 — Auditoría de arquitectura y puertas externas

- confirmado con fuentes oficiales que Next.js 16, Prisma/MySQL y el monolito
  modular son adecuados para ~5,000 productos y miles de visitas mensuales;
- documentadas las mitigaciones presentes sin convertir código local en evidencia
  de producción;
- declaradas pendientes las conexiones reales de MySQL/SQL Server, Hostinger,
  GitHub, HTTPS, carga, Lighthouse, backups y restauración;
- aclarado que el sincronizador optimiza y verifica imágenes, pero aún necesita
  un publicador externo hacia almacenamiento/CDN;
- corregido el contrato de recuperación: una corrida fallida conserva el catálogo,
  mientras una corrida válida pero incorrecta requiere sync corregida o restore;
- mantenidas fuera de alcance NestJS, microservicios, Redis, Docker, Kubernetes y
  Elasticsearch/OpenSearch mientras no exista una necesidad medida;
- añadido `ARCHITECTURE-AUDIT.md` e integrado en la memoria obligatoria.

## 2026-07-30 — Hito local anterior al endurecimiento final

- migrada la interfaz completa a Next.js App Router con catálogo, ficha, carrito,
  WhatsApp, formularios, SEO y MotoBot;
- implementados Prisma/MySQL, staging atómico, HMAC, replay protection, agente
  SQL Server de lectura y optimización WebP/AVIF;
- retirado el prototipo raíz, recuperable en el commit `ee96a20`;
- añadidos CI, 43 pruebas unitarias, E2E y carga reproducible con 5,000 productos
  en ese punto del historial;
- `npm run validate` pasó en ese punto; E2E pasó 73/73 con 15 omisiones
  intencionales;
- carga local pasó con 0 errores: página p95 499.1 ms y búsqueda p95 398.4 ms;
- revisión visual 360/768/1440 sin overflow ni errores de consola;
- auditoría productiva: cero vulnerabilidades;
- producción continúa pendiente de MySQL/SQL Server/CDN reales, diagnóstico,
  Lighthouse, Hostinger, backups y rollback.

## 2026-07-30 — Arquitectura escalable aprobada y documentada

### Arquitectura

- se adopta Next.js 16 dinámico, React 19, TypeScript y Tailwind CSS 4;
- Prisma 7/MySQL será la réplica pública;
- SQL Server queda privado como origen;
- sincronización incremental cada 15 minutos y completa nocturna;
- staging, lotes de 250, HMAC, replay protection y commit atómico;
- imágenes optimizadas en almacenamiento/CDN;
- Hostinger Business queda sujeto a diagnóstico de capacidad;
- se define ruta de crecimiento a Azure SQL/Blob.

### Producto

- catálogo diseñado para aproximadamente 5,000 productos;
- listados paginados de 24–48;
- fichas `/productos/[slug]`;
- dinero en centavos;
- carrito local y checkout por WhatsApp;
- sin login, pagos u órdenes persistidas.

### MotoBot

- recuperación previa en MySQL;
- máximo 10 productos públicos por llamada al modelo;
- límites, salida estructurada y handoff condicional.

### Documentación

- añadidos `DATABASE.md`, `CATALOG-SYNC.md`, `DEPLOYMENT.md` y `VALIDATION.md`;
- arquitectura, API, datos, seguridad, diseño, desarrollo, pruebas, estado y ADR
  actualizados;
- `AGENTS.md` ahora prohíbe declarar terminado sin evidencia;
- creado `README.md` para una operación clara por parte de un vibecoder.

### Pendiente

- completar y verificar la implementación;
- ejecutar la validación completa, E2E, carga, diagnóstico de capacidad y
  despliegue.

### Validación parcial

- 41 pruebas unitarias pasaron;
- TypeScript pasó con `npx tsc --noEmit --pretty false`;
- 25 archivos Markdown pasaron la validación de enlaces;
- E2E, carga y Hostinger no se han validado.

## 2026-07-30 — Memoria inicial del prototipo

- añadido `AGENTS.md` y carpeta `docs/`;
- documentado el prototipo HTML/JS, SQLite de 100 productos, precios, tallas,
  carrito, MotoBot y riesgos;
- establecida la actualización documental obligatoria.

## Convención

Una entrada puede usar: Añadido, Cambiado, Corregido, Seguridad, Datos,
Documentación y Pendiente.

Registrar cambios de contrato, páginas, persistencia, API, seguridad,
arquitectura y operación. No registrar mensajes de chat, credenciales, clientes
o detalles privados del origen.
