# Decisiones

Registro de decisiones de diseño, para no volver a discutirlas. La más nueva arriba.

## 2026-12-22 — Un escenario común para los temas de mascotas
Neon y Arrecife comparten `hooks/stage.ts`; cada tema solo dice cómo se ven las cosas. El pueblo sigue aparte: sus sprites, tamaños y mapa son otros. Un tema nuevo de mascotas es un objeto `Stage` con su paisaje.

## 2026-12-22 — Arte a píxel desde código
El arrecife tiene formas redondas e inclinadas que con rectángulos no salen. `hooks/canvas.ts` las pinta en una grilla y la convierte en un trazo por color, de los más usados a los menos, para que cada tramo pase por debajo de lo que viene después: queda en poco más de la mitad que dibujando cada píxel una vez.

## 2026-12-22 — Idioma por comando, inglés de partida
Se elige con `/agents-monitor lang`, igual que el tema, y se recuerda. Parte en inglés, como el README, para no cambiarle el panel a quien ya lo usa. Reemplaza "textos solo en inglés". Los nombres de los temas (`village`, `neon`) son palabras del comando y no se traducen.

## 2026-12-22 — La actividad se guarda aparte de las filas
Las herramientas abiertas van en su propio atom (`calls`), que el panel no lee al dibujar: así el final de cada herramienta no redibuja el mapa ni reinicia sus animaciones. La fila cambia solo cuando el aviso aparece o se quita (`quietSince`). Se dice "quiet", no "stuck": puede estar pensando.

## 2026-12-22 — Familias con corona y banderín, no con líneas
Un cable entre padre e hijos cruzaría todo el mapa y taparía letreros y globos, más aún cuando caminan. Las marcas van con cada agente, y la tarjeta lleva la misma para saber quién es quién.

## 2026-12-22 — Los paseantes ceden su espacio
Los sprites de los paseantes son lo más pesado que es solo adorno. Si una mitad del pueblo pasa de 120 KB, se dibuja sin ellos: un SVG sobre el límite no se vería en absoluto.

## 2026-12-22 — Mitades de distinto alto
La ciudad neon creció hacia abajo para la Engine Room: el norte es 240×168 y el sur 240×240. El corte no se movió, porque en otra parte partiría la piscina y sus globos. Cada tema declara el alto de sus mitades en `THEMES` (`tall`) y el panel lo respeta.

## 2026-12-22 — Caminar se calcula desde un rastro
La fila guarda lugares y horas (`trail`), no coordenadas: sirve para cualquier tema y un redibujo en cualquier momento continúa el viaje. Todo viaje dura lo mismo (1,8 s), sea largo o corto, para saber cuándo terminó sin conocer el mapa. Al llegar, el mapa muestra solo al agente sentado, sin esperar otro redibujo. Al cambiar `AgentRow`, el `shape` pasó a `agents-3`.

## 2026-12-22 — Celebrar por hora de término, no por evento
El mapa recibe la hora y pregunta quién terminó hace menos de 8 s (`isNews`), en vez de que un evento dispare la fiesta: así cualquier redibujo muestra lo correcto y las funciones de dibujo siguen siendo puras. Los efectos van detrás de letreros, globos y etiquetas.

## 2026-12-22 — Temas: mismos lugares, otro dibujo
Un tema cambia nombres, íconos, colores y el dibujo, no la lógica: las seis zonas y a qué lugar manda cada herramienta son las mismas (`THEMES` en `hooks/places.ts`). Se elige por comando, como pidió el usuario. El tema vive en un atom (redibuja el panel) y en `$.store` (dura entre sesiones); el inicial sigue siendo `village`.

## 2026-12-22 — La ciudad neon se dibuja con código
Sin assets ni fuentes web (un panel no las carga): `hooks/city.ts` arma el paisaje una vez al cargar el módulo, con un azar de semilla fija para que no cambie entre redibujos, y los letreros llevan sus propias letras de 5×5. Las mascotas son un homenaje a la de Claude Code, que es de Anthropic; el README lo dice.

