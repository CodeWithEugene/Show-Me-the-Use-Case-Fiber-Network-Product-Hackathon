// The marketing 3D art, live. Same models, materials and studio light as the still renders
// (docs/design/3d-render.html), plus an update(t) per object that moves its parts.
// Loaded lazily by components/art3d.tsx, never on the critical path.
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { ParametricGeometry } from 'three/addons/geometries/ParametricGeometry.js'

export type ArtKind = 'dial' | 'lock' | 'hourglass' | 'pause' | 'receipt' | 'mark' | 'tiers' | 'code'
export interface Art { group: THREE.Group; update: (t: number) => void }

/** Dark studio with big soft panels in brand colours. The reflections carry the look. */
export function studio(renderer: THREE.WebGLRenderer): THREE.Texture {
  const env = new THREE.Scene()
  env.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.MeshBasicMaterial({ color: 0x0d0a18, side: THREE.BackSide })))
  const panel = (color: string, k: number, w: number, h: number, pos: [number, number, number]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide }))
    m.position.set(...pos); m.lookAt(0, 0, 0); env.add(m)
  }
  panel('#ffffff', 5.0, 5, 3, [-5, 6, 6])
  panel('#8E6CF7', 4.5, 9, 9, [8, 1, 2])
  panel('#3F7BFF', 4.0, 8, 7, [-8, -3, 1])
  panel('#F06BE6', 3.6, 8, 5, [3, -7, 4])
  panel('#7FE3FF', 1.6, 4, 3, [-2, -2, 8])
  panel('#ffffff', 1.6, 10, 2, [0, 2, -9])
  const pm = new THREE.PMREMGenerator(renderer)
  const tex = pm.fromScene(env, 0.03).texture
  pm.dispose()
  return tex
}

const holo = (color = '#a58cff', o: THREE.MeshPhysicalMaterialParameters = {}) => new THREE.MeshPhysicalMaterial({ color, metalness: 0.55, roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.03, iridescence: 1, iridescenceIOR: 1.9, iridescenceThicknessRange: [250, 900], envMapIntensity: 1.9, ...o })
const chrome = () => new THREE.MeshPhysicalMaterial({ color: '#f2f0ff', metalness: 1, roughness: 0.07, envMapIntensity: 1.6 })
const glow = (color: string, k = 1.1) => new THREE.MeshPhysicalMaterial({ color, emissive: color, emissiveIntensity: k, roughness: 0.15, clearcoat: 1 })
const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2)
const TAU = Math.PI * 2

/** A clock face: ring, chrome marks, the elapsed stretch lit, a bead at its end, a hand pointing at it. */
function clock(g: THREE.Group, o: { R: number; tube: number; marks: boolean; period: number; start: number; bold?: boolean }) {
  const { R, tube } = o
  g.add(new THREE.Mesh(new THREE.TorusGeometry(R, tube, 96, 240), holo('#8f78ff')))
  if (o.marks) for (let i = 0; i < 12; i++) {
    const a = Math.PI / 2 - (i * Math.PI) / 6, big = i % 3 === 0
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, big ? 0.24 : 0.12, 8, 16), chrome())
    m.position.set(Math.cos(a) * R, Math.sin(a) * R, tube + 0.01); m.rotation.z = a - Math.PI / 2; g.add(m)
  }
  // Lit arc from 12 o'clock to the hand. One geometry per step, swapped as the hand moves.
  const STEPS = 90, arcMat = holo('#ff8fe0', { emissive: '#d14fd0', emissiveIntensity: 0.55 })
  const arcs = Array.from({ length: STEPS }, (_, k) => new THREE.TorusGeometry(R, tube * 1.06, 32, Math.max(4, k * 2), ((k + 1) / STEPS) * TAU))
  const arc = new THREE.Mesh(arcs[0], arcMat); g.add(arc)
  const bead = new THREE.Mesh(new THREE.SphereGeometry(tube * 0.67, 48, 24), glow('#ff7ad9', 0.9)); g.add(bead)
  const pivot = new THREE.Group(); g.add(pivot)
  const hand = new THREE.Mesh(new THREE.CapsuleGeometry((o.bold ? 0.085 : 0.035) * (R / 1.15), R * 0.66, 8, 16), chrome()); hand.position.y = R * 0.39; pivot.add(hand)
  g.add(new THREE.Mesh(new THREE.SphereGeometry((o.bold ? 0.16 : 0.09) * (R / 1.15), 32, 16), chrome()))
  return (t: number) => {
    const theta = (((t + o.start) % o.period) / o.period) * TAU
    pivot.rotation.z = -theta
    const k = Math.min(STEPS - 1, Math.floor((theta / TAU) * STEPS))
    arc.geometry = arcs[k]!
    arc.rotation.z = Math.PI / 2 - ((k + 1) / STEPS) * TAU
    const a = Math.PI / 2 - theta
    bead.position.set(Math.cos(a) * R, Math.sin(a) * R, tube + 0.06)
    // A small pulse each time the hand passes an hour mark: another stretch paid.
    const near = (theta / TAU) * 12 % 1
    bead.scale.setScalar(1 + 0.18 * Math.max(0, 1 - near * 6))
  }
}

