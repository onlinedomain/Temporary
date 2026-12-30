import { MUSCLES, REGIONS, type RegionId } from './data'
import { inRegion, type Progress, type Session } from './quiz'
import { lastWeek, type Stats } from './stats'

const dayName = new Intl.DateTimeFormat('fr', { weekday: 'short' })
const fullDay = new Intl.DateTimeFormat('fr', { weekday: 'long', day: 'numeric', month: 'long' })
const plural = (n: number, one: string, many: string) => `${n} ${n > 1 ? many : one}`

export function StatsPanel(props: {
  stats: Stats
  progress: Progress
  live: { session: Session; last: boolean | null } | null
  setPreview: ((r: RegionId | null) => void) | null
  review: () => void
}) {
  const { stats, progress, live, setPreview } = props
  const known = MUSCLES.filter((m) => progress[m.id]).length
  const missed = MUSCLES.filter((m) => progress[m.id] === false).length
  const week = lastWeek(stats)
  const top = Math.max(1, ...week.map((d) => d.answers))
  const wrong = live ? live.session.wrong.length + (live.last === false ? 1 : 0) : 0
  const good = live ? live.session.index - live.session.wrong.length + (live.last ? 1 : 0) : 0

  return (
    <aside className="panel stats" aria-label="Statistiques">
      <h2 className="panel-title">Statistiques</h2>

      {live && (
        <dl className="tiles two">
          <div><dt>Justes, ce quiz</dt><dd>{good}</dd></div>
          <div><dt>Erreurs, ce quiz</dt><dd>{wrong}</dd></div>
        </dl>
      )}

      <div className="hero">
        <p><strong>{known}</strong> {known > 1 ? 'muscles sus' : 'muscle su'} sur 208</p>
        <progress max={208} value={known} aria-label="Muscles sus" />
      </div>

      <dl className="tiles">
        <div><dt>Réussite</dt><dd>{stats.answers ? `${Math.round((stats.right / stats.answers) * 100)} %` : '–'}</dd></div>
        <div><dt>Série</dt><dd>{stats.streak}</dd></div>
        <div><dt>Record</dt><dd>{stats.best}</dd></div>
      </dl>

      {missed > 0 && !live && (
        <button className="btn" onClick={props.review}>Revoir {plural(missed, 'muscle raté', 'muscles ratés')}</button>
      )}

      <section>
        <h3>Réponses, 7 derniers jours</h3>
        <ol className="week">
          {week.map((d) => {
            const text = `${fullDay.format(d.date)} : ${plural(d.answers, 'réponse', 'réponses')}, dont ${plural(d.right, 'juste', 'justes')}`
            return (
              <li key={d.date.getTime()} tabIndex={0} aria-label={text} data-tip={`${d.right} sur ${d.answers}`}>
                <span className="column"><i style={{ height: `${(d.answers / top) * 100}%` }} /></span>
                <span aria-hidden="true">{dayName.format(d.date).slice(0, 2)}</span>
              </li>
            )
          })}
        </ol>
      </section>

      <section>
        <h3>Muscles sus par région</h3>
        <ul className="meters" onMouseLeave={() => setPreview?.(null)}>
          {REGIONS.map((r) => {
            const list = inRegion(r.id)
            const n = list.filter((m) => progress[m.id]).length
            return (
              <li key={r.id} onMouseEnter={() => setPreview?.(r.id)}>
                <span>{r.name}</span>
                <span className="num">{n} / {list.length}</span>
                <progress max={list.length} value={n} aria-label={r.name} />
              </li>
            )
          })}
        </ul>
      </section>
    </aside>
  )
}
