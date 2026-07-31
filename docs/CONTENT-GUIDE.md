# Guía de contenido

## Marca y mercado

- Marca escrita: **Motomanía**.
- Mercado: Honduras.
- Moneda: lempiras, prefijo `L`.
- Locale técnico: `es-HN`.

## Voz

Usar español hondureño natural y voseo: necesitás, comprá, elegí, recibí,
encontrá, consultá, contanos y confirmá.

Tono:

- claro y breve;
- útil y enérgico;
- confiable;
- sin exageraciones;
- sin prometer algo que depende de inventario o de una persona.

## Mensajes de confianza

Mostrar cuando corresponda:

- precios en lempiras;
- disponibilidad sujeta a confirmación;
- talla y color se confirman;
- compatibilidad e instalación se validan con asesor;
- subtotal y precio son referencia de cotización;
- envío, costo y plazo se confirman.

No afirmar:

- stock exacto en tiempo real;
- compatibilidad garantizada;
- instalación incluida;
- envío gratis;
- precio irrevocable;
- certificaciones no verificadas;
- descuento fuera del catálogo;
- una cantidad de productos que no se haya comprobado en producción.

## Acciones

- COMPRAR AHORA;
- AGREGAR;
- VER MI CARRITO;
- FINALIZAR POR WHATSAPP;
- CONSULTAR COMPATIBILIDAD;
- ENVIAR SOLICITUD MAYORISTA;
- ABRIR EN GOOGLE MAPS;
- PREGUNTALE A MOTOBOT.

Usar un verbo y destino claro. “Abrir WhatsApp” no significa que el mensaje fue
enviado.

## Términos comerciales

- regular: una unidad;
- dúo: 2–9 del mismo producto;
- mayorista: 10+ del mismo producto;
- subtotal: referencia calculada;
- disponible para cotizar: no equivale a existencia garantizada.

## Configuración pública

Teléfonos, asesores, horario, ubicación, redes, mapa, canal y enlaces deben
mantenerse en una única configuración pública validada bajo `src/config/`.

Reglas:

- no duplicar valores en componentes;
- no copiar números reales a documentación;
- cambio de contacto requiere probar todos los enlaces;
- distinguir canal retail de mayoreo;
- los secretos no pertenecen a configuración pública.

## Producto

Nombre:

- conservar el nombre comercial autorizado;
- no reescribir automáticamente marcas o modelos;
- normalizar espacios y escapar contenido.

Descripción:

- orientada a decidir;
- sin notas internas, costo o proveedor;
- tratada como dato no confiable para MotoBot;
- indica qué debe confirmar una persona.

## SEO

Inicio:

- title y description únicos;
- canonical;
- Open Graph de marca;
- datos estructurados de organización.

Producto:

- metadatos renderizados en servidor;
- canonical `/productos/[slug]`;
- Open Graph con imagen;
- JSON-LD de producto sin inventar rating o stock;
- 404 real para slug inexistente.

Catálogo:

- títulos legibles para filtros/páginas;
- sitemap con productos públicos;
- no indexar APIs, rutas internas ni staging.

## Errores

- explicar qué ocurrió en lenguaje humano;
- ofrecer una acción de recuperación;
- no mostrar stack traces, códigos internos o datos de base;
- no culpar al usuario;
- diferenciar “sin resultados” de “servicio no disponible”.
