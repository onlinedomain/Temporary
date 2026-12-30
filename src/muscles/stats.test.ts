import { expect, it } from 'vitest'
import { EMPTY, lastWeek, record } from './stats'

it('compte les réponses, la série et le record', () => {
  const s = [true, true, false, true].reduce((acc, r) => record(acc, r), EMPTY)
  expect(s).toMatchObject({ answers: 4, right: 3, streak: 1, best: 2 })
})
it('range les réponses par jour, y compris au changement de mois', () => {
  const s = record(record(EMPTY, true, new Date(2026, 11, 30, 23)), false, new Date(2027, 0, 2, 1))
  const week = lastWeek(s, new Date(2027, 0, 2, 12))
  expect(week.map((d) => [d.right, d.answers])).toEqual([[0, 0], [0, 0], [0, 0], [1, 1], [0, 0], [0, 0], [0, 1]])
})
