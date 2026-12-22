# Tareas

Lista maestra. Cada tarea tiene su propio archivo en `docs/tasks/` con el detalle: lee **solo** el de la tarea en curso para no llenar el contexto.

Estados: `pendiente` · `en curso` · `hecha` · `descartada`

| # | Tarea | Grupo | Prioridad | Estado |
| --- | --- | --- | --- | --- |
| 01 | [Tiempo de cada agente](docs/tasks/01-tiempo-agente.md) | Uso diario | alta | hecha |
| 02 | [Aviso al terminar o fallar](docs/tasks/02-aviso-fin.md) | Uso diario | alta | hecha |
| 03 | [Botón "Limpiar campamento"](docs/tasks/03-limpiar-campamento.md) | Uso diario | media | hecha |
| 04 | [Más aldeanos por lugar](docs/tasks/04-mas-aldeanos.md) | Pueblo | media | hecha |
| 05 | [Padre/hijo en el mapa](docs/tasks/05-padre-hijo-mapa.md) | Pueblo | baja | pendiente |
| 06 | [Celebración al terminar](docs/tasks/06-celebracion.md) | Pueblo | baja | pendiente |
| 07 | [Captura o GIF en el README](docs/tasks/07-readme-captura.md) | Presentación | alta | hecha |
| 08 | [Ícono del plugin](docs/tasks/08-icono.md) | Presentación | media | pendiente |
| 09 | [Tests automáticos en GitHub](docs/tasks/09-ci.md) | Presentación | media | hecha |
| 10 | [Textos en español / bilingüe](docs/tasks/10-idioma.md) | Presentación | baja | pendiente |
| 11 | [Tema ciberpunk](docs/tasks/11-tema-neon.md) | Pueblo | alta | hecha |

## Cómo trabajar una tarea

1. Elige una tarea `pendiente`, márcala `en curso` aquí y en su archivo.
2. Lee su archivo en `docs/tasks/` y `CLAUDE.md`. Nada más hace falta para empezar.
3. Haz el trabajo; corre `claude plugin validate .` y `claude plugin test .`.
4. Al terminar:
   - marca la tarea `hecha` aquí y en su archivo, y anota en su **Registro** qué se hizo;
   - agrega la entrada en `CHANGELOG.md` bajo `Unreleased`;
   - si se tomó una decisión de diseño, anótala en `docs/DECISIONS.md`.
5. Para publicar: sube `version` en `.claude-plugin/plugin.json`, mueve `Unreleased` a esa versión en el changelog y sube a `main`.
