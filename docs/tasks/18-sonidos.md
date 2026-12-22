# 18 — Sonidos opcionales

- **Estado:** pendiente (en pausa a pedido del usuario, 2026-12-22)
- **Prioridad:** baja
- **Grupo:** Uso diario

## Objetivo
Un sonido corto cuando un agente termina y otro cuando falla.

## Contexto
`$.audio.play({ asset })` toca un archivo del plugin. Suena en macOS y en apps que lo admitan (WAV PCM de hasta 1 MiB); en una terminal de Linux o Windows no suena nada.

## Criterios de aceptación
- Apagado por defecto; `/agents-monitor sound on|off`, y se recuerda como el tema.
- Si varios terminan juntos, suena una sola vez.
- Sonidos propios o CC0, acreditados en el README.

## Registro
_(vacío)_
