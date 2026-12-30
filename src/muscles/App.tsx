import { useEffect, useMemo, useRef, useState } from 'react'
import { MUSCLES, REGIONS, type Muscle, type Region, type RegionId } from './data'
import {
  BY_ID, choicesFor, inRegion, isCorrect, loadProgress, loadSession, saveProgress, saveSession, shuffle,
  type Mode, type Progress, type Session,
} from './quiz'
import type { Shot } from './stage'
import { loadStats, record, saveStats } from './stats'
import { useInstall, useUpdates } from './pwa'
import { StatsPanel } from './StatsPanel'
import { Viewer } from './Viewer'

type Screen =
  | { name: 'home' }
  | { name: 'learn'; region: Region; index: number }
  | { name: 'quiz'; session: Session }
  | { name: 'results'; session: Session }

const regionName = (id: RegionId) => REGIONS.find((r) => r.id === id)!.name

export function App() {
  const [screen, setScreen] = useState<Screen>({ name: 'home' })
  const [mode, setMode] = useState<Mode>('choix')
  const [progress, setProgress] = useState<Progress>(loadProgress)
  const [stats, setStats] = useState(loadStats)
  /** Résultat de la question affichée, null tant qu'on n'a pas répondu. */
  const [last, setLast] = useState<boolean | null>(null)
  const [preview, setPreview] = useState<RegionId | null>(null)
  const [isolate, setIsolate] = useState(false)
  const [wide, setWide] = useState(false)

  useUpdates(screen.name === 'home')

  const panel = useRef<HTMLElement>(null)

  const go = (next: Screen) => {
    setWide(false)
    setPreview(null)
    setLast(null)
    setScreen(next)
    window.scrollTo(0, 0)
    panel.current?.scrollTo(0, 0)
    panel.current?.parentElement?.scrollTo(0, 0) // écran moyen : c'est la page entière qui défile
  }
  const start = (title: string, muscles: Muscle[], count = muscles.length, how = mode) => {
    const session = { title, mode: how, ids: shuffle(muscles).slice(0, count).map((m) => m.id), index: 0, wrong: [] }
    saveSession(session)
    go({ name: 'quiz', session })
  }
  const answered = (id: string, right: boolean) => {
    const next = { ...progress, [id]: right }
    setProgress(next)
    saveProgress(next)
    const counted = record(stats, right)
    setStats(counted)
    saveStats(counted)
    setLast(right)
    if (screen.name !== 'quiz') return
    // Sauvegarde dès la réponse : fermer la page ne repose pas la question.
    const s = screen.session
    const wrong = right ? s.wrong : [...s.wrong, id]
    saveSession(s.index + 1 < s.ids.length ? { ...s, index: s.index + 1, wrong } : null)
  }
  const nextQuestion = (right: boolean) => {
    if (screen.name !== 'quiz') return
    const s = screen.session
    const session = { ...s, index: s.index + 1, wrong: right ? s.wrong : [...s.wrong, s.ids[s.index]] }
    go({ name: session.index < s.ids.length ? 'quiz' : 'results', session })
  }

  const muscle =
    screen.name === 'learn' ? inRegion(screen.region.id)[screen.index]
    : screen.name === 'quiz' ? BY_ID.get(screen.session.ids[screen.session.index])!
    : null
  const shot = useMemo<Shot>(
    () => muscle ? { kind: 'muscle', muscle, isolate, wide } : { kind: 'body', highlight: preview ? inRegion(preview) : [] },
    [muscle, isolate, wide, preview],
  )

  return (
    <div className="app" data-screen={screen.name}>
      <Viewer shot={shot} label={muscle && (screen.name === 'learn' || last !== null ? muscle.name : '?')}>
        {muscle && (
          <>
            <button aria-pressed={wide} onClick={() => setWide(!wide)}>Corps entier</button>
            <button aria-pressed={isolate} onClick={() => setIsolate(!isolate)}>Muscle seul</button>
          </>
        )}
      </Viewer>
      <main className="panel" ref={panel}>
        {screen.name === 'home' && (
          <Home
            mode={mode} setMode={setMode} setPreview={setPreview}
            resume={(session) => go({ name: 'quiz', session })}
            start={start}
            learn={(region) => go({ name: 'learn', region, index: 0 })}
          />
        )}
        {screen.name === 'learn' && (
          <Learn
            key={screen.region.id} region={screen.region} index={screen.index}
            select={(index) => { setWide(false); setScreen({ ...screen, index }) }}
            quiz={() => start(screen.region.name, inRegion(screen.region.id))}
            home={() => go({ name: 'home' })}
          />
        )}
        {screen.name === 'quiz' && (
          <Question
            key={screen.session.index + screen.session.ids[0]} session={screen.session}
            answered={answered} next={nextQuestion} home={() => go({ name: 'home' })}
          />
        )}
        {screen.name === 'results' && (
          <Results
            session={screen.session}
            retry={() => start(`${screen.session.title.replace(/ : erreurs$/, '')} : erreurs`,
              screen.session.wrong.map((id) => BY_ID.get(id)!), undefined, screen.session.mode)}
            home={() => go({ name: 'home' })}
          />
        )}
      </main>
      <StatsPanel
        stats={stats} progress={progress}
        live={screen.name === 'quiz' ? { session: screen.session, last } : null}
        setPreview={screen.name === 'home' ? setPreview : null}
        review={() => start('Muscles ratés', MUSCLES.filter((m) => progress[m.id] === false))}
      />
    </div>
  )
}

