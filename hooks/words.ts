import type { Lang, Theme, Zone } from '../types'
import type { Mood } from './places'

// Every word the pane, the maps and the toasts say, by language. The signs
// of `neon` and `reef` are drawn letter by letter: a new name there may need a
// new letter in `letters.ts`; a test tells.

type Place = { name: string; doing: string }
type Half = 'north' | 'south'

type Words = {
  title: string
  about: string
  moods: Record<Mood, string>
  places: Record<Theme, Record<Zone, Place>>
  clear: Record<Theme, string>
  view: string
  none: string
  calm: Record<Theme, string>
  progress: string
  finishedOf: (finished: number, all: number) => string
  quiet: (time: string) => string
  calls: (count: number) => string
  last: (tool: string) => string
  more: (count: number) => string
  at: (mood: string, place: string) => string
  map: (theme: Theme, half: Half, count: number) => string
  pet: (mood: string) => string
  teams: readonly [string, string, string, string, string, string]
  leads: (team: string) => string
  isIn: (team: string) => string
  ended: (agent: string, task: string, isFailed: boolean, time: string | undefined) => string
  opened: string
  stats: {
    none: string
    agents: (count: number) => string
    time: (total: string, average: string) => string
    calls: (count: number) => string
    busiest: (agent: string, calls: number) => string
    longest: (agent: string, time: string) => string
  }
  options: Record<'theme' | 'lang', { now: (value: string, all: string) => string; set: (value: string) => string; none: (value: string, all: string) => string }>
}

const EN: Words = {
  title: 'Subagents',
  about: 'Show the subagents of this session in a pane, change its theme or language, or sum up what they did',
  moods: { running: 'working', waiting: 'waiting', done: 'done', failed: 'failed' },
  places: {
    village: {
      library: { name: 'Library', doing: 'reading' },
      workshop: { name: 'Workshop', doing: 'building' },
      mine: { name: 'Mine', doing: 'searching' },
      square: { name: 'Crossroads', doing: 'working' },
      pond: { name: 'River', doing: 'waiting' },
      forge: { name: 'Forge', doing: 'running commands' },
      campfire: { name: 'Camp', doing: 'resting' },
    },
    neon: {
      library: { name: 'Data Vault', doing: 'reading' },
      workshop: { name: 'Fab Lab', doing: 'building' },
      mine: { name: 'Scan Pit', doing: 'searching' },
      square: { name: 'Crossing', doing: 'working' },
      pond: { name: 'Standby Pool', doing: 'waiting' },
      forge: { name: 'Engine Room', doing: 'running commands' },
      campfire: { name: 'Charge Bar', doing: 'resting' },
    },
    reef: {
      library: { name: 'Shipwreck', doing: 'reading' },
      workshop: { name: 'Shipyard', doing: 'building' },
      mine: { name: 'Treasure Dig', doing: 'searching' },
      square: { name: 'Plaza', doing: 'working' },
      pond: { name: 'Jelly Lounge', doing: 'waiting' },
      forge: { name: 'Vents', doing: 'running commands' },
      campfire: { name: 'Pearl Grotto', doing: 'resting' },
    },
  },
  clear: { village: 'Clear camp', neon: 'Clear Charge Bar', reef: 'Clear Pearl Grotto' },
  view: 'View',
  none: 'No subagents yet.',
  calm: {
    village: 'The village is quiet. Ask Claude to launch some subagents to watch it fill up.',
    neon: 'The city is quiet. Ask Claude to launch some subagents to watch it fill up.',
    reef: 'The reef is quiet. Ask Claude to launch some subagents to watch it fill up.',
  },
  progress: 'Subagents finished',
  finishedOf: (finished, all) => `${finished} of ${all} finished`,
  quiet: time => `quiet for ${time}`,
  calls: count => `${count} tool ${count === 1 ? 'call' : 'calls'}`,
  last: tool => `last: ${tool}`,
  more: count => `+${count} more here`,
  at: (mood, place) => `${mood} at the ${place.toLowerCase()}`,
  map: (theme, half, count) =>
    `${half === 'north' ? 'North' : 'South'} half of the ${{ village: 'village', neon: 'city', reef: 'reef' }[theme]} of ${count} subagents`,
  pet: mood => `${mood} pet`,
  teams: ['pink', 'blue', 'purple', 'teal', 'orange', 'white'],
  leads: team => `leads the ${team} team`,
  isIn: team => `in the ${team} team`,
  ended: (agent, task, isFailed, time) => `${agent} ${isFailed ? 'failed' : 'finished'}: ${task}${time ? ` in ${time}` : ''}`,
  opened: 'Subagents pane opened.',
  stats: {
    none: 'No subagents in this session yet.',
    agents: count => `${count} ${count === 1 ? 'subagent' : 'subagents'} in this session`,
    time: (total, average) => `Time at work: ${total} in all, ${average} each on average`,
    calls: count => `Tool calls: ${count}`,
    busiest: (agent, calls) => `Most tool calls: ${agent} (${calls})`,
    longest: (agent, time) => `Longest at work: ${agent} (${time})`,
  },
  options: {
    theme: {
      now: (value, all) => `Theme: ${value}. Available: ${all}.`,
      set: value => `Theme set to ${value}.`,
      none: (value, all) => `No theme called "${value}". Available: ${all}.`,
    },
    lang: {
      now: (value, all) => `Language: ${value}. Available: ${all}.`,
      set: () => 'The pane now speaks English.',
      none: (value, all) => `No language called "${value}". Available: ${all}.`,
    },
  },
}

