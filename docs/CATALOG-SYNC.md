# Sincronización del catálogo

## Objetivo

Copiar desde SQL Server únicamente los datos públicos necesarios, sin permitir
que Internet alcance la base comercial. El agente vive en una computadora o
servicio privado autorizado y se ejecuta:

- de forma incremental cada 15 minutos;
- de forma completa una vez por noche;
- manualmente para diagnóstico, con autorización.

## Separación de responsabilidades

| Parte                                   | Responsabilidad                               |
| --------------------------------------- | --------------------------------------------- |
| vista SQL privada                       | exponer solo columnas públicas autorizadas    |
| usuario SQL                             | `SELECT` únicamente sobre esa vista           |
| agente `tools/catalog-sync`             | leer, normalizar, validar, optimizar y firmar |
| API `src/app/api/internal/catalog-sync` | autenticar, limitar, preparar y publicar      |
| MySQL                                   | staging, catálogo activo e historial mínimo   |
| publicador externo                      | transferir hashes nuevos al almacenamiento    |
| almacenamiento/CDN                      | servir imágenes derivadas e inmutables        |

La web sigue operativa con la última versión válida si el agente está apagado o
falla una ejecución.

## Allowlist pública

El agente solo puede producir:

- ID estable;
- SKU;
- slug derivable;
- nombre y descripción pública;
- categoría pública;
- variantes/tallas públicas;
- precios de venta regular, dúo y mayorista;
- estado público de disponibilidad;
- indicador editorial/promoción autorizado;
- referencias de imagen públicas;
- fecha de cambio.

Se rechaza una fila o lote que contenga nombres desconocidos. Está prohibido
extraer costo, último costo, reposición, proveedor, margen, ubicación interna,
clientes, ventas, notas, credenciales o stock detallado.

## Contrato de la vista SQL

El DBA prepara una vista cuyo nombre se configura por entorno. El agente hace un
`SELECT` explícito con estos alias:

| Columna               | Contenido público                                    |
| --------------------- | ---------------------------------------------------- |
| `ProductId`           | entero positivo y estable                            |
| `Sku` / `Slug`        | identificadores únicos                               |
| `ProductName`         | nombre comercial                                     |
| `Description`         | descripción pública o `NULL`                         |
| `CategorySlug`        | slug de categoría                                    |
| `CategoryName`        | nombre de categoría                                  |
| `PublicStatus`        | `ACTIVE` o `INACTIVE`                                |
| `Availability`        | `AVAILABLE`, `LIMITED`, `ON_REQUEST` o `UNAVAILABLE` |
| `IsFeatured`          | booleano, `0` o `1`                                  |
| `CompareAtPriceCents` | precio anterior entero o `NULL`                      |
| `Badge`               | etiqueta pública o `NULL`                            |
| `SourceUpdatedAt`     | fecha de actualización para incrementales            |
| `VariantsJson`        | `{code,label,type,availability,position}[]`          |
| `PricesJson`          | tres objetos `{tier,minQuantity,unitPriceCents}`     |
| `ImagesJson`          | entre 1 y 8 objetos `{sourcePath,altText,position}`  |

La lectura incremental filtra `SourceUpdatedAt` posterior a `--since`. Al iniciar
la consulta, el agente obtiene un límite superior con `SYSUTCDATETIME()` en SQL
Server y acepta únicamente filas con `SourceUpdatedAt <= SourceUpperBound`. Así
la ventana no se mueve mientras se leen productos. La vista no expone otras
columnas y el usuario del agente no tiene permiso sobre tablas base.

## Flujo de una corrida

```mermaid
sequenceDiagram
    participant S as Agente privado
    participant A as API de sync
    participant T as Staging MySQL
    participant P as Catálogo publicado

    S->>S: fija SourceUpperBound en SQL Server
    S->>S: normaliza, valida, verifica imágenes y calcula checksum
    S->>A: iniciar/reanudar (requestId determinista)
    loop lotes de hasta 250 y 7 MiB
        S->>A: lote firmado
        A->>A: valida firma, fecha, ID y esquema
        A->>T: upsert aislado por syncRunId
    end
    S->>A: finalizar corrida
    A->>T: valida conteo, identidad, tamaño y checksum
    A->>P: lock + estado PUBLISHING + transacción
    A->>A: invalida caché
    A-->>S: resultado y métricas saneadas
    S->>S: persiste cursor solo tras éxito
```

Una corrida completa no puede publicar hasta recibir el conteo anunciado. Al
publicar reemplaza el conjunto público dentro de una sola transacción. Una
incremental reemplaza únicamente los IDs recibidos y no interpreta ausencia como
eliminación.

### Reanudación e idempotencia

