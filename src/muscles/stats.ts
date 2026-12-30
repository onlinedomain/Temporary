// Statistiques d'entraînement, gardées dans le navigateur comme la progression.
export interface Stats {
  answers: number
  right: number
  streak: number
  best: number
  /** Par jour local « AAAA-MM-JJ » : [bonnes réponses, réponses]. */
  days: Record<string, [number, number]>
}

export const EMPTY: Stats = { answers: 0, right: 0, streak: 0, best: 0, days: {} }

export const dayKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export function record(stats: Stats, right: boolean, now = new Date()): Stats {
  const key = dayKey(now)
  const [good, all] = stats.days[key] ?? [0, 0]
  const streak = right ? stats.streak + 1 : 0
  return {
    answers: stats.answers + 1,
    right: stats.right + (right ? 1 : 0),
    streak,
    best: Math.max(stats.best, streak),
    days: { ...stats.days, [key]: [good + (right ? 1 : 0), all + 1] },
  }
}

/** Les sept derniers jours, du plus ancien à aujourd'hui. */
export function lastWeek(stats: Stats, now = new Date()) {
  return Array.from({ length: 7 }, (_, i) => {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6 + i)
    const [right, answers] = stats.days[dayKey(date)] ?? [0, 0]
    return { date, right, answers }
  })
}

export function loadStats(): Stats {
  try {
    return { ...EMPTY, ...JSON.parse(localStorage.getItem('muscles.stats') ?? '{}') }
  } catch {
    return EMPTY
  }
}
export function saveStats(stats: Stats) {
  try {
    localStorage.setItem('muscles.stats', JSON.stringify(stats))
  } catch {
    // Sans stockage, les statistiques durent le temps de la visite.
  }
}
