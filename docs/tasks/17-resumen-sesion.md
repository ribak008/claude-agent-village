# 17 — Resumen de la sesión

- **Estado:** hecha
- **Prioridad:** baja
- **Grupo:** Uso diario

## Objetivo
Un vistazo a lo que hicieron los agentes: cuántos hubo, cuánto tardaron, cuántas herramientas usaron y cuál trabajó más.

## Idea
`/agents-monitor stats` responde con texto. Si resulta útil, después se lleva al panel.

## Ojo
La lista guarda solo los últimos 50 y "Clear camp" borra filas: los totales deben ir aparte.

## Criterios de aceptación
- Los totales no cambian al limpiar el campamento.
- Con cero agentes responde algo claro; tests.

## Registro
- 2026-12-22: `/agents-monitor stats` (`hooks/stats.ts`), en los dos idiomas. Cada agente que termina se anota en el atom `past`; los que siguen en curso se suman al preguntar.
- El tiempo es la suma de cada agente, no el del reloj: dos en paralelo por 45 s son 1m 30s. Si uno vuelve a trabajar, cuentan sus dos tramos. La espera dentro de un tramo también cuenta.
- Guarda hasta 1000 agentes terminados por sesión. Los que terminaron antes de actualizar y ya no están en la lista no aparecen.
