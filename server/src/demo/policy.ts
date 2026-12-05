// 013 demoPolicy. Demo pairs run fast ticks; a demo student never pays a real tutor (DR-029).
import { config } from '../config.ts'

export type DemoPolicy =
  | { allowed: false; code: 'demo_student_real_tutor' }
  | { allowed: true; demo: boolean; tickSeconds: number; noShowGraceMinutes: number; label: 'demo_speed' | null }

export function demoPolicy(tutor: { isDemo: boolean }, student: { isDemo: boolean }): DemoPolicy {
  const c = config()
  if (student.isDemo && !tutor.isDemo) return { allowed: false, code: 'demo_student_real_tutor' }
  const demo = tutor.isDemo && student.isDemo
  return { allowed: true, demo, tickSeconds: demo ? c.DEMO_TICK_SECONDS : c.TICK_SECONDS, noShowGraceMinutes: demo ? c.DEMO_NO_SHOW_GRACE_MINUTES : c.NO_SHOW_GRACE_MINUTES, label: demo ? 'demo_speed' : null }
}
