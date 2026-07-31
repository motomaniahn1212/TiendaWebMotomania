# Arquitectura

## Vista general

Motomanía es una aplicación web multipágina sin framework. El navegador recibe
HTML, CSS y JavaScript nativo. Un servidor Node local agrega dos capacidades:

1. servir un catálogo saneado desde SQLite;
2. mantener la clave y la llamada a OpenAI fuera del navegador.

```mermaid
flowchart LR
    U["Cliente en PC o celular"] --> N["server.js"]
    N --> H["HTML, CSS, JS e imágenes"]
    N --> C["/catalog.js y /api/products"]
    N --> A["/api/chat"]
    S[(".data/motomania-dev.sqlite")] --> N
    A --> O["OpenAI Responses API"]
    H --> B["index.html o producto.html"]
    C --> B
```

## Capas

| Capa | Archivos | Responsabilidad |
| --- | --- | --- |
| presentación | `index.html`, `producto.html` | estructura y contenido visible |
| estilos | `styles.css`, `producto.css`, `bot.css` | diseño responsive y estados |
| interacción | `script.js`, `producto.js`, `bot.js` | DOM, carrito, formularios y chat |
| dominio cliente | `catalog.js` | productos, precios, talla y persistencia del carrito |
| servidor | `server.js` | estáticos, catálogo, validaciones y proxy de IA |
| datos de desarrollo | `.data/*.json`, `.data/*.sqlite`, `assets/catalog/` | copia pública y saneada |
| integración manual | `scripts/*` | extraer, validar y construir la copia local |

## Flujo de catálogo en tiempo de ejecución

```mermaid
sequenceDiagram
    participant B as Navegador
    participant N as server.js
    participant D as SQLite local

    N->>D: Lee todos los productos al arrancar
    B->>N: GET /catalog.js
    N-->>B: window.__MOTOMANIA_PRODUCTS__ + runtime catalog.js
    B->>B: Publica window.MotomaniaCatalog
    B->>B: Renderiza catálogo, ficha y carrito
```

Puntos importantes:

- el catálogo se carga una sola vez al iniciar Node;
- una reimportación requiere reiniciar el servidor;
- si no hay SQLite, Node evalúa el fallback de 8 productos de `catalog.js`;
- si SQLite existe pero está dañada, el arranque falla en vez de usar el fallback;
- el navegador nunca abre la SQLite.

## Flujo de importación de desarrollo

```mermaid
flowchart LR
    R[("RMS SQL Server\norigen externo")] -->|"SELECT controlado"| I["import-rms-dev.ps1"]
    I --> J[".data/rms-public-products.json"]
    I --> M["assets/catalog/"]
    J --> V["build-dev-catalog.js"]
    V --> Q[(".data/motomania-dev.sqlite")]
    Q --> N["server.js"]
```

La importación es puntual. No sincroniza stock en tiempo real y no debe ejecutarse
desde el navegador ni durante una solicitud de cliente.

## Flujo de carrito

```mermaid
flowchart LR
    G["Tarjeta o ficha"] --> L["MotomaniaCatalog"]
    L --> S["localStorage\nmotomania-cart-v2"]
    S --> D["Drawer en inicio"]
    S --> P["Badge en producto"]
    D --> W["Mensaje prellenado de WhatsApp"]
    S --> A["Contexto validado para MotoBot"]
```

El carrito vive en el dispositivo del cliente. No existe una orden persistida en
backend.

## Flujo de MotoBot

```mermaid
sequenceDiagram
    participant U as Cliente
    participant B as bot.js
    participant N as /api/chat
    participant O as OpenAI

    U->>B: Escribe una consulta
    B->>N: mensajes + carrito + página
    N->>N: Normaliza historial y carrito
    N->>O: Instrucciones + contexto saneado
    O-->>N: JSON estructurado
    N-->>B: respuesta + sugerencias + handoff
    alt handoff verdadero
        B-->>U: Muestra grupo retail o mayoreo
    else seguir en IA
        B-->>U: Continúa dentro del chat
    end
```

## Límites de confianza

1. **Navegador:** todo lo recibido debe considerarse público.
2. **Servidor local:** puede leer `.env` y SQLite, pero no debe exponerlos.
3. **Importador:** único componente que toca RMS; debe usar permisos reales de
   solo lectura.
4. **OpenAI:** recibe únicamente catálogo público, historial limitado, página y
   carrito validado.

## Despliegue futuro

La arquitectura actual es apropiada para desarrollo local, no para Internet.
Antes de producción se necesita decidir:

- hosting con HTTPS;
- base o API pública separada de RMS;
- actualización controlada de inventario;
- secretos administrados por el entorno;
- observabilidad, backups y pruebas;
- política de leads y pedidos;
- recuperación selectiva de productos para IA.

No conectar el sitio público directamente a RMS.

