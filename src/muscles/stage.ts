// La scène 3D : un seul modèle pour tout le site, redessiné seulement quand il change.
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import type { Muscle, RegionId } from './data'
import { VIEWS } from './quiz'

export type Shot =
  | { kind: 'body'; highlight: Muscle[] }
  | { kind: 'muscle'; muscle: Muscle; isolate: boolean; wide: boolean }

interface Piece { key: string; bone: boolean; tendon: boolean; mirror: boolean; mesh: THREE.Mesh }

const LIMBS = new Set<RegionId>(['epaule', 'avantbras', 'main', 'cuisse', 'jambe', 'pied'])
/** Hauteur laissée aux boutons, en bas de la scène. */
const TOOLS = 60
const BODY = { center: new THREE.Vector3(0, 0.87, 0.03), radius: 0.88 }

const matte = (color: string, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0, side: THREE.DoubleSide, ...extra })

export class Stage {
  /** À chaque image : position à l'écran du muscle demandé, et bord droit de la zone libre. */
  onMarker: ((x: number, y: number, right: number) => void) | null = null
  private anchor: THREE.Vector3 | null = null
  private platform = new THREE.Group()
  private scan: THREE.Mesh
  private scanStart = 0
  private renderer: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private camera = new THREE.PerspectiveCamera(28, 1, 0.005, 20)
  private controls: OrbitControls
  private pieces: Piece[] = []
  private shot: Shot | null = null
  private frame = 0
  private flight: (() => boolean) | null = null
  private observer: ResizeObserver
  private disposed = false
  private materials = {
    muscle: matte('#7d9fac'),
    bone: matte('#dbe6e8'),
    tendon: matte('#b9ccd2'),
    ghost: matte('#a9dbe6', { transparent: true, opacity: 0.14, depthWrite: false }),
    target: matte('#ff4a2b', { roughness: 0.5, emissive: '#c22408', emissiveIntensity: 0.45 }),
    light: new THREE.MeshBasicMaterial({ color: '#62d3e4', transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false }),
  }

  constructor(private host: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    host.appendChild(this.renderer.domElement)

    const key = new THREE.DirectionalLight('#fff6ea', 2.1)
    key.position.set(-0.6, 0.9, 1)
    const rim = new THREE.DirectionalLight('#4fd6ea', 2.4)
    rim.position.set(1.2, 0.5, -0.9)
    this.camera.add(key, rim)

    // Le socle lumineux et l'anneau qui balaie le corps à l'ouverture.
    const ring = (inner: number, outer: number) => {
      const mesh = new THREE.Mesh(new THREE.RingGeometry(inner, outer, 96), this.materials.light)
      mesh.rotation.x = -Math.PI / 2
      return mesh
    }
    this.platform.add(ring(0.36, 0.364), ring(0.3, 0.302), ring(0.41, 0.425))
    this.scan = ring(0.38, 0.39)
    this.scan.visible = false
    this.scene.add(this.camera, this.platform, this.scan, new THREE.HemisphereLight('#e3f6fb', '#6b93a1', 1.4))

    this.controls = new OrbitControls(this.camera, this.renderer.domElement)
    this.controls.enablePan = false
    this.controls.addEventListener('change', this.draw)
    this.controls.addEventListener('start', () => (this.flight = null))

    this.observer = new ResizeObserver(() => this.resize())
    this.observer.observe(host)
    this.resize()
  }

