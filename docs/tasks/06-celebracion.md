# 06 — Celebración al terminar

- **Estado:** hecha
- **Prioridad:** alta
- **Grupo:** Pueblo

## Objetivo
Una animación corta en el campamento cuando llega un agente terminado (chispas o confeti pixel) y humo oscuro si falló. En neon: fuegos artificiales sobre el Charge Bar y cortocircuito si falló.

## Restricción importante
El mapa se redibuja seguido y las animaciones reinician (ver `docs/DECISIONS.md`). La celebración debe depender de "terminó hace poco" (necesita `endedAt`, tarea 01) y no de un momento exacto.

## Depende de
Tarea 01 (hecha).

## Criterios de aceptación
- Se ve durante unos segundos tras terminar y luego se apaga sola, también cuando ya no queda ningún agente vivo (hoy `tick()` deja de redibujar en ese caso).
- Funciona en los dos temas y no tapa globos ni etiquetas.
- Las funciones de dibujo siguen siendo puras: la hora entra como argumento.
- Tests: recién terminado celebra, terminado hace rato no; tamaño dentro del límite.

## Registro
- 2026-12-22: `isNews()` (`hooks/places.ts`) dice si un agente terminó hace menos de 8 s; los dos mapas reciben la hora. Pueblo: confeti y saltos, humo oscuro si falló. Neon: fuegos artificiales frente al Charge Bar, chispas y humo si falló.
- `tick()` sigue redibujando hasta 4 s después de los 8 s, para que la fiesta se apague aunque no queden agentes vivos.
- No celebra a un agente visto por primera vez ya terminado (tras recargar), igual que los avisos.
- Pendiente aparte: un agente que vuelve a trabajar conserva su `endedAt` viejo, así que su segundo término no se celebra y su tiempo no se actualiza.
