import { useEffect, useState } from 'react'

interface InstallEvent extends Event { prompt(): Promise<void> }

/** Version de la page affichée, inscrite dans index.html par scripts/stamp-muscles.mjs. */
export const running = document.querySelector<HTMLMetaElement>('meta[name="app-version"]')?.content ?? ''
const installed = () =>
  matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true

export function registerWorker() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  // updateViaCache « none » : sw.js lui-même n'est jamais lu dans le cache du navigateur.
  addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).catch(() => {})
  })
}

/**
 * Une app installée reste souvent ouverte en arrière-plan, sans recharger sa page. On revérifie
 * donc la version à chaque retour, et on recharge dès que `idle` est vrai (jamais en plein quiz).
 */
export function useUpdates(idle: boolean) {
  const [stale, setStale] = useState(false)
  useEffect(() => {
    if (!import.meta.env.PROD) return
    const check = async () => {
      if (document.visibilityState !== 'visible') return
      try {
        const { version } = await (await fetch('./version.json', { cache: 'no-store' })).json()
        // Un seul rechargement par version, au cas où la publication serait encore en cours.
        if (version !== running && sessionStorage.getItem('muscles.reloaded') !== version) {
          sessionStorage.setItem('muscles.reloaded', version)
          setStale(true)
        }
      } catch {
        // Hors ligne : on réessaiera au prochain retour.
      }
    }
    document.addEventListener('visibilitychange', check)
    return () => document.removeEventListener('visibilitychange', check)
  }, [])
  useEffect(() => {
    if (stale && idle) location.reload()
  }, [stale, idle])
}

let pending: InstallEvent | null = null
const listeners = new Set<() => void>()
const changed = () => listeners.forEach((f) => f())
addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  pending = e as InstallEvent
  changed()
})
addEventListener('appinstalled', () => {
  pending = null
  changed()
})

/** « button » : Android et ordinateur ; « ios » : installation à la main par le menu Partager. */
export function useInstall() {
  const [, refresh] = useState(0)
  useEffect(() => {
    const f = () => refresh((n) => n + 1)
    listeners.add(f)
    return () => void listeners.delete(f)
  }, [])
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  const kind = installed() ? null : pending ? 'button' : ios ? 'ios' : null
  const install = async () => {
    const event = pending
    pending = null
    await event?.prompt()
    changed()
  }
  return { kind, install } as const
}
