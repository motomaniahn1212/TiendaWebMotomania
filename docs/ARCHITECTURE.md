# Arquitectura de producción

## Objetivo

Servir un catálogo público de alrededor de 5,000 productos a miles de visitas
mensuales sin exponer la base comercial. El diseño permite empezar en Hostinger
Business y cambiar posteriormente la infraestructura sin reescribir la interfaz.

Esta es la arquitectura objetivo. La separación entre lo implementado y las
integraciones que aún requieren infraestructura real está en
[ARCHITECTURE-AUDIT.md](ARCHITECTURE-AUDIT.md).

## Vista general

```mermaid
flowchart LR
    S[("SQL Server privado")] -->|"SELECT sobre vista pública"| L["Agente privado de sincronización"]
    L -->|"HTTPS + HMAC\n≤250 y ≤7 MiB"| A["API privada de sync"]
    A --> T[("Tablas de preparación")]
    T -->|"validación y commit atómico"| M[("MySQL público")]
    L -->|"optimiza solo cambios"| I["Almacenamiento / CDN"]
    U["Cliente"] --> N["Next.js 16"]
    N -->|"consultas paginadas"| M
    N --> I
    N --> C["Caché de páginas y consultas"]
    N --> B["MotoBot"]
    B -->|"máximo 10 productos"| O["OpenAI"]
```

## Componentes y límites

| Componente         | Responsabilidad                                      | No debe hacer                                                 |
| ------------------ | ---------------------------------------------------- | ------------------------------------------------------------- |
| navegador          | páginas, búsqueda, carrito local y salida a WhatsApp | conectarse a bases o confiar en precios enviados por sí mismo |
| Next.js            | render, API, metadatos, caché, validación y MotoBot  | consultar SQL Server                                          |
| Prisma/MySQL       | réplica del catálogo público e historial de sync     | almacenar imágenes binarias o datos internos                  |
| agente privado     | leer la vista autorizada, sanear, firmar y enviar    | servir tráfico público o escribir en SQL Server               |
| almacenamiento/CDN | imágenes optimizadas e inmutables                    | guardar credenciales en URLs                                  |
| OpenAI             | redactar orientación a partir de contexto limitado   | recibir el catálogo completo o datos privados                 |

## Aplicación pública

- Runtime: Node.js 24 LTS.
- Framework: Next.js 16 App Router y React 19.
- Lenguaje: TypeScript estricto.
- Base: Prisma 7 con MySQL/MariaDB.
- Estilos: Tailwind CSS 4 y componentes accesibles selectivos.
- Validación de entradas: Zod.
- Imágenes: metadatos en MySQL; archivo WebP/AVIF en CDN.
- Alojamiento inicial: Hostinger Business con proceso Node y HTTPS.

El código local genera variantes de imagen y bloquea una sync si las URLs
públicas no responden, pero **no incluye todavía el publicador** que transfiere
los archivos al almacenamiento/CDN. Esa integración es una puerta de producción.

Rutas principales:

```text
/                         inicio y destacados
/productos                catálogo paginado y filtros
/productos/[slug]         ficha dinámica cacheable
/api/products             búsqueda pública paginada
/api/catalog/cart         recálculo del carrito
/api/chat                 MotoBot
/api/health               salud sin secretos
/api/internal/catalog-sync/* sincronización privada firmada
```

La vista del catálogo devuelve 8 productos por página y la API admite hasta 48. La página
principal carga destacados; nunca descarga los 5,000 productos.

Las APIs públicas aplican una cuota por cliente y un circuito global en memoria
por proceso. La dirección se obtiene de `X-Forwarded-For` contando desde la
derecha únicamente el número configurado de proxies confiables. Este control es
adecuado para la instancia inicial, pero no reemplaza el proxy/WAF del proveedor
ni coordina varias instancias.

MotoBot y carrito cortan la recepción del body a 15 segundos y limitan toda la
operación a 24 y 64 ejecuciones simultáneas por proceso, respectivamente.

## Datos y consistencia

SQL Server sigue siendo el sistema de registro comercial. MySQL es una
proyección pública que puede reconstruirse.

Una sincronización:

