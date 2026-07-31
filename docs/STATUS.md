# Estado actual

Última actualización documental: **2026-07-31**, zona horaria de Honduras.

## Resumen

| Área               | Estado                                                                   |
| ------------------ | ------------------------------------------------------------------------ |
| producto           | catálogo, carrito y WhatsApp implementados; sin login ni pagos           |
| capacidad objetivo | diseñado para ~5,000 productos y miles de visitas mensuales              |
| arquitectura       | stack aprobado con condiciones; ver auditoría                            |
| origen             | SQL Server privado; integración real no ejecutada                        |
| sincronización     | reanudable, transaccional y protegida localmente; corrida real pendiente |
| imágenes           | optimizador y verificador presentes; publicador/CDN real pendiente       |
| hosting            | Hostinger condicionado al diagnóstico y hPanel del plan real             |
| MotoBot            | implementación local; servicio real y límites externos pendientes        |
| producción         | no publicada                                                             |
| migración          | código migrado; infraestructura, datos y validación externa pendientes   |

## Estado de la evidencia

| Verificación                    | Evidencia local más reciente                                        |
| ------------------------------- | ------------------------------------------------------------------- |
| pruebas unitarias               | candidata: 30 archivos, 110/110 pruebas                             |
| E2E                             | candidata: 96 total, 81 pasaron, 15 omitidos, 0 fallos              |
| carga local con 5,000 productos | candidata: 100 páginas + 30 búsquedas, 0 errores                    |
| latencia de carga local         | candidata: p95 página 371.4 ms; búsqueda 380.0 ms                   |
| Lighthouse móvil                | candidata: 93 rendimiento, 100 accesibilidad, 96 prácticas, 100 SEO |
| lint y TypeScript               | pasaron en la comprobación local más reciente                       |
| `npm run validate` integrado    | pasó; build aislado Next.js 16.2.12, no build productivo            |
| Prisma                          | esquema válido                                                      |
| escaneo de secretos             | 0 hallazgos de alta confianza                                       |
| visual 360/768/1440             | pendiente de revisión final                                         |
| auditoría de producción         | 0 vulnerabilidades                                                  |
| auditoría completa              | 9 altas transitivas del toolchain de ESLint; seguimiento abierto    |
| MySQL/SQL Server/CDN reales     | no ejecutado                                                        |
| despliegue/Hostinger            | no ejecutado                                                        |
| backup/restore                  | no ejecutado                                                        |
| entrega Git                     | repositorio compartido publicado en `main`; protección pendiente    |

Estas cifras son evidencia de una ejecución local de la versión candidata, no
métricas de producción ni aprobación para publicar. Las nueve alertas de
desarrollo provienen de la cadena transitiva
ESLint/minimatch/brace-expansion; no afectan el árbol de dependencias de
producción, pero tampoco se ocultan ni se resolverán con
`npm audit fix --force`. El build aprobado es el aislado de QA, no un artefacto
desplegable.

## Decisiones cerradas

- Next.js 16, React 19, TypeScript estricto y Tailwind CSS 4.
- Prisma 7 y MySQL/MariaDB como réplica pública.
- SQL Server privado con usuario `SELECT` sobre una vista autorizada.
- Publicación por staging, checksum, mutex, estado `PUBLISHING` y commit atómico.
- Solicitudes reanudables con `requestId` determinista; lotes de hasta 250 y
  7 MiB firmados, con un límite servidor de 8 MiB.
- Ventana de origen cerrada con `SYSUTCDATETIME()`, cursor solo tras éxito y
  solapamiento incremental de cinco minutos.
- Ledger `ProductIdentity` para impedir que ID, SKU o slug históricos se
  reasignen.
- Guardia de sincronización completa por mínimo y caída porcentual; el override
  manual exige motivo firmado y queda en el historial.
- Imágenes WebP/AVIF en almacenamiento/CDN, nunca como binarios MySQL.
- Catálogo visible paginado de 8 resultados, API con máximo de 48 y pool máximo
  de ocho conexiones.
- MotoBot recibe como máximo 10 productos relevantes.
- Carrito local y WhatsApp; sin login, pago u orden persistida.
- Sin NestJS, microservicios, Redis, Docker, Kubernetes ni Elasticsearch en esta
  etapa.

## Implementación local presente

Existe código y cobertura local para:

- inicio, catálogo, categorías desde repositorio, búsqueda y ficha dinámica;
- 404 real, metadatos, Open Graph, sitemap y datos estructurados;
- carrito v3, variantes, niveles 1/2/10 y recálculo en servidor;
- catálogo público sin variantes de talla para cascos; otras opciones y
  categorías conservan su comportamiento de variantes;
