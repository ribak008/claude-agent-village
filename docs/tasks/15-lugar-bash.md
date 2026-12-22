# 15 — Un lugar para Bash

- **Estado:** hecha
- **Prioridad:** media
- **Grupo:** Pueblo

## Objetivo
Bash es de las herramientas más usadas y hoy cae en el cruce con "cualquier otra". Darle un lugar propio.

## Idea
- Pueblo: un molino o una forja. Neon: una sala de máquinas o terminal.
- Zona nueva en `Zone`, `THEMES` y `TOOL_ZONES` (`hooks/places.ts`), y su sitio en `SPOTS` y `SIGNS` de los dos mapas.

## Restricciones
- La mitad norte del pueblo tiene solo unos 10 KB libres con todo lleno: el lugar va en el sur, donde están las casas.
- En neon no queda un terreno libre: hay que reacomodar.

## Criterios de aceptación
- Bash manda al lugar nuevo en los dos temas; el cruce queda para el resto.
- Caben 7, tests actualizados y tabla del README al día.

## Registro
- 2026-12-22: zona `forge`. Pueblo: Forge, delante del horno que ya estaba dibujado abajo a la derecha, sin arte nuevo. Neon: Engine Room, una franja nueva de 72 px al sur; el usuario prefirió alargar la ciudad a quitarle terreno al Charge Bar.
- Con los siete lugares llenos, todos caminando y descripciones larguísimas, el pueblo queda en 124 KB y 117 KB (límite 131072 bytes). El norte ya no admite otro lugar sin compactar más.
