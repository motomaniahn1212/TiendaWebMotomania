# Historial de cambios

Este archivo registra entregas materiales. No incluye secretos ni cada ajuste
menor.

## 2026-07-31 — Validación de la entrega local

- actualizadas las pruebas E2E para los textos y productos vigentes;
- validada la suite completa en Chromium, Firefox, WebKit y perfil móvil: 81
  pruebas pasaron y 15 omisiones previstas, sin fallos;
- validada la carga local del catálogo: 100 páginas y 30 búsquedas con 0
  errores;
- publicada la entrega inicial del repositorio compartido en la rama `main`.

## 2026-07-31 — Productos complementarios en el carrito

- añadida la sección “Clientes también combinaron con” con hasta tres productos
  públicos que no están ya en el carrito;
- cada sugerencia enlaza a su ficha y muestra el precio inicial recalculado desde
  el catálogo público.
- convertidas las sugerencias en tarjetas pequeñas con miniatura, nombre y precio.

## 2026-07-31 — Catálogo de ocho productos por página

- reducida la vista pública de 24 a 8 productos por página;
- conservado el máximo técnico de 48 resultados por consulta y la paginación por
  URL para búsqueda y categorías.
- añadidos números enlazables para saltar directamente entre páginas.

## 2026-07-31 — Búsqueda móvil sin columna vacía

- corregida la cuadrícula de búsqueda para reservar el botón de limpiar solo
  cuando existe una consulta;
- ajustado el ancho del botón de envío y del texto en pantallas pequeñas.

## 2026-07-31 — Íconos de redes sociales

- añadidos íconos SVG locales para Instagram, TikTok y Facebook en los botones
  del pie de página móvil, sin dependencias externas.
- reemplazado el carácter de enlace externo que iOS convertía en emoji por un
  ícono SVG consistente.

## 2026-07-31 — Carrusel promocional del inicio

- convertido el hero en un carrusel provisional de tres promociones con cambio
  automático cada cinco segundos y controles manuales;
- añadidas transiciones suaves y respeto por `prefers-reduced-motion`;
- preparada la estructura para reemplazar después imágenes y campañas.
- incorporados tres fondos provisionales diferentes generados para cascos,
  accesorios y mayoreo, sin texto ni marcas incrustadas.

## 2026-07-31 — Pie de página móvil compacto

- reorganizados navegación, ubicación, horarios y redes sociales para evitar el
  apilado excesivo en pantallas pequeñas;
- reducido el logo y añadido espacio inferior seguro para que MotoBot no cubra
  el cierre del pie.
- corregido el lienzo transparente del logo con una altura de recorte fija y
  reducidos los espacios verticales entre bloques.

## 2026-07-31 — Franja de novedades responsive

- simplificada y centrada la franja verde de ofertas, novedades y rutas;
- ajustado el tamaño y espaciado tipográfico para evitar texto cortado en móvil.

## 2026-07-31 — Mapa de Google en ubicación

- reemplazado el gráfico editorial de dirección por un mapa embebido de Google
  Maps con carga diferida;
- conservados los accesos externos para abrir Maps y ver el video de llegada.

## 2026-07-31 — Formulario mayorista sin asesor preferido

- retirado el selector manual de asesor del formulario mayorista;
- dirigida temporalmente la solicitud al canal general de WhatsApp;
- registrada como pendiente la futura asignación automática entre asesores.

## 2026-07-31 — Rediseño visual de MotoBot

- aligerado el panel con encabezado blanco, acento rojo, fondo de conversación
  suave, burbujas más legibles y un compositor compacto;
- ocultado el botón flotante mientras el diálogo está abierto para evitar dos
  controles superpuestos en móvil;
- actualizado el ejemplo del campo para no sugerir talla de casco.

## 2026-07-31 — Vista interactiva en red local

- añadida una allowlist de orígenes de desarrollo configurable para permitir
  hidratación y carrito al revisar la interfaz desde un celular en la misma red;
- ignoradas exclusivamente las diferencias de atributos añadidos al `body` por
  extensiones del navegador, sin silenciar diferencias dentro de componentes;
- aplicada la misma excepción superficial al elemento `html` para atributos de
  control remoto añadidos por navegadores móviles durante la vista local;
- cubiertos los formularios de búsqueda donde el navegador remoto añade
  identificadores efímeros antes de la hidratación.
- la allowlist permanece vacía por defecto y no modifica la barrera que prohíbe
  el catálogo demo en URLs públicas.

## 2026-07-31 — Sección de respaldo sin formulario

- reemplazado el cuestionario de compatibilidad del inicio por una sección
  editorial de confianza, servicio, precios por cantidad y atención humana;
- añadidos accesos directos al catálogo y al asesor por WhatsApp;
- actualizado el menú, el pie y la cobertura E2E para el nuevo bloque.

## 2026-07-31 — Cascos sin selector de talla

- ocultadas las variantes `SIZE` de los cascos en el catálogo público, incluida
  la ficha, la tarjeta y la validación del carrito;
- conservadas las opciones de color u otro tipo y el soporte de tallas para las
  demás categorías;
- actualizado el catálogo demo y trasladada la cobertura E2E de variantes a
  guantes.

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
