# Decisiones de arquitectura

Las ADR vigentes son obligatorias hasta que otra decisión las reemplace. Fecha de
la revisión de arquitectura: **2026-07-30**.

## ADR-015 — Next.js dinámico como aplicación de producción

- **Estado:** aceptada.
- **Decisión:** usar Node.js 24 LTS, Next.js 16 App Router, React 19, TypeScript
  estricto y Tailwind CSS 4.
- **Motivo:** soportar catálogo paginado, SEO por producto, API privada, caché y
  crecimiento sin mantener DOM/estado manual.
- **Consecuencia:** el prototipo HTML/JS queda heredado durante la migración.
- **Reemplaza:** ADR-001 como arquitectura de producción.

## ADR-016 — Réplica pública MySQL

- **Estado:** aceptada.
- **Decisión:** Prisma 7 consulta MySQL/MariaDB con solo datos públicos. SQL
  Server permanece como origen privado.
- **Motivo:** la web no debe alcanzar la base comercial y Hostinger ofrece MySQL.
- **Consecuencia:** la réplica puede reconstruirse; no es fuente de costos,
  clientes u órdenes.
- **Reemplaza:** ADR-002, ADR-003 y ADR-004 para producción.

## ADR-017 — Sincronización privada y publicación atómica

- **Estado:** aceptada.
- **Decisión:** un agente privado usa usuario SQL `SELECT`, lotes de máximo 250,
  HMAC/replay protection, staging y commit transaccional.
- **Motivo:** actualizar aproximadamente 5,000 productos sin exponer SQL Server
  ni dejar un catálogo parcial.
- **Consecuencia:** incremental cada 15 minutos, full nocturna y catálogo anterior
  intacto ante fallos.
- **Mantiene:** prohibición de conexión navegador–RMS/SQL Server de ADR-011.

## ADR-018 — Páginas dinámicas, paginación y caché

- **Estado:** aceptada.
- **Decisión:** `/productos/[slug]` es la ficha canónica; listados entregan 24 por
  defecto y máximo 48. La caché se invalida solo tras sync publicada.
- **Motivo:** 5,000 fichas no deben regenerarse/subirse ante cada cambio.
- **Consecuencia:** 404 real, índices de búsqueda y URLs compartibles.
- **Reemplaza:** ADR-005 y ADR-009.

## ADR-019 — Dinero entero y tres tiers

- **Estado:** aceptada.
- **Decisión:** guardar precios en centavos; regular 1, dúo 2–9 y mayorista 10+
  según cantidad total del mismo producto.
- **Motivo:** evitar errores de punto flotante y mantener la regla comercial.
- **Consecuencia:** variantes distintas comparten tier; el servidor recalcula.
- **Continúa:** ADR-007.

## ADR-020 — Carrito local sin orden ni pago

- **Estado:** aceptada.
- **Decisión:** persistir versión 3 con `productId`, código `variant` opcional y
  cantidad en el dispositivo; migrar el carrito v2 y finalizar por WhatsApp.
- **Motivo:** la primera versión no requiere cuentas, pagos ni manejo de órdenes.
- **Consecuencia:** una persona confirma existencia, variante y precio final.
- **Reemplaza:** ADR-008 en su formato, conserva su intención.

## ADR-021 — Variantes basadas en datos

- **Estado:** aceptada.
- **Decisión:** una variante activa, por ejemplo talla, exige selección y usa ID
  estable.
- **Motivo:** evitar líneas ambiguas.
- **Consecuencia:** cada `productId + variant` es una línea; una variante
  retirada exige revisión.
- **Reemplaza:** ADR-006.

## ADR-022 — Imágenes fuera de MySQL

- **Estado:** aceptada.
- **Decisión:** optimizar con Sharp, nombrar por SHA-256 y servir desde
  almacenamiento/CDN; MySQL guarda metadatos.
- **Motivo:** evitar una base pesada y permitir caché responsive.
- **Consecuencia:** el publicador debe transferir solo hashes nuevos y limpiar
  huérfanas con período de gracia. La optimización/verificación local no se
  considera un publicador.

## ADR-023 — MotoBot con recuperación máxima de 10 productos

- **Estado:** aceptada.
- **Decisión:** buscar primero en MySQL y enviar a OpenAI hasta 10 resultados
  públicos relevantes.
- **Motivo:** costo, latencia y seguridad con miles de productos.
- **Consecuencia:** el bot no recibe el catálogo completo y debe admitir cuando
  no encuentra resultados.
- **Continúa:** handoff condicional de ADR-010.

## ADR-024 — Hostinger con puerta de capacidad

- **Estado:** aceptada con condición.
- **Decisión:** destino inicial Hostinger Business con Node/MySQL, sujeto a
  diagnóstico y verificación del plan vigente.
- **Motivo:** aprovechar un costo aproximado menor de US$20/mes.
- **Condiciones:** réplica <1.5 GB, imágenes <35 GB y pruebas de carga aprobadas.
- **Consecuencia:** si falla, usar Azure SQL/Blob o alojamiento escalable sin
  cambiar contratos de UI/repositorio.

## ADR-025 — Arquitectura monolítica modular

- **Estado:** aceptada.
- **Decisión:** una aplicación Next.js con módulos internos, repositorios y agente
  de sync separado.
- **Motivo:** suficiente para miles de visitas mensuales y más fácil de operar.
- **Consecuencia:** no introducir NestJS, microservicios, Redis, Docker o
  Kubernetes ni Elasticsearch/OpenSearch sin una ADR y necesidad medida.

