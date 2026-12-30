// Fabrique public/muscles/anatomy.glb et src/muscles/views.json à partir de l'atlas
// Z-Anatomy (CC BY-SA 4.0) empaqueté sur npm. À relancer seulement si data.ts change
// ses maillages ; les fichiers produits sont versionnés.
//
//   npm i --no-save @authorod/svitylo-3d-anatomy-data@1.2.0 @gltf-transform/core \
//     @gltf-transform/extensions @gltf-transform/functions meshoptimizer three-mesh-bvh
//   node scripts/build-muscles-model.mjs
import fs from 'node:fs'
import { Document, NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { meshopt } from '@gltf-transform/functions'
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'
import * as THREE from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { MUSCLES } from '../src/muscles/data.ts'

const ATLAS = process.env.ATLAS ?? 'node_modules/@authorod/svitylo-3d-anatomy-data'
const ROOT = `${ATLAS}/releases/1.2.0/`
const manifest = JSON.parse(fs.readFileSync(ROOT + 'manifest.json', 'utf8'))
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready])
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'meshopt.decoder': MeshoptDecoder,
  'meshopt.encoder': MeshoptEncoder,
})

// ---------- Lecture : chaque sommet porte le numéro de la structure à laquelle il appartient.
const idOf = {}
for (const s of manifest.structures) for (const i of s.meshes ?? []) idOf[i] = s.id
const source = new Map()
for (const chunk of manifest.chunks.filter((c) => c.system === 'muscular' || c.system === 'skeletal')) {
  const doc = await io.read(ROOT + chunk.files.standard.path)
  for (const node of doc.getRoot().listNodes()) {
    for (const prim of node.getMesh()?.listPrimitives() ?? []) {
      const w = node.getWorldMatrix()
      const P = prim.getAttribute('POSITION')
      const F = prim.getAttribute('_ID')
      const maps = new Map()
      const v = [], f = []
      for (const a of prim.getIndices().getArray()) {
        const id = idOf[F.getElement(a, f)[0]]
        if (!source.has(id)) source.set(id, { pos: [], idx: [] })
        if (!maps.has(id)) maps.set(id, new Map())
        const out = source.get(id), map = maps.get(id)
        if (!map.has(a)) {
          map.set(a, out.pos.length / 3)
          P.getElement(a, v)
          for (let k = 0; k < 3; k++) out.pos.push(w[k] * v[0] + w[4 + k] * v[1] + w[8 + k] * v[2] + w[12 + k])
        }
        out.idx.push(map.get(a))
      }
    }
  }
}

/** Soude les sommets confondus et retire les triangles dégénérés. */
function weld({ pos, idx }) {
  const seen = new Map(), p = [], remap = []
  for (let i = 0; i < pos.length / 3; i++) {
    const key = [0, 1, 2].map((k) => Math.round(pos[i * 3 + k] * 2e5)).join()
    if (!seen.has(key)) { seen.set(key, p.length / 3); p.push(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]) }
    remap[i] = seen.get(key)
  }
  const out = []
  for (let i = 0; i < idx.length; i += 3) {
    const [a, b, c] = [remap[idx[i]], remap[idx[i + 1]], remap[idx[i + 2]]]
    if (a !== b && b !== c && a !== c) out.push(a, b, c)
  }
  return { pos: p, idx: out }
}

/** Sépare les faisceaux d'un maillage, du pouce (ou du gros orteil) vers le petit doigt. */
function split({ pos, idx }, fromOutside) {
  const parent = Array.from({ length: pos.length / 3 }, (_, i) => i)
  const find = (a) => { while (parent[a] !== a) a = parent[a] = parent[parent[a]]; return a }
  for (let i = 0; i < idx.length; i += 3) { parent[find(idx[i])] = find(idx[i + 1]); parent[find(idx[i + 1])] = find(idx[i + 2]) }
  const parts = new Map()
  for (let i = 0; i < idx.length; i += 3) {
    const r = find(idx[i])
    if (!parts.has(r)) parts.set(r, [])
    parts.get(r).push(idx[i], idx[i + 1], idx[i + 2])
  }
  const x = (t) => t.reduce((s, i) => s + pos[i * 3], 0) / t.length
  return [...parts.values()].sort((a, b) => (fromOutside ? x(b) - x(a) : x(a) - x(b))).map((t) => ({ pos, idx: t }))
}

