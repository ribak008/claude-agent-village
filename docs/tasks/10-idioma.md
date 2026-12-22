# 10 — Textos en español / bilingüe

- **Estado:** hecha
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
- 2026-12-22: `/agents-monitor lang es|en`. Todos los textos están en `hooks/words.ts`; `places.ts` quedó con íconos y colores. En neon los letreros ya no van en el paisaje fijo: cada idioma arma los suyos la primera vez que se pide.
- Nombres neon en español elegidos sin tildes, porque las letras de píxeles no las tienen: Datoteca, Ensamblaje, Rastreo, Cruce, Piscina, Sala de Motores, Bar de Carga.
- No se traducen los nombres de herramientas, los tipos de agente ni sus descripciones: vienen de Claude Code.
