import { describe, expect, it } from 'vitest'
import { MUSCLES, REGIONS } from './data'
import { BY_ID, VIEWS, choicesFor, isCorrect } from './quiz'

const m = (id: string) => BY_ID.get(id)!

describe('liste des muscles', () => {
  it('contient 208 muscles distincts, chacun avec sa vue 3D', () => {
    expect(MUSCLES).toHaveLength(208)
    expect(BY_ID.size).toBe(208)
    for (const x of MUSCLES) {
      expect(VIEWS[x.id], x.name).toBeDefined()
      expect(x.role && x.latin, x.name).toBeTruthy()
    }
  })
  it('a au moins quatre muscles par région', () => {
    for (const r of REGIONS) expect(MUSCLES.filter((x) => x.region === r.id).length).toBeGreaterThanOrEqual(4)
  })
})

describe('choix proposés', () => {
  it('donne quatre noms différents dont le bon', () => {
    for (const x of MUSCLES) {
      const c = choicesFor(x)
      expect(new Set(c.map((y) => y.name)).size).toBe(4)
      expect(c).toContain(x)
    }
  })
})

describe('réponse écrite', () => {
  it('accepte chaque nom, et le refuse pour tout autre muscle', () => {
    for (const x of MUSCLES) {
      for (const y of MUSCLES) expect(isCorrect(x.name, y), `${x.name} / ${y.name}`).toBe(x === y)
    }
  })
  it('ignore accents, articles, traits d’union et petites fautes', () => {
    expect(isCorrect('le trapeze', m('trapeze'))).toBe(true)
    expect(isCorrect('iliocostal du thorax', m('ilio-costal-du-thorax'))).toBe(true)
    expect(isCorrect('gastrocnemiem', m('gastrocnemien'))).toBe(true)
    expect(isCorrect('premier lombrical de la main', m('1er-lombrical-de-la-main'))).toBe(true)
  })
  it('accepte les anciens noms et le latin', () => {
    expect(isCorrect('couturier', m('sartorius'))).toBe(true)
    expect(isCorrect('gluteus maximus', m('grand-fessier'))).toBe(true)
  })
  it('refuse les confusions et les réponses vides', () => {
    expect(isCorrect('abducteur de l’hallux', m('adducteur-de-l-hallux'))).toBe(false)
    expect(isCorrect('petit rond', m('grand-rond'))).toBe(false)
    expect(isCorrect('', m('trapeze'))).toBe(false)
    expect(isCorrect('fessier', m('grand-fessier'))).toBe(false)
  })
})
