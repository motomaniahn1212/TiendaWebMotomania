# Despliegue

## Destino inicial

La aplicación dinámica se desplegará inicialmente en un plan administrado de
Hostinger con soporte Node.js. La documentación vigente llama **Business** al
plan compatible en la guía de Node.js y **Unlimited** a su oferta equivalente en
la tabla general de límites; clientes Business existentes pueden conservar otro
nombre o límites. La fuente final es el hPanel de la cuenta antes de contratar.

El plan elegido debe soportar:

- proceso Node.js para Next.js 16;
- MySQL/MariaDB administrado;
- HTTPS;
- al menos 50 GB de almacenamiento y 3 GB de RAM según el plan evaluado;
- base con capacidad suficiente para la réplica.

Los nombres, límites y funciones comerciales pueden cambiar. Antes de comprar,
confirmar en la documentación vigente del proveedor que el plan ejecuta la
versión de Node requerida y permite las conexiones/almacenamiento medidos.

Fuentes oficiales:
[aplicaciones Node.js](https://www.hostinger.com/support/how-to-deploy-a-nodejs-website-in-hostinger/),
[MySQL para Node.js](https://www.hostinger.com/support/connecting-a-hostinger-mysql-database-to-a-node-js-application/)
y
[límites del plan](https://www.hostinger.com/support/6976044-parameters-and-limits-of-hosting-plans-in-hostinger/).
Hostinger administrado ofrece MySQL para este flujo, no SQL Server; el origen
comercial permanece privado.

## Puertas antes de contratar

Ejecutar una exportación completa representativa:

- datos MySQL estimados, sin imágenes: menos de 1.5 GB;
- imágenes optimizadas: menos de 35 GB;
- prueba con aproximadamente 5,000 productos;
- carga dentro de los objetivos;
- conexión máxima de aplicación: ocho.
- controles del proxy/WAF para body, timeout, tasa y concurrencia de la ruta
  privada; confirmar si admite allowlist o mTLS.

Si falla un umbral, no contratar ni forzar el despliegue. Evaluar Azure SQL/Blob
sin cambiar la UI ni los contratos de repositorio.

## Entornos

| Entorno    | Uso                  | Datos                                     |
| ---------- | -------------------- | ----------------------------------------- |
| local      | desarrollo y pruebas | base aislada/sintética                    |
| preview/CI | build y E2E          | datos de prueba, sin secretos productivos |
| producción | tráfico real         | réplica pública saneada                   |

No usar la base de producción para pruebas manuales destructivas.

## Variables

Configurar en el panel/almacén de secretos, nunca en Git:

- `NEXT_PUBLIC_SITE_URL`: canonical HTTPS real;
- `CATALOG_ALLOW_DEMO=false`; `CATALOG_DEMO_SIZE` vacío;
- `DATABASE_URL`: MySQL/MariaDB real con TLS;
- `CATALOG_SYNC_SECRET`: mínimo 32 bytes;
- `CATALOG_FULL_SYNC_MIN_PRODUCTS`: mínimo esperado después del diagnóstico;
- `CATALOG_FULL_SYNC_MAX_DROP_PERCENT`: reducción automática máxima, entre 0 y
  50;
- `TRUSTED_PROXY_HOPS`: cantidad de proxies confiables entre 1 y 5, contados
  desde la derecha de `X-Forwarded-For`;
- `OPENAI_API_KEY`, `OPENAI_MODEL`, `ASSISTANT_SAFETY_SALT` y
  `RATE_LIMIT_SALT` cuando correspondan;
- configuración pública de WhatsApp/negocio;
- almacenamiento/CDN;
- credenciales de despliegue.

En el equipo privado del agente viven además SQL Server, raíz de imágenes,
directorio de salida, base URL HTTPS, modo de publicación, endpoint de sync y
archivo de cursor. Ninguna de esas credenciales se copia al navegador.

### Guardia de arranque

Producción debe iniciar con `npm start`, no invocando `next start` directamente.
El wrapper se niega a arrancar si faltan URL pública, MySQL, TLS, secreto de
sync, barreras de catálogo o `TRUSTED_PROXY_HOPS`.

`CATALOG_ALLOW_DEMO=true` solo se admite cuando
`NEXT_PUBLIC_SITE_URL` apunta a loopback (`localhost`, `127.0.0.1` o `::1`).
Aunque alguien lo configure en un dominio público, el arranque falla. Esta
protección debe comprobarse en el panel real.

La misma regla vive dentro de `createCatalogRepository`; omitir el wrapper no
reactiva un fallback silencioso. `/api/health` responde `503` si falta/falla
MySQL y no hay un demo local explícitamente permitido.

`NEXT_PUBLIC_SITE_URL` es una variable pública de Next.js y debe contener el
dominio final **antes de `npm run build`**, no solo al iniciar. Un valor local
durante el build puede quedar incorporado en metadatos y enlaces del cliente.

`TRUSTED_PROXY_HOPS=1` en `.env.example` es un ejemplo, no una respuesta
universal. En staging se debe observar una solicitud controlada y confirmar
cuántos proxies confiables añade Hostinger y si sobrescribe o adjunta
`X-Forwarded-For`. Solo entonces se fija el valor productivo.

## Flujo de CI/CD

1. Trabajar en una rama.
2. Abrir revisión.
3. CI ejecuta `npm ci` y `npm run validate`.
4. Si cambió UI, ejecutar E2E y revisión visual.
5. Si cambió rendimiento/datos, ejecutar carga controlada.
6. Fusionar a la rama protegida.
7. Hostinger obtiene el commit aprobado, instala dependencias, genera Prisma,
   aplica migraciones compatibles y construye Next.js con
   `NEXT_PUBLIC_SITE_URL` ya configurada.
8. Iniciar la nueva versión.
9. Ejecutar smoke tests y `/api/health`.
10. Habilitar tráfico y observar errores/latencia.

No desplegar si una validación obligatoria falla o no tiene evidencia.

La CI versionada en `.github/workflows/ci.yml` tiene cinco puertas:

- secretos: Gitleaks sobre el historial;
- validación: Node 24, instalación reproducible, Prisma, enlaces Markdown,
  auditoría crítica, `npm run validate`;
- E2E: Chromium, Firefox, WebKit y móvil;
- carga: build/servidor de producción, 100 páginas y 30 búsquedas concurrentes;
- Lighthouse móvil: rendimiento, accesibilidad, buenas prácticas y SEO.

E2E, Lighthouse y carga local declaran `CATALOG_ALLOW_DEMO=true` junto con una
URL loopback. Producción siempre usa `false`.

`npm run validate` ejecuta `build:validation` con demo loopback y sin
DB/OpenAI. El `.next` generado por esa puerta es solo QA y nunca se publica.
Hostinger debe ejecutar `npm run build` de nuevo con las variables reales y
fail-closed; `NEXT_PUBLIC_SITE_URL` ya debe contener el dominio final.

La CI valida; el despliegue automático a Hostinger todavía debe configurarse y
probarse con rollback.

Las Actions externas están fijadas a SHA completo y Dependabot está configurado
para npm y GitHub Actions. Todavía se deben activar en GitHub la rama protegida,
los checks requeridos y la revisión antes de fusionar.

Comandos de construcción esperados:

```powershell
npm ci
npm run validate
npx prisma migrate deploy
npm run build
npm start
```

El orden exacto del panel debe ajustarse al mecanismo oficial de Hostinger sin
poner secretos en comandos o logs.

## Primera publicación

1. Confirmar dominio y HTTPS.
2. Crear base y usuario de mínimo privilegio.
3. Configurar secretos de producción.
4. Aplicar las cuatro migraciones vigentes, incluido el ledger
   `ProductIdentity`.
5. Desplegar la aplicación sin activar todavía la sync.
6. Verificar que producción usa MySQL y no el repositorio demo; comprobar health,
   headers, 404 y rutas bloqueadas.
7. Verificar en staging la cadena real de `X-Forwarded-For`, fijar
   `TRUSTED_PROXY_HOPS` y probar direcciones ausentes, inválidas y falsificadas.
8. Medir falsos `429` desde redes móviles hondureñas que usen CGNAT. No cambiar
   cuotas sin datos; si una IP agrupa clientes legítimos, evaluar cuotas medidas
   o un identificador anónimo firmado combinado con la IP.
9. Limitar sync, chat y carrito también en el proxy/WAF. Para sync, comprobar
   carga lenta, más de 8 MiB y tres cuerpos; evaluar allowlist o mTLS. Para las
   APIs públicas, comprobar el timeout de body y sus gates sin depender solo de
   Node.
10. Integrar el publicador de imágenes, subir los hashes y verificar sus URLs
    HTTPS desde fuera de la red privada.
11. Configurar la barrera `FULL` a partir del diagnóstico y comprobar que una
    reducción anormal se rechaza.
12. Ejecutar una sync completa de diagnóstico/publicación.
13. Verificar conteo, identidad histórica, búsqueda, ficha, imágenes y carrito.
14. Probar un incremental, persistencia del cursor y solapamiento de cinco
    minutos.
15. Activar sync incremental de 15 minutos y full nocturna.
16. Activar MotoBot solo después de probar límites por cliente, circuito global
    y handoff.

## Smoke test

- `/` responde por HTTPS;
- `/productos` pagina;
- una ficha existe y una inexistente devuelve 404;
- imágenes cargan desde CDN;
- carrito persiste y genera WhatsApp;
- `/api/health` no expone secretos;
- sin MySQL y sin demo local explícito, `/api/health` responde `503` aunque se
  omita el wrapper de arranque;
- API interna rechaza firma ausente;
- sync corta a 8 MiB/30 segundos, admite solo dos cuerpos simultáneos por proceso
  y el proxy/WAF aplica sus límites externos;
- última sync publicada coincide con la esperada;
- reducción `FULL` accidental rechazada y override manual auditado en un entorno
  controlado;
- reinicio con demo público o variables de barrera ausentes se rechaza;
- el dominio configurado aparece correctamente en metadatos del build;
- IP confiable se toma desde la derecha según los saltos medidos; cadenas cortas
  o direcciones inválidas no se aceptan como cliente;
- límites por cliente y circuito global responden `429` en chat, búsqueda y
  carrito sin bloquear tráfico normal;
- chat y carrito cortan el body a 15 segundos, rechazan con `503` al superar
  24/64 operaciones y liberan el cupo al terminar;
- varias personas tras una IP móvil compartida no reciben falsos `429` bajo el
  patrón medido;
- MotoBot usa máximo 10 productos;
- un error controlado no registra mensaje, path concreto, headers, body, IP ni
  salida directa de Prisma;
- consola y logs sin errores críticos.

## Rollback

Aplicación:

1. conservar identificador del último commit estable;
2. redesplegar esa versión;
3. no revertir una migración de base a ciegas;
4. ejecutar smoke tests.

Catálogo:

1. no promover staging fallido;
2. conservar el catálogo activo anterior;
3. si una publicación válida era incorrecta, corregir el origen y ejecutar una
   sync completa nueva o restaurar un backup de MySQL;
4. no afirmar que `CatalogSyncRun` es un snapshot reactivable: no conserva todos
   los productos anteriores;
5. invalidar caché después de completar la corrección/restauración.

Base:

- respaldar antes de migraciones;
- usar cambios compatibles hacia adelante;
- restaurar solo con procedimiento ensayado;
- documentar el RPO/RTO real del plan contratado.

## Estado de las puertas externas

Al 2026-07-30, todas estas puertas continúan **pendientes/no ejecutadas**:

- MySQL real: migraciones, TLS, pool, índices, tamaño y backup/restore;
- SQL Server real: vista, permisos `SELECT`, certificado y corridas full e
  incremental;
- almacenamiento/CDN: publicador, 5,000 imágenes y limpieza segura;
- Hostinger: build, comando de inicio, entorno, dominio, HTTPS, reverse proxy,
  saltos confiables, límites de ingress, posible allowlist/mTLS, caché
  persistente y límites de hPanel;
- GitHub: rama protegida, checks requeridos y despliegue automático;
- carga y Lighthouse sobre la infraestructura candidata.

No sustituir estas pruebas por resultados de una base demo o un servidor local.

## Operación

Monitorear:

- disponibilidad y errores 5xx;
- latencia p50/p95;
- uso de pool;
- última sync exitosa, duración y rechazados;
- tamaño de base e imágenes;
- tasa/errores de MotoBot;
- respuestas `429` por ruta y activaciones del circuito global;
- `SYNC_INGRESS_BUSY`, `SYNC_BODY_TIMEOUT` y rechazos del proxy/WAF;
- expiración de certificados y dominio.

Alertar si:

- no hay sync exitosa dentro del margen acordado;
- catálogo cae a cero o cambia de tamaño de forma anormal;
- errores superan 1%;
- pool se satura;
- almacenamiento se acerca a 80%;
- firma/replay fallan repetidamente.
