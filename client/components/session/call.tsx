'use client'
// The lesson's video call. Camera, microphone and screen go straight between the two browsers (WebRTC).
// Our server only passes the setup messages over the session socket and never sees the media.
// Roles are fixed so there is never a clash: the student's browser makes the offer, the tutor's answers.
import { useCallback, useEffect, useRef, useState, type MutableRefObject } from 'react'
import { Mic, MicOff, MonitorUp, MonitorX, PhoneOff, Video, VideoOff } from 'lucide-react'
import { Button } from '@/components/ui'

export interface CallMessage { type: 'call'; kind: 'ready' | 'offer' | 'answer' | 'hangup'; from: 'tutor' | 'student'; sdp?: string }
type Phase = 'idle' | 'starting' | 'waiting' | 'connecting' | 'connected' | 'lost'

// shortcut: public STUN only. Two people behind strict NAT (some mobile networks) cannot connect without a TURN relay, add one before a pilot.
const ICE: RTCConfiguration = { iceServers: [{ urls: ['stun:stun.cloudflare.com:3478', 'stun:stun.l.google.com:19302'] }] }

/** One offer or answer carries all network candidates, so setup is two messages, not dozens. */
function gathered(pc: RTCPeerConnection): Promise<void> {
  if (pc.iceGatheringState === 'complete') return Promise.resolve()
  return new Promise((resolve) => {
    const done = () => { pc.removeEventListener('icegatheringstatechange', check); resolve() }
    const check = () => { if (pc.iceGatheringState === 'complete') done() }
    pc.addEventListener('icegatheringstatechange', check)
    setTimeout(done, 2500)
  })
}

