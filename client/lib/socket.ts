'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
import { wsUrl, frameSession } from './api'

export type SocketStatus = 'connecting' | 'open' | 'reconnecting' | 'closed'
export interface ServerMessage { type: string; version?: number; [k: string]: unknown }

const HEARTBEAT_MS = 5000
const BACKOFF = [500, 1000, 2000, 4000]
const FINAL = new Set([1000, 1003, 4401, 4403, 4404, 4409, 4410])

/** Session WebSocket with hello, heartbeat, visibility and reconnect (007 contracts/websocket.md). */
export function useSessionSocket(sessionId: string, onMessage: (m: ServerMessage) => void) {
  const [status, setStatus] = useState<SocketStatus>('connecting')
  const [closeCode, setCloseCode] = useState<number | null>(null)
  const handler = useRef(onMessage)
  handler.current = onMessage
  const socket = useRef<WebSocket | null>(null)
  /** Sends on the live socket. Returns false while it is reconnecting. */
  const send = useCallback((m: object) => {
    const ws = socket.current
    if (ws?.readyState !== WebSocket.OPEN) return false
    ws.send(JSON.stringify(m)); return true
  }, [])

  useEffect(() => {
    let ws: WebSocket | null = null
    let attempt = 0, seq = 0, stopped = false
    let beat: ReturnType<typeof setInterval> | undefined, retry: ReturnType<typeof setTimeout> | undefined
    const send = (m: object) => { if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify(m)) }
    const onVisibility = () => send({ type: 'visibility', state: document.visibilityState })
    const mobile = (navigator as Navigator & { userAgentData?: { mobile?: boolean } }).userAgentData?.mobile ?? /Mobi/.test(navigator.userAgent)

    const connect = () => {
      const frame = frameSession()
      ws = new WebSocket(`${wsUrl()}/ws/sessions/${sessionId}`, frame ? [`dakika.demo.${frame}`] : undefined)
      socket.current = ws
      ws.onopen = () => {
        attempt = 0
        setStatus('open')
        send({ type: 'hello', client_time: new Date().toISOString(), visibility: document.visibilityState, mobile })
        beat = setInterval(() => send({ type: 'heartbeat', seq: ++seq }), HEARTBEAT_MS)
      }
      ws.onmessage = (e) => { try { handler.current(JSON.parse(String(e.data))) } catch { /* ignore malformed frames */ } }
      ws.onclose = (e) => {
        clearInterval(beat)
        if (stopped) return
        if (FINAL.has(e.code)) { setCloseCode(e.code); setStatus('closed'); return }
        setStatus('reconnecting')
        const wait = e.code === 4408 ? 10_000 : (BACKOFF[attempt] ?? 4000) + Math.random() * 500
        attempt++
        retry = setTimeout(connect, wait)
      }
    }
    connect()
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('pagehide', onVisibility)
    return () => {
      stopped = true
      clearInterval(beat); clearTimeout(retry)
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('pagehide', onVisibility)
      ws?.close(1000)
    }
  }, [sessionId])

  return { status, closeCode, send }
}
