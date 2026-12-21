import { describe, it, expect, vi, beforeEach } from 'vitest'
import {
  PeerService,
  MAX_MESSAGE_LENGTH,
  RATE_LIMIT_MAX_MESSAGES,
} from '../services/peerService.ts'
import type { ChatMessage } from '../types/chat.ts'

// Mock PeerJS
vi.mock('peerjs', () => {
  return {
    Peer: class MockPeer {
      id: string
      callbacks: Record<string, ((...args: unknown[]) => void)[]> = {}
      destroyed = false
      disconnected = false
      disconnect = vi.fn(() => {
        this.disconnected = true
      })
      reconnect = vi.fn()

      constructor(id?: string) {
        this.id = id || 'mock-peer-id'
        // auto fire 'open' on next tick
        setTimeout(() => {
          if (this.callbacks['open']) {
            this.callbacks['open'].forEach((cb) => cb(this.id))
          }
        }, 10)
      }

      on(event: string, callback: (...args: unknown[]) => void) {
        if (!this.callbacks[event]) this.callbacks[event] = []
        this.callbacks[event].push(callback)
      }

      emit(event: string, ...args: unknown[]) {
        this.callbacks[event]?.forEach((cb) => cb(...args))
      }

      connect(_targetId: string) {
        const mockConn = {
          callbacks: {} as Record<string, ((...args: unknown[]) => void)[]>,
          on(event: string, cb: (...args: unknown[]) => void) {
            if (!this.callbacks[event]) this.callbacks[event] = []
            this.callbacks[event].push(cb)
          },
          send: vi.fn(),
          close: vi.fn(),
        }
        setTimeout(() => {
          if (mockConn.callbacks['open']) {
            mockConn.callbacks['open'].forEach((cb) => cb())
          }
        }, 10)
        return mockConn
      }

      destroy() {
        this.destroyed = true
      }
    },
  }
})

type Handler = (...args: unknown[]) => void

interface MockConn {
  open: boolean
  callbacks: Record<string, Handler[]>
  on: (event: string, cb: Handler) => void
  emit: (event: string, ...args: unknown[]) => void
  send: ReturnType<typeof vi.fn>
  close: ReturnType<typeof vi.fn>
}

interface MockPeerHandle {
  emit: (event: string, ...args: unknown[]) => void
  disconnect: ReturnType<typeof vi.fn>
  reconnect: ReturnType<typeof vi.fn>
}

function makeConn(open = false): MockConn {
  const conn: MockConn = {
    open,
    callbacks: {},
    on(event, cb) {
      if (!conn.callbacks[event]) conn.callbacks[event] = []
      conn.callbacks[event].push(cb)
    },
    emit(event, ...args) {
      conn.callbacks[event]?.forEach((cb) => cb(...args))
    },
    send: vi.fn(),
    close: vi.fn(),
  }
  return conn
}

function hostPeer(service: PeerService): MockPeerHandle {
  return (service as unknown as { peer: MockPeerHandle }).peer
}

// Simulates a guest connecting to the host and the channel opening
function acceptGuest(service: PeerService): MockConn {
  const conn = makeConn()
  hostPeer(service).emit('connection', conn)
  conn.open = true
  conn.emit('open')
  return conn
}

const validPayload = { type: 'text', id: 'm1', text: 'hola', timestamp: 1700000000000 }

