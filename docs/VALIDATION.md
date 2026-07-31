# Puerta obligatoria de validación

## Regla

Ninguna persona o IA puede declarar una modificación terminada sin ejecutar y
reportar validaciones proporcionales al riesgo. Escribir código, obtener un build
o mirar una sola pantalla no basta.

El reporte final debe distinguir:

- **pasó:** se ejecutó y existe resultado;
- **falló:** se ejecutó y el error continúa;
- **no ejecutado:** no fue posible; explicar por qué y dejar pendiente.

Nunca convertir “no ejecutado” en “parece correcto”.

Resultados locales, datos generados y presencia de código son evidencia útil,
pero no aprueban una integración externa. Hasta terminar una versión candidata,
no registrar cifras como resultado final de producción.

## Validación base

```powershell
npm run validate
```

Debe ejecutar, como mínimo:

1. verificación de formato;
2. ESLint;
3. TypeScript estricto;
4. pruebas unitarias;
5. `build:validation` de Next.js en un entorno sintético aislado.

`build:validation` fuerza demo explícito, URL loopback y ausencia de
`DATABASE_URL`/`OPENAI_API_KEY` para que la puerta sea reproducible en cualquier
sistema. Demuestra que Next.js compila, pero **no** valida la configuración,
MySQL ni el dominio reales. El `.next` resultante es solo un artefacto local de
QA y jamás se despliega. Producción debe ejecutar otra vez `npm run build` con el
entorno real; ese build conserva el comportamiento fail-closed.

Además, el pipeline debe validar Prisma, enlaces Markdown y ausencia de secretos.
Si se implementan como comandos separados, `npm run validate` los orquesta o el
reporte los enumera expresamente.

## Matriz por cambio

| Cambio                       | Obligatorio además de `validate`                               |
| ---------------------------- | -------------------------------------------------------------- |
| UI, navegación o formularios | E2E, teclado, accesibilidad y 360/768/1440 px                  |
| catálogo, precios o carrito  | unitarias, integración y E2E con/sin variante                  |
| API o servidor               | integración, errores, límites y `/api/health`                  |
| Prisma/migración             | base limpia, base existente, rollback de aplicación y backup   |
| sincronización               | full, incremental, interrumpida, HMAC y campos prohibidos      |
| búsqueda/caché/base          | prueba de carga y consulta explicada                           |
| MotoBot                      | máximo 10 productos, handoff, rate, timeout y prompt injection |
| despliegue                   | smoke test HTTPS, headers, rutas bloqueadas y rollback         |
| solo documentación           | enlaces, índice, contradicciones y secretos                    |

## E2E

```powershell
npm run test:e2e
```

Escenarios mínimos:

- inicio y navegación;
- catálogo, búsqueda, filtro y paginación;
- ficha válida y 404;
- producto con variante y sin variante;
- tiers 1, 2 y 10;
- carrito persistente y cambios de catálogo;
- mensaje de WhatsApp sin envío real;
- compatibilidad y mayoreo;
- MotoBot disponible/no disponible y handoff;
- navegación móvil y teclado.

## Carga

```powershell
npm run test:load
```

Para ejecutar localmente el build temporal con exactamente 5,000 productos
generados:

```powershell
npm run test:load:local
```

Dataset: 5,000 productos reales saneados o generados.

Carga mínima:

- 100 visitantes simultáneos en páginas cacheadas;
- 30 búsquedas simultáneas;
- menos de 1% de errores;
- página cacheada p95 menor de 800 ms;
- búsqueda p95 menor de 1.5 s;
- sin saturar el pool de ocho conexiones.

La prueba se ejecuta en un entorno autorizado, no contra producción sin permiso.
Guardar resumen, versión, datos y duración; no guardar payloads sensibles.

## Sincronización

Probar:

- `--dry-run`;
- full de 5,000;
- incremental desde ISO;
- límite superior `SYSUTCDATETIME()`, cursor posterior al éxito y solapamiento de
  cinco minutos;
- `requestId` determinista, reanudación y sesión completada idempotente;
- lotes 1/250, rechazo de 251, límite cliente 7 MiB y servidor 8 MiB;
- máximo dos cuerpos simultáneos por proceso, tercero con `429` y timeout total
  de 30 segundos con `408`;
- tráfico sin firma no consume la cuota autenticada de 120 por minuto;
- conteo/checksum correctos e incorrectos;
- interrupción antes de completar;
- lote repetido igual y diferente;
- firma válida, alterada y vencida;
- `x-sync-content-sha256` ausente/inválido y body diferente del digest firmado;
- nonce repetido;
- campos sensibles/desconocidos;
- precio negativo, ID/SKU/slug duplicado;
- cambio/reutilización histórica de ID, SKU o slug;
- imagen inválida, mayor de 25 MiB, mayor de 40 MP y carrera del mismo hash;
- SQL Server o API no disponible;
- optimización local completada pero URL pública ausente;
- publicación externa por hash y verificación HTTPS fail-closed;
- una sola corrida, lock, estado `PUBLISHING` y snapshot antiguo;
- mínimo `FULL`, caída porcentual y override firmado con motivo;
- caché invalidada solo tras commit.

Resultado esencial: un fallo nunca borra ni reemplaza el catálogo activo.

Además se deben distinguir dos recuperaciones:

- fallo previo al commit: el catálogo anterior permanece activo;
- sync válida con datos comerciales incorrectos: sync completa corregida o
  restauración de backup. No existe actualmente un snapshot interno reactivable.

## Seguridad

