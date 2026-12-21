import { useState, useEffect, useCallback } from 'react'
import { ThemeProvider } from './theme/ThemeContext.tsx'
import { I18nProvider } from './i18n/I18nContext.tsx'
import { Header } from './components/common/Header.tsx'
import { ChatList } from './components/home/ChatList.tsx'
import { NewChatModal } from './components/session/NewChatModal.tsx'
import { GuestConnectScreen } from './components/session/GuestConnectScreen.tsx'
import { ActiveChat } from './components/chat/ActiveChat.tsx'
import { FaceToFaceChat } from './components/faceToFace/FaceToFaceChat.tsx'
import { ArchivedChatViewer } from './components/chat/ArchivedChatViewer.tsx'
import { HOST_PEER_ID_PATTERN, PeerService } from './services/peerService.ts'
import { getAllChats } from './services/storage.ts'
import type { ChatSession } from './types/chat.ts'

type ActiveView = 'home' | 'active_chat' | 'guest_connecting' | 'face_to_face' | 'archived_chat'

function parseJoinPeerId(hash: string): string | null {
  if (!hash) return null
  const match = hash.match(/(?:^#|&)join=([^&]+)/)
  if (!match?.[1]) return null
  try {
    const decoded = decodeURIComponent(match[1]).trim()
    return HOST_PEER_ID_PATTERN.test(decoded) ? decoded : null
  } catch {
    return null
  }
}

function MainContent() {
  const [activeView, setActiveView] = useState<ActiveView>('home')
  const [chats, setChats] = useState<ChatSession[]>([])
  const [showNewChatModal, setShowNewChatModal] = useState<boolean>(false)
  const [targetJoinPeerId, setTargetJoinPeerId] = useState<string | null>(null)
  const [activePeerService, setActivePeerService] = useState<PeerService | null>(null)
  const [isHost, setIsHost] = useState<boolean>(false)
  const [viewingChat, setViewingChat] = useState<ChatSession | null>(null)

  const clearHash = useCallback(() => {
    if (typeof window !== 'undefined' && window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search)
    }
  }, [])

  // Size the layout to the visible viewport so the on-screen keyboard never pushes the
  // header off-screen (iOS ignores interactive-widget=resizes-content)
  useEffect(() => {
    const vv = window.visualViewport
    if (!vv) return
    const sync = () => {
      if (vv.scale > 1.01) return
      document.documentElement.style.setProperty('--app-height', `${vv.height}px`)
      if (window.scrollY) window.scrollTo(0, 0)
    }
    sync()
    vv.addEventListener('resize', sync)
    vv.addEventListener('scroll', sync)
    return () => {
      vv.removeEventListener('resize', sync)
      vv.removeEventListener('scroll', sync)
    }
  }, [])

  // Load chats from IndexedDB
  const refreshChats = useCallback(async () => {
    try {
      const list = await getAllChats()
      setChats(list)
    } catch (err) {
      console.error('Error refreshing chats:', err)
    }
  }, [])

  useEffect(() => {
    refreshChats()
  }, [refreshChats])

  // Parse and validate URL hash for #join=<peerId>
  const checkUrlHashForJoin = useCallback(() => {
    if (typeof window === 'undefined') return
    const hash = window.location.hash
    if (!hash || !hash.includes('join=')) return

    const peerId = parseJoinPeerId(hash)
    if (peerId) {
      setShowNewChatModal(false)
      setTargetJoinPeerId(peerId)
      setActiveView('guest_connecting')
    } else {
      clearHash()
    }
  }, [clearHash])

  useEffect(() => {
    checkUrlHashForJoin()
    window.addEventListener('hashchange', checkUrlHashForJoin)
    return () => window.removeEventListener('hashchange', checkUrlHashForJoin)
  }, [checkUrlHashForJoin])

  const handleStartHostChat = (service: PeerService) => {
    setShowNewChatModal(false)
    setActivePeerService(service)
    setIsHost(true)
    setActiveView('active_chat')
  }

  const handleGuestConnected = (service: PeerService) => {
    clearHash()
    setShowNewChatModal(false)
    setTargetJoinPeerId(null)
    setActivePeerService(service)
    setIsHost(false)
    setActiveView('active_chat')
  }

  const handleStartFaceToFace = () => {
    setShowNewChatModal(false)
    clearHash()
    setTargetJoinPeerId(null)
    if (activePeerService) {
      activePeerService.cleanup()
      setActivePeerService(null)
    }
    setActiveView('face_to_face')
  }

  const handleChatEnded = async () => {
    if (activePeerService) {
      activePeerService.cleanup()
      setActivePeerService(null)
    }
    setActiveView('home')
    await refreshChats()
  }

  const handleGoHome = async () => {
    if (activeView === 'active_chat' && activePeerService) {
      // Allow user to leave active chat
      activePeerService.cleanup()
      setActivePeerService(null)
    }
    clearHash()
    setTargetJoinPeerId(null)
    setViewingChat(null)
    setActiveView('home')
    await refreshChats()
  }

  return (
    <div className="h-[var(--app-height,100dvh)] flex flex-col overflow-hidden pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] bg-white dark:bg-neutral-950 text-neutral-950 dark:text-neutral-50">
      <Header onGoHome={handleGoHome} onDataCleared={refreshChats} />

      <main className="flex-1 min-h-0 overflow-y-auto flex flex-col">
        {/* VIEW 1: HOME (CHAT LIST) */}
        {activeView === 'home' && (
          <ChatList
            chats={chats}
            onOpenChat={(chat) => {
              setViewingChat(chat)
              setActiveView('archived_chat')
            }}
            onNewChatClick={() => setShowNewChatModal(true)}
            onStartFaceToFace={handleStartFaceToFace}
            onRefreshChats={refreshChats}
          />
        )}

        {/* VIEW 2: GUEST CONNECTING (JOINED VIA QR CODE) */}
        {activeView === 'guest_connecting' && targetJoinPeerId && (
          <GuestConnectScreen
            targetPeerId={targetJoinPeerId}
            onConnected={handleGuestConnected}
            onStartFaceToFace={handleStartFaceToFace}
            onCancel={handleGoHome}
          />
        )}

        {/* VIEW 3: ACTIVE P2P CHAT */}
        {activeView === 'active_chat' && activePeerService && (
          <ActiveChat
            peerService={activePeerService}
            isHost={isHost}
            onChatEnded={handleChatEnded}
            onSwitchToFaceToFace={handleStartFaceToFace}
          />
        )}

        {/* VIEW 4: FACE-TO-FACE (PASARSE EL MÓVIL) */}
        {activeView === 'face_to_face' && (
          <FaceToFaceChat onBackToHome={handleGoHome} />
        )}

        {/* VIEW 5: ARCHIVED CHAT VIEWER */}
        {activeView === 'archived_chat' && viewingChat && (
          <ArchivedChatViewer
            chat={viewingChat}
            onBack={handleGoHome}
            onDeleted={handleGoHome}
            onContactUpdated={(updated) => {
              setViewingChat(updated)
              refreshChats()
            }}
          />
        )}
      </main>

      {/* NEW CHAT MODAL (HOST QR GENERATION) */}
      {showNewChatModal && (
        <NewChatModal
          onClose={() => setShowNewChatModal(false)}
          onPeerConnected={handleStartHostChat}
          onStartFaceToFace={handleStartFaceToFace}
        />
      )}
    </div>
  )
}

export function App() {
  return (
    <ThemeProvider>
      <I18nProvider>
        <MainContent />
      </I18nProvider>
    </ThemeProvider>
  )
}

export default App