El agente deriva un `requestId` UUID determinista de la versión de esquema, modo,
`SourceUpperBound`, checksum y cualquier autorización excepcional de reducción.
El mismo snapshot produce el mismo ID:

- reintentar `/start` con la misma declaración devuelve la sesión y su estado
  existente; `RECEIVING` permite reenviar los lotes;
- un lote ya recibido se acepta como duplicado solo si conserva número, cantidad
  y checksum;
- una sesión ya `COMPLETED` devuelve éxito sin volver a publicar;
- reutilizar el ID con otra declaración se rechaza;
- sesiones `FAILED` o `EXPIRED` son terminales;
- `PUBLISHING` solo informa el estado protegido: no reabre la recepción, no
  admite lotes nuevos y no dispara una segunda publicación.

MySQL mantiene un `CatalogSyncLock` único. La adquisición/reparación del lock, la
transición `RECEIVING -> PUBLISHING`, la publicación, el estado `COMPLETED` y la
liberación ocurren con transacciones serializables. Solo una corrida puede
publicar; un snapshot anterior al último completado se rechaza.

### Cursor incremental

El cursor privado guarda el `SourceUpperBound` de SQL Server, no la hora de la
computadora. Se escribe de forma atómica y **solo después** de que la API confirma
la publicación. El siguiente incremental retrocede cinco minutos desde ese
límite para releer una ventana de solapamiento idempotente y cerrar carreras.

Sin cursor, un incremental exige `--since=<ISO>` explícito o una sync completa
previa. El cursor nunca puede retroceder.

## Firma y protección contra reenvíos

Cada request privado incluye la sesión en el pathname cuando corresponde, un
nonce UUID, timestamp Unix en milisegundos, hash del cuerpo y firma HMAC con un
secreto del entorno.

Headers exactos:

```text
x-sync-timestamp
x-sync-nonce
x-sync-content-sha256: <sha256 hexadecimal del body>
x-sync-signature: v1=<sha256 hexadecimal>
```

Cadena canónica, un valor por línea:

```text
timestamp
nonce en minúsculas
MÉTODO en mayúsculas
pathname
x-sync-content-sha256
```

El servidor:

- rechaza timestamps con más de cinco minutos de desfase;
- valida nonce y digest declarados, reconstruye la HMAC sobre esos headers y la
  compara en tiempo constante **antes de leer el body**;
- rechaza nonces ya aceptados;
- conserva cada nonce 10 minutos;
- consume el nonce y limita a 120 requests autenticados por minuto;
- después de autenticar, admite como máximo dos cuerpos simultáneos por proceso;
  un tercero recibe `429`;
- cancela la lectura completa si tarda más de 30 segundos y responde `408`;
- lee el stream con un máximo duro de 8 MiB aunque falte o mienta
  `Content-Length`;
- calcula el SHA-256 real del texto recibido y lo compara en tiempo constante con
  `x-sync-content-sha256` antes de parsear JSON;
- el agente forma lotes de 1–250 productos cuyo JSON canónico no supera 7 MiB,
  dejando margen al servidor;
- exige `Content-Type: application/json` y UTF-8 válido;
- exige HTTPS;
- no registra firmas, secretos ni payloads completos.

El formato vive en un único módulo compartido y debe estar cubierto por pruebas.
Cambiarlo requiere compatibilidad entre agente y servidor.

No existe una cuota global consumible antes de autenticar: alguien sin el secreto
no puede reservar los dos permisos de body ni agotar la cuota firmada. Una
solicitud con headers válidos sí consume nonce/cuota antes de leer el cuerpo; el
digest firmado impide sustituirlo después. Estas defensas viven en una sola
instancia. En staging se debe configurar y probar además el límite de body, tasa,
concurrencia y tiempo del proxy/WAF; idealmente, allowlist de red o mTLS para la
ruta privada.

## Validaciones previas a publicación

- lote entre 1 y 250 elementos;
- cuerpo de lote de hasta 7 MiB en el agente y request de hasta 8 MiB en la API;
- IDs, SKU y slugs únicos y estables;
- ledger `ProductIdentity`: un ID histórico no cambia SKU/slug y un SKU/slug
  anterior no se reasigna a otro ID;
- slugs válidos y únicos;
- textos con límite y sin claves desconocidas;
- categoría existente;
- precios enteros no negativos;
- `mayorista <= dúo <= regular`, salvo excepción de negocio documentada;
- variantes únicas y válidas;
- imágenes con tipo, tamaño y dimensiones permitidos;
- conteo final igual al esperado;
- checksum final igual al anunciado;
- cero campos sensibles.

### Barrera contra vaciados masivos

Antes de borrar/reemplazar un catálogo `FULL`, dentro de la misma transacción, el
servidor comprueba:

