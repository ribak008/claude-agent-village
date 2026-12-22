# 19 — Un tercer tema

- **Estado:** hecha
- **Prioridad:** baja
- **Grupo:** Pueblo

## Objetivo
Sumar otro estilo: estación espacial, fondo del mar o una versión de temporada.

## Contexto
Un tema es una entrada en `THEMES` más una función `rows => [norte, sur]` (ver "Themes" en `CLAUDE.md`).

## Primer paso
Un mockup para que el usuario elija el estilo, como se hizo con neon.

## Conviene después de
Tareas 14 y 15, que cambian los mapas: así no hay que rehacerlo.

## Criterios de aceptación
- Los mismos de la tarea 11.

## Registro
- 2026-12-22: Arrecife (`reef`), mockup aprobado por el usuario. Paisaje en `hooks/reef-art.ts`, lo demás en `hooks/reef.ts`; los sitios están donde los de neon, y la avenida es una corriente.
- Lo común a los temas de mascotas salió de `city.ts` a `hooks/stage.ts` (asientos, viajes, globos, marcas) y `hooks/pets.ts`. Neon quedó igual píxel por píxel.
- Se pinta la primera vez que se pide (~0,1 s) y queda guardado. Con los siete lugares llenos, todos nadando y descripciones larguísimas no pasa del límite: cuerpos, equipo y bases se definen una vez, y con mucha gente se van los peces.
- Visto en Chromium, no en la app (tarea 12).
