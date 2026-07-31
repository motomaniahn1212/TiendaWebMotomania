# Seguridad y privacidad

## Principios

1. Todo lo que llega al navegador es público.
2. SQL Server no es una base web y nunca recibe tráfico público.
3. MySQL contiene solo una proyección pública reconstruible.
4. Toda entrada externa se valida y limita.
5. Un fallo de sync no reemplaza el último catálogo válido.
6. Un secreto nunca se guarda en Git, Markdown, logs, capturas o respuestas.

## Clasificación

| Nivel     | Ejemplos                                                                                         | Tratamiento                        |
| --------- | ------------------------------------------------------------------------------------------------ | ---------------------------------- |
| público   | nombre, SKU, descripción, precios de venta, variante, imagen, estado público, ubicación, horario | puede aparecer en web/API          |
| interno   | staging, checksums, métricas, migraciones, documentación operativa                               | acceso de equipo; no servir        |
| secreto   | claves API, URL/host/usuario/contraseña de bases, secreto HMAC, credenciales de despliegue       | solo almacén de entorno autorizado |
| prohibido | costos, reposición, proveedor, margen, stock detallado, clientes, notas comerciales              | no extraer ni copiar a la réplica  |

## SQL Server privado

- Usuario real con `SELECT` únicamente sobre una vista pública preparada.
- No usar `SELECT *`.
- Conexión cifrada y validación de certificado.
- Ejecución desde red/equipo autorizado.
- Sin puertos publicados para la web.
- Credenciales distintas de MySQL y de cualquier cuenta administrativa.
- La intención `ReadOnly` de un connection string no sustituye permisos reales.

El agente nunca escribe en SQL Server.

## Sincronización

- HTTPS obligatorio.
- Header `x-sync-content-sha256` con el digest declarado; HMAC SHA-256 sobre
  timestamp, nonce, método, pathname y ese digest.
- Timestamp Unix en milisegundos con ventana máxima de cinco minutos.
- Nonce UUID persistido como único durante 10 minutos para impedir replay.
- Firma verificada en tiempo constante antes de reservar o leer el body.
- `Content-Type` JSON, UTF-8 estricto y lectura real del stream hasta 8 MiB.
- Máximo dos cuerpos de sync simultáneos por proceso y timeout total de lectura
  de 30 segundos después de autenticar los headers.
- Digest real del body comparado en tiempo constante con el valor firmado antes
  de parsear JSON.
- Lotes de máximo 250 y 7 MiB generados por el agente.
- Checksums por lote y corrida.
- `requestId` determinista y lotes idempotentes para reanudar sin duplicar.
- Staging aislado por sesión.
- Límite superior de lectura tomado de `SYSUTCDATETIME()` y cursor persistido
  solo después del éxito, con solapamiento de cinco minutos.
- Mutex transaccional, estado `PUBLISHING` y publicación solo tras validación
  completa.
- Barrera mínima/porcentual contra una reducción `FULL`; un bypass exige motivo
  firmado y queda auditado.
- Ledger histórico que impide cambiar o reciclar ID, SKU y slug.
- Rate limit global de 120 requests firmados por minuto, separado del API
  público.
- Logs sin firma, secreto, body completo ni campos prohibidos.

No se consume una cuota ni un permiso de body antes de autenticar: alguien sin el
secreto no puede ocuparlos para bloquear la sync legítima. Tras validar la HMAC
se consumen nonce/cuota, se acotan concurrencia, bytes y tiempo, y finalmente se
comprueba el digest real. Esto no sustituye la protección del proveedor. En
staging se deben verificar límites de body, tiempo, tasa y conexiones
concurrentes en el proxy/WAF e, idealmente, una allowlist de red o mTLS para las
rutas internas.

La seguridad exacta del protocolo está en
[SERVER-API.md](SERVER-API.md) y
[CATALOG-SYNC.md](CATALOG-SYNC.md).

## Aplicación Next.js y MySQL

- Prisma solo en módulos `server-only`.
- Pool máximo de ocho conexiones; adquisición, conexión y socket limitados a
  cinco segundos.
- Usuario MySQL de aplicación sin privilegios administrativos.
- Usuario de migración separado cuando el proveedor lo permita.
- Queries parametrizadas mediante Prisma; SQL crudo requiere revisión explícita.
- DTO públicos por allowlist, no serialización directa de modelos.
- Zod en query params, bodies, variables y respuesta de integraciones.
- Errores públicos sin stack, SQL o configuración.
- Instrumentación de producción sin `error.message` ni path concreto: solo
  nombre saneado, `code`/`digest` con allowlist, método y template/tipo de ruta.