function Home(props: {
  mode: Mode
  setMode: (m: Mode) => void
  setPreview: (r: RegionId | null) => void
  resume: (s: Session) => void
  start: (title: string, muscles: Muscle[], count?: number) => void
  learn: (r: Region) => void
}) {
  const { mode, setPreview } = props
  const [saved] = useState(loadSession)
  const { kind, install } = useInstall()
  return (
    <>
      <header className="intro">
        <h1>Les 208 muscles du corps</h1>
        <p>Un muscle s’allume en rouge, à toi de le nommer.</p>
      </header>

      {kind === 'button' && <button className="btn" onClick={install}>Installer l’application</button>}
      {kind === 'ios' && (
        <p className="install">Pour l’installer : ouvre le menu Partager de Safari, puis « Sur l’écran d’accueil ».</p>
      )}

      {saved && (
        <button className="btn primary resume" onClick={() => props.resume(saved)}>
          Reprendre « {saved.title} », question {saved.index + 1} sur {saved.ids.length}
        </button>
      )}

      <fieldset className="modes">
        <legend>Façon de répondre</legend>
        {([['choix', 'Choisir parmi 4 noms'], ['ecrit', 'Écrire le nom']] as const).map(([id, label]) => (
          <label key={id}>
            <input type="radio" name="mode" checked={mode === id} onChange={() => props.setMode(id)} />
            <span>{label}</span>
          </label>
        ))}
      </fieldset>

      <section className="general">
        <h2>Quiz général</h2>
        <div className="actions">
          {[20, 50, 208].map((n) => (
            <button key={n} className={n === 208 ? 'btn primary' : 'btn'} onClick={() => props.start('Quiz général', MUSCLES, n)}>
              {n === 208 ? 'Les 208' : `${n} muscles`}
            </button>
          ))}
        </div>
      </section>

      <h2>Quiz par région</h2>
      <ul className="regions" onMouseLeave={() => setPreview(null)}>
        {REGIONS.map((r) => {
          const list = inRegion(r.id)
          return (
            <li key={r.id} onMouseEnter={() => setPreview(r.id)} onFocus={() => setPreview(r.id)}>
              <div>
                <h3>{r.name}</h3>
                <p>{list.length} muscles</p>
              </div>
              <div className="actions">
                <button className="btn" aria-label={`Apprendre : ${r.name}`} onClick={() => props.learn(r)}>Apprendre</button>
                <button className="btn dark" aria-label={`Quiz : ${r.name}`} onClick={() => props.start(r.name, list)}>Quiz</button>
              </div>
            </li>
          )
        })}
      </ul>

      <footer>
        <p>
          Le corps compte plus de 600 muscles. Ce site en retient 208 : une paire gauche et droite compte pour un seul,
          et certains petits muscles répétés sont regroupés.
        </p>
        <p>
          Modèle 3D adapté de <a href="https://www.z-anatomy.com">Z-Anatomy</a>, d’après BodyParts3D
          (© The Database Center for Life Science), via Svitylo 3D Anatomy Atlas.
          Licence <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.fr">CC BY-SA 4.0</a>. Outil d’étude, pas un document médical.
        </p>
      </footer>
    </>
  )
}

function Fact({ muscle }: { muscle: Muscle }) {
  return (
    <div className="fact">
      <p className="latin" lang="la">{muscle.latin}</p>
      <p>{muscle.role}.</p>
    </div>
  )
}

function Learn(props: { region: Region; index: number; select: (i: number) => void; quiz: () => void; home: () => void }) {
  const list = inRegion(props.region.id)
  const muscle = list[props.index]
  const items = useRef<HTMLOListElement>(null)
  useEffect(() => {
    items.current?.children[props.index]?.scrollIntoView({ block: 'nearest' })
  }, [props.index])
  return (
    <>
      <nav className="bar">
        <button className="link" onClick={props.home}>Accueil</button>
        <span>{props.region.name}</span>
      </nav>
      <div aria-live="polite">
        <h1 className="answer">{muscle.name}</h1>
        <Fact muscle={muscle} />
      </div>
      <div className="actions">
        <button className="btn" disabled={props.index === 0} onClick={() => props.select(props.index - 1)}>Précédent</button>
        <button className="btn" disabled={props.index === list.length - 1} onClick={() => props.select(props.index + 1)}>Suivant</button>
        <button className="btn dark" onClick={props.quiz}>Passer au quiz</button>
      </div>
      <ol className="names" ref={items}>
        {list.map((m, i) => (
          <li key={m.id}>
            <button aria-current={i === props.index} onClick={() => props.select(i)}>{m.name}</button>
          </li>
        ))}
      </ol>
    </>
  )
}

