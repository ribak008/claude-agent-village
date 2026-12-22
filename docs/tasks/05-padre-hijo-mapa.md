# 05 — Padre/hijo en el mapa

- **Estado:** hecha
- **Prioridad:** media
- **Grupo:** Pueblo

## Objetivo
Que en el mapa se note qué subagente lanzó a cuál (hoy solo se ve en la lista, con sangría). Idea: un banderín sobre el hijo con un color propio del padre.

## Contexto
`AgentRow.parentId`. Los aldeanos se dibujan en `worker()` de `hooks/village.ts`; las mascotas, en `resident()` de `hooks/city.ts`. En neon, en vez de banderín, una luz o cable del color del padre.

## Criterios de aceptación
- Hijos de un mismo padre comparten color; sin padre, sin banderín.
- Funciona en los dos temas.
- Tamaño del SVG dentro del límite; verificación visual.

## Registro
- 2026-12-22: `hooks/family.ts`. Corona para el que lanzó a otros, banderín para los que lanzó, con el color de la familia; quien es las dos cosas lleva ambos, cada uno en su color. Iguales en los dos temas, también mientras caminan, y en la tarjeta (con texto alternativo: "in the pink team").
- Seis colores, ninguno de los que usan los estados; con más de seis familias se repiten. Si el padre ya no está en la lista, el hijo conserva su banderín.
- Tamaño: el peor caso del pueblo pasaba de 129 KB. Cerca del límite, los paseantes de adorno no se dibujan (`CROWDED` en `hooks/village.ts`).
