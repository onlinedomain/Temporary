import { useEffect, useRef, useState } from 'react'
import { Stage, type Shot } from './stage'

export function Viewer({ shot, children }: { shot: Shot; children?: React.ReactNode }) {
  const host = useRef<HTMLDivElement>(null)
  const stage = useRef<Stage | null>(null)
  const latest = useRef(shot)
  const [state, setState] = useState<'loading' | 'ready' | 'no-webgl' | 'failed'>('loading')
  const [ratio, setRatio] = useState(0)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let current: Stage
    setState('loading')
    try {
      current = new Stage(host.current!)
    } catch {
      setState('no-webgl')
      return
    }
    let alive = true
    stage.current = current
    current.show(latest.current)
    current.load(new URL('anatomy.glb', document.baseURI).href, (r) => alive && setRatio(r)).then(
      () => alive && setState('ready'),
      () => alive && setState('failed'),
    )
    return () => {
      alive = false
      stage.current = null
      current.dispose()
    }
  }, [attempt])

  useEffect(() => {
    latest.current = shot
    stage.current?.show(shot)
  }, [shot])

  return (
    <section className="stage" aria-label="Modèle 3D du corps" data-state={state}>
      <div ref={host} className="canvas" />
      {state === 'loading' && (
        <p className="stage-note" role="status">
          Chargement du corps en 3D… {Math.round(ratio * 100)} %
        </p>
      )}
      {state === 'no-webgl' && (
        <p className="stage-note">Ce navigateur n’affiche pas la 3D. Active l’accélération graphique ou essaie un autre navigateur.</p>
      )}
      {state === 'failed' && (
        <p className="stage-note">
          Le modèle 3D n’a pas pu être chargé. Vérifie ta connexion.{' '}
          <button className="btn" onClick={() => setAttempt(attempt + 1)}>Réessayer</button>
        </p>
      )}
      {state === 'ready' && (
        <div className="stage-tools">
          {children}
          <button onClick={() => stage.current?.recenter()}>Recentrer</button>
        </div>
      )}
    </section>
  )
}