function Question(props: {
  session: Session
  answered: (id: string, right: boolean) => void
  next: (right: boolean) => void
  home: () => void
}) {
  const { session } = props
  const muscle = BY_ID.get(session.ids[session.index])!
  const [choices] = useState(() => choicesFor(muscle))
  const [given, setGiven] = useState<string | null>(null)
  const [text, setText] = useState('')
  const [right, setRight] = useState(false)
  const nextButton = useRef<HTMLButtonElement>(null)
  const done = given !== null
  const last = session.index + 1 === session.ids.length

  const answer = (value: string, ok: boolean) => {
    if (done) return
    setGiven(value)
    setRight(ok)
    props.answered(muscle.id, ok)
  }

  useEffect(() => {
    if (done) nextButton.current?.focus()
  }, [done])
  useEffect(() => {
    if (session.mode !== 'choix' || done) return
    const onKey = (e: KeyboardEvent) => {
      const c = e.ctrlKey || e.metaKey || e.altKey ? undefined : choices[Number(e.key) - 1]
      if (c) answer(c.id, c === muscle)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <>
      <nav className="bar">
        <button className="link" onClick={props.home}>Quitter</button>
        <span>{session.title}</span>
        <span className="step">{session.index + 1} / {session.ids.length}</span>
      </nav>
      <progress className="line" max={session.ids.length} value={session.index + (done ? 1 : 0)} aria-label="Avancement du quiz" />
      <h1 className="ask">Quel est ce muscle ?</h1>
      {/^(Quiz général|Muscles ratés)/.test(session.title) && <p className="where">{regionName(muscle.region)}</p>}

      {session.mode === 'choix' ? (
        <ol className="choices">
          {choices.map((c, i) => (
            <li key={c.id}>
              <button
                disabled={done}
                data-result={!done ? undefined : c === muscle ? 'right' : c.id === given ? 'wrong' : 'other'}
                onClick={() => answer(c.id, c === muscle)}
              >
                <kbd aria-hidden="true">{i + 1}</kbd>{c.name}
              </button>
            </li>
          ))}
        </ol>
      ) : (
        <form className="write" onSubmit={(e) => { e.preventDefault(); if (text.trim()) answer(text, isCorrect(text, muscle)) }}>
          <label htmlFor="name">Nom du muscle</label>
          <input
            id="name" value={text} disabled={done} onChange={(e) => setText(e.target.value)}
            autoFocus autoComplete="off" autoCapitalize="off" spellCheck={false}
          />
          {!done && (
            <div className="actions">
              <button className="btn primary" disabled={!text.trim()}>Valider</button>
              <button type="button" className="btn" onClick={() => answer('', false)}>Je ne sais pas</button>
            </div>
          )}
        </form>
      )}

      <div className="verdict" aria-live="polite" data-right={right}>
        {done && (
          <>
            <h2>{right ? 'Oui, c’est ça : ' : 'C’était : '}{muscle.name}</h2>
            <Fact muscle={muscle} />
          </>
        )}
      </div>
      {done && (
        <button ref={nextButton} className="btn primary next" onClick={() => props.next(right)}>
          {last ? 'Voir le résultat' : 'Muscle suivant'}
        </button>
      )}
    </>
  )
}

function Results({ session, retry, home }: { session: Session; retry: () => void; home: () => void }) {
  const total = session.ids.length
  const good = total - session.wrong.length
  return (
    <>
      <nav className="bar">
        <button className="link" onClick={home}>Accueil</button>
        <span>{session.title}</span>
      </nav>
      <h1 className="score">{good} sur {total}</h1>
      <p>{good === total ? 'Aucune erreur. Tous ces muscles sont acquis.' : 'Voici les muscles à revoir.'}</p>
      <div className="actions">
        {good < total && <button className="btn primary" onClick={retry}>Refaire mes erreurs</button>}
        <button className="btn" onClick={home}>Choisir un autre quiz</button>
      </div>
      <ul className="review">
        {session.wrong.map((id) => {
          const m = BY_ID.get(id)!
          return <li key={id}><strong>{m.name}</strong><Fact muscle={m} /></li>
        })}
      </ul>
    </>
  )
}
