/** Le coach : traduit les calculs de Stockfish en explications en français. */
import { Chess, type Color, type Move, type PieceSymbol, type Square } from 'chess.js'
import type { Line } from './engine'

const VALUE: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 }
const NAME: Record<PieceSymbol, string> = { p: 'pion', n: 'cavalier', b: 'fou', r: 'tour', q: 'dame', k: 'roi' }
const feminine = (p: PieceSymbol) => p === 'r' || p === 'q'
const the = (p: PieceSymbol) => `${feminine(p) ? 'la' : 'le'} ${NAME[p]}`
const your = (p: PieceSymbol) => `${feminine(p) ? 'ta' : 'ton'} ${NAME[p]}`
const agree = (p: PieceSymbol, word: string) => word + (feminine(p) ? 'e' : '')
const other = (c: Color): Color => (c === 'w' ? 'b' : 'w')
const capitalize = (s: string) => s[0].toUpperCase() + s.slice(1)

/** Notation française : R (roi), D, T, F, C. */
export const frenchSan = (san: string) =>
  san.replace(/[KQRBN]/g, (c) => ({ K: 'R', Q: 'D', R: 'T', B: 'F', N: 'C' })[c]!)

export function playUci(chess: Chess, uci: string): Move {
  return chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] })
}

interface Target {
  square: Square
  type: PieceSymbol
}

function pieces(chess: Chess, color: Color): Target[] {
  return chess.board().flat().filter((p) => p !== null && p.color === color) as Target[]
}

/** Une pièce est en prise si elle est attaquée sans défense, ou attaquée par une pièce moins chère. */
export function isHanging(chess: Chess, { square, type }: Target, color: Color): boolean {
  if (type === 'k') return false
  const attackers = chess.attackers(square, other(color))
  if (!attackers.length) return false
  if (!chess.attackers(square, color).length) return true
  return Math.min(...attackers.map((s) => VALUE[chess.get(s)!.type])) < VALUE[type]
}

const hangingPieces = (chess: Chess, color: Color) =>
  pieces(chess, color)
    .filter((p) => isHanging(chess, p, color))
    .sort((a, b) => VALUE[b.type] - VALUE[a.type])

/** Cibles d'une fourchette posée en `square` (position après le coup), ou null. */
export function forkTargets(chess: Chess, square: Square): Target[] | null {
  const piece = chess.get(square)
  if (!piece || isHanging(chess, { square, type: piece.type }, piece.color)) return null
  const enemy = other(piece.color)
  const targets = pieces(chess, enemy).filter(
    (t) =>
      chess.attackers(t.square, piece.color).includes(square) &&
      (VALUE[t.type] > VALUE[piece.type] || (t.type !== 'p' && !chess.attackers(t.square, enemy).length)),
  )
  return targets.length >= 2 ? targets.sort((a, b) => VALUE[b.type] - VALUE[a.type]) : null
}

const listTargets = (targets: Target[]) => targets.slice(0, 2).map((t) => the(t.type)).join(' et ')

