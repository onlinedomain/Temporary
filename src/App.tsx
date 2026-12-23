import { useState } from 'react'
import { Lessons } from './Lessons'
import { Play } from './Play'
import { load, save } from './storage'

type Tab = 'lessons' | 'play'

export function App() {
  const [tab, setTab] = useState<Tab>(() => load('tab', 'lessons'))
  function open(next: Tab) {
    setTab(next)
    save('tab', next)
  }
  return (
    <>
      <header>
        <h1>Coach d’échecs</h1>
        <nav>
          <button aria-current={tab === 'lessons' ? 'page' : undefined} onClick={() => open('lessons')}>Apprendre</button>
          <button aria-current={tab === 'play' ? 'page' : undefined} onClick={() => open('play')}>Jouer</button>
        </nav>
      </header>
      <main>{tab === 'play' ? <Play /> : <Lessons />}</main>
      <footer>
        Logiciel libre (GPL-3.0), avec <a href="https://github.com/nmrugg/stockfish.js">Stockfish.js</a>.{' '}
        <a href="https://github.com/onlinedomain/Chess">Code source</a>
      </footer>
    </>
  )
}
