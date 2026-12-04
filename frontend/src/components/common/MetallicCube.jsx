import { useEffect, useRef } from 'react'
import { animate } from 'framer-motion'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { getGlassTransitionMode } from '../../utils/captureViewportSurface'

const POLISHED_METAL_MATCAP =
  'https://framerusercontent.com/images/Wkm2ineJ1Md7Xb1oyjF6dqbAw.png'

const RUBIK_COLORS = [
  '#B71234',
  '#FF5800',
  '#FFFFFF',
  '#FFD500',
  '#009B48',
  '#0046AD',
]

const SHADING = 0.5
const PERSPECTIVE = 0.15

const DEFAULTS = {
  colorMode: 'metallic',
  colors: RUBIK_COLORS,
  tint: '#ffffff',
  cubeGrid: 3,
  gap: 1,
  rotation: { x: 0, y: 11, z: 0 },
  transition: {
    type: 'spring',
    stiffness: 200,
    damping: 20,
    mass: 1,
  },
  sizePercent: 95,
  dragSensitivity: 3,
}

const FACE_AXIS = [
  [1, 0, 0],
  [-1, 0, 0],
  [0, 1, 0],
  [0, -1, 0],
  [0, 0, 1],
  [0, 0, -1],
]

const BLANK_COLOR = '#000000'
const ROUND_SHARE = 0.0735
const ROUND_SEGMENTS = 3
const AXIS_NAMES = ['x', 'y', 'z']

function clampGrid(n) {
  return Math.max(2, Math.min(8, Math.round(n)))
}

function clampSpin(v) {
  if (typeof v !== 'number' || !Number.isFinite(v)) return 0
  return Math.max(-12, Math.min(12, v))
}

function centreOf(i, grid) {
  return -1 + (2 * i + 1) / grid
}

function centreIndex(c, grid) {
  return Math.max(0, Math.min(grid - 1, Math.round((c * grid + grid - 1) / 2)))
}

function snapCentre(c, grid) {
  return centreOf(centreIndex(c, grid), grid)
}

let matcapTexture = null
let matcapPending = null

function loadMatcap() {
  if (matcapTexture) return Promise.resolve(matcapTexture)
  if (matcapPending) return matcapPending
  matcapPending = new Promise((resolve) => {
    const loader = new THREE.TextureLoader()
    loader.setCrossOrigin('anonymous')
    loader.load(
      POLISHED_METAL_MATCAP,
      (texture) => {
        texture.colorSpace = THREE.SRGBColorSpace
        matcapTexture = texture
        resolve(texture)
      },
      undefined,
      () => resolve(null)
    )
  })
  return matcapPending
}

