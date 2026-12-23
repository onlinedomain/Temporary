import { Chess } from 'chess.js'
import { describe, expect, it } from 'vitest'
import { describeOpponent, forkTargets, frenchSan, hint, moveIdeas, reviewMove } from './coach'
import { parseInfo, pickMove, type Line } from './engine'
import { LESSONS } from './lessons-data'

const line = (score: number, pv: string, mate?: number): Line => ({ score, pv: pv.split(' '), mate })

describe('leçons', () => {
  for (const lesson of LESSONS)
    lesson.steps.forEach((step, i) =>
      it(`${lesson.title}, exercice ${i + 1} : solution jouable`, () => {
        const chess = new Chess(step.fen)
        const legal = chess.moves()
        if (step.accept === 'mate') expect(legal.some((m) => m.endsWith('#'))).toBe(true)
        else expect(step.accept.some((m) => legal.includes(m))).toBe(true)
      }),
    )
})

describe('moteur', () => {
  it('lit les évaluations UCI', () => {
    expect(parseInfo('info depth 8 seldepth 9 multipv 2 score cp -35 nodes 10 pv e7e5 g1f3')).toEqual({
      index: 1, line: { score: -35, mate: undefined, pv: ['e7e5', 'g1f3'] },
    })
    expect(parseInfo('info depth 8 multipv 1 score mate -2 nodes 1 pv a7a6')!.line).toMatchObject({ mate: -2, score: -9998 })
    expect(parseInfo('info depth 8 currmove e2e4')).toBeNull()
  })
  it('joue le meilleur coup sans température, et peut se tromper avec', () => {
    const lines = [line(50, 'e2e4'), line(-100, 'a2a3')]
    expect(pickMove(lines, 0)).toBe('e2e4')
    expect(pickMove(lines, 200, () => 0.99)).toBe('a2a3')
  })
})

describe('coach', () => {
  it('traduit la notation', () => {
    expect(frenchSan('Nxf3+')).toBe('Cxf3+')
    expect(frenchSan('O-O')).toBe('O-O')
    expect(frenchSan('bxa8=Q#')).toBe('bxa8=D#')
  })
  it('repère une fourchette', () => {
    expect(forkTargets(new Chess('r3k3/2N5/8/8/8/8/8/4K3 b - - 0 1'), 'c7')?.map((t) => t.type)).toEqual(['k', 'r'])
    expect(moveIdeas('r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1', 'b5c7')[0]).toContain('fourchette')
  })
  it('explique une pièce laissée en prise', () => {
    const f = reviewMove('4k3/8/8/2p5/8/8/8/3QK3 w - - 0 1', 'd1d4', [line(900, 'd1d5')], [line(500, 'c5d4')])
    expect(f.quality).toBe('blunder')
    expect(f.text).toContain('prendre ta dame : elle n’est pas défendue')
  })
  it('signale un mat manqué et un mat donné', () => {
    const fen = '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1'
    const best = [line(9999, 'd1d8', 1)]
    expect(reviewMove(fen, 'd1d8', best, []).title).toBe('Échec et mat !')
    expect(reviewMove(fen, 'h2h3', best, [line(0, 'h7h6')]).text).toContain('Tu avais un mat en 1')
  })
  it('traite le pat comme une erreur quand on gagnait', () => {
    const f = reviewMove('7k/8/6K1/8/8/8/8/5Q2 w - - 0 1', 'f1f7', [line(9999, 'f1f8', 1)], [])
    expect(f.quality).toBe('blunder')
    expect(f.text).toContain('pat')
  })
  it('prévient du danger après le coup adverse', () => {
    expect(describeOpponent('4k3/8/8/2p5/3N4/8/8/4K3 b - - 0 1', 'e8e7')).toContain('ton cavalier en d4 est en danger')
  })
  it('donne un indice progressif', () => {
    const start = new Chess().fen()
    expect(hint(start, line(30, 'g1f3'), 1)).not.toContain('Cf3')
    expect(hint(start, line(30, 'g1f3'), 2)).toContain('Joue Cf3 : ce coup développe le cavalier.')
  })
})