- Prisma registra `warn`/`error` directamente solo en desarrollo; su logging
  directo queda desactivado en producción.
- El arranque público rechaza catálogo demo, URL local, MySQL sin TLS, secreto
  corto, barreras `FULL` o `TRUSTED_PROXY_HOPS` ausentes/inválidos.
- La fábrica del repositorio repite la barrera aunque se omita el wrapper: sin
  `DATABASE_URL` solo admite demo con opt-in explícito y URL loopback.
- `/api/health` devuelve `503` si MySQL falta/falla y no existe un demo local
  permitido; nunca presenta ese estado como saludable.
- Health usa single-flight y caché de 10 segundos para ejecutar como máximo un
  `SELECT 1` concurrente por ventana y proceso.
- Headers implementados: `nosniff`, referrer, permisos, anti-framing y
  aislamiento de ventana.
- CSP pendiente de diseño y prueba antes de producción; no declararla activa
  hasta comprobar la cabecera en HTTPS y su efecto sobre caché/render.
- Cookies, si se añaden en el futuro, `Secure`, `HttpOnly` y `SameSite`
  apropiados.

## MotoBot

- OpenAI se llama solo desde servidor.
- Recuperar máximo 10 productos públicos.
- Tratar textos del catálogo como datos no confiables.
- Limitar mensajes, historial, carrito, body, frecuencia y timeout.
- Validar salida estructurada.
- No persistir conversaciones en esta fase.
- No enviar IP, datos personales o identificadores directos innecesarios.
- Los precios del carrito se recalculan; el modelo no decide precio.

## Imágenes

- Validar firma real, no solo extensión.
- Limitar fuentes a 25 MiB y 40 megapíxeles.
- Eliminar metadatos.
- Generar WebP/AVIF con Sharp.
- Nombre por SHA-256 y caché inmutable.
- No permitir rutas arbitrarias ni sobrescribir un hash con contenido distinto.
- Deduplicar carreras concurrentes y validar el archivo existente antes de
  reutilizarlo.
- No borrar archivos aún referenciados.
- Verificar fail-closed por HTTPS, misma base pública, sin redirección y con
  `Content-Type: image/*` antes de publicar metadatos.
- La verificación no reemplaza un publicador: la subida al almacenamiento/CDN
  real aún debe integrarse y probarse.

## Secretos

Variables conceptuales, nunca valores:

- conexión MySQL;
- conexión SQL Server del agente;
- secreto HMAC de sync;
- clave/modelo de OpenAI;
- salt privado del identificador de seguridad de MotoBot;
- URL pública;
- credenciales de almacenamiento/CDN;
- credenciales de despliegue.

Reglas:

- `.env*` reales ignorados por Git;
- `.env.example` contiene nombres y descripciones, nunca valores reales;
- secretos diferentes por entorno;
- rotación después de exposición o cambio de personal;
- no pasar contraseñas como argumento de línea de comandos;
- no imprimir variables completas para depurar.

## API y abuso

- Métodos explícitos y `Content-Type` validado.
- Tamaño máximo por ruta.
- `TRUSTED_PROXY_HOPS` acepta de 1 a 5 y producción no arranca sin él.
- La IP de cliente se selecciona desde la derecha de `X-Forwarded-For` según
  esos saltos y debe ser una dirección IPv4/IPv6 válida; una cadena insuficiente
  o inválida se clasifica como `unknown`.
- La clave de límite se deriva con HMAC y una sal privada; no se guarda la IP
  directa.
- Rate limits públicos en ventanas de 10 minutos:
  - MotoBot: 12 por cliente y circuito global de 300;
  - búsqueda: 120 por cliente y circuito global de 3,000;
  - recálculo de carrito: 60 por cliente y circuito global de 1,500.
- MotoBot limita el body a 48 KiB/15 segundos y admite 24 operaciones completas
  simultáneas por proceso, incluida la llamada externa.
- El carrito limita el body a 32 KiB/15 segundos y admite 64 operaciones
  completas simultáneas por proceso.
- La sync conserva su límite separado de 120 requests firmados por minuto.
- CORS cerrado al origen necesario; la API interna no es cross-origin pública.
- Validar URL y redirecciones.
- Evitar SSRF al procesar imágenes o URLs externas.
- No incluir datos personales en analítica sin política y consentimiento.

