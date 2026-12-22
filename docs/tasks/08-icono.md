# 08 — Ícono del plugin

- **Estado:** pendiente
- **Prioridad:** alta
- **Grupo:** Presentación

## Objetivo
Darle un ícono al plugin y quitar el aviso `ICON_MISSING` de `claude plugin validate`.

## Requisitos
- PNG cuadrado de 512 a 2048 px, menos de 2 MB, en `.claude-plugin/icon.png` (SVG y WebP no se aceptan).
- Idea: un aldeano o una casita del pueblo, escalado sin suavizar (pixel-art nítido).
- No usar la mascota de Claude: es de Anthropic.
- Ojo: el ícono solo se toma la primera vez que el plugin se guarda en el portal de desarrolladores.

## Criterios de aceptación
- `claude plugin validate .` ya no muestra `ICON_MISSING`.
- Se reconoce también a 32 px.

## Registro
_(vacío)_
