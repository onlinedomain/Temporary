import { useEffect, useRef, useState } from 'react'
import { Chess } from 'chess.js'
import { Board } from './Board'
import { describeOpponent, frenchSan, hint, playUci, reviewMove, winChance, type Feedback } from './coach'
import { Engine, LEVELS, pickMove, type Line, type SearchOptions } from './engine'
import { load, save } from './storage'

const COACH: SearchOptions = { depth: 14, movetime: 900, multipv: 2 }

interface Game {
  id: number
  moves: string[]
  color: 'w' | 'b'
  level: number
}

function replay(moves: string[]): Chess {
  const chess = new Chess()
  moves.forEach((m) => playUci(chess, m))
  return chess
}

function initialGame(): Game {
  const fresh: Game = { id: 0, moves: [], color: 'w', level: 0 }
  const saved = load('game', fresh)
  try {
    replay(saved.moves)
    return LEVELS[saved.level] ? { ...saved, id: 0 } : fresh
  } catch {
    return fresh
  }
}

function result(chess: Chess, color: 'w' | 'b'): string | null {
  if (chess.isCheckmate()) return chess.turn() === color ? 'Échec et mat : tu as perdu.' : 'Échec et mat : tu as gagné !'
  if (chess.isStalemate()) return 'Pat : partie nulle.'
  if (chess.isDraw()) return 'Partie nulle.'
  return null
}