- mínimo `CATALOG_FULL_SYNC_MIN_PRODUCTS` (ejemplo inicial: `4000`);
- reducción máxima `CATALOG_FULL_SYNC_MAX_DROP_PERCENT` respecto al catálogo
  activo (ejemplo inicial: `20`);
- valores válidos: mínimo entre 1 y 100,000; porcentaje entre 0 y 50.

Una reducción intencional solo se permite con
`--allow-large-catalog-drop=<motivo>` junto a `--full`. El motivo debe tener
12–240 caracteres, forma parte del `requestId`, viaja firmado y queda en
`CatalogSyncRun`. No usar este override para ocultar una vista incompleta.

Si falla cualquiera:

1. marcar la corrida `FAILED`;
2. conservar el catálogo activo;
3. conservar staging fallido/expirado por 7 días para diagnóstico y limpiarlo al
   iniciar una corrida posterior;
4. registrar un resumen sin datos sensibles;
5. alertar al operador.

## Imágenes

1. Leer únicamente la referencia autorizada.
2. Exigir ruta relativa dentro de `RMS_IMAGE_SOURCE_ROOT`, fuente de hasta
   25 MiB y máximo 40 megapíxeles.
3. Corregir orientación y eliminar metadatos innecesarios.
4. Crear anchos 480, 960 y 1440 sin agrandar el original, en WebP y AVIF con
   Sharp.
5. Nombrar por hash de contenido.
6. Deduplicar operaciones concurrentes por destino, escribir de forma atómica,
   validar cualquier archivo que gane la carrera y reutilizar variantes
   existentes.
7. Guardar URL y dimensiones en MySQL.

No borrar una imagen aún referenciada por el catálogo activo. La limpieza de
huérfanas ocurre como trabajo separado y con período de gracia.

### Frontera de publicación actual

El repositorio implementa la optimización local y una puerta
`http-verified-directory`: antes de enviar productos, comprueba por HTTPS que
cada URL generada permanece bajo la base pública configurada y responde con un
tipo `image/*`. Usa intentos finitos y no sigue redirecciones. Si falta el modo,
la base no es HTTPS o una URL no existe, la sync se cancela **fail-closed** antes
de enviar metadatos.

Esa puerta **no sube archivos**. Falta integrar un publicador que copie de
`CATALOG_IMAGE_OUTPUT_DIR` al almacenamiento/CDN antes de ejecutar la
verificación. El mecanismo puede ser del proveedor o un adaptador futuro, pero
debe conservar nombres por hash, no sobrescribir contenido y reportar fallos.
Hasta probarlo con el destino real, la publicación de imágenes está pendiente.

## Programación

- incremental: cada 15 minutos, sin superponer ejecuciones;
- completa: una vez por noche;
- incremental: cursor de éxito con solapamiento de cinco minutos;
- sesión de recepción/publicación: expira a las 2 horas;
- reintentos: espera progresiva y máximo finito;
- bloqueo transaccional: solo una corrida `RECEIVING`/`PUBLISHING` a la vez;
- reloj: equipo sincronizado para que HMAC no falle por desfase.

El programador de tareas usa variables del entorno o un almacén de secretos. Los
comandos operativos nunca incluyen contraseñas en argumentos o archivos
versionados.

## Diagnóstico previo al hosting

La corrida de diagnóstico completa informa:

- productos válidos/rechazados;
- tamaño estimado de tablas e índices;
- cantidad y tamaño de imágenes originales/optimizadas;
- duración de lectura, transformación y transferencia;
- campos inesperados, sin imprimir valores privados.

Criterios de paso:

- datos sin imágenes menores de 1.5 GB;
- imágenes optimizadas menores de 35 GB;
- 5,000 productos de prueba o el total real esperado;
- cero campos prohibidos;
- una corrida interrumpida no altera producción.

## Operación y recuperación

- Nunca “arreglar” un fallo desactivando la allowlist o la firma.
- Reanudar o iniciar una corrida nueva; no editar staging a mano.
- Un fallo anterior al commit conserva el catálogo activo automáticamente.
- Si una publicación válida contiene datos de negocio incorrectos, corregir el
  origen y ejecutar una sync completa nueva o restaurar un backup ensayado de
  MySQL; hoy no existe una operación interna para reactivar un snapshot previo.
- Purgar/inutilizar la caché solo después de que la corrección o restauración
  haya terminado correctamente.
- Rotar el secreto si se sospecha exposición.
- Mantener métricas de última sync exitosa, duración y registros rechazados, sin
  datos comerciales internos.

`CatalogSyncRun` conserva historial y resultado, no una copia completa
reactivable del catálogo anterior. El procedimiento de backup/restore, RPO y RTO
pertenece al proveedor y debe validarse según
[DEPLOYMENT.md](DEPLOYMENT.md).
