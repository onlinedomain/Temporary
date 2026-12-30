// Après la compilation : inscrit la version dans index.html et liste les fichiers avec leur
// empreinte dans version.json, que lit le service worker (muscles/sw.js).
import { createHash } from 'node:crypto'
import fs from 'node:fs'

const dir = 'muscles/'
const sha = (data) => createHash('sha256').update(data).digest('hex')
const names = fs.readdirSync(dir).filter((f) => !['sw.js', 'version.json', 'LICENSE.md'].includes(f)).sort()
const files = Object.fromEntries(names.map((f) => [f, sha(fs.readFileSync(dir + f))]))
const version = sha(JSON.stringify(files)).slice(0, 12)

const page = fs.readFileSync(dir + 'index.html', 'utf8')
if (!page.includes('%VERSION%')) throw new Error('index.html : marque %VERSION% introuvable')
const stamped = page.replace('%VERSION%', version)
fs.writeFileSync(dir + 'index.html', stamped)
files['index.html'] = sha(stamped)
fs.writeFileSync(dir + 'version.json', JSON.stringify({ version, files }, null, 1) + '\n')
console.log('muscles : version', version)
