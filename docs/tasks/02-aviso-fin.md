# 02 — Aviso al terminar o fallar

- **Estado:** pendiente
- **Prioridad:** alta
- **Grupo:** Uso diario

## Objetivo
Mostrar un aviso corto (`$.ui.toast`) cuando un subagente termina o falla: `✓ Explore finished: Find usages` / `✕ Deploy failed`.

## Contexto
Los cambios de estado se detectan en `refresh()` / `merge()` de `hooks/register.tsx`. Los estados y sus marcas están en `MOODS` (`hooks/places.ts`).

## Pasos
1. En `refresh()`, comparar el estado anterior con el nuevo de cada agente y detectar la transición a `done` o `failed` (con `moodOf`).
2. Llamar a `$.ui.toast(texto, { key: "agent-" + id })` una sola vez por agente.
3. Cuidar que un agente que el roster deja de listar (marcado `completed` por `merge`) también avise, y que una recarga del mod no repita avisos viejos.

## Criterios de aceptación
- Un aviso por agente que termina; ninguno repetido.
- Test: un agente pasa de `running` a `completed` y se ve un toast.

## Registro
_(vacío)_
