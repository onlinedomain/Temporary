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
// La version figure aussi dans les adresses : le navigateur garde des fichiers en mémoire, hors
// de portée du service worker, et pourrait sinon mêler un ancien style à une nouvelle page.
const stamped = page.replace('%VERSION%', version).replace(/"\.\/(app\.js|index\.css)"/g, `"./$1?v=${version}"`)
if (stamped.split('?v=').length !== 3) throw new Error('index.html : app.js ou index.css introuvable')
fs.writeFileSync(dir + 'index.html', stamped)
files['index.html'] = sha(stamped)
fs.writeFileSync(dir + 'version.json', JSON.stringify({ version, files }, null, 1) + '\n')
console.log('muscles : version', version)
