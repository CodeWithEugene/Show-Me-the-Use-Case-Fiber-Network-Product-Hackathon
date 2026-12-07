import Image from 'next/image'

/** The mark: a 3D clock face with the minute just paid lit up. Rendered in three.js from lib/art3d/scenes.ts ('mark'). */
export function LogoMark({ className = 'size-8' }: { className?: string }) {
  return <Image src="/brand/logo-mark.webp" alt="" width={1024} height={1024} sizes="64px" className={className} />
}

export function Logo({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <LogoMark className="size-9" />
      <span className="font-display text-2xl font-bold tracking-tight">Dakika</span>
    </span>
  )
}
