# Seguridad y privacidad

## Principio central

Todo lo que llega al navegador es público. La web nunca debe recibir costo,
proveedor, credenciales ni acceso directo a RMS.

## Clasificación

| Nivel | Ejemplos | Tratamiento |
| --- | --- | --- |
| público | nombre, SKU, descripción, precios de venta, promoción, talla, imagen, ubicación, horario | puede aparecer en web y API |
| interno | snapshot, SQLite local, scripts, documentación operativa | no servir ni publicar |
| secreto | `.env`, claves API, contraseña, host/usuario privado de base | solo entorno autorizado |
| prohibido | costos, último costo, reposición, proveedor, margen, credenciales RMS | no extraer ni copiar |

## Controles actuales

### Importación

- `SELECT` con columnas explícitas;
- artículos activos, vendibles, con cantidad, precio e imagen;
- limpieza y límites de texto;
- allowlist pública al construir SQLite;
- rechazo de claves con nombres relacionados con costo o proveedor;
- contraseña recibida por entorno temporal o prompt seguro;
- no se guarda la contraseña;
- imágenes y datos se copian a un espacio local separado.

### Catálogo

- SQLite se abre `readOnly: true`;
- `.data/` está oculta al servidor estático por el punto inicial;
- catálogo inyectado escapa `<`;
- API solo devuelve el contrato público;
- `.data/` y catálogo generado están ignorados por Git.

### MotoBot

- clave solo en servidor;
- body, tasa, historial y carrito limitados;
- carrito validado contra el catálogo;
- salida con esquema estricto;
- `store: false`;
- mensajes de error sin detalles secretos.

### Servidor estático

- path traversal bloqueado;
- componentes ocultos bloqueados;
- `scripts/` y extensiones de base/script bloqueadas;
- `X-Content-Type-Options: nosniff`;
- `Referrer-Policy: strict-origin-when-cross-origin`.

## Riesgos críticos antes de producción

1. `ApplicationIntent=ReadOnly` no es una barrera de permisos. El usuario SQL
   debe tener solamente `SELECT`, preferiblemente sobre una vista pública.
2. La conexión actual de importación no cifra el enlace. Solo es aceptable en la
   red privada de desarrollo; producción necesita TLS/VPN y mínimo privilegio.
3. El script contiene identificadores de conexión predeterminados. Moverlos a
   variables de entorno antes de publicar el repositorio.
4. En Windows, el bloqueo de nombres específicos del servidor distingue
   mayúsculas y minúsculas. Normalizar antes de comparar.
5. Node escucha en todas las interfaces sin TLS ni autenticación. Usarlo solo en
   una red local confiable.
6. Los archivos Markdown nuevos pueden ser servidos. No contienen secretos, pero
   deben bloquearse en una versión pública.
7. `.gitignore` evita commits accidentales; no es control de acceso.
8. Los teléfonos del handoff están en JavaScript cliente. Ocultar la UI no los
   convierte en privados.

## Reglas para agentes

- No abrir ni imprimir `.env`.
- No repetir en respuestas credenciales que el usuario haya compartido.
- No copiar identificadores privados de conexión a la documentación.
- No consultar tablas adicionales por conveniencia.
- No usar `SELECT *`.
- No añadir campos al catálogo sin revisar allowlist y clasificación.
- No enviar datos internos a OpenAI.
- No incluir datos personales de clientes en logs.
- No desplegar el servidor local directamente a Internet.
- No afirmar que una conexión es de solo lectura solo por su connection string.

## Vista SQL recomendada para una futura integración

La solución correcta es una vista o API preparada por el administrador de datos
que exponga únicamente:

- ID/SKU público;
- nombre y descripción pública;
- categoría pública;
- precios de venta autorizados;
- promoción autorizada;
- existencia pública derivada, nunca detalle interno;
- referencia de imagen pública.

El usuario de la web tendría `SELECT` solo sobre esa vista y ninguna escritura.

## Producción

Antes de publicar:

- separar importador y servidor público;
- usar HTTPS;
- administrar secretos fuera del código;
- rotar credenciales compartidas durante desarrollo;
- bloquear dotfiles, Markdown, scripts, fuentes y bases por allowlist de archivos
  públicos, no por lista negra;
- añadir CSP, permisos de frames y headers de seguridad;
- validar extensiones y tamaño de imágenes;
- validar rangos y relaciones de precios;
- decidir retención de leads y conversaciones;
- añadir logs de auditoría sin datos sensibles;
- ejecutar pruebas de acceso negativo;
- revisar dependencias y versión de Node.

## Respuesta a una posible fuga

1. detener el servidor o publicación afectada;
2. revocar y rotar la credencial;
3. retirar el archivo o endpoint;
4. revisar logs y alcance;
5. corregir la causa, no solo ocultar el enlace;
6. documentar el incidente sin volver a copiar el secreto.