  async load(url: string, onProgress: (ratio: number) => void) {
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    const gltf = await loader.loadAsync(url, (e) => e.total && onProgress(Math.min(1, e.loaded / e.total)))
    if (this.disposed) return
    const left = gltf.scene
    const right = new THREE.Group()
    right.scale.x = -1
    left.updateMatrixWorld(true)
    left.traverse((o) => {
      const { key, bone, mirrored } = o.userData as { key?: string; bone: boolean; mirrored: boolean }
      if (!(o instanceof THREE.Mesh) || !key) return
      const tendon = /tendon|tract/.test(key)
      this.pieces.push({ key, bone, tendon, mirror: false, mesh: o })
      if (mirrored) {
        const copy = o.clone()
        o.matrixWorld.decompose(copy.position, copy.quaternion, copy.scale)
        right.add(copy)
        this.pieces.push({ key, bone, tendon, mirror: true, mesh: copy })
      }
    })
    this.scene.add(left, right)
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) this.scanStart = performance.now()
    this.recenter() // la caméra n’a pas encore été placée
  }

  show(shot: Shot) {
    const previous = this.shot
    this.shot = shot
    if (!this.pieces.length) return
    const targets = new Set((shot.kind === 'body' ? shot.highlight : [shot.muscle]).flatMap((m) => m.meshes))

    this.platform.visible = shot.kind === 'body' || shot.wide
    this.anchor = shot.kind === 'muscle' ? this.anchorOf(shot.muscle) : null
    if (shot.kind === 'body') {
      // Vue d'ensemble : on écarte ce qui cacherait les muscles montrés, les os restent.
      const only = targets.size > 0
      for (const p of this.pieces) {
        p.mesh.visible = p.bone || !only || targets.has(p.key)
        p.mesh.material = targets.has(p.key) ? this.materials.target : this.base(p)
      }
      const back = shot.highlight[0]?.region === 'dos'
      if (previous?.kind !== 'body' || back !== (previous.highlight[0]?.region === 'dos')) {
        this.fly(BODY.center, BODY.radius, back ? 205 : 22, 4)
      }
    } else {
      const { muscle, isolate, wide } = shot
      const view = VIEWS[muscle.id]
      const oneSide = LIMBS.has(muscle.region) && !wide
      const hidden = new Set(view.hide.map((k) => k.replace(/^-/, '')))
      const ghosts = new Set(view.ghost.map((k) => k.replace(/^-/, '')))
      const ownMirrorInTheWay = muscle.meshes.some((k) => view.hide.includes('-' + k))
      for (const p of this.pieces) {
        const target = targets.has(p.key)
        if (target) {
          p.mesh.visible = !p.mirror || (!oneSide && !ownMirrorInTheWay)
          p.mesh.material = this.materials.target
          continue
        }
        p.mesh.visible = !(p.mirror && oneSide) && (p.bone || (!isolate && !hidden.has(p.key)))
        p.mesh.material = p.bone && ghosts.has(p.key) ? this.materials.ghost : this.base(p)
      }
      const sameCamera = previous?.kind === 'muscle' && previous.muscle === muscle && previous.wide === wide
      if (!sameCamera) {
        if (wide) this.fly(BODY.center, BODY.radius, view.az, view.el)
        else this.fly(new THREE.Vector3().fromArray(view.c), Math.max(view.r * 1.3, 0.035), view.az, view.el)
      }
    }
    this.draw()
  }

  recenter() {
    const shot = this.shot
    this.shot = null
    if (shot) this.show(shot)
  }

  /** Le milieu des sommets les plus proches du centre : le repère tombe dans l'épaisseur du muscle. */
  private anchorOf(muscle: Muscle) {
    const center = new THREE.Vector3().fromArray(VIEWS[muscle.id].c)
    const points: { v: THREE.Vector3; d: number }[] = []
    for (const p of this.pieces) {
      if (p.mirror || !muscle.meshes.includes(p.key)) continue
      const position = p.mesh.geometry.getAttribute('position')
      for (let i = 0; i < position.count; i++) {
        const v = new THREE.Vector3().fromBufferAttribute(position, i).applyMatrix4(p.mesh.matrixWorld)
        points.push({ v, d: v.distanceToSquared(center) })
      }
    }
    const near = points.sort((a, b) => a.d - b.d).slice(0, 16)
    return near.reduce((sum, p) => sum.add(p.v), new THREE.Vector3()).divideScalar(near.length)
  }

  /** Largeur couverte par les panneaux posés sur la scène, de chaque côté. */
  private side() {
    return parseFloat(getComputedStyle(this.host).getPropertyValue('--side')) || 0
  }

  private base(p: Piece) {
    return p.bone ? this.materials.bone : p.tendon ? this.materials.tendon : this.materials.muscle
  }

  private fly(center: THREE.Vector3, radius: number, az: number, el: number) {
    const { clientWidth: w, clientHeight: h } = this.host
    const slope = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2))
    const fit = Math.atan(slope * Math.min(Math.max(h - TOOLS, 1), Math.max(w - 2 * this.side(), 1)) / Math.max(h, 1))
    const distance = radius / Math.sin(fit)
    const to = new THREE.Spherical(distance, THREE.MathUtils.degToRad(90 - el), THREE.MathUtils.degToRad(az))
    const place = (target: THREE.Vector3, s: THREE.Spherical) => {
      this.controls.target.copy(target)
      this.camera.position.setFromSpherical(s).add(target)
      this.camera.near = s.radius / 60
      this.camera.far = s.radius + 4
      this.camera.updateProjectionMatrix()
      this.controls.minDistance = Math.min(radius, s.radius)
      this.controls.maxDistance = Math.max(7, s.radius)
      this.controls.update()
    }
    const from = new THREE.Spherical().setFromVector3(this.camera.position.clone().sub(this.controls.target))
    const start = this.controls.target.clone()
    if (from.radius < 0.001 || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.flight = null
      place(center, to)
      return
    }
    // Chemin le plus court autour du corps.
    const turn = THREE.MathUtils.euclideanModulo(to.theta - from.theta + Math.PI, Math.PI * 2) - Math.PI
    const began = performance.now()
    this.flight = () => {
      const t = Math.min(1, (performance.now() - began) / 650)
      const k = 1 - (1 - t) ** 3
      place(start.clone().lerp(center, k), new THREE.Spherical(
        from.radius * (to.radius / from.radius) ** k,
        from.phi + (to.phi - from.phi) * k,
        from.theta + turn * k,
      ))
      return t < 1
    }
    this.draw()
  }

  private resize() {
    const { clientWidth: w, clientHeight: h } = this.host
    if (!w || !h) return
    this.renderer.setSize(w, h, false)
    this.camera.aspect = w / h
    this.camera.setViewOffset(w, h, 0, TOOLS / 2, w, h)
    this.recenter()
  }

  private draw = () => {
    if (this.frame || this.disposed) return
    this.frame = requestAnimationFrame(() => {
      this.frame = 0
      if (this.flight && !this.flight()) this.flight = null
      const t = this.scanStart ? (performance.now() - this.scanStart) / 1800 : 1
      this.scan.visible = t < 1 && this.shot?.kind === 'body'
      this.scan.position.y = t * 1.76
      if (t >= 1) this.scanStart = 0
      this.renderer.render(this.scene, this.camera)
      if (this.anchor && this.onMarker) {
        const { clientWidth: w, clientHeight: h } = this.host
        const at = this.anchor.clone().project(this.camera)
        const x = ((at.x + 1) / 2) * w
        this.onMarker(x, ((1 - at.y) / 2) * h, w - this.side())
      }
      if (this.flight || this.scanStart) this.draw()
    })
  }

  dispose() {
    this.disposed = true
    cancelAnimationFrame(this.frame)
    this.observer.disconnect()
    this.controls.dispose()
    for (const p of this.pieces) p.mesh.geometry.dispose()
    for (const o of [this.scan, ...this.platform.children]) (o as THREE.Mesh).geometry.dispose()
    for (const m of Object.values(this.materials)) m.dispose()
    this.renderer.dispose()
    this.renderer.domElement.remove()
  }
}
