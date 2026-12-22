# 13 — GIF animado en el README

- **Estado:** hecha
- **Prioridad:** media
- **Grupo:** Presentación

## Objetivo
Mostrar el movimiento: hoy el README solo tiene imágenes fijas.

## Idea
Ampliar `scripts/screenshot.ts` para grabar unos segundos de cada tema, con agentes que cambian de lugar, y convertirlos a GIF.

## Conviene después de
Tareas 06 y 14, para que el GIF muestre la celebración y a los agentes caminando.

## Criterios de aceptación
- Un GIF por tema, en bucle, de menos de 5 MB cada uno.
- Se regenera con un comando documentado en el README.

## Registro
- 2026-12-22: `scripts/film.ts` filma una sesión inventada de 17 s en los dos temas, cuadro a cuadro y siempre igual. 0,9 MB el pueblo y 1,1 MB neon, en unos 15 s. El README muestra la imagen fija a quien prefiere menos movimiento.
