# 11 — Tema ciberpunk

- **Estado:** hecha
- **Prioridad:** alta
- **Grupo:** Pueblo

## Objetivo
Un segundo tema, de estilo totalmente distinto, y poder elegir entre los dos con un comando.

## Criterios de aceptación
- `/agents-monitor theme neon|village` cambia el panel al momento y la elección dura entre sesiones.
- Los agentes son la mascota de Claude, distinguibles entre sí y por estado.
- Caben 7 por lugar, como en el pueblo, bajo el límite de tamaño.

## Registro
- 2026-12-22: mockup aprobado por el usuario e implementado en `hooks/city.ts`. Seis accesorios en seis colores (36 combinaciones) y cuatro caras según el estado. En el escritorio cada tarjeta lleva su mascota.
- El mapa es de 240×336 (el mockup era de 224×300) para dar lugar a globos, etiquetas y una segunda fila.
- Con 7 en cada lugar, unos 40 KB por mitad (límite 128 KB). Verificado renderizando con Playwright con 1 y 7 por lugar.