export function Play() {
  const [game, setGame] = useState(initialGame)
  const [color, setColor] = useState(game.color)
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const [opponent, setOpponent] = useState('')
  const [help, setHelp] = useState<{ step: 1 | 2; text: string; move: string } | null>(null)
  const [score, setScore] = useState(0)
  const [error, setError] = useState(false)
  const [waitingHint, setWaitingHint] = useState(false)
  const engine = useRef<Engine | null>(null)
  /** Analyse de la position où le joueur doit jouer, lancée pendant qu'il réfléchit. */
  const analysis = useRef<{ fen: string; lines: Promise<Line[]> } | null>(null)

  const chess = replay(game.moves)
  const fen = chess.fen()
  const myTurn = chess.turn() === game.color
  const end = result(chess, game.color)
  const key = `${game.id}/${game.moves.join(' ')}`
  const current = useRef(key)
  current.current = key

  function getEngine() {
    return (engine.current ??= new Engine())
  }
  function analyse(position: string) {
    if (analysis.current?.fen !== position) analysis.current = { fen: position, lines: getEngine().analyse(position, COACH) }
    return analysis.current.lines
  }

  useEffect(() => () => {
    engine.current?.destroy()
    engine.current = null
    analysis.current = null
  }, [])

  useEffect(() => save('game', game), [game])

  useEffect(() => {
    if (end) return
    let stale = false
    const onError = () => !stale && setError(true)

    if (myTurn) {
      analyse(fen).then((lines) => !stale && setScore(lines[0].score), onError)
    } else {
      const last = game.moves.at(-1)
      const level = LEVELS[game.level]
      ;(async () => {
        if (last) {
          const before = replay(game.moves.slice(0, -1)).fen()
          const best = await analyse(before)
          const reply = await getEngine().analyse(fen, { ...COACH, multipv: 1 })
          if (stale) return
          setFeedback(reviewMove(before, last, best, reply))
          setScore(-reply[0].score)
        }
        const lines = await getEngine().analyse(fen, level.search)
        if (stale) return
        const move = pickMove(lines, level.temperature)
        setOpponent(describeOpponent(fen, move))
        setGame((g) => ({ ...g, moves: [...g.moves, move] }))
      })().catch(onError)
    }
    return () => {
      stale = true
    }
    // `key` identifie entièrement la partie et la position.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  function clearTexts() {
    setFeedback(null)
    setOpponent('')
    setHelp(null)
  }

  function play(uci: string) {
    clearTexts()
    const next = replay(game.moves)
    playUci(next, uci)
    // Fin de partie : pas de réponse à attendre, on commente tout de suite.
    if (next.isGameOver()) {
      const id = game.id
      analyse(fen).then(
        (best) => current.current.startsWith(`${id}/`) && setFeedback(reviewMove(fen, uci, best, [])),
        () => setError(true),
      )
    }
    setGame({ ...game, moves: [...game.moves, uci] })
  }

  function newGame(level = game.level) {
    clearTexts()
    setScore(0)
    setGame({ id: game.id + 1, moves: [], color, level })
  }

  function takeBack() {
    clearTexts()
    setGame({ ...game, id: game.id + 1, moves: game.moves.slice(0, myTurn ? -2 : -1) })
  }

  async function askHint() {
    const asked = key
    setWaitingHint(true)
    try {
      const [best] = await analyse(fen)
      if (current.current !== asked) return
      const step = help ? 2 : 1
      setHelp({ step, text: hint(fen, best, step), move: best.pv[0] })
    } catch {
      setError(true)
    } finally {
      setWaitingHint(false)
    }
  }

  const chance = Math.round(winChance(score))
  const canTakeBack = myTurn ? game.moves.length >= 2 : !!end
  const history = chess.history().map(frenchSan)
  const thinking = !myTurn && !end && !error

  return (
    <div className="layout">
      <div>
        <Board
          fen={fen}
          orientation={game.color === 'w' ? 'white' : 'black'}
          locked={!myTurn || !!end}
          lastMove={game.moves.at(-1)}
          arrow={help?.step === 2 ? help.move : undefined}
          onMove={play}
        />
        {!end && (
          <div className="chance">
            <span>Tes chances de gain</span>
            <div className="bar"><div style={{ width: `${chance}%` }} /></div>
            <b>{chance} %</b>
          </div>
        )}
      </div>

      <div className="side">
        <section className="coach" aria-live="polite">
          {error && <p><strong>Le moteur d’analyse ne répond pas.</strong> Recharge la page pour réessayer.</p>}
          {end && <h2>{end}</h2>}
          {feedback && (
            <div className={`feedback ${feedback.quality}`}>
              <strong>{feedback.title}</strong>
              <p>{feedback.text}</p>
            </div>
          )}
          {opponent && <p>{opponent}</p>}
          {help && <p className="hint"><strong>Indice.</strong> {help.text}</p>}
          {thinking && <p className="muted">{feedback ? 'L’adversaire réfléchit…' : 'Le coach analyse…'}</p>}
          {!feedback && !opponent && !help && !end && myTurn && !error && (
            <p>
              À toi de jouer avec les {game.color === 'w' ? 'blancs' : 'noirs'}. Touche une pièce pour voir où elle peut aller.
              Je commenterai chacun de tes coups.
            </p>
          )}
        </section>

        <div className="actions">
          <button className="primary" onClick={askHint} disabled={!myTurn || !!end || waitingHint || help?.step === 2}>
            {waitingHint ? 'Je cherche…' : help ? 'Montrer le coup' : 'Indice'}
          </button>
          <button onClick={takeBack} disabled={!canTakeBack}>Reprendre mon coup</button>
        </div>

        <section className="setup">
          <label>
            Adversaire
            <select value={game.level} onChange={(e) => setGame({ ...game, level: Number(e.target.value) })}>
              {LEVELS.map((l, i) => <option key={l.name} value={i}>{l.name}</option>)}
            </select>
          </label>
          <label>
            Je joue
            <select value={color} onChange={(e) => setColor(e.target.value as 'w' | 'b')}>
              <option value="w">les blancs</option>
              <option value="b">les noirs</option>
            </select>
          </label>
          <button onClick={() => newGame()}>Nouvelle partie</button>
        </section>

        {history.length > 0 && (
          <details>
            <summary>Coups joués</summary>
            <ol className="moves">
              {history.filter((_, i) => i % 2 === 0).map((san, i) => (
                <li key={i}>{san} {history[i * 2 + 1] ?? ''}</li>
              ))}
            </ol>
            <p className="muted">R roi, D dame, T tour, F fou, C cavalier. Sans lettre : un pion.</p>
          </details>
        )}
      </div>
    </div>
  )
}
