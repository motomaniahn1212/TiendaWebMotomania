# Continuar Motomanía en otro chat

## Texto recomendado

```text
Cumple AGENTS.md antes de editar: lee AGENTS.md, docs/README.md,
docs/STATUS.md y docs/DECISIONS.md completos, más los documentos del tema.

Objetivo:
[cambio concreto]

Debe conservar:
[reglas de negocio/diseño]

Criterios de aceptación:
[cómo comprobarlo]

No declares terminado sin ejecutar y reportar las validaciones de
docs/VALIDATION.md. Actualiza documentación y changelog en la misma tarea.
```

## Contexto esencial

- arquitectura objetivo: Next.js 16 dinámico;
- réplica pública: Prisma 7/MySQL;
- origen: SQL Server privado;
- sync: lotes firmados, incremental cada 15 minutos y full nocturna;
- capacidad: ~5,000 productos, miles de visitas mensuales;
- carrito local y WhatsApp;
- sin login, pagos u órdenes;
- MotoBot: máximo 10 productos recuperados.

No pegar `.env`, credenciales, host/usuario de bases, costos, proveedores,
clientes ni contenido privado de SQL Server.

## Lo que debe entregar la IA

- resultado concreto;
- archivos afectados;
- comandos de validación y resultado;
- E2E/visual/carga según el cambio;
- seguridad y secretos revisados;
- documentación actualizada;
- pendientes o pruebas no realizadas sin ocultarlos.

Un mensaje que solo dice “listo” no cumple la definición de terminado.
