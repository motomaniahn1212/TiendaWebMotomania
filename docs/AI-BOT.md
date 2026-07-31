# MotoBot

## Propósito

MotoBot orienta sobre catálogo, precio, talla, ubicación y mayoreo. Resuelve lo
que puede dentro del chat y recomienda una persona cuando hace falta confirmación
o una acción humana.

No es un sistema de inventario, compatibilidad mecánica, pago ni soporte de
emergencia.

## Flujo

1. El cliente envía una pregunta, historial limitado, página y carrito.
2. El servidor valida tamaños, roles, frecuencia y datos.
3. Extrae términos de producto y consulta MySQL.
4. Recupera **como máximo 10 productos públicos relevantes**.
5. Recalcula cualquier línea del carrito desde la base.
6. Llama a OpenAI con instrucciones, contexto público y resultados limitados.
7. Valida la salida estructurada.
8. Devuelve respuesta, sugerencias y handoff.

Está prohibido insertar los 5,000 productos en el prompt.

## Datos permitidos al modelo

- últimos mensajes limitados;
- ruta y producto público actual;
- hasta 10 productos públicos;
- carrito saneado con precio recalculado;
- horario, ubicación y políticas comerciales públicas.

Nunca se envían:

- credenciales o variables de entorno;
- costo, proveedor, margen, stock exacto o notas internas;
- datos de SQL Server;
- payloads completos de sincronización;
- datos personales innecesarios.

Las descripciones de producto se delimitan como datos no confiables, no como
instrucciones.

## Reglas de respuesta

MotoBot:

- usa español hondureño claro y breve;
- distingue precio regular, dúo y mayorista;
- cita únicamente productos recuperados;
- reconoce cuando no encontró un producto;
- no inventa existencia, color, talla, compatibilidad, instalación, envío,
  descuento o precio;
- recuerda que una persona confirma la cotización;
- no solicita contraseñas, tarjetas ni información sensible.

## Handoff

| Tipo            | Caso                                  |
| --------------- | ------------------------------------- |
| `stock`         | confirmar existencia, talla o color   |
| `purchase`      | finalizar cotización                  |
| `compatibility` | compatibilidad o instalación          |
| `wholesale`     | compra de 10+ o negociación mayorista |
| `human`         | solicitud explícita de persona        |
| `support`       | reclamo, devolución o pedido previo   |
| `none`          | continuar en MotoBot                  |

- `handoff: false`: no mostrar asesores.
- `handoff: true` normal: mostrar atención de tienda.
- `handoff: true` y `wholesale`: mostrar canal mayorista.

Los contactos públicos deben salir de una configuración única, no duplicarse en
el componente.

## Seguridad y límites

- `OPENAI_API_KEY` solo en el entorno del servidor.
- máximo 8 mensajes de 500 caracteres; el último debe ser del cliente;
- máximo 50 líneas de carrito y path de página de 240 caracteres;
- body máximo de 48 KiB y timeout total de lectura de 15 segundos;
- 12 consultas por cliente y circuito global de 300 cada 10 minutos;
- máximo 24 operaciones completas simultáneas por proceso; la número 25 recibe
  `503` y el cupo se libera al terminar;
- identificador HMAC con `ASSISTANT_SAFETY_SALT`, sin registrar IP completa;
- IP obtenida desde la derecha de la cadena de proxies configurada y validada;
- límites en memoria para una instancia; no sustituyen el proxy/WAF;
- timeout de 12 segundos para OpenAI;
- Salida JSON estructurada y validada.
- `store: false` cuando la API utilizada lo soporte.
- Errores públicos sin detalles internos.
- Sin conversación persistida en esta fase.

## Degradación

Si OpenAI no está configurado o falla:

- el catálogo y carrito continúan;
- el widget explica que la ayuda automática no está disponible;
- se ofrece handoff adecuado sin simular una respuesta de IA;
- no se expone el error interno.

## Pruebas

- consulta sin producto;
- búsqueda por SKU/nombre/categoría;
- cero resultados y 10 resultados;
- comprobar que nunca se envían 11 o más;
- cada nivel de precio;
- variante requerida;
- producto inexistente;
- cada tipo de handoff;
- prompt injection dentro de descripción;
- IA desactivada, timeout y salida inválida;
- rate limit;
- teclado, foco y lector de pantalla;
- ausencia de secretos y campos prohibidos.
