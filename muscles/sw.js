// Service worker de l'app des muscles.
//
// À chaque ouverture, il lit version.json sur le réseau AVANT de rendre la page. Si la version
// a changé, il télécharge tous les fichiers, contrôle leur empreinte, puis bascule d'un bloc :
// jamais d'ancien et de nouveau mélangés. Sans réseau, il rend la dernière version complète.
const META = 'muscles-meta'
const PREFIX = 'muscles-v-'
const WAIT = 5000 // au-delà, le réseau est considéré comme absent

const url = (path) => new URL(path, self.registration.scope).href
const hex = (buffer) => [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, '0')).join('')

async function activeVersion() {
  const saved = await (await caches.open(META)).match(url('active'))
  const version = saved && (await saved.text())
  return version && (await caches.has(PREFIX + version)) ? version : null
}

async function download({ version, files }) {
  const name = PREFIX + version
  await caches.delete(name) // reste éventuel d'un téléchargement interrompu
  const cache = await caches.open(name)
  try {
    await Promise.all(Object.entries(files).map(async ([path, hash]) => {
      const response = await fetch(url(path), { cache: 'no-cache' })
      if (!response.ok) throw new Error(`${path} : ${response.status}`)
      const body = await response.clone().arrayBuffer()
      if (hex(await crypto.subtle.digest('SHA-256', body)) !== hash) throw new Error(`${path} : pas la bonne version`)
      await cache.put(url(path), response)
    }))
  } catch (error) {
    await caches.delete(name)
    throw error
  }
  await (await caches.open(META)).put(url('active'), new Response(version))
  for (const key of await caches.keys()) if (key.startsWith(PREFIX) && key !== name) await caches.delete(key)
}

let running = null
/** Une seule vérification à la fois, même si plusieurs onglets s'ouvrent. */
function update() {
  running ??= (async () => {
    const response = await fetch(url('version.json'), { cache: 'no-store', signal: AbortSignal.timeout(WAIT) })
    if (!response.ok) throw new Error(`version.json : ${response.status}`)
    const latest = await response.json()
    if (latest.version !== (await activeVersion())) await download(latest)
  })().finally(() => (running = null))
  return running
}

async function fromCache(path) {
  const version = await activeVersion()
  return version ? (await caches.open(PREFIX + version)).match(url(path)) : undefined
}

async function openPage(request) {
  try {
    await update()
  } catch {
    // Hors ligne ou publication en cours : on garde la dernière version complète.
  }
  return (await fromCache('index.html')) ?? fetch(request, { cache: 'no-cache' })
}

self.addEventListener('install', (event) => {
  event.waitUntil(update().catch(() => {}).then(() => self.skipWaiting()))
})
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))
self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return
  const path = new URL(request.url).pathname.slice(new URL(self.registration.scope).pathname.length)
  if (path === 'version.json' || path === 'sw.js') return
  if (request.mode === 'navigate' && (path === '' || path === 'index.html')) event.respondWith(openPage(request))
  else event.respondWith(fromCache(path).then((hit) => hit ?? fetch(request)))
})
