import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { DIMENSION_ORDER } from '@/domain/scoring'
import type { DimensionKey } from '@/domain/types'

const SIDES = DIMENSION_ORDER.length
const TEAL = 0x2bb5a6
const GRID = 0x3a4d73

/** Radius and height of one corner for a 0-100 score. */
const corner = (score: number) => {
  const s = Math.min(100, Math.max(0, score)) / 100
  return { radius: 0.3 + 1.3 * s, height: 0.12 + 0.95 * s }
}
const angle = (i: number) => -Math.PI / 2 + (i * 2 * Math.PI) / SIDES

/**
 * The six-dimension profile as a solid: each corner moves out and up with its
 * score, so a lopsided profile is a lopsided form. Drag to turn it.
 *
 * WebGL is optional. If the context cannot be created the parent shows the
 * flat SVG chart instead (`onUnavailable`).
 */
export default function ProfileScene({
  scores,
  label,
  onUnavailable,
  rotating = true,
}: {
  scores: Record<DimensionKey, number>
  label: string
  onUnavailable: () => void
  /** Idle auto-rotation. Dragging and arrow keys work either way. */
  rotating?: boolean
}) {
  const hostRef = useRef<HTMLDivElement>(null)
  const targetRef = useRef(scores)
  const [ready, setReady] = useState(false)
  targetRef.current = scores
  const rotatingRef = useRef(rotating)
  rotatingRef.current = rotating

  useEffect(() => {
    const host = hostRef.current
    if (!host) return

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' })
    } catch {
      onUnavailable()
      return
    }
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setClearColor(0x000000, 0)
    host.appendChild(renderer.domElement)
    renderer.domElement.style.display = 'block'
    renderer.domElement.style.touchAction = 'pan-y'

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 50)
    camera.position.set(0, 2.9, 4.9)
    camera.lookAt(0, 0.3, 0)

    scene.add(new THREE.AmbientLight(0xffffff, 1.5))
    const key = new THREE.DirectionalLight(0xffffff, 2.4)
    key.position.set(2.5, 5, 3)
    scene.add(key)

    const group = new THREE.Group()
    group.rotation.y = 0.5
    scene.add(group)

    // Floor rings at 25 / 50 / 75 / 100 and one spoke per dimension.
    const disposables: { dispose: () => void }[] = []
    const gridMaterial = new THREE.LineBasicMaterial({ color: GRID })
    disposables.push(gridMaterial)
    for (const level of [25, 50, 75, 100]) {
      const { radius } = corner(level)
      const points = Array.from({ length: SIDES + 1 }, (_, i) => new THREE.Vector3(radius * Math.cos(angle(i)), 0, radius * Math.sin(angle(i))))
      const geometry = new THREE.BufferGeometry().setFromPoints(points)
      disposables.push(geometry)
      group.add(new THREE.Line(geometry, gridMaterial))
    }
    {
      const { radius } = corner(100)
      const points: THREE.Vector3[] = []
      for (let i = 0; i < SIDES; i++) points.push(new THREE.Vector3(0, 0, 0), new THREE.Vector3(radius * Math.cos(angle(i)), 0, radius * Math.sin(angle(i))))
      const geometry = new THREE.BufferGeometry().setFromPoints(points)
      disposables.push(geometry)
      group.add(new THREE.LineSegments(geometry, gridMaterial))
    }

    // The solid: a top fan plus six walls, 18 triangles, rebuilt in place.
    const TRIANGLES = SIDES * 3
    const positions = new Float32Array(TRIANGLES * 9)
    const solidGeometry = new THREE.BufferGeometry()
    solidGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    // The top faces take the bright teal, the walls a deeper one, so the
    // profile reads as a lid on a base from any angle.
    const colors = new Float32Array(TRIANGLES * 9)
    const top = new THREE.Color(TEAL)
    const wall = new THREE.Color(0x157f78)
    for (let tri = 0; tri < TRIANGLES; tri++) {
      const c = tri % 3 === 0 ? top : wall
      for (let v = 0; v < 3; v++) c.toArray(colors, tri * 9 + v * 3)
    }
    solidGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    const solidMaterial = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide })
    const solid = new THREE.Mesh(solidGeometry, solidMaterial)
    group.add(solid)
    disposables.push(solidGeometry, solidMaterial)

    const outlinePositions = new Float32Array((SIDES + 1) * 3)
    const outlineGeometry = new THREE.BufferGeometry()
    outlineGeometry.setAttribute('position', new THREE.BufferAttribute(outlinePositions, 3))
    const outlineMaterial = new THREE.LineBasicMaterial({ color: 0xffffff })
    group.add(new THREE.Line(outlineGeometry, outlineMaterial))
    disposables.push(outlineGeometry, outlineMaterial)

    const dotGeometry = new THREE.SphereGeometry(0.045, 12, 8)
    const dotMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff })
    const dots = Array.from({ length: SIDES }, () => new THREE.Mesh(dotGeometry, dotMaterial))
    dots.forEach((dot) => group.add(dot))
    disposables.push(dotGeometry, dotMaterial)

    const current = DIMENSION_ORDER.map((k) => targetRef.current[k])

    const rebuild = () => {
      const top: [number, number, number][] = current.map((score, i) => {
        const { radius, height } = corner(score)
        return [radius * Math.cos(angle(i)), height, radius * Math.sin(angle(i))]
      })
      const apexY = top.reduce((sum, p) => sum + p[1], 0) / SIDES + 0.08
      let o = 0
      const push = (p: readonly [number, number, number]) => {
        positions[o++] = p[0]
        positions[o++] = p[1]
        positions[o++] = p[2]
      }
      for (let i = 0; i < SIDES; i++) {
        const a = top[i]
        const b = top[(i + 1) % SIDES]
        if (!a || !b) continue
        push([0, apexY, 0])
        push(b)
        push(a)
        const a0: [number, number, number] = [a[0], 0, a[2]]
        const b0: [number, number, number] = [b[0], 0, b[2]]
        push(a)
        push(b)
        push(a0)
        push(b)
        push(b0)
        push(a0)
      }
      solidGeometry.attributes.position!.needsUpdate = true
      solidGeometry.computeVertexNormals()
      // The form moves, so its bounds must follow or it is culled.
      solidGeometry.computeBoundingSphere()

      for (let i = 0; i <= SIDES; i++) {
        const p = top[i % SIDES]
        if (!p) continue
        outlinePositions[i * 3] = p[0]
        outlinePositions[i * 3 + 1] = p[1] + 0.004
        outlinePositions[i * 3 + 2] = p[2]
        if (i < SIDES) dots[i]?.position.set(p[0], p[1], p[2])
      }
      outlineGeometry.attributes.position!.needsUpdate = true
      outlineGeometry.computeBoundingSphere()
    }
    rebuild()

    const resize = () => {
      const width = host.clientWidth
      const height = host.clientHeight
      if (width === 0 || height === 0) return
      renderer.setSize(width, height, false)
      renderer.domElement.style.width = '100%'
      renderer.domElement.style.height = '100%'
      camera.aspect = width / height
      // Narrow frames pull the camera back so the form is never cropped.
      camera.position.z = width / height < 1 ? 6.2 : 4.9
      camera.updateProjectionMatrix()
    }
    const resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(host)
    resize()

    // Drag to turn. Vertical drags stay with the page (touch-action: pan-y).
    let dragging = false
    let lastX = 0
    let idleFor = 0
    const onDown = (event: PointerEvent) => {
      dragging = true
      lastX = event.clientX
      renderer.domElement.setPointerCapture(event.pointerId)
    }
    const onMove = (event: PointerEvent) => {
      if (!dragging) return
      group.rotation.y += (event.clientX - lastX) * 0.01
      lastX = event.clientX
      idleFor = 0
    }
    const onUp = () => {
      dragging = false
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
      event.preventDefault()
      group.rotation.y += event.key === 'ArrowLeft' ? -0.2 : 0.2
      idleFor = 0
    }
    host.addEventListener('keydown', onKey)
    renderer.domElement.addEventListener('pointerdown', onDown)
    renderer.domElement.addEventListener('pointermove', onMove)
    renderer.domElement.addEventListener('pointerup', onUp)
    renderer.domElement.addEventListener('pointercancel', onUp)

    const timer = new THREE.Timer()
    timer.connect(document)

    const frame = () => {
      timer.update()
      const dt = Math.min(timer.getDelta(), 0.05)
      let moving = false
      DIMENSION_ORDER.forEach((k, i) => {
        const target = targetRef.current[k]
        const value = current[i] ?? target
        const diff = target - value
        if (Math.abs(diff) > 0.05) {
          current[i] = reduceMotion ? target : value + diff * Math.min(1, dt * 9)
          moving = true
        } else {
          current[i] = target
        }
      })
      if (moving) rebuild()
      idleFor += dt
      if (!reduceMotion && rotatingRef.current && !dragging && idleFor > 1.2) group.rotation.y += dt * 0.16
      renderer.render(scene, camera)
    }

    // Render only while the scene is on screen.
    let running = false
    const visibility = new IntersectionObserver(([entry]) => {
      const visible = entry?.isIntersecting ?? false
      if (visible && !running) renderer.setAnimationLoop(frame)
      if (!visible && running) renderer.setAnimationLoop(null)
      running = visible
    })
    visibility.observe(host)
    setReady(true)

    return () => {
      visibility.disconnect()
      resizeObserver.disconnect()
      renderer.setAnimationLoop(null)
      host.removeEventListener('keydown', onKey)
      renderer.domElement.removeEventListener('pointerdown', onDown)
      renderer.domElement.removeEventListener('pointermove', onMove)
      renderer.domElement.removeEventListener('pointerup', onUp)
      renderer.domElement.removeEventListener('pointercancel', onUp)
      timer.dispose()
      disposables.forEach((d) => d.dispose())
      renderer.dispose()
      renderer.forceContextLoss()
      renderer.domElement.remove()
    }
    // The scene is built once; score changes arrive through targetRef.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div
      ref={hostRef}
      tabIndex={0}
      role="img"
      aria-label={label}
      className="size-full cursor-grab transition-opacity duration-500 active:cursor-grabbing"
      style={{ opacity: ready ? 1 : 0 }}
    />
  )
}