describe('PeerService', () => {
  let service: PeerService

  beforeEach(() => {
    service = new PeerService()
  })

  it('starts in idle state', () => {
    expect(service.getStatus()).toBe('idle')
    expect(service.getPeerId()).toBeNull()
  })

  it('initializes host and emits waiting_for_peer when open', async () => {
    const onStatusChange = vi.fn()
    service.setEvents({ onStatusChange })

    const peerId = await service.initHost()
    expect(peerId).toContain('qrchat-')
    expect(service.getStatus()).toBe('waiting_for_peer')
    expect(service.getIsHost()).toBe(true)
    expect(onStatusChange).toHaveBeenCalledWith('initializing', undefined)
    expect(onStatusChange).toHaveBeenCalledWith('waiting_for_peer', undefined)
  })

  it('cleans up and resets state on cleanup', async () => {
    await service.initHost()
    service.cleanup()
    expect(service.getPeerId()).toBeNull()
    expect(service.getStatus()).toBe('idle')
  })

  it('rejects invalid target peer IDs before connecting', async () => {
    const onStatusChange = vi.fn()
    service.setEvents({ onStatusChange })

    await expect(service.connectToHost('not-a-valid-id')).rejects.toThrow()
    await expect(service.connectToHost('qrchat-short')).rejects.toThrow()
    expect(service.getStatus()).toBe('error')
  })

  describe('connection hijack protection', () => {
    it('closes a second incoming connection and keeps sending to the first', async () => {
      await service.initHost()
      const first = acceptGuest(service)
      expect(service.getStatus()).toBe('connected')

      const attacker = makeConn(true)
      hostPeer(service).emit('connection', attacker)
      attacker.emit('open')

      expect(attacker.close).toHaveBeenCalledTimes(1)
      expect(first.close).not.toHaveBeenCalled()

      const sent = service.sendMessage('secreto')
      expect(sent).not.toBeNull()
      expect(first.send).toHaveBeenCalledTimes(1)
      expect(attacker.send).not.toHaveBeenCalled()
    })

    it('disconnects signaling server after accepting guest and ignores signaling drops', async () => {
      await service.initHost()
      const peer = hostPeer(service)
      acceptGuest(service)

      expect(peer.disconnect).toHaveBeenCalledTimes(1)
      peer.emit('disconnected')
      expect(peer.reconnect).not.toHaveBeenCalled()
      expect(service.getStatus()).toBe('connected')
    })

    it('ignores data and close events from a rejected connection', async () => {
      const onMessageReceived = vi.fn()
      const onPeerDisconnected = vi.fn()
      service.setEvents({ onMessageReceived, onPeerDisconnected })
      await service.initHost()
      acceptGuest(service)

      const attacker = makeConn(true)
      hostPeer(service).emit('connection', attacker)
      attacker.emit('data', validPayload)
      attacker.emit('data', { type: 'leave' })
      attacker.emit('close')
      attacker.emit('error', new Error('boom'))

      expect(onMessageReceived).not.toHaveBeenCalled()
      expect(onPeerDisconnected).not.toHaveBeenCalled()
      expect(service.getStatus()).toBe('connected')
    })

    it('replaces a connection that never opened so the guest can retry', async () => {
      const onMessageReceived = vi.fn()
      service.setEvents({ onMessageReceived })
      await service.initHost()
      const failed = makeConn(false)
      hostPeer(service).emit('connection', failed)

      const retry = acceptGuest(service)
      expect(failed.close).toHaveBeenCalledTimes(1)
      expect(retry.close).not.toHaveBeenCalled()
      expect(service.getStatus()).toBe('connected')

      failed.emit('data', validPayload)
      expect(onMessageReceived).not.toHaveBeenCalled()
      service.sendMessage('hola')
      expect(retry.send).toHaveBeenCalledTimes(1)
      expect(failed.send).not.toHaveBeenCalled()
    })

    it('rejects a new connection after the guest has left', async () => {
      const onMessageReceived = vi.fn()
      service.setEvents({ onMessageReceived })
      await service.initHost()
      const first = acceptGuest(service)
      first.open = false
      first.emit('close')
      expect(service.getStatus()).toBe('disconnected')

      const latecomer = makeConn(true)
      hostPeer(service).emit('connection', latecomer)
      latecomer.emit('open')
      latecomer.emit('data', validPayload)
      expect(latecomer.close).toHaveBeenCalledTimes(1)
      expect(onMessageReceived).not.toHaveBeenCalled()
      expect(service.getStatus()).toBe('disconnected')
    })
  })

  describe('incoming payload validation', () => {
    let received: ChatMessage[]
    let conn: MockConn

    beforeEach(async () => {
      received = []
      service.setEvents({ onMessageReceived: (m) => received.push(m) })
      await service.initHost()
      conn = acceptGuest(service)
    })

    it('delivers a valid message with trimmed text and locally generated id/timestamp', () => {
      const before = Date.now()
      conn.emit('data', { ...validPayload, text: '  hola  ', sourceLang: 'es', timestamp: 1e20 })
      const after = Date.now()

      expect(received).toHaveLength(1)
      expect(received[0].sender).toBe('other')
      expect(received[0].text).toBe('hola')
      expect(received[0].sourceLang).toBe('es')
      expect(received[0].id).toMatch(/^msg-[0-9a-f]{32}$/)
      expect(received[0].id).not.toBe('m1')
      expect(received[0].timestamp).toBeGreaterThanOrEqual(before)
      expect(received[0].timestamp).toBeLessThanOrEqual(after)
    })

    it('prevents duplicate id collisions even when peer sends identical ids', () => {
      conn.emit('data', { ...validPayload, id: 'same-id', text: 'uno' })
      conn.emit('data', { ...validPayload, id: 'same-id', text: 'dos' })
      expect(received).toHaveLength(2)
      expect(received[0].id).not.toBe(received[1].id)
    })

    it('rate-limits excessive message bursts from a peer', () => {
      for (let i = 0; i < RATE_LIMIT_MAX_MESSAGES + 10; i++) {
        conn.emit('data', { ...validPayload, id: `m-${i}`, text: `msg ${i}` })
      }
      expect(received).toHaveLength(RATE_LIMIT_MAX_MESSAGES)
    })

    it('drops malformed payloads', () => {
      conn.emit('data', { ...validPayload, text: { a: 1 } })
      conn.emit('data', { ...validPayload, text: '   ' })
      conn.emit('data', { ...validPayload, text: 'x'.repeat(MAX_MESSAGE_LENGTH + 1) })
      conn.emit('data', { ...validPayload, id: undefined })
      conn.emit('data', { ...validPayload, id: '' })
      conn.emit('data', { ...validPayload, id: 'i'.repeat(101) })
      conn.emit('data', { ...validPayload, id: 42 })
      conn.emit('data', { ...validPayload, timestamp: '123' })
      conn.emit('data', { ...validPayload, timestamp: NaN })
      conn.emit('data', { ...validPayload, timestamp: Infinity })
      conn.emit('data', { ...validPayload, type: 'bogus' })
      conn.emit('data', 'just a string')
      conn.emit('data', null)
      expect(received).toEqual([])
    })

    it('accepts text of exactly the maximum length', () => {
      conn.emit('data', { ...validPayload, text: 'x'.repeat(MAX_MESSAGE_LENGTH) })
      expect(received).toHaveLength(1)
    })

    it('keeps the message but clears an invalid sourceLang', () => {
      conn.emit('data', { ...validPayload, sourceLang: '<script>' })
      conn.emit('data', { ...validPayload, id: 'm2', sourceLang: { x: 1 } })
      conn.emit('data', { ...validPayload, id: 'm3', sourceLang: 'pt-BR' })
      expect(received.map((m) => m.sourceLang)).toEqual([undefined, undefined, 'pt-BR'])
    })

    it('coerces the typing flag to a boolean', () => {
      const onRemoteTyping = vi.fn()
      service.setEvents({ onRemoteTyping })
      conn.emit('data', { type: 'typing', isTyping: { a: 1 } })
      expect(onRemoteTyping).toHaveBeenCalledWith(true)
    })

    it('refuses to send text longer than the maximum', () => {
      expect(service.sendMessage('x'.repeat(MAX_MESSAGE_LENGTH + 1))).toBeNull()
      expect(conn.send).not.toHaveBeenCalled()
      expect(service.sendMessage('x'.repeat(MAX_MESSAGE_LENGTH))).not.toBeNull()
    })
  })

  describe('generated ids', () => {
    it('produces unique host ids with PeerJS-safe characters', async () => {
      const ids = new Set<string>()
      for (let i = 0; i < 20; i++) {
        const id = await new PeerService().initHost()
        expect(id).toMatch(/^qrchat-[0-9a-f]{32}$/)
        ids.add(id)
      }
      expect(ids.size).toBe(20)
    })

    it('uses unpredictable message ids', async () => {
      await service.initHost()
      const conn = acceptGuest(service)
      const a = service.sendMessage('uno')
      const b = service.sendMessage('dos')
      expect(a?.id).toMatch(/^msg-[0-9a-f]{32}$/)
      expect(a?.id).not.toBe(b?.id)
      expect(conn.send).toHaveBeenCalledTimes(2)
    })
  })
})