- escaneo de secretos en archivos versionados;
- allowlist pública;
- rutas internas no accesibles;
- HTTPS y headers;
- `TRUSTED_PROXY_HOPS` ausente, fuera de 1–5 y correcto para el proxy real;
- `X-Forwarded-For` válido, corto, inválido y con un valor falso antepuesto;
- cuotas por cliente y circuitos globales para chat (12/300), búsqueda
  (120/3,000) y carrito (60/1,500), todos en 10 minutos;
- falsos `429` con varias personas detrás de CGNAT móvil hondureño; no ajustar
  cuotas ni añadir un identificador anónimo firmado sin evidencia;
- timeout total de body de 15 segundos en chat/carrito con respuesta `408`;
- gate de operación completa: MotoBot rechaza la número 25 y carrito la número
  65 con `503`, libera cupo al terminar y no excede 24/64 por proceso;
- rate limits y cuerpos máximos;
- proxy/WAF de staging con límites de body, timeout, tasa y concurrencia para la
  sync; evaluar allowlist o mTLS;
- logs saneados;
- instrumentación en producción sin mensaje/path concreto y Prisma sin logging
  directo;
- fábrica de repositorio sin MySQL, demo sin opt-in y demo con dominio público:
  todas fallan cerradas aunque no se use el wrapper;
- `/api/health` devuelve `503` sin MySQL/demo local y `200` solo con base sana o
  demo explícito+loopback;
- health concurrente usa una sola consulta/caché de 10 segundos y los timeouts
  MySQL de 5 segundos cortan adquisición, conexión o socket colgados;
- `npm audit --omit=dev` y `npm audit` completo reportados por separado;
- OpenAI recibe máximo 10 productos;
- navegador no contiene Prisma, credenciales o código del agente.

No imprimir `.env` para demostrar ausencia de secretos.

## Visual y accesibilidad

Revisar 360, 768 y 1440 px en Chromium; usar Firefox/WebKit para E2E de flujos
críticos.

- sin scroll horizontal;
- sin solapamientos;
- foco visible y orden lógico;
- menú, drawer y bot con foco contenido;
- labels/errores;
- targets ≥44 px;
- contraste WCAG AA;
- reduced motion;
- consola sin errores.

Objetivos Lighthouse móvil:

- rendimiento ≥90;
- accesibilidad ≥95;
- buenas prácticas ≥95;
- SEO ≥95.

## Evidencia local candidata

Última evidencia disponible al **2026-07-30**. Sirve como candidato local y debe
confirmarse sobre el estado integrado final; no valida servicios externos:

| Verificación            | Resultado local candidato                                        |
| ----------------------- | ---------------------------------------------------------------- |
| `npm run validate`      | pasó; build de QA con Next.js 16.2.12                            |
| unitarias               | 29 archivos; 108/108 pasaron                                     |
| E2E                     | 100 total; 85 pasaron; 15 skips intencionales; 0 fallos; 1.0 min |
| Lighthouse móvil        | 93 rendimiento, 100 accesibilidad, 96 buenas prácticas, 100 SEO  |
| carga demo              | 5,000 productos; 100/100 páginas, 30/30 búsquedas; 0 errores     |
| p95 local               | páginas 397.4 ms; búsquedas 441.1 ms                             |
| Prisma                  | esquema válido                                                   |
| secretos                | 0 hallazgos de alta confianza                                    |
| auditoría de producción | 0 vulnerabilidades con `--omit=dev`                              |
| auditoría completa      | 9 altas del toolchain ESLint/minimatch/brace-expansion           |

Las 9 alertas de desarrollo no se incluyen en el runtime de producción, pero
permanecen abiertas para actualización compatible y reauditoría. No usar
`npm audit fix --force` como sustituto de una revisión.

## Puerta externa de producción

Esta matriz no puede aprobarse con fixtures ni servicios simulados:

| Sistema                         | Prueba obligatoria                                            | Estado 2026-07-30 |
| ------------------------------- | ------------------------------------------------------------- | ----------------- |
| MySQL destino                   | migrar limpio/existente, TLS, índices, pool, tamaño y restore | no ejecutado      |
| SQL Server privado              | vista, permisos reales, TLS, full, incremental e interrupción | no ejecutado      |
| publicador + almacenamiento/CDN | subir hashes, verificar 5,000 imágenes y retención            | no ejecutado      |
| Hostinger                       | build/start, URL, proxy/WAF, ingress, HTTPS, caché y recursos | no ejecutado      |
| GitHub                          | rama protegida, checks requeridos y despliegue aprobado       | no ejecutado      |
| capacidad destino               | carga completa sin saturación del pool                        | no ejecutado      |
| experiencia destino             | Lighthouse móvil y visual 360/768/1440                        | no ejecutado      |
| recuperación                    | rollback de app, sync corregida y backup/restore con RPO/RTO  | no ejecutado      |

Cada “no ejecutado” permanece bloqueando lanzamiento hasta que
[STATUS.md](STATUS.md) enlace o describa evidencia verificable.

## Documentación

1. Enumerar todos los Markdown.
2. Confirmar que cada documento temático está en `docs/README.md`.
3. Validar que cada enlace local existe.
4. Buscar rutas absolutas privadas y patrones de secretos.
5. Comparar `AGENTS.md`, `STATUS.md`, `DECISIONS.md` y `CHANGELOG.md`.
6. Confirmar que estado actual y arquitectura objetivo no se mezclan.

## Formato de evidencia

```text
Validación                 Resultado   Evidencia
npm run validate           PASÓ        N pruebas, build correcto
npm run test:e2e           PASÓ        N escenarios / navegadores
npm run test:load          NO EJECUTADO motivo y pendiente
Visual 360/768/1440        PASÓ        páginas revisadas
Seguridad/documentación    PASÓ        sin secretos; enlaces válidos
```

No incluir una aprobación general si alguna comprobación crítica falló.