const BUILD: Record<ArtKind, () => Art> = {
  dial() {
    const group = new THREE.Group(), g = new THREE.Group(); group.add(g)
    const tick = clock(g, { R: 1.15, tube: 0.3, marks: true, period: 15, start: 2.5 })
    g.rotation.set(-0.5, 0.38, 0.06); g.scale.setScalar(1.12)
    return { group, update: (t) => { tick(t); group.rotation.y = 0.08 * Math.sin(t * 0.35); group.rotation.x = 0.04 * Math.sin(t * 0.5) } }
  },

  mark() {
    const group = new THREE.Group(), g = new THREE.Group(); group.add(g)
    const tick = clock(g, { R: 1.0, tube: 0.36, marks: false, period: 15, start: 2.5, bold: true })
    g.rotation.set(-0.16, 0.2, 0); g.scale.setScalar(1.08)
    return { group, update: tick }
  },

  lock() {
    const group = new THREE.Group(), g = new THREE.Group(); group.add(g)
    const body = new THREE.Mesh(new RoundedBoxGeometry(1.5, 1.2, 0.56, 8, 0.22), holo('#8d7bff')); body.position.y = -0.3; g.add(body)
    const shackle = new THREE.Group(); g.add(shackle)
    const arcM = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.12, 48, 128, Math.PI), chrome()); arcM.position.y = 0.52; shackle.add(arcM)
    for (const x of [-0.46, 0.46]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.4, 48), chrome()); leg.position.set(x, 0.32, 0); shackle.add(leg) }
    const keyMat = glow('#ff7ad9', 1.0)
    const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.1, 48), keyMat); hole.rotation.x = Math.PI / 2; hole.position.set(0, -0.22, 0.28); g.add(hole)
    const slot = new THREE.Mesh(new RoundedBoxGeometry(0.09, 0.3, 0.1, 4, 0.04), keyMat); slot.position.set(0, -0.43, 0.28); g.add(slot)
    g.rotation.set(0.12, -0.5, -0.07); g.scale.setScalar(1.15)
    return {
      group,
      update: (t) => {
        // Every 5 s: the shackle lifts, holds, then snaps shut with a small jolt and the keyhole flares.
        const c = t % 5
        const lift = c < 0.7 ? ease(c / 0.7) : c < 2.2 ? 1 : c < 2.5 ? 1 - ease((c - 2.2) / 0.3) : 0
        shackle.position.y = 0.26 * lift
        shackle.rotation.y = 0.5 * lift
        const snap = c > 2.5 && c < 2.9 ? Math.sin(((c - 2.5) / 0.4) * Math.PI) : 0
        g.position.y = -0.03 * snap
        keyMat.emissiveIntensity = 1.0 + 1.6 * snap
        group.rotation.y = 0.07 * Math.sin(t * 0.4)
      },
    }
  },

  hourglass() {
    const group = new THREE.Group(), g = new THREE.Group(); group.add(g)
    const half: Array<[number, number]> = [[0.001, 1.0], [0.36, 0.98], [0.56, 0.88], [0.6, 0.7], [0.5, 0.42], [0.24, 0.16], [0.07, 0.0]]
    const profile = [...half.map(([r, y]) => [r, -y] as const), ...half.slice(0, -1).map(([r, y]) => [r, y] as const)].sort((a, b) => a[1] - b[1]).map(([r, y]) => new THREE.Vector2(r, y))
    g.add(new THREE.Mesh(new THREE.LatheGeometry(profile, 96), holo('#cdbfff', { transparent: true, opacity: 0.32, roughness: 0.03, metalness: 0.2, depthWrite: false })))
    for (const y of [-1.08, 1.08]) { const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.78, 0.14, 96), chrome()); cap.position.y = y; g.add(cap) }
    for (let i = 0; i < 3; i++) { const a = (i * TAU) / 3 + 0.4; const p = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.16, 24), chrome()); p.position.set(Math.cos(a) * 0.7, 0, Math.sin(a) * 0.7); g.add(p) }
    const sand = glow('#ff7ad9', 0.7)
    const heap = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.36, 96), sand); g.add(heap)
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.08, 0.34, 96), sand); g.add(top)
    const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.72, 16), glow('#ff9bea', 1.2)); stream.position.y = -0.28; g.add(stream)
    g.rotation.set(0.18, 0.4, 0.2); g.scale.setScalar(0.98)
    return {
      group,
      update: (t) => {
        // 9 s of sand running down, then the glass turns over. It is symmetric, so the cycle starts again seamlessly.
        const c = t % 11, run = Math.min(1, c / 9), flip = c > 9 ? ease((c - 9) / 2) : 0
        top.scale.set(1 - run * 0.85, Math.max(0.05, 1 - run), 1 - run * 0.85); top.position.y = 0.13 + 0.17 * (1 - run)
        heap.scale.set(0.35 + 0.65 * run, Math.max(0.05, run), 0.35 + 0.65 * run); heap.position.y = -0.99 + 0.17 * run
        stream.visible = run < 1
        stream.scale.x = stream.scale.z = 0.8 + 0.4 * Math.sin(t * 40)
        g.rotation.z = 0.2 + Math.PI * flip
        group.rotation.y = 0.1 * Math.sin(t * 0.3)
      },
    }
  },

  pause() {
    const group = new THREE.Group(), g = new THREE.Group(); group.add(g)
    const a = new THREE.Mesh(new THREE.CapsuleGeometry(0.23, 0.95, 24, 64), holo('#7d6cff')); a.position.x = -0.34; g.add(a)
    const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.23, 0.95, 24, 64), holo('#e07af2')); b.position.x = 0.34; g.add(b)
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.075, 48, 240), chrome()); g.add(ring)
    g.rotation.set(0.25, -0.55, 0.08); g.scale.setScalar(1.12)
    return {
      group,
      update: (t) => {
        a.position.y = 0.07 * Math.sin(t * 1.4); b.position.y = 0.07 * Math.sin(t * 1.4 + Math.PI)
        ring.rotation.x = 0.25 * Math.sin(t * 0.6); ring.rotation.y = 0.35 * Math.sin(t * 0.45)
        group.rotation.y = 0.12 * Math.sin(t * 0.3)
      },
    }
  },

  receipt() {
    const group = new THREE.Group(), g = new THREE.Group(); group.add(g)
    const W = 0.9
    const spool = new THREE.Group(); spool.position.set(-0.95, -0.55, 0); g.add(spool)
    const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, W + 0.02, 96), holo('#9f8cff')); roll.rotation.x = Math.PI / 2; spool.add(roll)
    for (const z of [-(W / 2 + 0.02), W / 2 + 0.02]) { const core = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.06, 48), chrome()); core.rotation.x = Math.PI / 2; core.position.z = z; spool.add(core) }
    const path = new THREE.CatmullRomCurve3(([[-0.95, -0.13], [-0.2, -0.16], [0.55, -0.05], [1.05, 0.35], [1.0, 0.9], [0.55, 1.05], [0.25, 0.8], [0.4, 0.55]] as const).map(([x, y]) => new THREE.Vector3(x, y, 0)))
    const strip = new ParametricGeometry((u, v, p) => { const q = path.getPointAt(u); p.set(q.x, q.y, (v - 0.5) * W) }, 320, 20)
    g.add(new THREE.Mesh(strip, holo('#efe9ff', { side: THREE.DoubleSide, metalness: 0.2, roughness: 0.12 })))
    const lines = Array.from({ length: 5 }, (_, k) => {
      const x = -0.55 + k * 0.24
      const m = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.02, k % 2 ? 0.52 : 0.68, 2, 0.008), glow('#8f78ff', 0.6))
      m.position.set(x, path.getPointAt(Math.min(0.99, (x + 0.95) / 4.2)).y + 0.015, 0); g.add(m); return m
    })
    g.rotation.set(0.55, -0.45, 0.05); g.scale.setScalar(1.1); g.position.set(0.05, -0.1, 0)
    return {
      group,
      update: (t) => {
        // A new line prints every second. The newest glows pink, then the receipt clears and starts again.
        const c = t % 7
        lines.forEach((m, k) => {
          const shown = Math.max(0, Math.min(1, (c - k) / 0.35))
          m.scale.set(1, 1, c > 6.5 ? 1 - ease((c - 6.5) / 0.5) : shown)
          const mat = m.material as THREE.MeshPhysicalMaterial
          const newest = Math.floor(c) === k && c < 5.5
          mat.color.set(newest ? '#ff7ad9' : '#8f78ff'); mat.emissive.set(newest ? '#ff7ad9' : '#8f78ff'); mat.emissiveIntensity = newest ? 1.0 : 0.6
        })
        roll.rotation.y = -t * 0.8
        group.rotation.y = 0.08 * Math.sin(t * 0.35)
      },
    }
  },

  // Pricing: three plan slabs, layered, the top one carrying a glowing check. They breathe apart and back.
  tiers() {
    const group = new THREE.Group(), g = new THREE.Group(); group.add(g)
    const colours = ['#3F7BFF', '#8d7bff', '#e07af2']
    const slabs = colours.map((c, i) => {
      const m = new THREE.Mesh(new RoundedBoxGeometry(1.9, 0.22, 1.3, 8, 0.1), holo(c)); m.position.y = -0.55 + i * 0.5; g.add(m); return m
    })
    const check = new THREE.Group()
    // Both strokes meet at the tick's lowest point, (0, 0) in the tick's own plane.
    const a = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.24, 8, 24), glow('#ff7ad9', 1.0)); a.rotation.z = Math.PI / 4; a.position.set(-0.13, 0.13, 0); check.add(a)
    const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.6, 8, 24), glow('#ff7ad9', 1.0)); b.rotation.z = -Math.PI / 4; b.position.set(0.27, 0.27, 0); check.add(b)
    // Upright and turned back towards the camera, floating over the top slab, so it reads as a tick.
    check.rotation.y = 0.6; g.add(check)
    g.rotation.set(0.45, -0.6, 0.05); g.scale.setScalar(1.0); g.position.y = -0.25
    return {
      group,
      update: (t) => {
        const open = 0.5 + 0.5 * Math.sin(t * 0.9)
        slabs.forEach((m, i) => { m.position.y = -0.55 + i * (0.42 + 0.16 * open); m.rotation.y = (i - 1) * 0.12 * open })
        check.position.set(-0.18, slabs[2]!.position.y + 0.32 + 0.05 * Math.sin(t * 1.6), 0)
        check.scale.setScalar(1 + 0.08 * Math.sin(t * 2.4))
        group.rotation.y = 0.12 * Math.sin(t * 0.3)
      },
    }
  },

  // For developers: </> made of bars. The brackets slide open, the slash glows.
  code() {
    const group = new THREE.Group(), g = new THREE.Group(); group.add(g)
    const bar = (len: number, mat: THREE.Material) => new THREE.Mesh(new THREE.CapsuleGeometry(0.13, len, 12, 32), mat)
    const side = (dir: 1 | -1, colour: string) => {
      const s = new THREE.Group()
      const up = bar(0.62, holo(colour)); up.rotation.z = dir * Math.PI / 4; up.position.set(0, 0.24, 0); s.add(up)
      const dn = bar(0.62, holo(colour)); dn.rotation.z = -dir * Math.PI / 4; dn.position.set(0, -0.24, 0); s.add(dn)
      g.add(s); return s
    }
    const left = side(-1, '#8d7bff'), right = side(1, '#e07af2')
    const slashMat = glow('#ff7ad9', 0.9)
    const slash = bar(1.25, slashMat); slash.rotation.z = -Math.PI / 9; g.add(slash)
    g.rotation.set(0.15, -0.45, 0); g.scale.setScalar(1.1)
    return {
      group,
      update: (t) => {
        const open = 0.5 + 0.5 * Math.sin(t * 1.1)
        left.position.x = -0.95 - 0.12 * open; right.position.x = 0.95 + 0.12 * open
        slashMat.emissiveIntensity = 0.7 + 0.6 * open
        group.rotation.y = 0.14 * Math.sin(t * 0.35)
      },
    }
  },
}

export const buildArt = (kind: ArtKind): Art => BUILD[kind]()
