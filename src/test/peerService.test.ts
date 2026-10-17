import { describe, it, expect, vi, beforeEach } from 'vitest'
import { PeerService } from '../services/peerService.ts'

// Mock PeerJS
vi.mock('peerjs', () => {
  return {
    Peer: class MockPeer {
      id: string
      callbacks: Record<string, ((...args: unknown[]) => void)[]> = {}
      destroyed = false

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

      reconnect() {}
    },
  }
})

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

  it('cleans up and resets state on disconnect', async () => {
    await service.initHost()
    service.cleanup()
    expect(service.getPeerId()).toBeNull()
  })
})