## 2026-12-21 — CI con la última versión de Claude Code
El workflow instala `@anthropic-ai/claude-code` sin fijar versión: los usuarios corren la última, así que conviene enterarse si una versión nueva rompe el mod. Si eso pasa, fijar la versión es la salida rápida. Sin credenciales: `validate` y `test` funcionan sin conexión a la API.

## 2026-12-21 — Limpiar campamento con un atom de ids aparte
Los ids limpiados van en un atom propio (`cleared`, sin `shape`) en vez de marcar las filas: así `AgentRow` no cambia y no hace falta subir el `shape` (que borraría la lista guardada). Se guardan los últimos 200 ids, más que los 50 de la lista, para que un agente viejo que el motor aún lista no reaparezca. `merge()` filtra esos ids también en lo ya visto, por si un refresco concurrente alcanzó a escribirlos.

## 2026-12-21 — Siete por lugar, en dos filas
Se eligió una segunda fila detrás (hasta 4) en vez de mandar a los que sobran a caminar: los que caminan no dirían en qué lugar están y el mapa se reinicia a cada llamada. Mismo tamaño de sprite (escalar el pixel-art se ve borroso). Siete deja ~10 KB de margen en la mitad norte con todo lleno.

## 2026-12-21 — Retocar el arte del mapa a nivel de píxel
No hay generador de `hooks/assets.ts` en el repo; las herramientas están en `scripts/map.ts`. Para mover adornos, `NORTH`/`SOUTH` se decodifican a una grilla de 320×224 (cada `<path>` es un color; `M`/`m` mueven, `h` pinta) y se vuelven a codificar en el mismo formato, que reproduce el original byte a byte. Las flores van encima de todo, así que cada copia es idéntica: se borran con su plantilla, y los huecos que dejan sobre la cerca, el mercado o la cueva se rellenan con otra copia del mismo objeto (o a mano, como la cima de la cueva). Las flores solo van sobre pasto, lejos de los lugares donde se paran los aldeanos y del perro.

## 2026-12-21 — Avisar solo de transiciones vistas
Un toast sale cuando un agente que el panel ya vio vivo pasa a terminado o fallido. Uno visto por primera vez ya terminado (p. ej. tras recargar el mod o cambiar el `shape`) no avisa: es historia, no noticia. Así una recarga nunca repite avisos, sin guardar aparte qué se avisó.

## 2026-12-21 — El tiempo avanza redibujando solo con agentes vivos
`refresh()` no escribe si nada cambió, así que el panel no se redibujaría para mover el tiempo. El tic de 2 s llama `$.ui.invalidate('ui.render')` solo si hay algún agente en curso o esperando: con todos terminados no se redibuja y el mapa no reinicia sus animaciones en vano. No se guarda la hora en el atom para no escribir el estado cada 2 s.

## 2026-12-21 — Memoria del proyecto en archivos md
Tareas en `TASKS.md` + un archivo por tarea en `docs/tasks/`, cambios en `CHANGELOG.md`, decisiones aquí. Así cada sesión carga solo lo que necesita. Tareas y decisiones en español (notas de trabajo); `CHANGELOG.md`, `CLAUDE.md` y README en inglés (públicos).

## 2026-12-21 — Publicar subiendo directo a `main`
El usuario lo pidió así. Los usuarios instalan desde `main` vía marketplace, así que cada subida a `main` es una publicación: subir la versión cuando cambie el mod.

## 2026-12-21 — Sin ciclo día/noche
El mapa se redibuja en cada llamada a herramienta y las animaciones SVG reinician; un ciclo largo volvería siempre al día. Solo animaciones cortas en bucle.

## 2026-12-21 — Mantener el pixel-art y los textos en inglés
Se pulió el estilo existente (Ninja Adventure, CC0) en vez de rediseñarlo. Textos del panel en inglés, como el README. Ver tarea 10 para el idioma.

## 2026-12-21 — Un globo por lugar
Con varios aldeanos en un lugar, solo el más nuevo muestra su globo: los globos se superponían.
