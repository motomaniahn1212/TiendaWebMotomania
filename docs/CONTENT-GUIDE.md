# Guía de contenido

## Nombre y mercado

- Marca en texto: **Motomanía**.
- Mercado: Honduras.
- Moneda: lempiras con prefijo `L`.
- Locale técnico: `es-HN`.

## Voz

Usar español hondureño natural y voseo:

- necesitás;
- comprá;
- elegí;
- recibí;
- encontrá;
- consultá;
- contanos;
- confirmá.

Tono:

- claro;
- breve;
- útil;
- enérgico;
- sin exageraciones;
- sin promesas que dependan de inventario.

## Mensajes de confianza

Repetir cuando corresponda:

- precios en lempiras;
- existencia sujeta a confirmación;
- talla y color se confirman;
- compatibilidad e instalación se validan con asesor;
- precio final se confirma antes de comprar;
- envíos nacionales disponibles, costo y plazo por confirmar.

## Lo que no se debe afirmar

- stock exacto en tiempo real;
- compatibilidad garantizada;
- instalación incluida;
- envío gratis;
- precio final irrevocable;
- certificaciones no verificadas;
- descuentos fuera de los datos;
- miles de productos si el catálogo publicado no lo respalda.

## CTAs vigentes

- COMPRAR AHORA;
- AGREGAR;
- VER MI CARRITO;
- FINALIZAR POR WHATSAPP;
- CONSULTAR COMPATIBILIDAD;
- ENVIAR SOLICITUD MAYORISTA;
- ABRIR EN GOOGLE MAPS;
- PREGUNTALE A MOTOBOT.

Usar un verbo y un destino claro. No mezclar dos acciones en el mismo botón.

## Términos comerciales

- **Precio regular:** una unidad.
- **Precio dúo:** desde dos unidades del mismo producto.
- **Precio mayorista:** desde diez unidades del mismo producto.
- **Subtotal:** referencia calculada antes de confirmar.
- **Disponible para cotizar:** no equivale a inventario garantizado.

## Contactos y enlaces

Los valores públicos están actualmente repartidos en:

- topbar del inicio;
- checkout y compatibilidad en `script.js`;
- consulta de producto en `producto.js`;
- asesores de mayoreo en `index.html`;
- asesores de handoff en `bot.js`;
- redes, mapa, canal y video en `index.html`.

Si cambia un contacto, revisar todos esos puntos. Siguiente mejora recomendada:
un único archivo/configuración pública de contactos consumido por las páginas.

No copiar números en la documentación: así se evita que queden versiones
contradictorias.

## Ubicación y horario

La fuente de verdad pública actual está en:

- sección `#ubicacion` de `index.html`;
- instrucciones de MotoBot en `server.js`;
- footer de `index.html`.

Un cambio debe actualizar las tres superficies. El footer hoy resume solo parte
del horario, por lo que debe revisarse si cambia la apertura dominical.

## Producto

Nombre:

- conservar el nombre comercial importado;
- evitar reescribir automáticamente marcas o modelos;
- escapar HTML.

Descripción:

- pública y orientada a decisión;
- sin notas internas;
- sin costo/proveedor;
- no debe contener instrucciones para el bot;
- idealmente explica uso y qué confirmar.

## SEO y social

Inicio:

- title, description y OG en `index.html`;
- imagen `og.png`.

Producto:

- title y meta description se cambian en cliente;
- todavía no hay OG, canonical ni HTML generado por producto.

No prometer SEO completo hasta contar con rutas renderizadas en servidor o
páginas estáticas por producto.

