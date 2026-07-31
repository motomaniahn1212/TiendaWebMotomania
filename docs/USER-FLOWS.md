# Flujos de usuario

## Descubrir un producto

```mermaid
flowchart LR
    I["Inicio"] --> C["Catálogo /productos"]
    C --> F["Buscar, filtrar o paginar"]
    F --> P["Ficha /productos/[slug]"]
    P --> V{"¿Requiere variante?"}
    V -->|Sí| T["Elegir talla/opción"]
    V -->|No| Q["Elegir cantidad"]
    T --> Q
    Q --> A["Agregar al carrito"]
```

La búsqueda y paginación viven en la URL. La ficha es una página, no un modal.

## Agregar y calcular precio

1. Elegir producto y variante si aplica.
2. Agregar una cantidad válida.
3. Agrupar todas las tallas del mismo producto.
4. Aplicar regular para 1, dúo para 2–9 o mayorista para 10+.
5. Mostrar subtotal como referencia.

La web recalcula con datos vigentes; no confía en un precio guardado por el
cliente.

## Cotizar por WhatsApp

```mermaid
flowchart LR
    A["Carrito local"] --> R["Revalidar productos, variantes y precios"]
    R --> E{"¿Hay cambios?"}
    E -->|Sí| C["Informar y pedir revisión"]
    E -->|No| M["Construir mensaje"]
    C --> M
    M --> W["Abrir WhatsApp"]
    W --> H["Persona confirma y cierra"]
```

No se solicita login, no se procesa pago y no se guarda una orden.

## Compatibilidad

1. Ingresar marca, modelo, año y necesidad.
2. Validar campos.
3. Preparar resumen.
4. Abrir WhatsApp.
5. Una persona confirma compatibilidad e instalación.

## Mayoreo

1. Leer condiciones generales de 10+ unidades.
2. Completar datos mínimos y necesidad.
3. Preparar mensaje.
4. Abrir el canal mayorista.
5. Una persona confirma precio y disponibilidad.

El lead no existe hasta que el usuario envía el mensaje en WhatsApp.

## MotoBot

```mermaid
flowchart TD
    Q["Pregunta"] --> R["Buscar hasta 10 productos"]
    R --> B["MotoBot responde"]
    B --> H{"¿Requiere persona?"}
    H -->|No| Q
    H -->|Tienda| T["Mostrar atención retail"]
    H -->|Mayoreo| M["Mostrar canal mayorista"]
```

Handoff para stock, compra, compatibilidad, mayoreo, soporte o petición explícita
de persona. Los asesores permanecen ocultos antes del handoff.

## Errores y recuperación

| Caso                          | Comportamiento                                      |
| ----------------------------- | --------------------------------------------------- |
| búsqueda vacía                | explicación y acción para limpiar filtros           |
| producto inexistente          | 404 real y regreso al catálogo                      |
| imagen faltante               | placeholder accesible sin romper layout             |
| producto del carrito retirado | aviso y exclusión de la cotización                  |
| variante retirada             | pedir selección nueva                               |
| base temporalmente caída      | error recuperable; contenido cacheado cuando exista |
| sync fallida                  | conservar catálogo anterior                         |
| IA no configurada/falla       | catálogo operativo y handoff claro                  |
| rate limit                    | mensaje de espera sin revelar detalles              |
| WhatsApp no abre              | mostrar instrucción alternativa pública             |
