/** Pilote Stockfish (protocole UCI) dans un Web Worker. */

export interface Line {
  /** Évaluation en centipions, du point de vue du camp au trait (les mats sont ramenés à ±10000). */
  score: number
  /** Nombre de coups avant le mat (négatif : le camp au trait se fait mater). */
  mate?: number
  /** Suite de coups au format UCI. */
  pv: string[]
}

export interface SearchOptions {
  depth: number
  movetime: number
  multipv: number
}

export function parseInfo(text: string): { index: number; line: Line } | null {
  if (/ (lower|upper)bound /.test(text)) return null
  const score = text.match(/ score (cp|mate) (-?\d+)/)
  const pv = text.match(/ pv (.+)$/)
  if (!score || !pv) return null
  const n = Number(score[2])
  const isMate = score[1] === 'mate'
  return {
    index: Number(text.match(/ multipv (\d+)/)?.[1] ?? 1) - 1,
    line: {
      score: isMate ? (n > 0 ? 10000 - n : -10000 - n) : n,
      mate: isMate ? n : undefined,
      pv: pv[1].trim().split(' '),
    },
  }
}

export class Engine {
  private worker: Worker
  private queue: Promise<unknown>
  private onLine: (line: string) => void = () => {}
  private fail: (error: Error) => void = () => {}

  constructor() {
    this.worker = new Worker(new URL('engine/stockfish-19-lite-single.js', document.baseURI))
    this.worker.onmessage = (e) => String(e.data).split('\n').forEach((l) => this.onLine(l))
    this.worker.onerror = () => this.fail(new Error('Le moteur ne démarre pas.'))
    this.queue = this.run(['uci'], (l) => l === 'uciok')
    this.queue.catch(() => {})
  }

  private run(commands: string[], isLast: (line: string) => boolean): Promise<void> {
    return new Promise((resolve, reject) => {
      this.fail = reject
      this.onLine = (line) => isLast(line) && resolve()
      commands.forEach((c) => this.worker.postMessage(c))
    })
  }

  /** Les recherches s'exécutent une par une. Renvoie les meilleures suites, la meilleure en premier. */
  analyse(fen: string, { depth, movetime, multipv }: SearchOptions): Promise<Line[]> {
    const job = this.queue.then(async () => {
      const lines: Line[] = []
      await this.run(
        [
          `setoption name MultiPV value ${multipv}`,
          `position fen ${fen}`,
          `go depth ${depth} movetime ${movetime}`,
        ],
        (text) => {
          const info = parseInfo(text)
          if (info) lines[info.index] = info.line
          return text.startsWith('bestmove')
        },
      )
      return lines.filter(Boolean)
    })
    this.queue = job
    job.catch(() => {})
    return job
  }

  destroy() {
    this.worker.terminate()
  }
}

export interface Level {
  name: string
  search: SearchOptions
  /** Plus la valeur est haute, plus l'adversaire se trompe souvent (en centipions). */
  temperature: number
}

export const LEVELS: Level[] = [
  { name: 'Découverte', search: { depth: 4, movetime: 400, multipv: 24 }, temperature: 220 },
  { name: 'Débutant', search: { depth: 5, movetime: 400, multipv: 14 }, temperature: 90 },
  { name: 'Amateur', search: { depth: 6, movetime: 500, multipv: 8 }, temperature: 40 },
  { name: 'Confirmé', search: { depth: 9, movetime: 700, multipv: 4 }, temperature: 12 },
  { name: 'Expert', search: { depth: 16, movetime: 1200, multipv: 1 }, temperature: 0 },
]

/** Choisit un coup : les meilleurs sont plus probables, les erreurs dépendent de la température. */
export function pickMove(lines: Line[], temperature: number, random = Math.random): string {
  if (!temperature) return lines[0].pv[0]
  const clamp = (n: number) => Math.max(-1500, Math.min(1500, n))
  const best = clamp(lines[0].score)
  const weights = lines.map((l) => Math.exp((clamp(l.score) - best) / temperature))
  let r = random() * weights.reduce((a, b) => a + b, 0)
  for (let i = 0; i < lines.length; i++) {
    r -= weights[i]
    if (r <= 0) return lines[i].pv[0]
  }
  return lines[0].pv[0]
}
