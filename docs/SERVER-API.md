# Servidor y API

## Runtime

- Archivo: `server.js`.
- Servidor: `node:http`, sin framework.
- SQLite: módulo integrado `node:sqlite`.
- Dependencias externas npm: ninguna.
- Versión comprobada durante la auditoría: Node 24.18.0.
- Comando: `npm start`.
- Puerto predeterminado: `8765`.
- Bind: `0.0.0.0` para pruebas desde PC y celular en la misma red.

Node debe ser lo bastante moderno para `node:sqlite` y `fetch`. Conviene declarar
un `engines.node` antes de compartir el proyecto con otros entornos.

## Variables de entorno

| Variable | Uso |
| --- | --- |
| `PORT` | puerto local |
| `OPENAI_API_KEY` | clave privada, solo servidor |
| `OPENAI_MODEL` | modelo utilizado por MotoBot |

Los nombres viven en `.env.example`; los valores reales viven en `.env`.

## Rutas

| Ruta | Método esperado | Respuesta |
| --- | --- | --- |
| `/` | GET/HEAD | `index.html` |
| `/producto.html?id=<id>` | GET/HEAD | ficha estática que carga el producto en cliente |
| `/catalog.js` | GET/HEAD | productos inyectados + runtime de catálogo |
| `/api/products` | GET/HEAD | `{source, count, products}` |
| `/api/health` | GET | salud, estado de IA y catálogo |
| `/api/chat` | POST | respuesta estructurada de MotoBot |
| otros archivos permitidos | GET/HEAD | contenido estático |

### `/catalog.js`

- Serializa el catálogo cargado al iniciar.
- Escapa `<` antes de inyectar.
- Define `window.__MOTOMANIA_PRODUCTS__`.
- Añade el contenido de `catalog.js`.
- Usa `Cache-Control: no-store`.

El orden del HTML debe mantener este archivo antes de los consumidores.

### `/api/products`

Respuesta:

```json
{
  "source": "sqlite-dev",
  "count": 100,
  "products": []
}
```

En GET, `products` contiene el catálogo completo. Este endpoint es público por
diseño y solo puede incluir el contrato permitido.

### `/api/health`

Ejemplo:

```json
{
  "ok": true,
  "aiConfigured": false,
  "model": "gpt-5.6-luna",
  "catalogSource": "sqlite-dev",
  "catalogProducts": 100
}
```

No devuelve la clave ni datos privados.

### `/api/chat`

Request del navegador:

```json
{
  "messages": [
    {"role": "user", "content": "Busco un casco"}
  ],
  "cart": [
    {"id": 123, "qty": 1, "size": "M"}
  ],
  "page": {
    "path": "/producto.html",
    "productId": 123
  }
}
```

Respuesta:

```json
{
  "reply": "…",
  "handoff": false,
  "handoffType": "none",
  "handoffReason": "asesoría personalizada",
  "suggestions": []
}
```

Límites actuales:

- body máximo de 24 KB;
- 18 solicitudes por IP por minuto;
- últimos 12 mensajes;
- 600 caracteres por mensaje normalizado;
- máximo 30 artículos del carrito;
- cantidad por artículo entre 1 y 99;
- timeout de OpenAI de 30 segundos;
- salida máxima de 450 tokens.

## Catálogo al arrancar

1. Si `.data/motomania-dev.sqlite` existe, se abre con `readOnly: true`.
2. Los registros se mapean al contrato público.
3. Si no existe, se evalúa `catalog.js` en un sandbox para obtener el demo.
4. Se crea un mapa por ID y el contexto de MotoBot.

Una importación posterior no modifica la memoria del proceso. Reiniciar.

## Archivos estáticos

El servidor:

- rechaza path traversal;
- rechaza componentes que empiezan por punto;
- bloquea `scripts/`;
- bloquea extensiones SQLite, DB y PowerShell;
- bloquea algunos archivos internos;
- usa `nosniff` y una política de referrer;
- no cachea HTML, CSS y JS;
- cachea imágenes una hora.

Riesgos actuales:

- el bloqueo de nombres específicos distingue mayúsculas/minúsculas aunque
  Windows no lo haga;
- cualquier archivo nuevo no oculto y no bloqueado puede ser servido;
- `docs/` y archivos `.md` no se bloquean;
- no hay CSP, TLS, autenticación ni headers completos de producción.

## Errores esperados

| Código | Significado |
| --- | --- |
| `400` | JSON inválido o falta mensaje |
| `405` | método no permitido |
| `413` | body demasiado grande |
| `429` | rate limit |
| `503` | IA no configurada |
| `502` | error, timeout o respuesta inválida de OpenAI |

## Cambio seguro de servidor

Cuando se toque `server.js`:

1. ejecutar `node --check server.js`;
2. reiniciar;
3. comprobar `/api/health`;
4. comprobar `/catalog.js` y `/api/products`;
5. confirmar que `.env`, `.data/`, `scripts/`, Markdown y archivos internos no se
   sirven;
6. probar `/api/chat` sin imprimir secretos.

