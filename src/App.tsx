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
import { PeerService } from './services/peerService.ts'
import { getAllChats } from './services/storage.ts'
import type { ChatSession } from './types/chat.ts'

type ActiveView = 'home' | 'active_chat' | 'guest_connecting' | 'face_to_face' | 'archived_chat'

function MainContent() {
  const [activeView, setActiveView] = useState<ActiveView>(() => {
    if (typeof window !== 'undefined') {
      const search = window.location.search || ''
      const hash = window.location.hash || ''
      if (search.includes('view=face_to_face') || hash.includes('face_to_face')) return 'face_to_face'
    }
    return 'home'
  })
  const [chats, setChats] = useState<ChatSession[]>([])
  const [showNewChatModal, setShowNewChatModal] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const search = window.location.search || ''
      const hash = window.location.hash || ''
      if (search.includes('modal=qr') || hash.includes('qr')) return true
    }
    return false
  })
  const [targetJoinPeerId, setTargetJoinPeerId] = useState<string | null>(null)
  const [activePeerService, setActivePeerService] = useState<PeerService | null>(null)
  const [isHost, setIsHost] = useState<boolean>(false)
  const [viewingChat, setViewingChat] = useState<ChatSession | null>(null)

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

  // Parse URL hash for #join=<peerId> or screenshot views
  const checkUrlHashForJoin = useCallback(() => {
    if (typeof window === 'undefined') return
    const hash = window.location.hash
    if (hash && hash.includes('join=')) {
      const match = hash.match(/join=([^&]+)/)
      if (match && match[1]) {
        const peerId = decodeURIComponent(match[1])
        setTargetJoinPeerId(peerId)
        setActiveView('guest_connecting')
      }
    } else if (hash.includes('face_to_face')) {
      setActiveView('face_to_face')
    } else if (hash.includes('qr')) {
      setShowNewChatModal(true)
    }
  }, [])

  useEffect(() => {
    checkUrlHashForJoin()
    window.addEventListener('hashchange', checkUrlHashForJoin)
    return () => window.removeEventListener('hashchange', checkUrlHashForJoin)
  }, [checkUrlHashForJoin])

  const clearHash = () => {
    if (typeof window !== 'undefined' && window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search)
    }
  }

  const handleStartHostChat = (service: PeerService) => {
    setShowNewChatModal(false)
    setActivePeerService(service)
    setIsHost(true)
    setActiveView('active_chat')
  }

  const handleGuestConnected = (service: PeerService) => {
    clearHash()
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
    <div className="min-h-screen flex flex-col bg-white dark:bg-neutral-950 text-neutral-950 dark:text-neutral-50">
      <Header onGoHome={handleGoHome} onDataCleared={refreshChats} />

      <main className="flex-1 flex flex-col">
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
