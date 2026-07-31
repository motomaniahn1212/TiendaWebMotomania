# Política obligatoria de documentación

## Propósito

La carpeta `docs/` y `AGENTS.md` son la memoria persistente de Motomanía entre
chats. No son notas opcionales: forman parte del producto.

## Regla de inicio

Antes de cualquier modificación, la IA debe leer completos:

1. `AGENTS.md`;
2. `docs/README.md`;
3. `docs/STATUS.md`;
4. `docs/DECISIONS.md`;
5. todos los documentos temáticos afectados.

Si la tarea cruza áreas o su alcance es ambiguo, debe leer toda la carpeta
`docs/`.

No comenzar una implementación basándose únicamente en el historial del chat.

## Regla de fuente de verdad

Cuando código y documentación no coinciden:

1. inspeccionar la implementación y el comportamiento verificable;
2. identificar si el código o el documento está equivocado;
3. corregir ambos cuando la solicitud lo autorice;
4. dejar la fuente de verdad explícita;
5. registrar el resultado en estado/changelog.

No copiar una contradicción de un documento a otro.

## Regla de cierre

Toda tarea que modifica el proyecto debe:

- actualizar el documento temático afectado;
- actualizar `STATUS.md` si cambió el estado o el backlog;
- actualizar `DECISIONS.md` si cambió una regla estable;
- añadir una entrada a `CHANGELOG.md` para la entrega material;
- validar enlaces relativos;
- confirmar que no se guardaron secretos.

La tarea no está terminada hasta cumplir estos puntos.

## Cuándo crear un documento nuevo

Crear un `.md` nuevo cuando:

- aparece una nueva página o subsistema con reglas propias;
- un tema no tiene una fuente de verdad clara;
- el contenido volverá a ser necesario en otros chats;
- mezclarlo en otro archivo dificultaría encontrarlo;
- existe una integración nueva, migración o procedimiento recurrente.

No crear un documento nuevo para una nota de una sola línea que pertenece
claramente a un archivo existente.

## Pasos al crear un documento

1. Usar un nombre descriptivo en mayúsculas y guiones, por ejemplo
   `PAYMENTS.md`.
2. Explicar objetivo, fuente de verdad, contratos, flujos, seguridad, pruebas y
   pendientes aplicables.
3. Enlazarlo en `docs/README.md`.
4. Añadirlo a la tabla de lectura de `AGENTS.md`.
5. Enlazarlo desde otros documentos relacionados.
6. Registrar su creación en `docs/CHANGELOG.md`.

Un archivo que no está enlazado en el índice se considera documentación
incompleta.

## Propietario documental por tipo de cambio

| Cambio | Archivos mínimos |
| --- | --- |
| interfaz o responsive | `FRONTEND.md`, `DESIGN-SYSTEM.md`, `STATUS.md`, `CHANGELOG.md` |
| flujo de cliente | `USER-FLOWS.md`, `STATUS.md`, `CHANGELOG.md` |
| producto o precio | `DATA-CATALOG.md`, `DECISIONS.md` si cambia regla, `CHANGELOG.md` |
| API o servidor | `SERVER-API.md`, `ARCHITECTURE.md`, `SECURITY.md`, `CHANGELOG.md` |
| MotoBot | `AI-BOT.md`, `USER-FLOWS.md`, `SECURITY.md`, `CHANGELOG.md` |
| importación o SQLite | `DATA-CATALOG.md`, `DEVELOPMENT.md`, `SECURITY.md`, `CHANGELOG.md` |
| contenido/contactos | `CONTENT-GUIDE.md`, `STATUS.md`, `CHANGELOG.md` |
| arquitectura | `ARCHITECTURE.md`, `PROJECT-STRUCTURE.md`, `DECISIONS.md`, `STATUS.md`, `CHANGELOG.md` |
| nuevo subsistema | nuevo `.md`, `README.md`, `AGENTS.md`, `STATUS.md`, `DECISIONS.md`, `CHANGELOG.md` |

La tabla indica mínimos; actualizar cualquier otro archivo que quede afectado.

## Consultas de solo lectura

Una respuesta que solo explica o audita puede no modificar Markdown si:

- no cambió el proyecto;
- no se descubrió una regla, riesgo o estado nuevo;
- la memoria ya era correcta.

Si la auditoría descubre información útil nueva, actualizar la memoria aunque no
se cambie código.

## Calidad

La documentación debe:

- estar en español claro;
- usar rutas relativas y portables;
- distinguir estado actual de propuesta;
- incluir fecha en snapshots de estado;
- evitar duplicar valores que cambian con frecuencia;
- no incluir contraseñas, claves, credenciales, costos o proveedores;
- contener comandos seguros y reproducibles;
- enlazar fuentes internas relevantes.

## Validación

Al cerrar:

1. enumerar todos los `.md`;
2. comprobar que cada documento temático aparece en `docs/README.md`;
3. comprobar que cada enlace local existe;
4. buscar valores sensibles conocidos;
5. comprobar que `AGENTS.md`, `STATUS.md`, `DECISIONS.md` y `CHANGELOG.md` no se
   contradicen;
6. revisar que la fecha del estado sea correcta.

