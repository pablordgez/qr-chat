import { Peer, type DataConnection } from 'peerjs'
import type {
  ChatMessage,
  PeerConnectionStatus,
  PeerErrorDetail,
  PeerMessagePayload,
} from '../types/chat.ts'

export interface PeerServiceEvents {
  onStatusChange?: (status: PeerConnectionStatus, error?: PeerErrorDetail) => void
  onMessageReceived?: (message: ChatMessage) => void
  onRemoteTyping?: (isTyping: boolean) => void
  onPeerDisconnected?: () => void
}

const ICE_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun2.l.google.com:19302' },
  { urls: 'stun:stun.cloudflare.com:3478' },
]

export const MAX_MESSAGE_LENGTH = 4000
const MAX_ID_LENGTH = 100
const LANG_PATTERN = /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$/

// randomUUID needs a secure context; the LAN HTTP fallback only has getRandomValues
function randomHex(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID().replace(/-/g, '')
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

export class PeerService {
  private peer: Peer | null = null
  private connection: DataConnection | null = null
  private events: PeerServiceEvents = {}
  private status: PeerConnectionStatus = 'idle'
  private peerId: string | null = null
  private isHost: boolean = false
  private connectionTimeoutTimer: ReturnType<typeof setTimeout> | null = null
  private retryCount: number = 0
  private maxRetries: number = 3
  private guestAccepted: boolean = false

  constructor(events: PeerServiceEvents = {}) {
    this.events = events
  }

  public setEvents(events: PeerServiceEvents): void {
    this.events = { ...this.events, ...events }
  }

  public getStatus(): PeerConnectionStatus {
    return this.status
  }

  public getPeerId(): string | null {
    return this.peerId
  }

  public getIsHost(): boolean {
    return this.isHost
  }

  private updateStatus(status: PeerConnectionStatus, error?: PeerErrorDetail): void {
    this.status = status
    this.events.onStatusChange?.(status, error)
  }

  /**
   * Initializes host mode: creates a new peer and waits for incoming connection.
   */
  public async initHost(): Promise<string> {
    this.cleanup()
    this.isHost = true
    this.retryCount = 0

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      const err: PeerErrorDetail = {
        code: 'OFFLINE',
        message: 'No hay conexión a internet detectada en tu dispositivo.',
        recoverable: true,
        suggestFaceToFace: true,
      }
      this.updateStatus('error', err)
      throw new Error(err.message)
    }

    this.updateStatus('initializing')

    return new Promise((resolve, reject) => {
      try {
        const generatedId = `qrchat-${randomHex()}`
        const peer = new Peer(generatedId, {
          config: {
            iceServers: ICE_SERVERS,
          },
          debug: 1,
        })
        this.peer = peer

        const initTimeout = setTimeout(() => {
          if (this.status === 'initializing') {
            const err: PeerErrorDetail = {
              code: 'CONNECTION_TIMEOUT',
              message: 'El servidor de señalización está tardando demasiado en responder.',
              recoverable: true,
              suggestFaceToFace: true,
            }
            this.updateStatus('error', err)
            reject(new Error(err.message))
          }
        }, 15000)

        peer.on('open', (id) => {
          clearTimeout(initTimeout)
          this.peerId = id
          this.updateStatus('waiting_for_peer')
          resolve(id)
        })

        peer.on('connection', (conn) => {
          // Only one guest per chat: once a guest has joined, the chat can't be rejoined
          if (this.guestAccepted || this.connection?.open) {
            conn.close()
            return
          }
          if (this.connection) {
            const stale = this.connection
            this.connection = null
            stale.close()
          }
          this.setupDataConnection(conn)
        })

        peer.on('error', (err) => {
          clearTimeout(initTimeout)
          this.handlePeerError(err)
          reject(err)
        })

        peer.on('disconnected', () => {
          this.attemptPeerReconnect()
        })
      } catch (err) {
        const errorDetail: PeerErrorDetail = {
          code: 'PEERJS_CLOUD_ERROR',
          message: 'Error al iniciar el servicio P2P.',
          recoverable: true,
          suggestFaceToFace: true,
        }
        this.updateStatus('error', errorDetail)
        reject(err)
      }
    })
  }

  /**
   * Connects to a host peer ID (guest mode).
   */
  public async connectToHost(targetPeerId: string): Promise<void> {
    this.cleanup()
    this.isHost = false
    this.retryCount = 0

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      const err: PeerErrorDetail = {
        code: 'OFFLINE',
        message: 'No hay conexión a internet para conectar con el chat.',
        recoverable: true,
        suggestFaceToFace: true,
      }
      this.updateStatus('error', err)
      throw new Error(err.message)
    }

    this.updateStatus('initializing')

    return new Promise((resolve, reject) => {
      try {
        const guestId = `guest-${randomHex()}`
        const peer = new Peer(guestId, {
          config: {
            iceServers: ICE_SERVERS,
          },
          debug: 1,
        })
        this.peer = peer

        peer.on('open', (id) => {
          this.peerId = id
          this.updateStatus('connecting')

          const conn = peer.connect(targetPeerId, {
            reliable: true,
          })

          this.setupDataConnection(conn)

          this.connectionTimeoutTimer = setTimeout(() => {
            if (this.status !== 'connected') {
              const err: PeerErrorDetail = {
                code: 'CONNECTION_TIMEOUT',
                message: 'No se pudo establecer la conexión directa con el otro móvil a tiempo.',
                recoverable: true,
                suggestFaceToFace: true,
              }
              this.updateStatus('error', err)
              reject(new Error(err.message))
            }
          }, 18000)

          resolve()
        })

        peer.on('error', (err) => {
          this.handlePeerError(err)
          reject(err)
        })

        peer.on('disconnected', () => {
          this.attemptPeerReconnect()
        })
      } catch (err) {
        const errorDetail: PeerErrorDetail = {
          code: 'PEERJS_CLOUD_ERROR',
          message: 'No se pudo iniciar la conexión P2P.',
          recoverable: true,
          suggestFaceToFace: true,
        }
        this.updateStatus('error', errorDetail)
        reject(err)
      }
    })
  }

  private setupDataConnection(conn: DataConnection): void {
    this.connection = conn

    conn.on('open', () => {
      if (this.connection !== conn) return
      this.guestAccepted = true
      if (this.connectionTimeoutTimer) {
        clearTimeout(this.connectionTimeoutTimer)
        this.connectionTimeoutTimer = null
      }
      this.retryCount = 0
      this.updateStatus('connected')
    })

    conn.on('data', (data) => {
      if (this.connection !== conn) return
      this.handleIncomingData(data)
    })

    conn.on('close', () => {
      if (this.connection !== conn) return
      this.connection = null
      this.updateStatus('disconnected')
      this.events.onPeerDisconnected?.()
    })

    conn.on('error', (err) => {
      if (this.connection !== conn) return
      console.warn('DataConnection error:', err)
      this.connection = null
      const errorDetail: PeerErrorDetail = {
        code: 'ICE_FAILED',
        message: 'La conexión directa se ha interrumpido.',
        recoverable: true,
        suggestFaceToFace: true,
      }
      this.updateStatus('error', errorDetail)
    })
  }

  private handleIncomingData(data: unknown): void {
    if (!data || typeof data !== 'object') return
    const payload = data as Record<string, unknown>

    if (payload.type === 'text') {
      const { id, timestamp, sourceLang } = payload
      if (typeof payload.text !== 'string') return
      const text = payload.text.trim()
      if (!text || text.length > MAX_MESSAGE_LENGTH) return
      if (typeof id !== 'string' || !id || id.length > MAX_ID_LENGTH) return
      if (typeof timestamp !== 'number' || !Number.isFinite(timestamp)) return

      const msg: ChatMessage = {
        id,
        sender: 'other',
        text,
        timestamp,
        sourceLang:
          typeof sourceLang === 'string' && LANG_PATTERN.test(sourceLang) ? sourceLang : undefined,
      }
      this.events.onMessageReceived?.(msg)
    } else if (payload.type === 'typing') {
      this.events.onRemoteTyping?.(Boolean(payload.isTyping))
    } else if (payload.type === 'leave') {
      this.updateStatus('disconnected')
      this.events.onPeerDisconnected?.()
    }
  }

  public sendMessage(text: string, sourceLang?: string): ChatMessage | null {
    if (!this.connection || this.status !== 'connected') {
      console.warn('Cannot send message: connection not ready')
      return null
    }

    const trimmed = text.trim()
    if (!trimmed || trimmed.length > MAX_MESSAGE_LENGTH) return null

    const message: ChatMessage = {
      id: `msg-${randomHex()}`,
      sender: 'me',
      text: trimmed,
      timestamp: Date.now(),
      sourceLang,
    }

    const payload: PeerMessagePayload = {
      type: 'text',
      id: message.id,
      text: message.text,
      timestamp: message.timestamp,
      sourceLang,
    }

    try {
      this.connection.send(payload)
      return message
    } catch (err) {
      console.error('Error sending message:', err)
      return null
    }
  }

  public sendTyping(isTyping: boolean): void {
    if (this.connection && this.status === 'connected') {
      try {
        this.connection.send({ type: 'typing', isTyping })
      } catch {
        // Non-critical
      }
    }
  }

  public disconnect(): void {
    if (this.connection && this.status === 'connected') {
      try {
        this.connection.send({ type: 'leave' })
      } catch {
        // Best-effort
      }
    }
    this.cleanup()
    this.updateStatus('disconnected')
  }

  private attemptPeerReconnect(): void {
    if (this.peer && !this.peer.destroyed && this.retryCount < this.maxRetries) {
      this.retryCount++
      console.log(`Reconnecting peer attempt ${this.retryCount}/${this.maxRetries}...`)
      try {
        this.peer.reconnect()
        return
      } catch (err) {
        console.warn('Peer reconnect failed:', err)
      }
    }

    const err: PeerErrorDetail = {
      code: 'PEERJS_CLOUD_ERROR',
      message: 'Se perdió la conexión con el servidor de señalización.',
      recoverable: true,
      suggestFaceToFace: true,
    }
    this.updateStatus('error', err)
  }

  private handlePeerError(err: unknown): void {
    const errorType = (err as { type?: string })?.type
    console.error('Peer error:', errorType, err)

    let code: PeerErrorDetail['code'] = 'UNKNOWN'
    let message = 'Ocurrió un problema de comunicación de red.'

    if (errorType === 'network' || errorType === 'server-error' || errorType === 'socket-error' || errorType === 'socket-closed') {
      code = 'PEERJS_CLOUD_ERROR'
      message = 'No se pudo conectar con el servidor PeerJS Cloud. Comprueba tu conexión a internet.'
    } else if (errorType === 'peer-unavailable') {
      code = 'PEER_UNAVAILABLE'
      message = 'El código QR o el chat ya no está disponible o la otra persona se desconectó.'
    } else if (errorType === 'webrtc') {
      code = 'ICE_FAILED'
      message = 'Los dispositivos no pudieron negociar el canal directo P2P.'
    }

    const detail: PeerErrorDetail = {
      code,
      message,
      recoverable: true,
      suggestFaceToFace: true,
    }

    this.updateStatus('error', detail)
  }

  public cleanup(): void {
    if (this.connectionTimeoutTimer) {
      clearTimeout(this.connectionTimeoutTimer)
      this.connectionTimeoutTimer = null
    }
    if (this.connection) {
      try {
        this.connection.close()
      } catch {
        // Ignore
      }
      this.connection = null
    }
    if (this.peer) {
      try {
        this.peer.destroy()
      } catch {
        // Ignore
      }
      this.peer = null
    }
    this.peerId = null
    this.guestAccepted = false
  }
}
