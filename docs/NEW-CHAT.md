# Continuar Motomanía en un chat nuevo

## Para Codex en esta carpeta

`AGENTS.md` es la memoria raíz y debe aplicarse automáticamente a todo el
workspace. La lectura y actualización documental son obligatorias. Comenzar el
nuevo chat con:

> Lee completos `AGENTS.md`, `docs/README.md`, `docs/STATUS.md` y
> `docs/DECISIONS.md` antes de modificar nada. Después revisa los documentos
> relacionados con mi solicitud. Al terminar, actualiza la memoria obligatoria;
> si falta un documento temático, créalo y enlázalo en los índices.

Después se agrega la solicitud concreta. Ejemplo:

> Lee la memoria obligatoria definida en `AGENTS.md`. Quiero mejorar el buscador
> del catálogo sin cambiar el diseño de las tarjetas ni la lógica de precios.
> Actualiza la documentación y el changelog como parte de la entrega.

## Plantilla de solicitud

```text
Cumple la puerta documental de AGENTS.md antes de trabajar.

Objetivo:
[qué quiero cambiar]

Debe conservar:
[comportamientos visuales o funcionales importantes]

Resultado esperado:
[cómo sabré que quedó bien]

Actualiza la documentación como parte obligatoria de la entrega. Si no existe un
documento para el tema, créalo y enlázalo.
```

## Si se usa otra IA o editor

Pedir explícitamente que lea:

1. `AGENTS.md`;
2. `docs/README.md`;
3. `docs/STATUS.md`;
4. `docs/DECISIONS.md`;
5. el documento temático indicado en el índice.

No pegar en el chat `.env`, contraseñas, credenciales SQL, costos, proveedores ni
el contenido de la base original.

## Al terminar cada chat

- actualizar `docs/STATUS.md` si cambió lo que funciona o lo que falta;
- registrar decisiones nuevas en `docs/DECISIONS.md`;
- registrar una entrega material en `docs/CHANGELOG.md`;
- actualizar el documento técnico afectado;
- crear un documento nuevo y enlazarlo si no existía una fuente de verdad;
- validar enlaces Markdown;
- dejar comandos o pasos de verificación reproducibles, nunca secretos.
