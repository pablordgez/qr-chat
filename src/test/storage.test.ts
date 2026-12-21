import { describe, it, expect, beforeEach } from 'vitest'
import {
  LOCAL_STORAGE_KEY,
  groupChatsByContact,
  getAllChats,
  saveChatSession,
  getChatById,
  deleteChatSession,
  clearAllChats,
  updateChatContactName,
} from '../services/storage.ts'
import type { ChatSession } from '../types/chat.ts'

describe('Storage service', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('groups chats by contact correctly', () => {
    const chats: ChatSession[] = [
      {
        id: '1',
        title: 'Chat 1',
        contactName: 'Carlos',
        createdAt: 1000,
        mode: 'p2p',
        messages: [{ id: 'm1', sender: 'me', text: 'Hola', timestamp: 1000 }],
      },
      {
        id: '2',
        title: 'Chat 2',
        contactName: 'Ana',
        createdAt: 3000,
        mode: 'p2p',
        messages: [
          { id: 'm2', sender: 'me', text: 'Buenos días', timestamp: 3000 },
          { id: 'm3', sender: 'other', text: 'Hola', timestamp: 3050 },
        ],
      },
      {
        id: '3',
        title: 'Chat 3',
        contactName: 'Carlos',
        createdAt: 2000,
        mode: 'face-to-face',
        messages: [{ id: 'm4', sender: 'me', text: '¿Qué tal?', timestamp: 2000 }],
      },
      {
        id: '4',
        title: 'Chat 4',
        // unassigned
        createdAt: 500,
        mode: 'p2p',
        messages: [{ id: 'm5', sender: 'other', text: 'Test', timestamp: 500 }],
      },
    ]

    const groups = groupChatsByContact(chats)
    expect(groups).toHaveLength(3)

    // Ana has the most recent activity (3000), should be first
    expect(groups[0].contactName).toBe('Ana')
    expect(groups[0].chats).toHaveLength(1)
    expect(groups[0].totalMessages).toBe(2)

    // Carlos has 2 chats, last activity 2000
    expect(groups[1].contactName).toBe('Carlos')
    expect(groups[1].chats).toHaveLength(2)
    expect(groups[1].totalMessages).toBe(2)

    // Unassigned should be at the end
    expect(groups[2].isUnassigned).toBe(true)
    expect(groups[2].chats).toHaveLength(1)
  })

  it('saves, retrieves, updates contact, and deletes chats via localStorage fallback in node/jsdom', async () => {
    const session: ChatSession = {
      id: 'session-101',
      title: 'Conversación médica',
      contactName: 'Dr. López',
      createdAt: Date.now(),
      mode: 'p2p',
      messages: [{ id: 'msg-1', sender: 'me', text: 'Tengo una consulta', timestamp: Date.now() }],
    }

    await saveChatSession(session)
    const fetched = await getChatById('session-101')
    expect(fetched).toBeDefined()
    expect(fetched?.contactName).toBe('Dr. López')

    await updateChatContactName('session-101', 'Doctor López (Consulta)')
    const updated = await getChatById('session-101')
    expect(updated?.contactName).toBe('Doctor López (Consulta)')

    const all = await getAllChats()
    expect(all.length).toBeGreaterThanOrEqual(1)

    await deleteChatSession('session-101')
    const deleted = await getChatById('session-101')
    expect(deleted).toBeUndefined()
  })

  it('clears all chats including localStorage fallback and handles corrupted entries safely', async () => {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify([{ bad: true }, null, 'corrupt']))
    expect(await getAllChats()).toEqual([])

    const session: ChatSession = {
      id: 'session-202',
      title: 'Chat temporal',
      createdAt: Date.now(),
      mode: 'p2p',
      messages: [{ id: 'm1', sender: 'me', text: 'Hola', timestamp: Date.now() }],
    }
    await saveChatSession(session)
    expect(await getAllChats()).toHaveLength(1)

    await clearAllChats()
    expect(localStorage.getItem(LOCAL_STORAGE_KEY)).toBeNull()
    expect(await getAllChats()).toEqual([])
  })
})
