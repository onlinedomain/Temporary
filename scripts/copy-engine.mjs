// Copie le moteur Stockfish (version légère, sans multi-thread) dans public/engine.
import { copyFileSync, mkdirSync } from 'node:fs'
const src = new URL('../node_modules/stockfish/', import.meta.url)
const out = new URL('../public/engine/', import.meta.url)
mkdirSync(out, { recursive: true })
for (const ext of ['js', 'wasm']) {
  copyFileSync(new URL(`bin/stockfish-19-lite-single.${ext}`, src), new URL(`stockfish-19-lite-single.${ext}`, out))
}
copyFileSync(new URL('Copying.txt', src), new URL('LICENSE.txt', out))
