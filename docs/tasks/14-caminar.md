# 14 — Caminar entre lugares

- **Estado:** hecha
- **Prioridad:** alta
- **Grupo:** Pueblo

## Objetivo
Que un agente vaya caminando de un lugar a otro cuando cambia de herramienta, en vez de aparecer de golpe.

## Dificultad
El mapa se redibuja en cada llamada a herramienta y las animaciones reinician (ver `docs/DECISIONS.md`). Un viaje largo volvería a empezar una y otra vez.

## Idea
- Guardar en la fila el lugar anterior y cuándo cambió (`movedFrom`, `movedAt`). Si cambia la forma de `AgentRow`, subir el `shape`.
- Dibujar el viaje desde el punto donde va según la hora, así un redibujo lo continúa en vez de reiniciarlo.
- Viajes cortos (1 a 2 s) por los caminos. El mapa son dos SVG: un viaje de norte a sur se dibuja en los dos.

## Primer paso
Un prototipo solo en neon, para decidir si se ve bien antes de hacerlo en los dos temas.

## Criterios de aceptación
- Un redibujo a mitad de camino no devuelve al agente al inicio.
- Si cambia de lugar en pleno viaje, no salta.
- Al llegar ocupa su asiento, con hasta 7 por lugar.
- Funciona en los dos temas; tamaño dentro del límite.

## Registro
- 2026-12-22: prototipo en neon (`hooks/walk.ts`, `STREETS` en `hooks/city.ts`). Cada viaje dura 1,8 s. La fila guarda un `trail` (de dónde salió y a qué lugares giró, con la hora) y cada dibujo calcula dónde va y anima solo lo que falta.
- Probado: giros a mitad de camino sin saltos, viajes entre las dos mitades, 50 agentes caminando bajo el límite. Visto en una simulación grabada, no en la app.
- 2026-12-22: aprobado y llevado al pueblo (`STREETS` en `hooks/village.ts`). Van de frente: los sprites de los aldeanos no tienen perfil en `hooks/assets.ts`.
- Tamaño del pueblo con 7 por lugar, todos caminando y descripciones larguísimas: 122 KB y 110 KB (límite 131072 bytes). Para que cupiera, la marcha y el anillo de cada aldeano se definen una sola vez, los que caminan no llevan tooltip y las descripciones se recortan a 80 caracteres.
- Visto en simulaciones grabadas de los dos temas; falta verlo en la app (tarea 12).