## ADR-026 — Validación y documentación como puerta

- **Estado:** obligatoria.
- **Decisión:** ninguna IA puede declarar terminado sin ejecutar/reportar pruebas
  y actualizar la memoria.
- **Motivo:** el dueño trabaja mediante vibe coding y necesita controles
  reproducibles.
- **Consecuencia:** `npm run validate` es base; E2E, carga, visual y seguridad se
  añaden según riesgo. Lo no ejecutado se declara.
- **Reemplaza/amplía:** ADR-014.

## ADR-027 — Auditoría aprobada con puertas externas

- **Fecha:** 2026-07-30.
- **Estado:** aceptada con condiciones.
- **Decisión:** conservar el stack de ADR-015 a ADR-025 y separar siempre
  `implementado localmente`, `validado localmente` y
  `validado en infraestructura real`.
- **Motivo:** 5,000 productos y miles de visitas mensuales caben en el monolito
  modular; el riesgo restante es de integración y operación, no falta de otro
  framework.
- **Condiciones:** MySQL, vista SQL Server, publicador/CDN, Hostinger, GitHub,
  HTTPS, carga, Lighthouse y backup/restore deben aprobar la matriz externa.
- **Rollback:** una corrida que falla antes del commit conserva el catálogo; una
  corrida válida con datos incorrectos se corrige con una sync completa nueva o
  un restore ensayado. `CatalogSyncRun` no es un snapshot reactivable.
- **Fuente:** [ARCHITECTURE-AUDIT.md](ARCHITECTURE-AUDIT.md).

## ADR-028 — Sync reanudable con identidad y barrera de tamaño

- **Fecha:** 2026-07-30.
- **Estado:** aceptada.
- **Decisión:** derivar un `requestId` determinista de la declaración, cerrar la
  lectura con una hora superior del SQL Server, persistir el cursor solo tras
  éxito con cinco minutos de solapamiento y publicar bajo mutex/estado
  `PUBLISHING`. Mantener un ledger histórico de ID, SKU y slug. Toda full queda
  sujeta a un mínimo y una caída máxima configurables.
- **Excepción:** una reducción intencional solo puede usar
  `--allow-large-catalog-drop=<motivo>` en modo full; el motivo de 12–240
  caracteres forma parte del request firmado y de `CatalogSyncRun`.
- **Motivo:** reanudar sin duplicar, evitar huecos, carreras, sustituciones de
  identidad y vaciados masivos técnicamente válidos.
- **Consecuencia:** lotes de hasta 250 y 7 MiB, límite servidor de 8 MiB,
  migraciones del ledger/guardia y pruebas de concurrencia y recuperación.
- **Amplía:** ADR-017.

## ADR-029 — Confianza explícita del proxy y límites en dos capas

- **Fecha:** 2026-07-30.
- **Estado:** aceptada con condición externa.
- **Decisión:** producción exige `TRUSTED_PROXY_HOPS` entre 1 y 5; la aplicación
  selecciona una IP válida de `X-Forwarded-For` contando desde la derecha. Las
  APIs públicas aplican una cuota por cliente y un circuito global por proceso.
- **Motivo:** impedir que una dirección añadida por el cliente defina por sí sola
  su identidad y limitar trabajo incluso si se rotan identificadores.
- **Condición:** el número exacto de saltos y el comportamiento de Hostinger se
  deben medir en staging. El límite en memoria no reemplaza el proxy/WAF ni se
  comparte entre varias instancias. También se deben medir falsos `429` por
  CGNAT móvil hondureño antes de ajustar cuotas o introducir un identificador
  anónimo firmado combinado con IP.
- **Consecuencia:** si el alojamiento escala horizontalmente, se necesita un
  limitador compartido o una protección equivalente del proveedor antes de
  considerarlo coordinado.

## ADR-030 — Ocho productos visibles por página

- **Estado:** aceptada.
- **Decisión:** la vista pública muestra 8 productos por página; el repositorio
  conserva el máximo de 48 por consulta.
- **Consecuencia:** hay menos desplazamiento por página y más enlaces de
  paginación cuando se conecte el catálogo completo.

## ADR históricas o reemplazadas

| ADR                                | Estado actual                                                |
| ---------------------------------- | ------------------------------------------------------------ |
| 001 frontend HTML/JS sin framework | reemplazada por ADR-015                                      |
| 002 SQLite de desarrollo           | válida solo como muestra heredada; reemplazada en producción |
| 003 `/catalog.js` inyectado        | reemplazada por API/Server Components                        |
| 004 fallback demo                  | no permitido como fallback silencioso de producción          |
| 005 `producto.html?id=`            | reemplazada por `/productos/[slug]`                          |
| 006 tallas con `sizes`             | reemplazada por `ProductVariant`                             |
| 007 tres niveles                   | continuada por ADR-019                                       |
| 008 carrito `motomania-cart-v2`    | formato reemplazado por ADR-020                              |
| 009 cuatro productos por página    | reemplazada por 24–48                                        |
| 010 bot primero/handoff            | continúa bajo ADR-023                                        |
| 011 sin navegador–RMS              | continúa y se amplía a SQL Server                            |
| 012 allowlist de datos             | continúa, aplicada a sync/MySQL                              |
| 013 móvil primero                  | continúa                                                     |
| 014 documentación como memoria     | continúa y se amplía por ADR-026                             |

## Cómo añadir una ADR

Incluir fecha, estado, decisión, motivo, consecuencias, archivos afectados y ADR
reemplazada. Una preferencia temporal o una idea no se marca como aceptada.
