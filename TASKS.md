# Tareas

Lista maestra. Cada tarea tiene su propio archivo en `docs/tasks/` con el detalle: lee **solo** el de la tarea en curso para no llenar el contexto.

Estados: `pendiente` · `en curso` · `hecha` · `descartada`

| # | Tarea | Grupo | Prioridad | Estado |
| --- | --- | --- | --- | --- |
| 01 | [Tiempo de cada agente](docs/tasks/01-tiempo-agente.md) | Uso diario | alta | hecha |
| 02 | [Aviso al terminar o fallar](docs/tasks/02-aviso-fin.md) | Uso diario | alta | hecha |
| 03 | [Botón "Limpiar campamento"](docs/tasks/03-limpiar-campamento.md) | Uso diario | media | hecha |
| 04 | [Más aldeanos por lugar](docs/tasks/04-mas-aldeanos.md) | Pueblo | media | hecha |
| 05 | [Padre/hijo en el mapa](docs/tasks/05-padre-hijo-mapa.md) | Pueblo | media | hecha |
| 06 | [Celebración al terminar](docs/tasks/06-celebracion.md) | Pueblo | alta | hecha |
| 07 | [Captura o GIF en el README](docs/tasks/07-readme-captura.md) | Presentación | alta | hecha |
| 08 | [Ícono del plugin](docs/tasks/08-icono.md) | Presentación | alta | hecha |
| 09 | [Tests automáticos en GitHub](docs/tasks/09-ci.md) | Presentación | media | hecha |
| 10 | [Textos en español / bilingüe](docs/tasks/10-idioma.md) | Presentación | baja | pendiente |
| 11 | [Tema ciberpunk](docs/tasks/11-tema-neon.md) | Pueblo | alta | hecha |
| 12 | [Probar neon en la app](docs/tasks/12-probar-neon-app.md) | Uso diario | alta | pendiente |
| 13 | [GIF animado en el README](docs/tasks/13-readme-gif.md) | Presentación | media | pendiente |
| 14 | [Caminar entre lugares](docs/tasks/14-caminar.md) | Pueblo | alta | hecha |
| 15 | [Un lugar para Bash](docs/tasks/15-lugar-bash.md) | Pueblo | media | hecha |
| 16 | [Aviso de agente atascado](docs/tasks/16-agente-atascado.md) | Uso diario | media | pendiente |
| 17 | [Resumen de la sesión](docs/tasks/17-resumen-sesion.md) | Uso diario | baja | pendiente |
| 18 | [Sonidos opcionales](docs/tasks/18-sonidos.md) | Uso diario | baja | pendiente |
| 19 | [Un tercer tema](docs/tasks/19-tercer-tema.md) | Pueblo | baja | pendiente |

## Orden sugerido

1. **0.8.0, pulido:** 12 → ~~06~~ → ~~08~~.
2. **0.9.0, un mapa que cuenta más:** ~~14~~ → ~~15~~ → ~~05~~ → 13.
3. **Después, uso diario:** 16 → 10 → 17 → 18 → 19.

## Cómo trabajar una tarea

1. Elige una tarea `pendiente`, márcala `en curso` aquí y en su archivo.
2. Lee su archivo en `docs/tasks/` y `CLAUDE.md`. Nada más hace falta para empezar.
3. Haz el trabajo; corre `claude plugin validate .` y `claude plugin test .`.
4. Al terminar:
   - marca la tarea `hecha` aquí y en su archivo, y anota en su **Registro** qué se hizo;
   - agrega la entrada en `CHANGELOG.md` bajo `Unreleased`;
   - si se tomó una decisión de diseño, anótala en `docs/DECISIONS.md`.
5. Para publicar: sube `version` en `.claude-plugin/plugin.json`, mueve `Unreleased` a esa versión en el changelog y sube a `main`.
