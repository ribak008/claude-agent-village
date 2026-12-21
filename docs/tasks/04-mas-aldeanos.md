# 04 — Más aldeanos por lugar

- **Estado:** hecha
- **Prioridad:** media
- **Grupo:** Pueblo

## Objetivo
Hoy caben 3 aldeanos por lugar (`SEATS` en `hooks/village.ts`) y el resto queda como "+N more here". Mostrar más.

## Opciones
- Una segunda fila detrás de la primera, más pequeña o semitransparente.
- Que los que sobran caminen por el camino cercano.

## Restricciones
- Cada mitad del mapa debe seguir bajo 131072 bytes con 50 agentes (hay test).
- Verificar visualmente renderizando el SVG a PNG con Playwright.

## Criterios de aceptación
- Se ven más de 3 por lugar sin taparse con carteles ni globos.
- Tests de tamaño pasan.

## Registro
- 2026-12-21: segunda fila. Adelante los 3 más nuevos; detrás hasta 4 más, 9 px más arriba e intercalados (se dibujan primero, así la fila de adelante queda encima). Con fila de atrás, el globo del más nuevo sube 9 px. Caben 7 por lugar; el resto sigue como "+N more here".
- La fogata quedaba tapada: el lugar del campamento pasó de (244,272) a (222,280) y el perro de (196,286) a (180,290).
- Tamaño con 7 en cada lugar: norte 121 KB, sur 105 KB (límite 128 KB). El test "every place full" ahora llena con 7.
- Verificado renderizando con Playwright con 1, 5 y 7 por lugar.
