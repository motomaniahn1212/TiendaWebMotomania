# Motomanía Honduras

Catálogo web público para aproximadamente 5,000 productos, optimizado para miles
de visitas mensuales. La compra no ocurre dentro de la web: el cliente prepara su
carrito y termina la cotización por WhatsApp.

> Estado: versión candidata implementada y probada localmente. No está validada
> en producción ni autorizada para publicar hasta conectar y medir SQL Server,
> MySQL, publicador/CDN y Hostinger reales.

## Arquitectura elegida

- Next.js 16, React 19 y TypeScript estricto.
- Tailwind CSS 4.
- Prisma 7 y MySQL/MariaDB como réplica pública.
- SQL Server privado como origen del catálogo.
- Sincronización firmada, reanudable y atómica cada 15 minutos.
- MotoBot con recuperación de hasta 10 productos relevantes.
- Sin login, pagos en línea ni órdenes persistidas en esta etapa.

SQL Server nunca se expone a Internet. El proceso privado copia únicamente datos
autorizados hacia MySQL; Next.js consulta esa réplica.

Cinco mil productos no son un problema para este stack cuando se usan índices,
paginación y caché. Los 2 GB de la base comercial tampoco se suben completos:
solo se replica el catálogo público y las imágenes viven fuera de MySQL.

La sync usa una ventana cerrada del origen, lotes de hasta 250 y 7 MiB, un
cursor que avanza solo tras éxito, mutex transaccional, una barrera contra
vaciados masivos y un registro histórico de ID/SKU/slug. El repositorio optimiza
y verifica imágenes, pero el publicador que las subirá al almacenamiento/CDN
real todavía es una integración pendiente.

La API privada autentica headers y digest antes de leer; luego limita cada
proceso a dos cargas simultáneas, 8 MiB y 30 segundos y verifica el hash real. El
proxy/WAF de producción todavía debe aportar y probar sus propios límites;
idealmente, allowlist o mTLS.

## Para empezar

Requisitos:

- Node.js 24 LTS;
- npm;
- una base MySQL de desarrollo;
- variables locales basadas en `.env.example`, sin compartir sus valores.

Comandos esperados:

```powershell
npm ci
npx prisma generate
npm run dev
```

Para Next.js local, copiá `.env.example` como `.env.local`. El sincronizador
privado no carga ese archivo: recibe sus variables desde PowerShell, la tarea
programada o el almacén de secretos del equipo autorizado.

Si todavía no hay MySQL local, el demo requiere estas dos decisiones explícitas:

```dotenv
NEXT_PUBLIC_SITE_URL=http://127.0.0.1:3000
CATALOG_ALLOW_DEMO=true
```

Dejar el `false` de `.env.example` sin configurar MySQL hace que la aplicación y
`/api/health` fallen cerrado intencionalmente. En producción siempre debe ser
`false`.

En producción se debe usar `npm start`. El arranque bloquea un catálogo demo
público y exige la configuración crítica. `NEXT_PUBLIC_SITE_URL` debe contener el
dominio real antes de `npm run build`. El valor de `TRUSTED_PROXY_HOPS` se mide
en staging con la cadena real de Hostinger; no se copia el ejemplo a ciegas.
Chat, búsqueda y carrito tienen cuota por cliente y un circuito global; son
protecciones de una sola instancia y no reemplazan el proxy/WAF.

Antes de entregar cualquier cambio:

```powershell
npm run validate
```

Ese comando crea un build aislado de QA con demo loopback. No subás su `.next`:
producción debe ejecutar `npm run build` otra vez con el dominio, MySQL y
variables reales.

Según el área modificada:

```powershell
npm run test:e2e
npm run test:load:local
```

`test:load:local` levanta temporalmente el build de producción con 5,000
productos generados. `test:load` se usa cuando ya existe un servidor autorizado.

La evidencia local candidata más reciente es: `npm run validate` aprobado con
108/108 unitarias en 29 archivos y build Next.js 16.2.12; 85 E2E aprobados de 100
con 15 omisiones intencionales; carga demo sin errores con p95 de 397.4 ms para
páginas y 441.1 ms para búsquedas; Lighthouse móvil 93/100/96/100. La auditoría
del árbol productivo reporta cero vulnerabilidades; el toolchain de desarrollo
conserva nueve alertas altas transitivas documentadas. Estas cifras no sustituyen
las pruebas externas.

## Guía para quien no programa

1. No edites `.env`, `prisma/` ni `tools/catalog-sync/` por prueba y error.
2. Pedí a la IA que lea [AGENTS.md](AGENTS.md) antes de cambiar archivos.
3. Exigí que al final muestre qué validaciones ejecutó y si pasaron.
4. No pegues contraseñas, claves ni datos de SQL Server en el chat.
5. Si una actualización de catálogo falla, conservá la última versión publicada.
6. No publiques hasta completar [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).
7. No uses `npm audit fix --force`; pedí una actualización compatible y repetí
   todas las validaciones.

## Documentación

El índice completo está en [docs/README.md](docs/README.md). Los documentos más
importantes son:

- [arquitectura](docs/ARCHITECTURE.md);
- [base pública](docs/DATABASE.md);
- [sincronización](docs/CATALOG-SYNC.md);
- [seguridad](docs/SECURITY.md);
- [despliegue](docs/DEPLOYMENT.md);
- [validación obligatoria](docs/VALIDATION.md);
- [estado real](docs/STATUS.md).

La memoria documental forma parte del producto. Ninguna IA puede declarar
terminado un cambio sin actualizarla y mostrar evidencia de validación.
