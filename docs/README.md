# Memoria técnica de Motomanía

Esta carpeta explica cómo construir, validar y operar el proyecto sin depender
del contexto de un chat. El punto de entrada obligatorio es
[../AGENTS.md](../AGENTS.md).

## Lectura rápida

1. [../AGENTS.md](../AGENTS.md): reglas que ninguna IA puede omitir.
2. [STATUS.md](STATUS.md): qué existe y qué sigue pendiente.
3. [DECISIONS.md](DECISIONS.md): decisiones de arquitectura vigentes.
4. [ARCHITECTURE.md](ARCHITECTURE.md): flujo completo de producción.
5. [ARCHITECTURE-AUDIT.md](ARCHITECTURE-AUDIT.md): qué está aprobado,
   implementado y pendiente fuera del repositorio.
6. [VALIDATION.md](VALIDATION.md): evidencia exigida antes de entregar.
7. El documento temático relacionado con el cambio.

## Índice

| Documento                                          | Fuente de verdad para                                       |
| -------------------------------------------------- | ----------------------------------------------------------- |
| [ARCHITECTURE.md](ARCHITECTURE.md)                 | límites, componentes y flujos del sistema                   |
| [ARCHITECTURE-AUDIT.md](ARCHITECTURE-AUDIT.md)     | adecuación del stack, mitigaciones y puertas externas       |
| [PROJECT-STRUCTURE.md](PROJECT-STRUCTURE.md)       | estructura objetivo y responsabilidades                     |
| [DATABASE.md](DATABASE.md)                         | modelo, identidades históricas, índices y migraciones       |
| [DATA-CATALOG.md](DATA-CATALOG.md)                 | contrato público, precios, variantes e imágenes             |
| [CATALOG-SYNC.md](CATALOG-SYNC.md)                 | extracción, reanudación, guardias y publicación atómica     |
| [SERVER-API.md](SERVER-API.md)                     | rutas web, API pública y API privada                        |
| [FRONTEND.md](FRONTEND.md)                         | páginas, catálogo, ficha, carrito y responsive              |
| [USER-FLOWS.md](USER-FLOWS.md)                     | recorridos del cliente y casos de error                     |
| [AI-BOT.md](AI-BOT.md)                             | recuperación de productos, OpenAI y handoff                 |
| [DESIGN-SYSTEM.md](DESIGN-SYSTEM.md)               | tokens, componentes y accesibilidad                         |
| [CONTENT-GUIDE.md](CONTENT-GUIDE.md)               | voz hondureña, mensajes y contenido comercial               |
| [SECURITY.md](SECURITY.md)                         | clasificación, controles, secretos y respuesta a incidentes |
| [DEPLOYMENT.md](DEPLOYMENT.md)                     | Hostinger, CI, variables, publicación y rollback            |
| [DEVELOPMENT.md](DEVELOPMENT.md)                   | instalación y trabajo local                                 |
| [VALIDATION.md](VALIDATION.md)                     | puerta obligatoria y criterios de aceptación                |
| [TESTING.md](TESTING.md)                           | referencia de escenarios detallados                         |
| [DECISIONS.md](DECISIONS.md)                       | ADR vigentes y reemplazadas                                 |
| [STATUS.md](STATUS.md)                             | estado verificable, riesgos y próximos pasos                |
| [CHANGELOG.md](CHANGELOG.md)                       | entregas materiales por fecha                               |
| [DOCUMENTATION-POLICY.md](DOCUMENTATION-POLICY.md) | reglas de lectura y actualización                           |
| [NEW-CHAT.md](NEW-CHAT.md)                         | cómo continuar con otra IA o chat                           |

## Regla de cierre

Una tarea que modifica el proyecto no termina hasta que:

- actualiza los documentos afectados;
- registra la entrega en [CHANGELOG.md](CHANGELOG.md);
- ejecuta y reporta las pruebas que corresponden;
- valida los enlaces Markdown;
- confirma que no agregó secretos ni datos prohibidos.

No se guardan contraseñas, claves, hosts privados, usuarios de base, costos,
proveedores ni datos de clientes en la documentación.
