# MotoBot IA

## Objetivo

MotoBot responde preguntas de producto, precio, talla, ubicación y mayoreo. Debe
resolver primero dentro del chat y recomendar una persona únicamente cuando se
necesita una acción humana.

## Componentes

| Parte | Archivo |
| --- | --- |
| markup inyectado y estado | `bot.js` |
| diseño del widget | `bot.css` |
| endpoint privado | `server.js`, ruta `/api/chat` |
| catálogo y carrito | `window.MotomaniaCatalog` |
| variables locales | `.env` |

El widget se inyecta tanto en el inicio como en la ficha.

## Estado del cliente

- La conversación vive en memoria y se pierde al recargar.
- El campo acepta hasta 600 caracteres.
- Se envían como máximo los últimos 12 mensajes.
- Se envía el carrito actual y `{path, productId}`.
- Mientras espera se deshabilitan input, botón y acciones rápidas.
- Se muestra un estado de escritura.
- El panel cierra al tocar fuera, presionar Escape o abrir el carrito.

## Handoff

Motivos estructurados:

| Tipo | Caso |
| --- | --- |
| `stock` | existencia, talla o color |
| `purchase` | finalizar compra o pago |
| `compatibility` | compatibilidad o instalación |
| `wholesale` | cotización mayorista |
| `human` | petición explícita de una persona |
| `support` | reclamo, devolución o pedido |
| `none` | continuar en MotoBot |

Reglas de interfaz:

- `handoff: false`: no mostrar asesores.
- `handoff: true` y tipo normal: mostrar grupo retail.
- `handoff: true` y tipo `wholesale`: mostrar grupo de mayoreo.
- El enlace de WhatsApp se prepara con última pregunta, motivo y carrito.

Los datos de asesores están actualmente en `bot.js`. Por tanto, se ocultan en la
interfaz, pero pueden verse al inspeccionar el archivo. Si en el futuro deben ser
privados, el servidor tendrá que entregar un enlace temporal después del handoff.

## Instrucciones de negocio del servidor

MotoBot:

- habla español hondureño y de forma breve;
- usa únicamente productos y precios del catálogo;
- interpreta regular 1, dúo 2+ y mayorista 10+;
- no inventa stock, colores, instalación o compatibilidad;
- no pide datos sensibles;
- no escribe teléfonos, enlaces ni nombres de asesores;
- conoce ubicación, horario y envíos generales;
- siempre deja la confirmación final a una persona.

## Validación del request

El servidor:

- acepta solo roles `user` y `assistant`;
- recorta mensajes;
- valida IDs contra el catálogo;
- limita cantidades;
- valida talla contra el producto;
- fusiona duplicados;
- calcula el precio vigente por cantidad total;
- ignora datos de carrito que el cliente invente.

## Llamada a OpenAI

Características:

- Responses API;
- modelo configurable con `OPENAI_MODEL`;
- razonamiento bajo y verbosidad baja;
- salida JSON Schema estricta;
- `store: false`;
- `safety_identifier` HMAC derivado sin enviar la IP directamente;
- timeout de 30 segundos;
- errores públicos sin secretos.

## Activación

La interfaz funciona sin activar IA, pero el endpoint responde `503` y el widget
explica que falta la conexión.

Para activarla más adelante:

1. usar `.env.example` como referencia;
2. colocar la clave solo en `.env`;
3. reiniciar `server.js`;
4. comprobar `aiConfigured` en `/api/health`;
5. probar preguntas normales y cada tipo de handoff.

Nunca pegar la clave en un chat ni en JavaScript público.

## Riesgos y siguientes mejoras

1. El catálogo completo entra en las instrucciones de cada request; con miles de
   productos aumentarán costo y latencia.
2. Una descripción importada podría intentar influir al modelo. Debe tratarse
   como dato y no como instrucción.
3. Conviene recuperar solo los productos relevantes antes de llamar al modelo.
4. El estado del header dice “Listo para ayudarte” aunque la IA no esté activa.
5. No hay persistencia de conversación ni analítica.
6. Falta focus trap en el diálogo.
7. Los contactos están duplicados en cliente.

## Pruebas mínimas

- pregunta informativa sin handoff;
- precio regular, dúo y mayorista;
- talla de casco;
- producto inexistente;
- ubicación y horario;
- compatibilidad;
- mayoreo;
- terminar compra;
- pedir una persona;
- IA sin configurar;
- timeout/error de upstream;
- apertura y cierre en móvil;
- el grupo de asesores correcto y oculto antes del handoff.