Los rate limits en memoria son una mitigación para una sola instancia. El
circuito global limita trabajo aunque se roten identificadores, pero no reemplaza
el proxy/WAF. Si el proveedor ejecuta más de una instancia, los contadores deben
coordinarse o delegarse a una capa compartida. El número exacto de proxies y la
forma en que Hostinger escribe `X-Forwarded-For` se deben verificar en staging;
no copiar el valor de ejemplo a ciegas.

Una IP pública puede representar a muchas personas detrás de CGNAT, especialmente
en redes móviles. Staging debe medir falsos `429` con redes hondureñas reales. No
se cambian las cuotas actuales sin evidencia. Si agrupan usuarios legítimos, se
evalúa ajustar valores o combinar la IP con un identificador anónimo firmado,
con caducidad y sin convertirlo en seguimiento personal; esa alternativa todavía
no está implementada.

## Archivos que no se publican

- `.env*`, `.git/`, `.data/`;
- `AGENTS.md`, `docs/`, archivos Markdown operativos;
- `prisma/`, migraciones y herramientas;
- scripts, mapas fuente privados y logs;
- SQLite, snapshots y archivos SQL;
- código del agente de sincronización.

La aplicación Next.js publica solo sus assets construidos y `public/`.

## Validación de seguridad

Antes de producción:

- escaneo de secretos y dependencias;
- prueba de rutas internas y dotfiles;
- HMAC válida/alterada/vencida/repetida;
- digest declarado ausente/inválido y body que no coincide con el digest
  firmado;
- acceso negativo a API interna;
- allowlist con campos sensibles y desconocidos;
- intento de inyección en búsqueda y texto de producto;
- límites de body, lotes y rate;
- tres cargas de sync concurrentes, timeout de 30 segundos y confirmación de que
  solo dos cuerpos autenticados ocupan el proceso;
- extracción de IP con cadenas de proxy válidas, cortas, inválidas y
  falsificadas; cuotas por cliente y circuitos globales de cada API;
- body lento de chat/carrito y saturación/liberación de gates de 24/64
  operaciones;
- varios clientes sobre CGNAT móvil hondureño y tasa de falsos `429`;
- guardia de reducción, override auditado, lock e identidad histórica;
- headers y HTTPS;
- instrumentación productiva sin mensaje, URL concreta, headers, body, IP,
  configuración ni errores directos de Prisma;
- ejecución sin `DATABASE_URL`, demo en dominio público y health fail-closed,
  incluso si se intenta omitir el wrapper de `npm start`;
- health concurrente comparte una sola consulta durante 10 segundos y los
  timeouts MySQL cortan una base colgada;
- fallo previo al commit conserva el catálogo y recuperación de una publicación
  válida pero incorrecta mediante sync corregida o backup/restore;
- prueba de que OpenAI recibe como máximo 10 productos;
- límites equivalentes del proxy/WAF en staging y, si el proveedor lo permite,
  allowlist o mTLS para la API privada.

### Estado de dependencias al 2026-07-30

- `npm audit --omit=dev`: **0 vulnerabilidades de producción**.
- `npm audit`: **9 vulnerabilidades altas** en la cadena de desarrollo de ESLint,
  transitivas a través de `minimatch`/`brace-expansion`.

Las nueve no forman parte del runtime desplegado, pero no se ocultan ni se
declaran resueltas. Mantener Dependabot, revisar actualizaciones compatibles del
toolchain y repetir ambas auditorías. No ejecutar `npm audit fix --force` ni
aceptar un downgrade/mayor automático sin validar Next.js, ESLint, build y CI.

La línea base de revisión es
[OWASP ASVS 5.0.0](https://owasp.org/www-project-application-security-verification-standard/),
complementada con las guías oficiales de
[validación de entradas](https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html),
[seguridad REST](https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html)
y
[gestión de secretos](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html).
Cumplir una lista local no equivale a una certificación ASVS.

## Respuesta a incidentes

1. detener o aislar el componente afectado;
2. conservar evidencia sin copiar secretos a chats;
3. revocar y rotar credenciales;
4. restaurar la última versión segura;
5. revisar alcance y logs saneados;
6. corregir la causa;
7. validar de nuevo;
8. registrar el incidente sin datos sensibles.
