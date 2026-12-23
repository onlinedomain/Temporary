/** localStorage peut être bloqué (navigation privée) : l'app doit alors continuer sans sauvegarde. */
export function load<T>(key: string, fallback: T): T {
  try {
    return (JSON.parse(localStorage.getItem(`echecs:${key}`) ?? 'null') as T) ?? fallback
  } catch {
    return fallback
  }
}
export function save(key: string, value: unknown) {
  try {
    localStorage.setItem(`echecs:${key}`, JSON.stringify(value))
  } catch {
    /* pas de sauvegarde possible */
  }
}
