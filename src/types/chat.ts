export type ChatMode = 'p2p' | 'face-to-face'

export type MessageSender = 'me' | 'other'

export interface ChatMessage {
  id: string
  sender: MessageSender
  text: string
  timestamp: number
  translatedText?: string
  sourceLang?: string
  targetLang?: string
  showOriginal?: boolean
}

export interface TranslationLanguage {
  code: string
  name: string
  nativeName: string
  flag: string
}

export interface ChatSession {
  id: string
  title: string
  contactName?: string
  createdAt: number
  endedAt?: number
  mode: ChatMode
  messages: ChatMessage[]
}

export interface ContactGroup {
  contactName: string
  isUnassigned: boolean
  chats: ChatSession[]
  totalMessages: number
  lastActivity: number
}

export type PeerConnectionStatus =
  | 'idle'
  | 'initializing'
  | 'waiting_for_peer'
  | 'connecting'
  | 'connected'
  | 'disconnected'
  | 'error'

export interface PeerErrorDetail {
  code: 'PEERJS_CLOUD_ERROR' | 'CONNECTION_TIMEOUT' | 'ICE_FAILED' | 'OFFLINE' | 'PEER_UNAVAILABLE' | 'UNKNOWN'
  message: string
  recoverable: boolean
  suggestFaceToFace: boolean
}

export interface PeerMessagePayload {
  type: 'text' | 'typing' | 'leave'
  id?: string
  text?: string
  timestamp?: number
  isTyping?: boolean
  sourceLang?: string
}
