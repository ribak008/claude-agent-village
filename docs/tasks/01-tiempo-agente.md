# 01 — Tiempo de cada agente

- **Estado:** hecha
- **Prioridad:** alta
- **Grupo:** Uso diario

## Objetivo
Que cada tarjeta muestre cuánto lleva trabajando el agente o cuánto tardó, por ejemplo `2m 14s`.

## Contexto
`AgentRow` (`types/index.d.ts`) no guarda tiempos. El roster llega por `$.agent.list()` en `refresh()` (`hooks/register.tsx`). La hora actual se obtiene con `await $.clock.now()` (milisegundos).

## Pasos
1. Agregar `startedAt?: number` y `endedAt?: number` a `AgentRow`.
2. En `merge()`, poner `startedAt` la primera vez que se ve un agente y `endedAt` cuando pasa a terminado o fallido. `merge` es pura: pasarle `now` como argumento.
3. Cambiar el `shape` del atom a `'agents-2'` (los valores guardados de antes no tienen tiempos).
4. En la tarjeta, mostrar la duración en la segunda línea. Un agente en curso se actualiza con el refresco de cada 2 s que ya existe.
5. Formato: `45s`, `2m 14s`, `1h 3m`.

## Criterios de aceptación
- Un agente en curso muestra su tiempo y avanza; uno terminado muestra un tiempo fijo.
- Test nuevo con el reloj controlado; los tests existentes siguen pasando.

## Registro
- 2026-12-21 — Hecha. `AgentRow` guarda `startedAt`/`endedAt`; `merge(seen, roster, now)` los pone (sigue pura). Atom `agents-2`. `formatDuration` en `hooks/places.ts`. La tarjeta muestra el tiempo tras el estado: `⛏ Mine · searching · 2m 14s · 1 tool call · last: Grep`. El tic de 2 s llama `$.ui.invalidate('ui.render')` solo si hay agentes vivos (ver DECISIONS). Tests con `mock.clock`: avanza en curso, fijo al terminar, formato `45s` / `2m 14s` / `1h 3m`.
