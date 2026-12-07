'use client'
// Live 3D art with a still render as its placeholder. The still paints at once (it is the LCP image on
// the home page). three.js loads only when the art comes near the screen, draws only while it is on
// screen, and never loads for people who ask for reduced motion: they keep the still.
import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import type { ArtKind } from '@/lib/art3d/scenes'

export function Art3D({ kind, poster, sizes, priority = false, className = '' }: { kind: ArtKind; poster: string; sizes: string; priority?: boolean; className?: string }) {
  const box = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [live, setLive] = useState(false)

  useEffect(() => {
    const el = box.current, cv = canvas.current
    if (!el || !cv || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let stop = () => {}, onScreen = false, started = false, cancelled = false
    let setRunning: (on: boolean) => void = () => {}

    const start = async () => {
      started = true
      const THREE = await import('three')
      const { buildArt, studio } = await import('@/lib/art3d/scenes')
      if (cancelled) return
      const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'low-power' })
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
      renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.18
      renderer.outputColorSpace = THREE.SRGBColorSpace
      renderer.setClearColor(0x000000, 0)
      const scene = new THREE.Scene(); scene.environment = studio(renderer)
      const key = new THREE.DirectionalLight('#ffffff', 1.2); key.position.set(-3, 4, 5); scene.add(key)
      const art = buildArt(kind); scene.add(art.group)
      // Same lens and distance as the still renders, so the swap lines up.
      const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100); camera.position.set(0, 0, 7.2)
      const size = () => { const w = el.clientWidth; renderer.setSize(w, w, false) }
      size()
      const ro = new ResizeObserver(size); ro.observe(el)
      const t0 = performance.now()
      let first = true
      const frame = () => {
        art.update((performance.now() - t0) / 1000)
        renderer.render(scene, camera)
        if (first) { first = false; setLive(true) }
      }
      setRunning = (on) => renderer.setAnimationLoop(on ? frame : null)
      setRunning(onScreen)
      stop = () => { renderer.setAnimationLoop(null); ro.disconnect(); renderer.dispose() }
    }

    const io = new IntersectionObserver(([e]) => {
      onScreen = !!e?.isIntersecting
      if (onScreen && !started) void start()
      setRunning(onScreen)
    }, { rootMargin: '150px' })
    io.observe(el)
    return () => { cancelled = true; io.disconnect(); stop() }
  }, [kind])

  return (
    <div ref={box} className={`relative aspect-square ${className}`}>
      <Image src={poster} alt="" width={1200} height={1200} priority={priority} sizes={sizes} className={`absolute inset-0 size-full transition-opacity duration-700 ${live ? 'opacity-0' : 'opacity-100'}`} />
      <canvas ref={canvas} aria-hidden="true" className={`absolute inset-0 size-full transition-opacity duration-700 ${live ? 'opacity-100' : 'opacity-0'}`} />
    </div>
  )
}
