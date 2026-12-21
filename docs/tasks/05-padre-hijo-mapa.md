# 05 — Padre/hijo en el mapa

- **Estado:** pendiente
- **Prioridad:** baja
- **Grupo:** Pueblo

## Objetivo
Que en el mapa se note qué subagente lanzó a cuál (hoy solo se ve en la lista, con sangría). Idea: un banderín sobre el hijo con un color propio del padre.

## Contexto
`AgentRow.parentId`. Los aldeanos se dibujan en `worker()` de `hooks/village.ts`.

## Criterios de aceptación
- Hijos de un mismo padre comparten color; sin padre, sin banderín.
- Tamaño del SVG dentro del límite; verificación visual.

## Registro
_(vacío)_