export function CallPanel({ role, otherName, send, inbox, live }: {
  role: 'tutor' | 'student'; otherName: string; send: (m: object) => boolean
  inbox: MutableRefObject<((m: CallMessage) => void) | null>; live: boolean /* the session socket is open, needed to start */
}) {
  const [phase, setPhase] = useState<Phase>('idle')
  const [mic, setMic] = useState(true)
  const [cam, setCam] = useState(true)
  const [sharing, setSharing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const pc = useRef<RTCPeerConnection | null>(null)
  const local = useRef<MediaStream | null>(null)
  const screen = useRef<MediaStreamTrack | null>(null)
  const otherReady = useRef(false)
  const localVideo = useRef<HTMLVideoElement>(null)
  const remoteVideo = useRef<HTMLVideoElement>(null)
  const joined = phase !== 'idle' && phase !== 'starting'

  const signal = useCallback((kind: CallMessage['kind'], sdp?: string) => send({ type: 'call', kind, ...(sdp ? { sdp } : {}) }), [send])

  const closePeer = useCallback(() => {
    pc.current?.close(); pc.current = null
    if (remoteVideo.current) remoteVideo.current.srcObject = null
  }, [])

  const newPeer = useCallback(() => {
    closePeer()
    const p = new RTCPeerConnection(ICE)
    for (const t of local.current?.getTracks() ?? []) p.addTrack(screen.current && t.kind === 'video' ? screen.current : t, local.current!)
    p.ontrack = (e) => { if (remoteVideo.current && e.streams[0]) remoteVideo.current.srcObject = e.streams[0] }
    p.onconnectionstatechange = () => {
      if (p !== pc.current) return
      if (p.connectionState === 'connected') setPhase('connected')
      else if (p.connectionState === 'failed') setPhase('lost')
    }
    pc.current = p
    return p
  }, [closePeer])

  const offer = useCallback(async () => {
    const p = newPeer()
    setPhase('connecting')
    await p.setLocalDescription(await p.createOffer())
    await gathered(p)
    if (p === pc.current) signal('offer', p.localDescription!.sdp)
  }, [newPeer, signal])

  // Messages from the other person, delivered by the session page.
  useEffect(() => {
    inbox.current = (m) => {
      if (m.kind === 'hangup') { otherReady.current = false; closePeer(); if (joined) setPhase('waiting'); return }
      if (m.kind === 'ready') {
        otherReady.current = true
        if (!joined) return
        // The tutor always answers "ready" with "ready", so the student offers exactly once per join, and never
        // on top of a connection that is already working (two crossing offers would wreck both).
        if (role === 'tutor') signal('ready')
        else if (!pc.current || ['failed', 'closed', 'disconnected'].includes(pc.current.connectionState)) void offer()
        return
      }
      if (m.kind === 'offer' && role === 'tutor' && joined && m.sdp) {
        void (async () => {
          const p = newPeer()
          setPhase('connecting')
          await p.setRemoteDescription({ type: 'offer', sdp: m.sdp })
          await p.setLocalDescription(await p.createAnswer())
          await gathered(p)
          if (p === pc.current) signal('answer', p.localDescription!.sdp)
        })()
      }
      if (m.kind === 'answer' && role === 'student' && m.sdp && pc.current?.signalingState === 'have-local-offer') {
        void pc.current.setRemoteDescription({ type: 'answer', sdp: m.sdp })
      }
    }
    return () => { inbox.current = null }
  }, [inbox, joined, role, offer, newPeer, closePeer, signal])

  const start = async () => {
    setError(null); setPhase('starting')
    try {
      local.current = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true }, video: { width: { ideal: 1280 }, height: { ideal: 720 } } })
    } catch (e) {
      setPhase('idle')
      setError((e as DOMException).name === 'NotAllowedError' ? 'Your browser blocked the camera and microphone. Allow them for this site and try again.' : 'We could not find a camera or microphone.')
      return
    }
    setMic(true); setCam(true); setPhase('waiting')
    signal('ready')
  }

  const leave = useCallback(() => {
    signal('hangup')
    closePeer()
    screen.current?.stop(); screen.current = null; setSharing(false)
    for (const t of local.current?.getTracks() ?? []) t.stop()
    local.current = null
    otherReady.current = false
    setPhase('idle')
  }, [signal, closePeer])

  // The preview element only exists once the call panel is open.
  useEffect(() => { if (joined && localVideo.current && !localVideo.current.srcObject) localVideo.current.srcObject = local.current }, [joined])

  // The call ends with the page. The lesson page removes this panel when the lesson ends. A session socket
  // reconnecting does not end the call: the video goes browser to browser and does not use that socket.
  useEffect(() => () => { pc.current?.close(); screen.current?.stop(); for (const t of local.current?.getTracks() ?? []) t.stop() }, [])

  const toggle = (kind: 'audio' | 'video') => {
    const on = kind === 'audio' ? !mic : !cam
    for (const t of local.current?.getTracks() ?? []) if (t.kind === kind) t.enabled = on
    if (kind === 'audio') setMic(on); else setCam(on)
  }

  const swapVideo = async (track: MediaStreamTrack) => {
    await pc.current?.getSenders().find((s) => s.track?.kind === 'video')?.replaceTrack(track)
    if (localVideo.current) localVideo.current.srcObject = new MediaStream([track])
  }
  const stopShare = async () => {
    screen.current?.stop(); screen.current = null; setSharing(false)
    const camTrack = local.current?.getVideoTracks()[0]
    if (camTrack) await swapVideo(camTrack)
  }
  const share = async () => {
    if (sharing) return stopShare()
    try {
      const s = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false })
      const track = s.getVideoTracks()[0]!
      track.onended = () => void stopShare()
      screen.current = track; setSharing(true)
      await swapVideo(track)
    } catch { /* the person closed the picker */ }
  }

  const status = {
    idle: '', starting: 'Asking for your camera and microphone…', waiting: `Waiting for ${otherName} to start video`,
    connecting: `Connecting to ${otherName}…`, connected: '', lost: 'The video connection dropped.',
  }[phase]
  const canShare = typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getDisplayMedia

  return (
    <section aria-label="Video call" className="overflow-hidden rounded-2xl border border-line bg-surface">
      {!joined ? (
        <div className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div>
            <h2 className="text-lg font-semibold">Video call</h2>
            <p className="text-sm text-fg-muted">Camera, microphone and screen sharing, straight between your two browsers. Or keep using your own call.</p>
            {error && <p role="alert" className="mt-2 text-sm text-error">{error}</p>}
          </div>
          <Button disabled={!live || phase === 'starting'} onClick={start}><Video aria-hidden className="size-5" />{phase === 'starting' ? 'Starting…' : 'Start video'}</Button>
        </div>
      ) : (
        <>
          <div className="relative aspect-video bg-black">
            <video ref={remoteVideo} autoPlay playsInline className="size-full object-contain" aria-label={`${otherName}'s video`} />
            {phase !== 'connected' && <p role="status" className="absolute inset-0 grid place-items-center px-6 text-center text-white/80">{status}</p>}
            <video ref={localVideo} autoPlay playsInline muted aria-label="Your video" className={`absolute right-3 bottom-3 w-1/4 min-w-24 rounded-lg border border-white/30 object-cover shadow-lg ${sharing ? '' : '-scale-x-100'} ${cam || sharing ? '' : 'invisible'}`} />
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 p-3">
            <Button variant="secondary" aria-pressed={!mic} onClick={() => toggle('audio')}>{mic ? <Mic aria-hidden className="size-5" /> : <MicOff aria-hidden className="size-5" />}{mic ? 'Mute' : 'Unmute'}</Button>
            <Button variant="secondary" aria-pressed={!cam} onClick={() => toggle('video')}>{cam ? <Video aria-hidden className="size-5" /> : <VideoOff aria-hidden className="size-5" />}{cam ? 'Stop camera' : 'Start camera'}</Button>
            {canShare && <Button variant="secondary" aria-pressed={sharing} onClick={() => void share()}>{sharing ? <MonitorX aria-hidden className="size-5" /> : <MonitorUp aria-hidden className="size-5" />}{sharing ? 'Stop sharing' : 'Share screen'}</Button>}
            {phase === 'lost' && <Button variant="secondary" onClick={() => (role === 'student' && otherReady.current ? void offer() : signal('ready'))}>Reconnect</Button>}
            <Button variant="danger" onClick={leave}><PhoneOff aria-hidden className="size-5" />Leave call</Button>
          </div>
        </>
      )}
    </section>
  )
}
