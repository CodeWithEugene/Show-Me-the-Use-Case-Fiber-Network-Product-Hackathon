import { Badge } from './ui'

const TEXT: Record<string, [tone: 'paid' | 'paused' | 'error' | 'info', label: string]> = {
  ready: ['paid', 'Ready to be paid'],
  low_capacity: ['paid', 'Ready to be paid'],
  activating: ['paused', 'Getting ready to receive payments'],
  provisioning: ['paused', 'Setting up your account'],
  not_started: ['info', 'Publish your profile to start'],
  delayed: ['paused', 'Taking longer than usual'],
  action_needed: ['error', 'We are looking into a problem'],
}
export function Readiness({ state }: { state: string }) {
  const [tone, label] = TEXT[state] ?? ['info', 'Checking']
  return <Badge tone={tone}>{label}</Badge>
}