/** Ce qu'un coup apporte, sous forme de groupes verbaux (« développe le cavalier »). */
export function moveIdeas(fen: string, uci: string): string[] {
  const before = new Chess(fen)
  const after = new Chess(fen)
  const move = playUci(after, uci)
  const self = { square: move.to, type: move.promotion ?? move.piece }
  const ideas: string[] = []

  if (after.isCheckmate()) return ['donne échec et mat']
  if (move.promotion) ideas.push(`transforme le pion en ${NAME[move.promotion]}`)
  if (move.captured) {
    const defended = before.attackers(move.to, other(move.color)).length > 0
    ideas.push(
      `prend ${the(move.captured)}` + (defended || move.isEnPassant() ? '' : `, qui n’était pas ${agree(move.captured, 'défendu')}`),
    )
  }
  const fork = forkTargets(after, move.to)
  if (fork) ideas.push(`fait une fourchette : ${listTargets(fork)} sont attaqués en même temps`)
  else if (after.isCheck()) ideas.push('met le roi adverse en échec')
  if (move.isKingsideCastle() || move.isQueensideCastle()) ideas.push('met le roi à l’abri et active la tour')
  if (before.isCheck()) ideas.push('pare l’échec')
  else if (
    !move.captured &&
    isHanging(before, { square: move.from, type: move.piece }, move.color) &&
    !isHanging(after, self, move.color)
  )
    ideas.push(`met ${the(move.piece)} en sécurité`)

  if (!ideas.length) {
    const homeRank = move.color === 'w' ? '1' : '8'
    if ((move.piece === 'n' || move.piece === 'b') && move.from[1] === homeRank && before.moveNumber() <= 15)
      ideas.push(`développe ${the(move.piece)}`)
    if (move.piece === 'p' && ['d4', 'e4', 'd5', 'e5'].includes(move.to)) ideas.push('occupe le centre')
    if (!isHanging(after, self, move.color)) {
      const threatened = hangingPieces(after, other(move.color)).find(
        (t) => t.type !== 'p' && after.attackers(t.square, move.color).includes(move.to),
      )
      if (threatened) ideas.push(`attaque ${the(threatened.type)} en ${threatened.square}`)
    }
  }
  return ideas
}

const join = (ideas: string[]) =>
  ideas.length < 2 ? (ideas[0] ?? '') : `${ideas.slice(0, -1).join(', ')} et ${ideas.at(-1)}`

/** Chances de gain (0 à 100) à partir d'une évaluation en centipions. */
export const winChance = (cp: number) => 100 / (1 + Math.exp(-0.00368208 * Math.max(-1500, Math.min(1500, cp))))

export type Quality = 'best' | 'good' | 'inaccuracy' | 'mistake' | 'blunder'
export interface Feedback {
  quality: Quality
  title: string
  text: string
  /** Coup conseillé (UCI), si le coup joué n'était pas bon. */
  better?: string
}

const TITLES: Record<Quality, string> = {
  best: 'Excellent coup',
  good: 'Bon coup',
  inaccuracy: 'Imprécision',
  mistake: 'Erreur',
  blunder: 'Grosse erreur',
}

/**
 * Commente le coup du joueur.
 * @param best analyse de la position avant le coup
 * @param reply analyse de la position après le coup (point de vue de l'adversaire)
 */
export function reviewMove(fen: string, uci: string, best: Line[], reply: Line[]): Feedback {
  const after = new Chess(fen)
  const move = playUci(after, uci)
  if (after.isCheckmate())
    return { quality: 'best', title: 'Échec et mat !', text: 'Le roi adverse est attaqué et ne peut plus s’échapper. Bravo !' }

  const top = best[0]
  const score = after.isGameOver() ? 0 : -(reply[0]?.score ?? -top.score)
  const loss = winChance(top.score) - winChance(score)
  const isTop = top.pv[0] === uci
  const quality: Quality =
    isTop || loss < 2 ? 'best' : loss < 5 ? 'good' : loss < 10 ? 'inaccuracy' : loss < 15 ? 'mistake' : 'blunder'
  const good = quality === 'best' || quality === 'good'
  const out: string[] = []

  if (after.isStalemate())
    out.push('C’est pat : l’adversaire n’a plus de coup légal mais n’est pas en échec, donc la partie est nulle.')
  else if (after.isDraw()) out.push('La partie est nulle.')

  if (good) {
    const ideas = moveIdeas(fen, uci)
    if (ideas.length) out.push(`Ce coup ${join(ideas)}.`)
    else if (!out.length) out.push('Ta position reste solide.')
    if (!isTop && top.mate && top.mate > 0) out.push(`Il y avait encore plus rapide : un mat en ${top.mate}.`)
    return { quality, title: TITLES[quality], text: out.join(' ') }
  }

  const threat = reply[0]
  if (threat && !after.isGameOver()) out.push(explainThreat(after, move, threat))
  if (top.mate && top.mate > 0) out.push(`Tu avais un mat en ${top.mate}.`)

  const san = frenchSan(playUci(new Chess(fen), top.pv[0]).san)
  const ideas = moveIdeas(fen, top.pv[0])
  out.push(ideas.length ? `Mieux valait ${san}, qui ${join(ideas)}.` : `Mieux valait ${san}.`)
  return { quality, title: TITLES[quality], text: out.filter(Boolean).join(' '), better: top.pv[0] }
}

