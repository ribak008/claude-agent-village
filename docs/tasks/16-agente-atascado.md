# 16 — Aviso de agente atascado

- **Estado:** hecha
- **Prioridad:** media
- **Grupo:** Uso diario

## Objetivo
Notar cuándo un agente lleva mucho rato sin usar herramientas.

## Idea
- Guardar la hora de la última herramienta (`lastToolAt`) en `AgentRow`.
- Pasados unos 3 minutos en curso sin actividad: globo "?" en el mapa y la tarjeta dice hace cuánto (`quiet for 4m`).
- Decirlo como "sin actividad", no como error: puede estar pensando o en un comando largo.

## Criterios de aceptación
- Aparece solo en agentes en curso y se quita con la siguiente herramienta.
- Una herramienta que sigue corriendo no cuenta como inactividad.
- Funciona en los dos temas y en la terminal; tests con el reloj simulado.

## Registro
- 2026-12-22: `hooks/quiet.ts`. A los 3 minutos sin herramientas: etiqueta "?" parpadeante junto al agente (también si no es quien habla por el lugar), deja de marchar, y su tarjeta dice `quiet for 4m 12s` en color de aviso. También en la terminal.
- No cuenta como inactividad una herramienta abierta, ni esperar a un agente que él lanzó y sigue vivo. El reloj parte de cero al volver de la espera o al trabajo.
- Límite conocido: si el mod se recarga en medio de una herramienta, esa llamada queda como abierta y ese agente ya no recibe el aviso.
