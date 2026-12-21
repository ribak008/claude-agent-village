# 03 — Botón "Limpiar campamento"

- **Estado:** hecha
- **Prioridad:** media
- **Grupo:** Uso diario

## Objetivo
Un botón en el encabezado del panel que quita los agentes terminados y fallidos de la lista y del mapa.

## Contexto
La lista guarda hasta 50 agentes (`merge`, `.slice(-50)`). El encabezado está en el `ui.render` de `hooks/register.tsx`.

## Pasos
1. Botón `Clear camp` en el encabezado, visible solo si hay terminados.
2. `update($, agents, rows => rows.filter(...))` dejando solo los activos.
3. Ojo: `merge` vuelve a meter a un agente que el roster aún lista. Guardar los ids limpiados (en el estado) para no volver a mostrarlos.

## Criterios de aceptación
- Al pulsarlo desaparecen los terminados y no vuelven en el siguiente refresco.
- Test que lo cubre.

## Registro
- 2026-12-21: botón `Clear camp` (key `clear-camp`) bajo la barra del encabezado, en terminal y escritorio, solo si hay terminados o fallidos. `clearCamp()` guarda sus ids en un atom aparte, `cleared` (últimos 200), y los quita de `agents`. `merge()` recibe esos ids y los salta tanto en el roster como en lo ya visto, así un refresco que corra a la vez tampoco los devuelve. No cambia `AgentRow`, así que el `shape` sigue en `agents-2`. Test: `clearing the camp takes finished agents away for good`.