// ---------- Choix des pièces : moitié gauche seulement, le site ajoute le miroir.
const SKIP = /fascia[e]?(_|$)(?!latae)|bursa|sheath|retinac|ligament|incus|malleus|stapes|sinus|cells|aponeurosis|tarsus|trochlea|tendinous|linea_alba|septum_of|femoral_intermuscular|iliopectineal/
const plain = (id) => id.replace(/^\w+?\./, '').replace(/_l$/, '').replace(/_muscle(?!s)/g, '')
const pieces = new Map()
const wantSplit = new Set(MUSCLES.flatMap((m) => m.meshes).filter((n) => n.includes('#')).map((n) => n.split('#')[0]))
for (const [id, raw] of source) {
  if (id.endsWith('_r')) continue
  const key = plain(id)
  if (SKIP.test(key)) continue
  const bone = id.startsWith('skeletal.')
  const geo = weld(raw)
  const mirrored = id.endsWith('_l') || key === 'iliocostalis_colli'
  if (wantSplit.has(key)) split(geo, /hand/.test(key)).forEach((g, i) => pieces.set(`${key}#${i + 1}`, { ...weld(g), bone, mirrored }))
  else pieces.set(key, { ...geo, bone, mirrored })
}
const used = new Set()
for (const m of MUSCLES) for (const n of m.meshes) {
  if (!pieces.has(n)) throw new Error(`${m.name} : maillage introuvable « ${n} »`)
  if (used.has(n)) throw new Error(`${n} sert deux fois`)
  used.add(n)
}
console.log('muscles sans nom dans la liste :', [...pieces].filter(([k, p]) => !p.bone && !used.has(k)).map(([k]) => k).join(', '))

// ---------- Simplification : un budget de triangles selon la surface.
for (const [, p] of pieces) {
  const n = p.idx.length / 3
  const cap = p.bone ? 1500 : 2600
  if (n > cap) {
    const pos = new Float32Array(p.pos)
    const [idx] = MeshoptSimplifier.simplify(new Uint32Array(p.idx), pos, 3, cap * 3, 0.01, [])
    Object.assign(p, weld({ pos: p.pos, idx: [...idx] }))
  }
  // Retire les sommets devenus inutiles.
  const keep = new Map(), q = []
  p.idx = p.idx.map((i) => { if (!keep.has(i)) { keep.set(i, q.length / 3); q.push(p.pos[i * 3], p.pos[i * 3 + 1], p.pos[i * 3 + 2]) } return keep.get(i) })
  p.pos = q
}

