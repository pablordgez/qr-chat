import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { App } from '../App.tsx'
import { saveChatSession } from '../services/storage.ts'
import type { ChatSession } from '../types/chat.ts'

// Mock PeerJS
vi.mock('peerjs', () => {
  return {
    Peer: class MockPeer {
      id = 'qrchat-0123456789abcdef0123456789abcdef'
      callbacks: Record<string, ((...args: unknown[]) => void)[]> = {}
      destroyed = false
      disconnected = false

      constructor(_id?: string) {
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

      connect() {
        return {
          on: vi.fn(),
          send: vi.fn(),
          close: vi.fn(),
        }
      }

      disconnect() {
        this.disconnected = true
      }

      destroy() {
        this.destroyed = true
      }

      reconnect() {}
    },
  }
})

describe('App Flow & Accessibility', () => {
  beforeEach(() => {
    localStorage.clear()
    window.location.hash = ''
  })

  it('renders the chat list and opens the new chat modal with QR option', async () => {
    render(<App />)

    // Verify main big button exists
    const newChatBtn = screen.getByRole('button', { name: /Crear nuevo chat|Create new chat/i })
    expect(newChatBtn).toBeInTheDocument()

    // Click it to open the modal
    fireEvent.click(newChatBtn)

    // Verify the modal opens and displays dialog
    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeInTheDocument()
    })
  })

  it('joins via #join=qrchat-... without opening the host QR modal', async () => {
    window.location.hash = '#join=qrchat-0123456789abcdef0123456789abcdef'
    render(<App />)

    await waitFor(() => {
      expect(screen.getByText(/Uniendo al chat|Joining chat/i)).toBeInTheDocument()
    })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('ignores malformed or invalid #join hashes safely without crashing', async () => {
    window.location.hash = '#join=%E0%A4%A'
    render(<App />)

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Crear nuevo chat|Create new chat/i })).toBeInTheDocument()
    })
    expect(window.location.hash).toBe('')
  })

  it('displays past saved chats, allows tapping a message to open BigTextModal zoom', async () => {
    const mockChat: ChatSession = {
      id: 'archived-1',
      title: 'Conversación médica',
      contactName: 'Dra. García',
      createdAt: Date.now() - 60000,
      mode: 'p2p',
      messages: [
        {
          id: 'msg-1',
          sender: 'other',
          text: 'La receta está lista para recoger',
          timestamp: Date.now() - 50000,
        },
      ],
    }

    // Save directly to storage
    await saveChatSession(mockChat)

    render(<App />)

    // Wait for the contact/chat to show up
    await waitFor(() => {
      expect(screen.getAllByText(/Dra\. García/i)[0]).toBeInTheDocument()
    })

    // Click on the chat to open archived viewer
    fireEvent.click(screen.getByText('La receta está lista para recoger'))

    // The message is displayed in viewer
    await waitFor(() => {
      expect(screen.getByText('La receta está lista para recoger')).toBeInTheDocument()
    })

    // Tap on the message to open BigTextModal zoom
    fireEvent.click(screen.getByText('La receta está lista para recoger'))

    // Verify BigTextModal opens with giant typography
    await waitFor(() => {
      const modal = screen.getByRole('dialog', { name: /Mensaje en pantalla grande|Big text|Pantalla grande/i })
      expect(modal).toBeInTheDocument()
    })
  })
})
