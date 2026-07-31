# Estructura del proyecto

## Árbol comentado

```text
paginaaa)/
├── AGENTS.md                    memoria principal para agentes
├── docs/                        arquitectura, decisiones y estado
├── index.html                   página de inicio
├── styles.css                   estilos del inicio, catálogo y carrito
├── script.js                    interacción del inicio y carrito
├── producto.html                página independiente de producto
├── producto.css                 estilos de la ficha
├── producto.js                  carga de producto, talla y precios
├── catalog.js                   contrato común, fallback y carrito
├── bot.js                       interfaz y cliente de MotoBot
├── bot.css                      estilos de MotoBot
├── server.js                    servidor estático, catálogo y API de IA
├── logo-motomania.png           logo oficial usado como fondo CSS
├── og.png                       imagen social del inicio
├── package.json                 metadatos y comando npm start
├── .env.example                 nombres de variables, sin valores secretos
├── .env                         secretos locales; nunca leer ni publicar
├── .gitignore                   exclusiones de secretos y datos generados
├── INICIAR-MOTOMANIA.bat        arranque local con doble clic
├── CONFIGURAR-BOT.md            guía corta existente para activar IA
├── scripts/
│   ├── import-rms-dev.ps1       extracción controlada desde RMS
│   └── build-dev-catalog.js     validación y construcción de SQLite
├── .data/
│   ├── rms-public-products.json snapshot saneado generado
│   └── motomania-dev.sqlite     catálogo local generado
├── assets/
│   └── catalog/                 imágenes públicas generadas
└── Nuevo Documento de texto.html prototipo legacy no enlazado
```

## Archivos editables a mano

- HTML, CSS y JavaScript de la interfaz.
- `server.js`.
- scripts de importación y construcción, con revisión de seguridad.
- `.env.example`, pero nunca con valores reales.
- `AGENTS.md` y `docs/*.md`.

## Archivos generados o privados

- `.env`: secreto local.
- `.data/rms-public-products.json`: snapshot público intermedio.
- `.data/motomania-dev.sqlite`: base local construida.
- `assets/catalog/*`: imágenes extraídas.

No editar esos archivos a mano ni convertirlos en la fuente de una decisión de
negocio. Deben regenerarse desde el pipeline documentado.

## Relaciones de carga del navegador

### Inicio

```text
index.html
  ├─ styles.css
  ├─ bot.css
  ├─ catalog.js
  ├─ script.js
  └─ bot.js
```

### Producto

```text
producto.html
  ├─ producto.css
  ├─ bot.css
  ├─ catalog.js
  ├─ producto.js
  └─ bot.js
```

El orden de JavaScript es obligatorio: primero `catalog.js`, después el script de
la página y por último `bot.js`.

## Responsabilidades que no se deben mezclar

- `catalog.js`: contrato compartido y lógica pura de catálogo/carrito.
- `script.js`: DOM del inicio; no debe conectarse a RMS ni guardar secretos.
- `producto.js`: DOM de la ficha; no debe duplicar la lista de productos.
- `bot.js`: presentación y request al servidor; no debe contener la clave.
- `server.js`: límites de confianza, lectura SQLite y comunicación privada con
  OpenAI.
- `scripts/`: tareas manuales de desarrollo, nunca llamadas por el navegador.