// ---------- Meilleure vue de chaque muscle.
const solids = []
for (const [key, p] of pieces) for (const side of p.mirrored ? [1, -1] : [1]) {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p.pos.map((v, i) => (i % 3 === 0 ? v * side : v))), 3))
  g.setIndex([...p.idx])
  g.computeBoundingBox()
  solids.push({ key, side, bone: p.bone, bvh: new MeshBVH(g), box: g.boundingBox.clone(), pos: p.pos, idx: p.idx })
}
const LIMB = new Set(['epaule', 'avantbras', 'main', 'cuisse', 'jambe', 'pied'])
const dirs = []
for (const el of [-75, -40, -12, 8, 35, 70]) for (let az = 0; az < 360; az += Math.abs(el) > 60 ? 90 : 30) {
  const e = (el * Math.PI) / 180, a = (az * Math.PI) / 180
  dirs.push({ el, az, v: new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)) })
}
let seed = 7
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const views = {}
for (const m of MUSCLES) {
  // Échantillon de points répartis selon l'aire.
  const tris = []
  let area = 0
  for (const n of m.meshes) {
    const { pos, idx } = pieces.get(n)
    for (let i = 0; i < idx.length; i += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => new THREE.Vector3().fromArray(pos, idx[i + k] * 3))
      const normal = b.clone().sub(a).cross(c.clone().sub(a))
      area += normal.length() / 2
      tris.push({ a, b, c, normal: normal.normalize(), end: area })
    }
  }
  const pts = Array.from({ length: 220 }, () => {
    const t = rnd() * area
    const tri = tris.find((x) => x.end >= t)
    let u = rnd(), v = rnd()
    if (u + v > 1) { u = 1 - u; v = 1 - v }
    return { p: tri.a.clone().addScaledVector(tri.b.clone().sub(tri.a), u).addScaledVector(tri.c.clone().sub(tri.a), v), n: tri.normal }
  })
  const own = new Set(m.meshes)
  const others = solids.filter((s) => !(s.side === 1 && own.has(s.key)) && !(LIMB.has(m.region) && s.side === -1))
  let best
  for (const d of dirs) {
    // Le cadre privilégie les vues de face, de dos ou de côté, à peu près à l'horizontale.
    let facing = 0
    const front = pts.filter((q) => q.n.dot(d.v) > 0.05)
    for (const q of front) facing += q.n.dot(d.v)
    if (front.length < 20) continue
    const hits = new Map()
    let bony = 0
    for (const q of front) {
      const ray = new THREE.Ray(q.p.clone().addScaledVector(d.v, 0.0008), d.v)
      let blocked = false
      for (const s of others) {
        if (!ray.intersectsBox(s.box)) continue
        if (s.bvh.raycastFirst(ray, THREE.DoubleSide)) {
          hits.set(s, (hits.get(s) ?? 0) + 1)
          if (s.bone) blocked = true
        }
      }
      if (blocked) bony++
    }
    const cover = [...hits].filter(([, n]) => n / front.length > 0.04)
    const muscles = cover.filter(([s]) => !s.bone).length
    const el = Math.abs(d.el)
    const score = (facing / pts.length) * (1 - 0.65 * (bony / front.length)) *
      (1 - 0.035 * Math.min(muscles, 14)) * (el > 60 ? 0.62 : el > 30 ? 0.8 : 1) * (d.el < -30 && m.region !== 'pied' ? 0.75 : 1)
    if (!best || score > best.score) best = { score, d, cover, bony: bony / front.length }
  }
  const box = new THREE.Box3()
  for (const n of m.meshes) box.union(solids.find((s) => s.key === n && s.side === 1).box)
  const c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3())
  const tag = (s) => (s.side === 1 ? '' : '-') + s.key
  views[m.id] = {
    az: best.d.az, el: best.d.el,
    c: c.toArray().map((x) => +x.toFixed(4)), r: +(s.length() / 2).toFixed(4),
    hide: best.cover.filter(([x]) => !x.bone).map(([x]) => tag(x)),
    ghost: best.cover.filter(([x]) => x.bone).map(([x]) => tag(x)),
  }
  if (process.env.VERBOSE) console.log(m.name, best.d.az, best.d.el, best.score.toFixed(2), 'os', best.bony.toFixed(2), 'cache', views[m.id].hide.length)
}

// ---------- Écriture.
const doc = new Document()
const buffer = doc.createBuffer(), scene = doc.createScene()
let total = 0
for (const [key, p] of pieces) {
  total += p.idx.length / 3
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p.pos), 3))
  g.setIndex(p.idx)
  g.computeVertexNormals()
  const prim = doc.createPrimitive()
    .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(new Float32Array(p.pos)).setBuffer(buffer))
    .setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(g.attributes.normal.array).setBuffer(buffer))
    .setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint32Array(p.idx)).setBuffer(buffer))
  scene.addChild(doc.createNode(key).setMesh(doc.createMesh(key).addPrimitive(prim)).setExtras({ key, bone: p.bone, mirrored: p.mirrored }))
}
doc.getRoot().getAsset().copyright = 'Z-Anatomy, CC BY-SA 4.0, d’après BodyParts3D © DBCLS'
await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'high', quantizePosition: 14, quantizeNormal: 8 }))
fs.mkdirSync('public/muscles', { recursive: true })
await io.write('public/muscles/anatomy.glb', doc)
fs.writeFileSync('src/muscles/views.json', JSON.stringify(views).replaceAll('},"', '},\n"') + '\n')
console.log(pieces.size, 'pièces,', total, 'triangles,', (fs.statSync('public/muscles/anatomy.glb').size / 1e6).toFixed(1), 'Mo')
