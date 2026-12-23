import { useMemo, useState, type CSSProperties } from 'react'
import { Chess, type Square } from 'chess.js'
import { Chessboard, defaultPieces } from 'react-chessboard'

interface Props {
  fen: string
  orientation?: 'white' | 'black'
  locked?: boolean
  lastMove?: string
  /** Coup à montrer par une flèche (UCI). */
  arrow?: string
  onMove: (uci: string) => void
}

const PROMOTIONS = [
  ['q', 'Dame'],
  ['r', 'Tour'],
  ['b', 'Fou'],
  ['n', 'Cavalier'],
] as const

export function Board({ fen, orientation = 'white', locked = false, lastMove, arrow, onMove }: Props) {
  // La sélection est liée à une position : elle disparaît dès que la position change.
  const [selection, setSelection] = useState<{ fen: string; from: Square } | null>(null)
  const [promotion, setPromotion] = useState<{ fen: string; from: string; to: string } | null>(null)
  const chess = useMemo(() => new Chess(fen), [fen])
  const selected = !locked && selection?.fen === fen ? selection.from : null
  const pending = !locked && promotion?.fen === fen ? promotion : null
  const moves = selected ? chess.moves({ square: selected, verbose: true }) : []

  function tryMove(from: string, to: string): boolean {
    if (locked) return false
    const found = chess.moves({ square: from as Square, verbose: true }).filter((m) => m.to === to)
    if (!found.length) return false
    setSelection(null)
    if (found[0].promotion) {
      setPromotion({ fen, from, to })
      return false
    }
    onMove(from + to)
    return true
  }

  function click(square: string) {
    if (locked || (selected && tryMove(selected, square))) return
    const isOwn = chess.get(square as Square)?.color === chess.turn()
    setSelection(isOwn && square !== selected ? { fen, from: square as Square } : null)
  }

  const styles: Record<string, CSSProperties> = {}
  if (lastMove) for (const s of [lastMove.slice(0, 2), lastMove.slice(2, 4)]) styles[s] = { backgroundColor: 'rgba(236, 190, 70, .5)' }
  if (selected) styles[selected] = { backgroundColor: 'rgba(236, 190, 70, .8)' }
  for (const m of moves)
    styles[m.to] = {
      ...styles[m.to],
      backgroundImage: m.captured
        ? 'radial-gradient(circle, transparent 58%, rgba(20, 50, 40, .45) 60%)'
        : 'radial-gradient(circle, rgba(20, 50, 40, .45) 20%, transparent 22%)',
    }

  return (
    <div className="board">
      <Chessboard
        options={{
          position: fen,
          boardOrientation: orientation,
          squareStyles: styles,
          darkSquareStyle: { backgroundColor: '#6f9a86' },
          lightSquareStyle: { backgroundColor: '#eceadd' },
          darkSquareNotationStyle: { color: '#143228' },
          lightSquareNotationStyle: { color: '#3d6152' },
          allowDrawingArrows: false,
          animationDurationInMs: 200,
          dragActivationDistance: 6,
          arrows: arrow ? [{ startSquare: arrow.slice(0, 2), endSquare: arrow.slice(2, 4), color: '#c4561e' }] : [],
          canDragPiece: ({ piece }) => !locked && piece.pieceType[0] === chess.turn(),
          onSquareClick: ({ square }) => click(square),
          onPieceDrop: ({ sourceSquare, targetSquare }) => !!targetSquare && tryMove(sourceSquare, targetSquare),
        }}
      />
      {pending && (
        <div className="promotion" role="dialog" aria-label="Choisis la promotion">
          {PROMOTIONS.map(([code, label]) => {
            const Piece = defaultPieces[chess.turn() + code.toUpperCase()]
            return (
              <button
                key={code}
                aria-label={label}
                onClick={() => {
                  setPromotion(null)
                  onMove(pending.from + pending.to + code)
                }}
              >
                <Piece />
              </button>
            )
          })}
          <button className="cancel" onClick={() => setPromotion(null)}>Annuler</button>
        </div>
      )}
    </div>
  )
}