- compatibilidad, mayoreo y salida a WhatsApp sin persistir órdenes o leads;
- MotoBot con contexto limitado, salida estructurada, límites y handoff;
- Prisma/MySQL, índices, pool, staging, nonces, mutex e identidades históricas;
- agente SQL Server de solo lectura, ventana superior, cursor reanudable,
  allowlist, diagnóstico e imágenes por hash;
- límites de cuerpo, conteo y tamaño; guardia contra vaciados masivos y override
  explícito auditable;
- headers y digest de sync autenticados antes del body; después se consumen
  nonce/cuota y se limita el proceso a dos cuerpos simultáneos, 8 MiB y 30
  segundos, con verificación final del SHA-256 real;
- imágenes limitadas a 25 MiB y 40 megapíxeles, deduplicadas por operación y
  verificadas de forma fail-closed antes de publicar el catálogo;
- arranque público que bloquea el catálogo demo y configuración de producción
  incompleta;
- repositorio y `/api/health` fail-closed aunque se omita el wrapper: MySQL es
  obligatorio salvo demo explícito con URL loopback; health responde `503`;
- health con single-flight/caché de 10 segundos y pool MySQL con timeouts de
  adquisición, conexión y socket de 5 segundos;
- confianza de proxy configurable y validada por IP, con límites por cliente y
  circuito global por 10 minutos: chat 12/300, búsqueda 120/3,000 y carrito
  60/1,500;
- body de chat/carrito limitado a 15 segundos y gates de operación completa por
  proceso: 24 para MotoBot y 64 para carrito;
- errores de producción saneados sin mensaje/path concreto y logging directo de
  Prisma desactivado fuera de desarrollo;
- CI, unitarias, E2E multiproyecto, accesibilidad y carga controlada.

La presencia de estas piezas no sustituye la reejecución final ni las pruebas
externas. Alcance, mitigaciones y diferencias están en
[ARCHITECTURE-AUDIT.md](ARCHITECTURE-AUDIT.md).

El prototipo raíz obsoleto fue retirado. Sigue recuperable desde el commit Git
`ee96a20`; `.data/` y `assets/catalog/` son muestras locales ignoradas.

## Pendientes para producción

- Definir el plan de asignación automática y equitativa de solicitudes entre
  asesores mayoristas; el formulario ya no solicita un asesor preferido.

1. Aplicar las cuatro migraciones Prisma, incluido `ProductIdentity`, en MySQL
   limpio y en una copia existente.
2. Ejecutar `catalog:dry-run`, full e incremental contra la vista SQL autorizada.
3. Confirmar réplica real <1.5 GB e imágenes optimizadas <35 GB.
4. Integrar el publicador, conectar el CDN y validar de forma fail-closed las
   5,000 imágenes reales; el repositorio todavía verifica, pero no sube archivos.
5. Diseñar y comprobar CSP sin romper render, caché ni integraciones.
6. Completar la revisión visual final; repetir la validación integrada si cambia
   código después de esta evidencia.
7. Probar MotoBot con una clave real sin registrar conversaciones sensibles.
8. Confirmar límites, nombre del plan y runtime vigentes en hPanel antes de
   contratar.
9. Configurar rama protegida, despliegue, dominio, HTTPS y monitoreo; definir
   `NEXT_PUBLIC_SITE_URL` correctamente antes de `npm run build` y medir en
   staging el valor real de `TRUSTED_PROXY_HOPS`.
10. Medir falsos `429` por CGNAT móvil hondureño antes de ajustar cuotas o
    diseñar un identificador anónimo firmado combinado con IP.
11. Configurar y probar en el proxy/WAF los límites de sync para body, timeout,
    tasa y concurrencia; evaluar allowlist o mTLS.
12. Ensayar rollback de app, sync completa corregida y backup/restore de MySQL.

El `.next` creado por `build:validation` es solo QA. No se publica: el entorno
destino debe ejecutar un `npm run build` nuevo con variables reales.

Si los datos o imágenes exceden sus límites, el destino cambia a Azure SQL/Blob
sin modificar la interfaz ni los contratos de repositorio.

## Criterios de lanzamiento

- catálogo real válido y cero campos prohibidos;
- una sync fallida conserva el catálogo anterior;
- una full anormalmente pequeña es rechazada salvo override manual con motivo;
- ID, SKU y slug históricos no pueden reasignarse;
- una sync válida pero incorrecta se recupera mediante sync corregida o restore;
- migración, backup y restauración ensayados;
- CDN, búsqueda y pool medidos con infraestructura real;
- ingress privado limitado en el proxy/WAF, no solo dentro de Node;
- Lighthouse móvil ≥90 rendimiento y ≥95 en accesibilidad, SEO y buenas prácticas;
- smoke test HTTPS y monitoreo activos.

Mover un pendiente a terminado solo con evidencia ejecutada; nunca con
“debería funcionar”.
