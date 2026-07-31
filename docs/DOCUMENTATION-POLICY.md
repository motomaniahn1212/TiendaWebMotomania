# Política obligatoria de documentación

## Propósito

`AGENTS.md` y `docs/` son la memoria persistente de Motomanía. Forman parte del
producto y protegen a un propietario que trabaja principalmente con IA.

## Antes de modificar

Leer completos:

1. `AGENTS.md`;
2. `docs/README.md`;
3. `docs/STATUS.md`;
4. `docs/DECISIONS.md`;
5. documentos temáticos relacionados.

Si la tarea cruza áreas o es ambigua, leer toda `docs/`. Revisar `git status` y el
código real. No actuar solo a partir del chat.

## Fuente de verdad

Cuando código y documentación no coinciden:

1. identificar el comportamiento verificable;
2. distinguir arquitectura aprobada, implementación actual y legado;
3. corregir lo autorizado;
4. registrar la diferencia o pendiente;
5. no copiar la contradicción a otros documentos.

`STATUS.md` nunca debe declarar implementada una capacidad sin evidencia.

## Cierre obligatorio

Toda tarea material:

- actualiza el documento temático;
- actualiza `STATUS.md` si cambió estado/backlog;
- actualiza `DECISIONS.md` si cambió una regla;
- añade una entrada a `CHANGELOG.md`;
- valida enlaces relativos;
- confirma ausencia de secretos;
- ejecuta y reporta [VALIDATION.md](VALIDATION.md).

La entrega debe enumerar comando, resultado y evidencia. Si algo no se ejecutó,
se declara “no validado” con motivo. Una IA no puede decir “terminado” o “todo
funciona” sin esta evidencia.

## Cuándo crear un documento

Crear uno cuando aparece:

- subsistema con reglas propias;
- integración o procedimiento recurrente;
- tema sin fuente de verdad;
- contenido necesario para futuros chats;
- migración, operación o recuperación que no cabe claramente en otro documento.

Pasos:

1. nombre descriptivo en mayúsculas y guiones;
2. explicar propósito, contratos, seguridad, pruebas y pendientes;
3. enlazar en `docs/README.md`;
4. añadir a la tabla de `AGENTS.md`;
5. enlazar desde documentos relacionados;
6. registrar en `CHANGELOG.md`.

## Propietarios documentales

| Cambio              | Archivos mínimos                                                        |
| ------------------- | ----------------------------------------------------------------------- |
| arquitectura        | `ARCHITECTURE`, `PROJECT-STRUCTURE`, `DECISIONS`, `STATUS`, `CHANGELOG` |
| Prisma/MySQL        | `DATABASE`, `DATA-CATALOG`, `SECURITY`, `VALIDATION`, `CHANGELOG`       |
| sincronización      | `CATALOG-SYNC`, `SERVER-API`, `SECURITY`, `STATUS`, `CHANGELOG`         |
| interfaz            | `FRONTEND`, `DESIGN-SYSTEM`, `USER-FLOWS`, `VALIDATION`, `CHANGELOG`    |
| MotoBot             | `AI-BOT`, `SERVER-API`, `SECURITY`, `USER-FLOWS`, `CHANGELOG`           |
| despliegue          | `DEPLOYMENT`, `SECURITY`, `STATUS`, `VALIDATION`, `CHANGELOG`           |
| contenido/contactos | `CONTENT-GUIDE`, `STATUS`, `CHANGELOG`                                  |
| nueva decisión      | `DECISIONS`, documento temático, `STATUS`, `CHANGELOG`                  |

Son mínimos, no límites.

## Consulta de solo lectura

Puede terminar sin modificar Markdown si:

- no cambió el proyecto;
- no descubrió información nueva;
- la memoria ya era correcta.

Si descubre una contradicción, riesgo o estado útil, debe actualizar la memoria
si la solicitud permite cambios.

## Calidad y seguridad

La documentación debe:

- estar en español claro;
- usar rutas relativas;
- separar estado actual de objetivo;
- fechar snapshots;
- evitar duplicar valores cambiantes;
- no incluir hosts, usuarios, claves, costos, proveedores o clientes;
- usar ejemplos ficticios;
- contener comandos reproducibles;
- enlazar fuentes internas.

## Validación documental

1. Enumerar Markdown.
2. Confirmar que todos aparecen en el índice cuando corresponda.
3. Comprobar que cada enlace local existe.
4. Buscar rutas absolutas privadas y patrones de secreto.
5. Comparar `AGENTS`, `STATUS`, `DECISIONS` y `CHANGELOG`.
6. Revisar fecha y estado.
7. Reportar el resultado.
