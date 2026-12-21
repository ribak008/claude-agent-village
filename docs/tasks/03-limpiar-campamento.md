# 03 — Botón "Limpiar campamento"

- **Estado:** pendiente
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
_(vacío)_