const ES: Words = {
  title: 'Subagentes',
  about: 'Muestra los subagentes de esta sesión en un panel, cambia su tema o idioma, o resume lo que hicieron',
  moods: { running: 'trabajando', waiting: 'esperando', done: 'listo', failed: 'falló' },
  places: {
    village: {
      library: { name: 'Biblioteca', doing: 'leyendo' },
      workshop: { name: 'Taller', doing: 'construyendo' },
      mine: { name: 'Mina', doing: 'buscando' },
      square: { name: 'Cruce', doing: 'trabajando' },
      pond: { name: 'Río', doing: 'esperando' },
      forge: { name: 'Fragua', doing: 'corriendo comandos' },
      campfire: { name: 'Campamento', doing: 'descansando' },
    },
    neon: {
      library: { name: 'Datoteca', doing: 'leyendo' },
      workshop: { name: 'Ensamblaje', doing: 'construyendo' },
      mine: { name: 'Rastreo', doing: 'buscando' },
      square: { name: 'Cruce', doing: 'trabajando' },
      pond: { name: 'Piscina', doing: 'esperando' },
      forge: { name: 'Sala de Motores', doing: 'corriendo comandos' },
      campfire: { name: 'Bar de Carga', doing: 'descansando' },
    },
    reef: {
      library: { name: 'Naufragio', doing: 'leyendo' },
      workshop: { name: 'Astillero', doing: 'construyendo' },
      mine: { name: 'Tesoro', doing: 'buscando' },
      square: { name: 'Plaza', doing: 'trabajando' },
      pond: { name: 'Medusas', doing: 'esperando' },
      forge: { name: 'Fumarolas', doing: 'corriendo comandos' },
      campfire: { name: 'Gruta', doing: 'descansando' },
    },
  },
  clear: { village: 'Limpiar campamento', neon: 'Limpiar Bar de Carga', reef: 'Limpiar Gruta' },
  view: 'Ver',
  none: 'Aún no hay subagentes.',
  calm: {
    village: 'El pueblo está tranquilo. Pídele a Claude que lance algunos subagentes para verlo llenarse.',
    neon: 'La ciudad está tranquila. Pídele a Claude que lance algunos subagentes para verla llenarse.',
    reef: 'El arrecife está tranquilo. Pídele a Claude que lance algunos subagentes para verlo llenarse.',
  },
  progress: 'Subagentes terminados',
  finishedOf: (finished, all) => `${finished} de ${all} ${all === 1 ? 'terminado' : 'terminados'}`,
  quiet: time => `sin actividad hace ${time}`,
  calls: count => `${count} ${count === 1 ? 'herramienta' : 'herramientas'}`,
  last: tool => `última: ${tool}`,
  more: count => `+${count} más aquí`,
  at: (mood, place) => `${mood} · ${place}`,
  map: (theme, half, count) =>
    `Mitad ${half === 'north' ? 'norte' : 'sur'} ${{ village: 'del pueblo', neon: 'de la ciudad', reef: 'del arrecife' }[theme]} con ${count} ${count === 1 ? 'subagente' : 'subagentes'}`,
  pet: mood => `mascota: ${mood}`,
  teams: ['rosa', 'azul', 'morado', 'turquesa', 'naranja', 'blanco'],
  leads: team => `lidera el equipo ${team}`,
  isIn: team => `en el equipo ${team}`,
  ended: (agent, task, isFailed, time) => `${agent} ${isFailed ? 'falló' : 'terminó'}: ${task}${time ? ` en ${time}` : ''}`,
  opened: 'Panel de subagentes abierto.',
  stats: {
    none: 'Aún no hay subagentes en esta sesión.',
    agents: count => `${count} ${count === 1 ? 'subagente' : 'subagentes'} en esta sesión`,
    time: (total, average) => `Tiempo de trabajo: ${total} en total, ${average} cada uno en promedio`,
    calls: count => `Usos de herramientas: ${count}`,
    busiest: (agent, calls) => `Más usos de herramientas: ${agent} (${calls})`,
    longest: (agent, time) => `Más tiempo trabajando: ${agent} (${time})`,
  },
  options: {
    theme: {
      now: (value, all) => `Tema: ${value}. Disponibles: ${all}.`,
      set: value => `Tema cambiado a ${value}.`,
      none: (value, all) => `No hay un tema "${value}". Disponibles: ${all}.`,
    },
    lang: {
      now: (value, all) => `Idioma: ${value}. Disponibles: ${all}.`,
      set: () => 'El panel ahora habla español.',
      none: (value, all) => `No hay un idioma "${value}". Disponibles: ${all}.`,
    },
  },
}

export const WORDS: Record<Lang, Words> = { en: EN, es: ES }

export const isLang = (value: unknown): value is Lang => typeof value === 'string' && Object.keys(WORDS).includes(value)
