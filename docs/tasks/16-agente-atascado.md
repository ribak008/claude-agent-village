# 16 — Aviso de agente atascado

- **Estado:** pendiente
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
_(vacío)_
