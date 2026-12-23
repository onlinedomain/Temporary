import { useState } from 'react'
import { Chess } from 'chess.js'
import { Board } from './Board'
import { frenchSan, playUci } from './coach'
import { LESSONS, type Lesson } from './lessons-data'
import { load, save } from './storage'

const GROUPS = [...new Set(LESSONS.map((l) => l.group))]

export function Lessons() {
  const [done, setDone] = useState<string[]>(() => load('lessons', []))
  const [openId, setOpenId] = useState<string | null>(null)
  const index = LESSONS.findIndex((l) => l.id === openId)

  function finish(id: string) {
    const next = [...new Set([...done, id])]
    setDone(next)
    save('lessons', next)
  }

  if (index >= 0)
    return (
      <LessonView
        key={openId}
        lesson={LESSONS[index]}
        next={LESSONS[index + 1]}
        onFinish={() => finish(LESSONS[index].id)}
        onOpen={setOpenId}
      />
    )

  return (
    <div className="lessons">
      <p className="muted">{done.length} leçon{done.length > 1 ? 's' : ''} terminée{done.length > 1 ? 's' : ''} sur {LESSONS.length}</p>
      {GROUPS.map((group) => (
        <section key={group}>
          <h2>{group}</h2>
          <ul>
            {LESSONS.filter((l) => l.group === group).map((l) => (
              <li key={l.id}>
                <button onClick={() => setOpenId(l.id)}>
                  <span>{l.title}</span>
                  <small>{done.includes(l.id) ? 'Terminée ✓' : `${l.steps.length} exercices`}</small>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}

interface ViewProps {
  lesson: Lesson
  next?: Lesson
  onFinish: () => void
  onOpen: (id: string | null) => void
}

function LessonView({ lesson, next, onFinish, onOpen }: ViewProps) {
  const [index, setIndex] = useState(0)
  const [solved, setSolved] = useState<{ fen: string; move: string } | null>(null)
  const [message, setMessage] = useState('')
  const step = lesson.steps[index]
  const isLast = index === lesson.steps.length - 1

  function play(uci: string) {
    const chess = new Chess(step.fen)
    const move = playUci(chess, uci)
    if (step.accept === 'mate' ? chess.isCheckmate() : step.accept.includes(move.san)) {
      setSolved({ fen: chess.fen(), move: uci })
      setMessage('')
      if (isLast) onFinish()
    } else {
      setMessage(
        chess.isStalemate()
          ? `${frenchSan(move.san)} fait pat : la partie serait nulle. Essaie encore.`
          : `${frenchSan(move.san)} est permis, mais ce n’est pas le coup demandé. Essaie encore.`,
      )
    }
  }

  return (
    <div className="layout">
      <Board fen={solved?.fen ?? step.fen} locked={!!solved} lastMove={solved?.move} onMove={play} />
      <div className="side">
        <div className="crumbs">
          <button onClick={() => onOpen(null)}>← Leçons</button>
          <span className="muted">Exercice {index + 1} sur {lesson.steps.length}</span>
        </div>
        <section className="coach" aria-live="polite">
          <h2>{lesson.title}</h2>
          <p>{step.text}</p>
          {solved && <div className="feedback best"><strong>Bravo</strong><p>{step.success}</p></div>}
          {message && <p className="hint">{message}</p>}
        </section>
        <div className="actions">
          {!solved && <button onClick={() => setMessage(step.hint)}>Indice</button>}
          {solved && !isLast && (
            <button className="primary" onClick={() => { setIndex(index + 1); setSolved(null) }}>Continuer</button>
          )}
          {solved && isLast && (
            <button className="primary" onClick={() => onOpen(next?.id ?? null)}>
              {next ? `Leçon suivante : ${next.title}` : 'Retour aux leçons'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
