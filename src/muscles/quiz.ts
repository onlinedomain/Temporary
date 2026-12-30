import { MUSCLES, type Muscle, type RegionId } from './data'
import viewsJson from './views.json'

export interface View {
  az: number
  el: number
  c: number[]
  r: number
  hide: string[]
  ghost: string[]
}
export const VIEWS = viewsJson as Record<string, View>
export const BY_ID = new Map(MUSCLES.map((m) => [m.id, m]))
export const inRegion = (region: RegionId) => MUSCLES.filter((m) => m.region === region)

export function shuffle<T>(list: readonly T[], random = Math.random): T[] {
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/** La bonne réponse et trois muscles proches dans le corps, mélangés. */
export function choicesFor(muscle: Muscle, random = Math.random): Muscle[] {
  const from = VIEWS[muscle.id].c
  const distance = (m: Muscle) => Math.hypot(...VIEWS[m.id].c.map((v, i) => v - from[i]))
  const near = inRegion(muscle.region)
    .filter((m) => m !== muscle)
    .sort((a, b) => distance(a) - distance(b))
    .slice(0, 7)
  return shuffle([muscle, ...shuffle(near, random).slice(0, 3)], random)
}

const SMALL_WORDS = new Set(['le', 'la', 'les', 'l', 'de', 'du', 'des', 'd', 'muscle', 'muscles', 'et'])
const ORDINALS: Record<string, string> = {
  premier: '1', '1er': '1', deuxieme: '2', second: '2', '2e': '2', '2eme': '2',
  troisieme: '3', '3e': '3', '3eme': '3', quatrieme: '4', '4e': '4', '4eme': '4',
}

export function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/œ/g, 'oe')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/(\w)-(?=\w)/g, '$1') // « ilio-costal » et « iliocostal » sont équivalents
    .replace(/[^a-z0-9]+/g, ' ')
    .split(' ')
    .filter((w) => w && !SMALL_WORDS.has(w))
    .map((w) => ORDINALS[w] ?? w)
    .join(' ')
}

function levenshtein(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    }
    row = next
  }
  return row[b.length]
}

const digits = (s: string) => s.replace(/\D/g, '')
const FORMS = new Map(MUSCLES.map((m) => [m.id, [m.name, m.latin.replace(/^Mm?\. /, ''), ...m.aliases].map(normalize)]))

/**
 * Accepte les petites fautes, mais jamais un nom plus proche d'un autre muscle :
 * « adducteur » et « abducteur » n'ont qu'une lettre d'écart.
 */
export function isCorrect(answer: string, muscle: Muscle): boolean {
  const given = normalize(answer)
  if (!given) return false
  const gap = (m: Muscle) => Math.min(...FORMS.get(m.id)!.map((f) => (digits(f) === digits(given) ? levenshtein(given, f) : 99)))
  const mine = gap(muscle)
  if (mine === 0) return true
  if (mine > Math.max(1, Math.floor(given.length / 7))) return false
  return MUSCLES.every((m) => m === muscle || gap(m) > mine)
}

// ---------- Séances et progression, gardées dans le navigateur.

export type Mode = 'choix' | 'ecrit'
export interface Session {
  title: string
  mode: Mode
  ids: string[]
  index: number
  wrong: string[]
}
/** true : dernière réponse juste ; false : dernière réponse fausse. */
export type Progress = Record<string, boolean>

function read<T>(key: string, fallback: T): T {
  try {
    return (JSON.parse(localStorage.getItem(key) ?? 'null') as T) ?? fallback
  } catch {
    return fallback
  }
}
function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Navigation privée ou stockage plein : le quiz marche sans sauvegarde.
  }
}
export const loadProgress = () => read<Progress>('muscles.progress', {})
export const saveProgress = (p: Progress) => write('muscles.progress', p)
export const saveSession = (s: Session | null) => write('muscles.session', s)
export function loadSession(): Session | null {
  const s = read<Session | null>('muscles.session', null)
  return s && Array.isArray(s.ids) && s.index < s.ids.length && s.ids.every((id) => BY_ID.has(id)) ? s : null
}
