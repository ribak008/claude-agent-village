# 07 — Captura o GIF en el README

- **Estado:** hecha
- **Prioridad:** alta
- **Grupo:** Presentación

## Objetivo
Una imagen del pueblo al inicio del README, para que quien llegue al repo entienda el mod al instante.

## Pasos
1. Script que renderice `village()` con agentes de ejemplo en cada lugar y estado, y tome captura con Playwright (`deviceScaleFactor: 2`).
2. Opcional: GIF de unos segundos (varias capturas con animación).
3. Guardar en `docs/images/` y enlazar desde el README.
4. Opcional: guardar el script en `scripts/` para regenerar la imagen.

## Criterios de aceptación
- La imagen se ve bien en GitHub, pesa menos de 1 MB.

## Registro
- 2026-12-21: `scripts/screenshot.ts` dibuja `village()` con 11 agentes de ejemplo (los 6 lugares, los 4 estados, tres en el campamento) y toma la captura con Playwright a 2× tras 1,2 s para que se vean los efectos. `docs/images/village.png` (1280×1792, ~170 KB) va al inicio del README. Solo PNG: el usuario descartó el GIF.
