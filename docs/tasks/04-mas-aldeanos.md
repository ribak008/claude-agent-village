# 04 — Más aldeanos por lugar

- **Estado:** pendiente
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
_(vacío)_
