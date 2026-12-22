# 10 — Textos en español / bilingüe

- **Estado:** pendiente
- **Prioridad:** baja
- **Grupo:** Presentación

## Objetivo
Decidir el idioma del panel y el mapa: español, inglés o según el usuario.

## Contexto
Los textos están en `THEMES` y `MOODS` (`hooks/places.ts`) y en el `ui.render` de `hooks/register.tsx`. Hoy, inglés (ver `docs/DECISIONS.md`).

## Opciones
- Por comando, igual que el tema: `/agents-monitor lang es|en`.
- Una opción del mod (`userConfig`) para elegir el idioma.
- Pasar todo a español.

## Criterios de aceptación
- Los letreros de neon tienen sus propias letras (`LETTERS` en `hooks/city.ts`): agregar las que falten.
- Ningún texto queda mezclado; tests actualizados.
- Registrar la decisión en `docs/DECISIONS.md`.

## Registro
_(vacío)_