/** Explique ce que l'adversaire peut faire après un mauvais coup. */
function explainThreat(after: Chess, move: Move, threat: Line): string {
  const next = new Chess(after.fen())
  const answer = playUci(next, threat.pv[0])
  const san = frenchSan(answer.san)
  if (next.isCheckmate()) return `L’adversaire peut maintenant faire mat avec ${san}.`
  if (threat.mate && threat.mate > 0) return `L’adversaire a maintenant un mat en ${threat.mate}, en commençant par ${san}.`

  if (answer.captured && !answer.isEnPassant()) {
    const lost = answer.captured
    const target = { square: answer.to, type: lost }
    if (isHanging(after, target, move.color)) {
      const undefended = !after.attackers(answer.to, move.color).length
      const reason = undefended
        ? `${feminine(lost) ? 'elle' : 'il'} n’est pas ${agree(lost, 'défendu')}`
        : `${the(answer.piece)} vaut moins que ${the(lost)}`
      return `L’adversaire peut jouer ${san} et prendre ${your(lost)} : ${reason}.`
    }
  }
  const fork = forkTargets(next, answer.to)
  if (fork) return `L’adversaire peut jouer ${san} avec une fourchette : ${listTargets(fork)} sont attaqués en même temps.`
  return `L’adversaire peut répondre ${san} et prendre l’avantage.`
}

/** Commente le coup de l'adversaire et signale les dangers. `fen` est la position avant ce coup. */
export function describeOpponent(fen: string, uci: string): string {
  const after = new Chess(fen)
  const move = playUci(after, uci)
  const san = frenchSan(move.san)
  if (after.isCheckmate()) return `L’adversaire joue ${san} : échec et mat. Reprends ton dernier coup pour chercher une défense.`
  const ideas = moveIdeas(fen, uci)
  const out = [ideas.length ? `L’adversaire joue ${san} : ce coup ${join(ideas)}.` : `L’adversaire joue ${san}.`]
  if (after.isStalemate()) out.push('C’est pat : la partie est nulle.')
  else if (after.isDraw()) out.push('La partie est nulle.')
  else if (after.isCheck()) out.push('Pare l’échec : déplace le roi, bloque ou capture.')
  else {
    const mine = hangingPieces(after, after.turn())[0]
    const free = hangingPieces(after, other(after.turn()))[0]
    if (mine) out.push(`Attention, ${your(mine.type)} en ${mine.square} est en danger.`)
    if (free) out.push(`Regarde ${the(free.type)} adverse en ${free.square} : peux-tu en profiter ?`)
  }
  return out.join(' ')
}

/** Indice en deux temps : d'abord l'idée, puis le coup. */
export function hint(fen: string, best: Line, step: 1 | 2): string {
  const uci = best.pv[0]
  const move = playUci(new Chess(fen), uci)
  if (step === 1) {
    const start = best.mate === 1 ? 'Tu as un mat en un coup. ' : ''
    return `${start}${capitalize(`regarde ${your(move.piece)} en ${move.from}`)} : où serait-${feminine(move.piece) ? 'elle' : 'il'} le plus utile ?`
  }
  const ideas = moveIdeas(fen, uci)
  return `Joue ${frenchSan(move.san)}` + (ideas.length ? ` : ce coup ${join(ideas)}.` : ' : c’est le coup le plus solide ici.')
}