class MetallicCubeScene {
  constructor(container, cfg, isStatic = false) {
    this.container = container
    this.cfg = cfg
    this.isStatic = isStatic

    this.scene = new THREE.Scene()
    this.camera = new THREE.PerspectiveCamera(30, 1, 0.1, 2000)
    this.group = new THREE.Group()
    this.ambient = new THREE.AmbientLight(0xffffff, 1)
    this.key = new THREE.DirectionalLight(0xffffff, 0)

    this.cubies = []
    this.geometries = []

    this.pivot = new THREE.Group()
    this.turn = null
    this.turnTarget = 0
    this.turnControls = null
    this.lastMove = null

    this.ax = 0.5
    this.ay = 0.6
    this.az = 0

    this.isDragging = false
    this.lastMouseX = 0
    this.lastMouseY = 0

    this.width = 0
    this.height = 0
    this.frameId = 0
    this.lastT = 0
    this.inView = true
    this.disposed = false
    this.disposeEvents = () => {}

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
    })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    const el = this.renderer.domElement
    el.style.position = 'absolute'
    el.style.inset = '0'
    el.style.width = '100%'
    el.style.height = '100%'
    el.style.cursor = isStatic ? 'default' : 'grab'
    el.style.touchAction = 'none'
    container.appendChild(el)

    this.matcapMaterial = new THREE.MeshMatcapMaterial({
      color: new THREE.Color(cfg.tint || '#ffffff'),
    })
    this.stickerMaterial = new THREE.MeshLambertMaterial({
      vertexColors: true,
    })

    this.key.position.set(0.4, 0.7, 1)
    this.camera.add(this.key)
    this.scene.add(this.ambient, this.camera, this.group)
    this.group.add(this.pivot)

    this.build()
    this.applyShading()
    if (!this.isStatic) this.bindEvents()
    if (cfg.colorMode !== 'custom') this.ensureMatcap()
  }

  ensureMatcap() {
    if (this.matcapMaterial.matcap) return
    loadMatcap().then((t) => {
      if (this.disposed || !t) return
      this.matcapMaterial.matcap = t
      this.matcapMaterial.needsUpdate = true
      if (this.isStatic) {
        this.group.rotation.set(this.ax, this.ay, this.az)
        this.renderer.render(this.scene, this.camera)
      }
    })
  }

  build() {
    this.clearCubies()
    const grid = clampGrid(this.cfg.cubeGrid)
    const gap = Math.max(0, Math.min(20, Math.round(this.cfg.gap)))
    const side = (2 / grid) * (1 - gap / 100)
    const radius = side * ROUND_SHARE
    const material = this.material()

    for (let i = 0; i < grid; i += 1) {
      for (let j = 0; j < grid; j += 1) {
        for (let k = 0; k < grid; k += 1) {
          const onShell =
            i === 0 ||
            i === grid - 1 ||
            j === 0 ||
            j === grid - 1 ||
            k === 0 ||
            k === grid - 1
          if (!onShell) continue

          const geometry = new RoundedBoxGeometry(
            side,
            side,
            side,
            ROUND_SEGMENTS,
            radius
          )
          this.geometries.push(geometry)
          const mesh = new THREE.Mesh(geometry, material)
          mesh.position.set(
            centreOf(i, grid),
            centreOf(j, grid),
            centreOf(k, grid)
          )
          mesh.userData.outer = [
            i === grid - 1,
            i === 0,
            j === grid - 1,
            j === 0,
            k === grid - 1,
            k === 0,
          ]
          this.group.add(mesh)
          this.cubies.push(mesh)
        }
      }
    }

    this.applyStickers()
    this.stopTurn()
  }

  clearCubies() {
    for (const mesh of this.cubies) mesh.removeFromParent()
    for (const geometry of this.geometries) geometry.dispose()
    this.cubies = []
    this.geometries = []
  }

  material() {
    return this.cfg.colorMode === 'custom'
      ? this.stickerMaterial
      : this.matcapMaterial
  }

  palette() {
    const list = (this.cfg.colors || []).filter(Boolean)
    const source = list.length ? list : RUBIK_COLORS
    const colors = []
    for (let f = 0; f < 6; f += 1) {
      colors.push(new THREE.Color(source[f % source.length]))
    }
    return colors
  }

  applyStickers() {
    if (this.cfg.colorMode !== 'custom') return
    const palette = this.palette()
    const blank = new THREE.Color(BLANK_COLOR)

    for (const mesh of this.cubies) {
      const geometry = mesh.geometry
      const normals = geometry.getAttribute('normal')
      const count = normals.count
      let colors = geometry.getAttribute('color')
      if (!colors || colors.count !== count) {
        colors = new THREE.BufferAttribute(new Float32Array(count * 3), 3)
        geometry.setAttribute('color', colors)
      }
      const outer = mesh.userData.outer

      for (let v = 0; v < count; v += 1) {
        const nx = normals.getX(v)
        const ny = normals.getY(v)
        const nz = normals.getZ(v)
        let face = 0
        let best = -Infinity
        for (let f = 0; f < 6; f += 1) {
          const a = FACE_AXIS[f]
          const d = nx * a[0] + ny * a[1] + nz * a[2]
          if (d > best) {
            best = d
            face = f
          }
        }
        const c = outer[face] ? palette[face] : blank
        colors.setXYZ(v, c.r, c.g, c.b)
      }
      colors.needsUpdate = true
    }
  }

  applyShading() {
    this.ambient.intensity = 1 - 0.45 * SHADING
    this.key.intensity = 1.35 * SHADING
  }

  bindEvents() {
    const el = this.renderer.domElement

    const onPointerDown = (e) => {
      this.isDragging = true
      this.lastMouseX = e.clientX
      this.lastMouseY = e.clientY
      el.style.cursor = 'grabbing'
    }
    const onPointerMove = (e) => {
      if (!this.isDragging) return
      const dx = e.clientX - this.lastMouseX
      const dy = e.clientY - this.lastMouseY
      this.lastMouseX = e.clientX
      this.lastMouseY = e.clientY
      const sens = (this.cfg.dragSensitivity ?? 3) * 0.008
      this.ay += dx * sens
      this.ax += dy * sens
    }
    const onPointerUp = () => {
      this.isDragging = false
      el.style.cursor = 'grab'
    }

    el.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', onPointerUp)
    el.addEventListener('pointerleave', onPointerUp)

    this.disposeEvents = () => {
      el.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerUp)
      el.removeEventListener('pointerleave', onPointerUp)
    }
  }

  setInView(visible) {
    this.inView = visible
    if (this.isStatic) return
    if (visible && !this.frameId && !this.disposed) {
      this.lastT = performance.now()
      this.start()
    }
  }

  start() {
    if (this.isStatic) {
      this.group.rotation.set(this.ax, this.ay, this.az)
      this.renderer.render(this.scene, this.camera)
      return
    }
    this.lastT = performance.now()
    const loop = () => {
      if (!this.inView || this.disposed) {
        this.frameId = 0
        return
      }
      this.frameId = requestAnimationFrame(loop)
      this.step()
    }
    this.frameId = requestAnimationFrame(loop)
  }

  setSize(width, height) {
    if (this.disposed || width <= 0 || height <= 0) return
    this.width = width
    this.height = height
    this.renderer.setSize(width, height, false)
    this.updateCamera()
    if (this.isStatic) {
      this.group.rotation.set(this.ax, this.ay, this.az)
      this.renderer.render(this.scene, this.camera)
    }
  }

  updateConfig(cfg) {
    if (this.disposed) return
    const prev = this.cfg
    this.cfg = cfg
    if (cfg.colorMode !== 'custom') this.ensureMatcap()
    this.matcapMaterial.color.set(cfg.tint || '#ffffff')

    if (
      clampGrid(cfg.cubeGrid) !== clampGrid(prev.cubeGrid) ||
      Math.round(cfg.gap) !== Math.round(prev.gap)
    ) {
      this.build()
    } else {
      if (cfg.colorMode !== prev.colorMode) {
        const material = this.material()
        for (const mesh of this.cubies) mesh.material = material
      }
      this.applyStickers()
    }
    this.applyShading()
    this.updateCamera()
    if (this.isStatic) {
      this.group.rotation.set(this.ax, this.ay, this.az)
      this.renderer.render(this.scene, this.camera)
    }
  }

  updateCamera() {
    const w = Math.max(1, this.width)
    const h = Math.max(1, this.height)
    const aspect = w / h
    const distance = 1 / PERSPECTIVE

    const sizePct = Math.max(20, Math.min(200, Math.round(this.cfg.sizePercent)))
    const minExtent = (1 / 0.26) * (100 / sizePct)
    const visibleHeight = aspect < 1 ? minExtent / aspect : minExtent

    this.camera.aspect = aspect
    this.camera.position.set(0, 0, distance)
    this.camera.lookAt(0, 0, 0)
    this.camera.fov =
      2 * Math.atan(visibleHeight / 2 / distance) * (180 / Math.PI)
    this.camera.near = Math.max(0.1, distance - 10)
    this.camera.far = distance + 10
    this.camera.updateProjectionMatrix()
  }

  stopTurn() {
    this.turnControls?.stop()
    this.turnControls = null
    for (let i = this.pivot.children.length - 1; i >= 0; i -= 1) {
      this.group.attach(this.pivot.children[i])
    }
    this.pivot.rotation.set(0, 0, 0)
    this.turn = null
  }

  pickMove() {
    const grid = clampGrid(this.cfg.cubeGrid)
    let m
    let tries = 0
    do {
      m = {
        axis: Math.floor(Math.random() * 3),
        layer: Math.floor(Math.random() * grid),
        dir: Math.random() < 0.5 ? 1 : -1,
      }
      tries += 1
    } while (
      tries < 8 &&
      this.lastMove &&
      m.axis === this.lastMove.axis &&
      m.layer === this.lastMove.layer &&
      m.dir === -this.lastMove.dir
    )

    const axis = AXIS_NAMES[m.axis]
    this.pivot.rotation.set(0, 0, 0)
    for (const mesh of this.cubies) {
      if (centreIndex(mesh.position[axis], grid) !== m.layer) continue
      this.pivot.attach(mesh)
    }

    this.turn = m
    this.turnTarget = (m.dir * Math.PI) / 2
    this.lastMove = m

    this.turnControls = animate(0, 1, {
      ...this.cfg.transition,
      onUpdate: (v) => {
        this.pivot.rotation[axis] = this.turnTarget * v
      },
      onComplete: () => {
        this.commitTurn()
        this.turnControls = null
      },
    })
  }

  commitTurn() {
    const m = this.turn
    if (!m) return
    const grid = clampGrid(this.cfg.cubeGrid)
    this.pivot.rotation.set(0, 0, 0)
    this.pivot.rotation[AXIS_NAMES[m.axis]] = this.turnTarget
    this.pivot.updateMatrixWorld(true)

    for (let i = this.pivot.children.length - 1; i >= 0; i -= 1) {
      const mesh = this.pivot.children[i]
      this.group.attach(mesh)
      mesh.position.set(
        snapCentre(mesh.position.x, grid),
        snapCentre(mesh.position.y, grid),
        snapCentre(mesh.position.z, grid)
      )
    }
    this.pivot.rotation.set(0, 0, 0)
    this.turn = null
  }

  step() {
    if (this.disposed) return
    const now = performance.now()
    let dt = (now - this.lastT) / 1000
    this.lastT = now
    if (!Number.isFinite(dt) || dt < 0) dt = 0
    if (dt > 0.05) dt = 0.05

    if (!this.isDragging) {
      const rot = this.cfg.rotation
      const k = 0.06
      this.ax += clampSpin(rot?.x) * k * dt
      this.ay += clampSpin(rot?.y) * k * dt
      this.az += clampSpin(rot?.z) * k * dt
    }
    this.group.rotation.set(this.ax, this.ay, this.az)

    if (!this.turn && !this.turnControls) this.pickMove()

    this.renderer.render(this.scene, this.camera)
  }

  dispose() {
    this.disposed = true
    cancelAnimationFrame(this.frameId)
    this.turnControls?.stop()
    this.turnControls = null
    this.disposeEvents()
    this.clearCubies()
    this.matcapMaterial.dispose()
    this.stickerMaterial.dispose()
    this.renderer.dispose()
    const el = this.renderer.domElement
    if (el.parentNode === this.container) this.container.removeChild(el)
  }
}