1. fija un límite superior de origen con `SYSUTCDATETIME()` y crea o reanuda un
   `CatalogSyncRun` mediante un `requestId` determinista;
2. autentica headers y digest antes del body; luego recibe en staging lotes de
   hasta 250 productos y 7 MiB, con corte a 8 MiB, 30 segundos o dos cuerpos
   simultáneos por proceso y comparación final del hash real;
3. valida allowlist, tipos, duplicados, conteo y checksum;
4. comprueba el ledger `ProductIdentity` para impedir reasignar ID, SKU o slug;
5. en una full, bloquea un catálogo anormalmente pequeño salvo override manual
   firmado con motivo;
6. adquiere el mutex, cambia a `PUBLISHING` y publica dentro de una transacción
   serializable;
7. en modo completo reemplaza el conjunto publicado; en incremental reemplaza
   solo los productos recibidos;
8. invalida la caché y persiste el cursor solo después del commit correcto;
9. conserva el catálogo anterior ante cualquier error.

La sincronización incremental ocurre cada 15 minutos. Una completa nocturna
reconcilia eliminaciones o diferencias. El incremental repite cinco minutos del
intervalo anterior para evitar huecos; el proceso es idempotente.

## Lecturas, búsqueda y caché

- Buscar por SKU, nombre, descripción y categoría mediante índices.
- Consultar solo columnas públicas y seleccionar únicamente lo necesario.
- Limitar el pool de aplicación a ocho conexiones.
- Cortar adquisición, conexión y socket MySQL a cinco segundos.
- Hacer single-flight del health y cachear su resultado 10 segundos por proceso.
- Cachear inicio, fichas y consultas repetidas.
- Invalidar etiquetas de caché únicamente después de una publicación válida.
- Usar paginación estable; no cargar ni filtrar el catálogo completo en el
  cliente.
- Devolver 404 real cuando un slug no existe o está inactivo.

Las metas de carga están en [VALIDATION.md](VALIDATION.md).

La caché local de Next.js es suficiente para una sola instancia con disco
persistente. Si el alojamiento ejecuta varias instancias, la caché, la
invalidación por etiquetas y los rate limits en memoria requieren coordinación
compartida antes de escalar.

## Carrito y cotización

El carrito vive en `localStorage` y guarda identificadores y cantidades, no
precios confiables. Antes de mostrar o enviar el mensaje:

1. se buscan los productos y variantes vigentes;
2. se agrupa la cantidad total por producto;
3. se aplica regular, dúo o mayorista;
4. se construye una cotización de referencia;
5. WhatsApp entrega el caso a una persona.

No existen cuenta, pago, orden o historial del cliente en esta fase.

## MotoBot

```mermaid
sequenceDiagram
    participant U as Cliente
    participant N as Next.js /api/chat
    participant D as MySQL
    participant O as OpenAI

    U->>N: pregunta + contexto mínimo
    N->>N: valida tamaño, tasa e historial
    N->>D: busca productos relevantes LIMIT 10
    D-->>N: campos públicos
    N->>O: instrucciones + hasta 10 productos
    O-->>N: respuesta estructurada
    N-->>U: respuesta + handoff
```

OpenAI nunca recibe credenciales, datos internos ni los 5,000 productos. El bot
orienta; una persona confirma disponibilidad, compatibilidad y venta.

## Capacidad y ruta de crecimiento

El diseño objetivo es miles de visitas al mes, no miles de personas simultáneas.
Antes de comprar o publicar se medirá una exportación completa:

- réplica sin imágenes: menos de 1.5 GB;
- imágenes optimizadas: menos de 35 GB.

Si se supera un umbral, MySQL/almacenamiento cambia a Azure SQL/Blob mediante los
repositorios del servidor. Si la carga supera de forma sostenida los objetivos,
se migra el runtime a una plataforma con escalado automático. La UI y los
contratos públicos permanecen.

## Arquitectura heredada

El prototipo anterior usaba HTML/CSS/JS nativo, `server.js`, SQLite y un catálogo
inyectado. Es referencia temporal durante la migración, no arquitectura de
producción. No ampliar ese flujo salvo para una corrección explícita necesaria
durante la transición.

Decisiones formales: [DECISIONS.md](DECISIONS.md).
