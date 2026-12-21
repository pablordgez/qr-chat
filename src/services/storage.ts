import { openDB, type IDBPDatabase } from 'idb'
import type { ChatSession, ContactGroup } from '../types/chat.ts'

const DB_NAME = 'qr-chat-db'
const DB_VERSION = 1
const STORE_NAME = 'chats'

interface QrChatDBSchema {
  chats: {
    key: string
    value: ChatSession
    indexes: {
      'by-created': number
      'by-contact': string
    }
  }
}

let dbPromise: Promise<IDBPDatabase<QrChatDBSchema>> | null = null

function getDB(): Promise<IDBPDatabase<QrChatDBSchema>> {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('IndexedDB not supported in current environment'))
  }
  if (!dbPromise) {
    dbPromise = openDB<QrChatDBSchema>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' })
          store.createIndex('by-created', 'createdAt')
          store.createIndex('by-contact', 'contactName')
        }
      },
    })
  }
  return dbPromise
}

// Fallback to localStorage if IndexedDB is unavailable
export const LOCAL_STORAGE_KEY = 'qr_chat_sessions_fallback_v1'
export const MAX_CONTACT_NAME_LENGTH = 80

function isValidChatSession(item: unknown): item is ChatSession {
  if (!item || typeof item !== 'object') return false
  const c = item as Record<string, unknown>
  return (
    typeof c.id === 'string' &&
    typeof c.title === 'string' &&
    typeof c.createdAt === 'number' &&
    Array.isArray(c.messages)
  )
}

function getLocalStorageChats(): ChatSession[] {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(isValidChatSession)
  } catch {
    return []
  }
}

function saveLocalStorageChats(chats: ChatSession[]): void {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(chats))
  } catch (err) {
    console.error('Error saving to localStorage fallback:', err)
  }
}

export async function getAllChats(): Promise<ChatSession[]> {
  try {
    const db = await getDB()
    const chats = await db.getAllFromIndex(STORE_NAME, 'by-created')
    // Return newest first
    return chats.reverse()
  } catch (err) {
    console.warn('IndexedDB unavailable, using localStorage fallback', err)
    const chats = getLocalStorageChats()
    return chats.sort((a, b) => b.createdAt - a.createdAt)
  }
}

export async function getChatById(id: string): Promise<ChatSession | undefined> {
  try {
    const db = await getDB()
    return await db.get(STORE_NAME, id)
  } catch {
    const chats = getLocalStorageChats()
    return chats.find((c) => c.id === id)
  }
}

export async function saveChatSession(chat: ChatSession): Promise<void> {
  try {
    const db = await getDB()
    await db.put(STORE_NAME, chat)
  } catch {
    const chats = getLocalStorageChats()
    const index = chats.findIndex((c) => c.id === chat.id)
    if (index >= 0) {
      chats[index] = chat
    } else {
      chats.unshift(chat)
    }
    saveLocalStorageChats(chats)
  }
}

export async function deleteChatSession(id: string): Promise<void> {
  try {
    const db = await getDB()
    await db.delete(STORE_NAME, id)
  } catch {
    const chats = getLocalStorageChats().filter((c) => c.id !== id)
    saveLocalStorageChats(chats)
  }
}

/**
 * Clears all stored chats across both IndexedDB and the localStorage fallback.
 */
export async function clearAllChats(): Promise<void> {
  try {
    const db = await getDB()
    await db.clear(STORE_NAME)
  } catch {
    // IndexedDB unavailable; fallback cleared below
  }
  try {
    localStorage.removeItem(LOCAL_STORAGE_KEY)
  } catch {
    // Ignore storage access errors
  }
}

export async function updateChatContactName(id: string, contactName: string): Promise<ChatSession | undefined> {
  const cleanName = contactName.trim().slice(0, MAX_CONTACT_NAME_LENGTH)
  const chat = await getChatById(id)
  if (!chat) return undefined

  chat.contactName = cleanName.length > 0 ? cleanName : undefined
  await saveChatSession(chat)
  return chat
}

/**
 * Groups chats by contact name, placing unassigned contacts in a dedicated section.
 * Groups are ordered by most recent activity.
 */
export function groupChatsByContact(chats: ChatSession[]): ContactGroup[] {
  const groupsMap = new Map<string, ChatSession[]>()
  const unassigned: ChatSession[] = []

  for (const chat of chats) {
    const contact = chat.contactName?.trim()
    if (contact && contact.length > 0) {
      const existing = groupsMap.get(contact) ?? []
      existing.push(chat)
      groupsMap.set(contact, existing)
    } else {
      unassigned.push(chat)
    }
  }

  const result: ContactGroup[] = []

  // Add assigned groups
  for (const [contactName, groupChats] of groupsMap.entries()) {
    const sortedChats = [...groupChats].sort((a, b) => b.createdAt - a.createdAt)
    const lastActivity = sortedChats[0]?.createdAt ?? 0
    const totalMessages = sortedChats.reduce((acc, c) => acc + c.messages.length, 0)

    result.push({
      contactName,
      isUnassigned: false,
      chats: sortedChats,
      totalMessages,
      lastActivity,
    })
  }

  // Sort named contacts by last activity desc
  result.sort((a, b) => b.lastActivity - a.lastActivity)

  // Add unassigned if present
  if (unassigned.length > 0) {
    const sortedUnassigned = [...unassigned].sort((a, b) => b.createdAt - a.createdAt)
    const lastActivity = sortedUnassigned[0]?.createdAt ?? 0
    const totalMessages = sortedUnassigned.reduce((acc, c) => acc + c.messages.length, 0)

    result.push({
      contactName: 'Sin contacto asignado',
      isUnassigned: true,
      chats: sortedUnassigned,
      totalMessages,
      lastActivity,
    })
  }

  return result
}