export default function MetallicCube({
  colorMode = DEFAULTS.colorMode,
  colors = RUBIK_COLORS,
  tint = DEFAULTS.tint,
  cubeGrid = DEFAULTS.cubeGrid,
  gap = DEFAULTS.gap,
  rotation = DEFAULTS.rotation,
  transition = DEFAULTS.transition,
  sizePercent = DEFAULTS.sizePercent,
  dragSensitivity = DEFAULTS.dragSensitivity,
  style,
  className = '',
}) {
  const containerRef = useRef(null)
  const sceneRef = useRef(null)

  const cfgRef = useRef(null)
  cfgRef.current = {
    colorMode,
    colors,
    tint,
    cubeGrid,
    gap,
    rotation,
    transition,
    sizePercent,
    dragSensitivity,
  }

  useEffect(() => {
    const container = containerRef.current
    if (!container) return undefined

    const mode = getGlassTransitionMode()
    const isStatic = mode === 'still' || mode === 'reduced'

    let scene
    try {
      scene = new MetallicCubeScene(container, cfgRef.current, isStatic)
    } catch {
      return undefined
    }
    sceneRef.current = scene
    scene.setSize(container.clientWidth, container.clientHeight)
    scene.start()

    const ro = new ResizeObserver(() => {
      scene.setSize(container.clientWidth, container.clientHeight)
    })
    ro.observe(container)

    const io =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              scene.setInView(entries[0]?.isIntersecting ?? true)
            },
            { rootMargin: '120px' }
          )
        : null
    if (io) io.observe(container)

    return () => {
      ro.disconnect()
      if (io) io.disconnect()
      scene.dispose()
      sceneRef.current = null
    }
  }, [])

  useEffect(() => {
    sceneRef.current?.updateConfig(cfgRef.current)
  }, [
    colorMode,
    (colors || []).join(','),
    tint,
    cubeGrid,
    gap,
    rotation?.x,
    rotation?.y,
    rotation?.z,
    transition,
    sizePercent,
    dragSensitivity,
  ])

  return (
    <div
      ref={containerRef}
      data-metallic-cube="true"
      role="img"
      aria-label="Metallic Rubik's cube"
      className={className}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        minWidth: 200,
        minHeight: 200,
        overflow: 'hidden',
        ...style,
      }}
    />
  )
}
