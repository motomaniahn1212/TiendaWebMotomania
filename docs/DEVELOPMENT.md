# Desarrollo local

## Requisitos

- Windows para el importador PowerShell actual.
- Node moderno con `node:sqlite` y `fetch`.
- Navegador moderno.
- Acceso autorizado a RMS únicamente para una importación puntual.

La versión comprobada fue Node 24.18.0.

## Iniciar

Desde PowerShell:

```powershell
npm start
```

O con doble clic:

```text
INICIAR-MOTOMANIA.bat
```

Abrir:

```text
http://localhost:8765
```

Para probar en celular, usar la dirección de red que imprime el servidor y estar
en la misma red local.

No iniciar una segunda instancia si el puerto ya está en uso.

## Configuración local

Copiar los nombres de `.env.example` a `.env` y completar únicamente en el equipo
autorizado.

No:

- compartir `.env`;
- pegar una clave en HTML/JS;
- imprimir la clave para probar;
- guardar credenciales SQL en documentación.

Después de cambiar `.env`, reiniciar el servidor.

## Comprobar el servidor

```powershell
Invoke-RestMethod http://localhost:8765/api/health
```

Catálogo:

```powershell
$catalog = Invoke-RestMethod http://localhost:8765/api/products
$catalog.count
$catalog.source
```

## Construir SQLite desde un snapshot saneado

```powershell
node scripts/build-dev-catalog.js .data/rms-public-products.json
```

Después reiniciar Node.

## Importar una copia de desarrollo desde RMS

Solo con autorización, en una red privada y con usuario de permisos reales
`SELECT`:

```powershell
.\scripts\import-rms-dev.ps1 `
  -Server '<host_autorizado>' `
  -Database '<base_autorizada>' `
  -User '<usuario_solo_lectura>' `
  -Limit 100
```

Si no se define una contraseña temporal en el entorno, el script la pide de forma
segura. No escribirla en el comando, historial o Markdown.

La operación:

1. genera imágenes;
2. genera snapshot público;
3. valida allowlist;
4. construye SQLite;
5. requiere reinicio.

## Cambiar productos durante diseño

Opción preferida:

1. regenerar el snapshot saneado;
2. reconstruir SQLite;
3. reiniciar.

No editar `.data/motomania-dev.sqlite` manualmente.

Para un demo totalmente aislado se puede cambiar el fallback de `catalog.js`, pero
no mezclar IDs demo con IDs RMS sin limpiar el carrito.

## Cambiar el contrato de producto

Actualizar en conjunto:

1. query y objeto del importador;
2. allowlist del builder;
3. esquema e insert SQLite;
4. mapper de `server.js`;
5. fallback y helpers de `catalog.js`;
6. render de inicio y ficha;
7. contexto de MotoBot;
8. documentación y pruebas.

Un campo nuevo debe ser clasificado como público antes de llegar al navegador.

## Agregar una categoría

Revisar:

- importador o mapeo;
- botón de filtro en `index.html`;
- lógica de `script.js`;
- colores o fallback visual;
- búsqueda;
- MotoBot;
- pruebas y documentación.

## Cambiar contactos

Hoy están duplicados. Seguir el mapa de [CONTENT-GUIDE.md](CONTENT-GUIDE.md) y
probar cada enlace. No asumir que editar un solo archivo actualiza toda la web.

## Reinicio y caché

- catálogo y contexto de IA se mantienen en memoria;
- CSS/JS/HTML usan `no-cache`;
- `/catalog.js` usa `no-store`;
- imágenes pueden cachearse una hora.

Si una imagen no cambia visualmente al reemplazarla, recargar sin caché o cambiar
el nombre.

## Archivos que no deben tocarse por accidente

- `.env`;
- `.data/*`;
- `assets/catalog/*`;
- `Nuevo Documento de texto.html`;
- CSS legacy sin HTML activo.

## Cierre de una tarea

1. cumplir [DOCUMENTATION-POLICY.md](DOCUMENTATION-POLICY.md);
2. ejecutar [TESTING.md](TESTING.md) en proporción al cambio;
3. actualizar `STATUS.md`;
4. registrar una decisión si cambió arquitectura;
5. añadir una entrada a `CHANGELOG.md` si la mejora es material;
6. crear y enlazar un documento temático si aún no existe;
7. validar todos los enlaces Markdown;
8. explicar al usuario qué cambió y qué queda pendiente.
