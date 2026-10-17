import React, { useState, useEffect, useRef } from 'react'
import {
  Send,
  PhoneOff,
  User,
  Edit2,
  Mic,
  MicOff,
  AlertCircle,
  Smartphone,
  Check,
} from 'lucide-react'
import { PeerService } from '../../services/peerService.ts'
import type { ChatMessage, ChatSession } from '../../types/chat.ts'
import { saveChatSession } from '../../services/storage.ts'
import { BigTextModal } from '../common/BigTextModal.tsx'
import { useI18n } from '../../i18n/I18nContext.tsx'

interface ActiveChatProps {
  peerService: PeerService
  isHost: boolean
  onChatEnded: () => void
  onSwitchToFaceToFace: () => void
}

export const ActiveChat: React.FC<ActiveChatProps> = ({
  peerService,
  isHost: _isHost,
  onChatEnded,
  onSwitchToFaceToFace,
}) => {
  const { t, effectiveLanguage } = useI18n()
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [inputText, setInputText] = useState<string>('')
  const [contactName, setContactName] = useState<string>('')
  const [isEditingContact, setIsEditingContact] = useState<boolean>(false)
  const [isPeerConnected, setIsPeerConnected] = useState<boolean>(true)
  const [isRemoteTyping, setIsRemoteTyping] = useState<boolean>(false)
  const [zoomedMessage, setZoomedMessage] = useState<ChatMessage | null>(null)
  const [showEndConfirm, setShowEndConfirm] = useState<boolean>(false)
  const [isListening, setIsListening] = useState<boolean>(false)

  const messagesEndRef = useRef<HTMLDivElement>(null)
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const sessionIdRef = useRef<string>(`p2p-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`)
  const sessionCreatedAtRef = useRef<number>(Date.now())

  const recognitionRef = useRef<any>(null)

  const quickPhrases: string[] = t('quickPhrases') || []

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isRemoteTyping])

  useEffect(() => {
    peerService.setEvents({
      onMessageReceived: (msg) => {
        setMessages((prev) => [...prev, msg])
        setIsRemoteTyping(false)
      },
      onRemoteTyping: (isTyping) => {
        setIsRemoteTyping(isTyping)
        if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current)
        if (isTyping) {
          typingTimeoutRef.current = setTimeout(() => setIsRemoteTyping(false), 3000)
        }
      },
      onPeerDisconnected: () => {
        setIsPeerConnected(false)
      },
      onStatusChange: (status) => {
        if (status === 'disconnected') {
          setIsPeerConnected(false)
        }
      },
    })

    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (SpeechRec) {
      try {
        const recog = new SpeechRec()
        recog.continuous = false
        recog.interimResults = false
        recog.lang = effectiveLanguage === 'es' ? 'es-ES' : 'en-US'
        recog.onresult = (event: any) => {
          const transcript = event.results[0][0].transcript
          setInputText((prev) => (prev ? `${prev} ${transcript}` : transcript))
          setIsListening(false)
        }
        recog.onerror = () => setIsListening(false)
        recog.onend = () => setIsListening(false)
        recognitionRef.current = recog
      } catch (err) {
        console.warn('SpeechRecognition error:', err)
      }
    }

    return () => {
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current)
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort()
        } catch {}
      }
    }
  }, [peerService, effectiveLanguage])

  // Auto-save to local storage / IndexedDB
  useEffect(() => {
    if (messages.length === 0) return

    const session: ChatSession = {
      id: sessionIdRef.current,
      title: contactName.trim() || `Chat ${new Date(sessionCreatedAtRef.current).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
      contactName: contactName.trim() || undefined,
      createdAt: sessionCreatedAtRef.current,
      endedAt: isPeerConnected ? undefined : Date.now(),
      mode: 'p2p',
      messages,
    }

    saveChatSession(session).catch((err) => console.error('Error saving session:', err))
  }, [messages, contactName, isPeerConnected])

  const handleSendMessage = (textToSend?: string) => {
    const text = (textToSend ?? inputText).trim()
    if (!text) return

    const sentMessage = peerService.sendMessage(text)
    if (sentMessage) {
      setMessages((prev) => [...prev, sentMessage])
      if (!textToSend) setInputText('')
      peerService.sendTyping(false)
    }
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputText(e.target.value)
    peerService.sendTyping(e.target.value.length > 0)
  }

  const toggleSpeechRecognition = () => {
    if (!recognitionRef.current) return
    if (isListening) {
      recognitionRef.current.stop()
      setIsListening(false)
    } else {
      try {
        recognitionRef.current.start()
        setIsListening(true)
      } catch {
        setIsListening(false)
      }
    }
  }

  const handleEndChat = async () => {
    if (messages.length > 0) {
      const session: ChatSession = {
        id: sessionIdRef.current,
        title: contactName.trim() || `Chat ${new Date(sessionCreatedAtRef.current).toLocaleDateString([], { day: 'numeric', month: 'short' })}`,
        contactName: contactName.trim() || undefined,
        createdAt: sessionCreatedAtRef.current,
        endedAt: Date.now(),
        mode: 'p2p',
        messages,
      }
      await saveChatSession(session)
    }

    peerService.disconnect()
    onChatEnded()
  }

  return (
    <div className="flex flex-col h-[calc(100svh-65px)] max-w-3xl mx-auto w-full bg-white dark:bg-black text-neutral-950 dark:text-neutral-50 transition-colors">
      {/* Top chat bar */}
      <div className="bg-white dark:bg-black border-b border-neutral-200 dark:border-neutral-800 px-4 py-2.5 flex items-center justify-between gap-3">
        {/* Contact Name & status */}
        <div className="flex-1 flex items-center gap-2 overflow-hidden">
          <div className="w-9 h-9 rounded-full border border-neutral-200 dark:border-neutral-800 bg-neutral-100 dark:bg-neutral-900 flex items-center justify-center text-neutral-700 dark:text-neutral-300 shrink-0">
            <User className="w-5 h-5" />
          </div>

          <div className="flex-1 min-w-0">
            {isEditingContact ? (
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  placeholder={t('contactNamePlaceholder')}
                  autoFocus
                  onBlur={() => setIsEditingContact(false)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') setIsEditingContact(false)
                  }}
                  className="bg-neutral-100 dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 text-sm px-2 py-0.5 rounded border border-neutral-400 dark:border-neutral-600 focus:outline-none w-full max-w-[200px]"
                />
                <button
                  type="button"
                  onClick={() => setIsEditingContact(false)}
                  className="p-1 text-emerald-500"
                >
                  <Check className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <span
                  onClick={() => setIsEditingContact(true)}
                  className="font-bold text-sm truncate cursor-pointer hover:underline"
                  title={t('editContactTitle')}
                >
                  {contactName.trim() ? contactName : t('anonymousContact')}
                </span>
                <button
                  type="button"
                  onClick={() => setIsEditingContact(true)}
                  className="text-neutral-400 hover:text-black dark:hover:text-white transition"
                  aria-label={t('editContactTitle')}
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <div className="flex items-center gap-1.5 text-[11px]">
              <span
                className={`w-2 h-2 rounded-full ${
                  isPeerConnected ? 'bg-emerald-500' : 'bg-red-500'
                }`}
              />
              <span className={isPeerConnected ? 'text-neutral-500 dark:text-neutral-400' : 'text-red-500 font-medium'}>
                {isPeerConnected ? t('p2pDirectActive') : t('disconnected')}
              </span>
            </div>
          </div>
        </div>

        {/* Action: End chat */}
        <button
          type="button"
          onClick={() => setShowEndConfirm(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 text-xs font-bold active:scale-95 transition"
        >
          <PhoneOff className="w-3.5 h-3.5" />
          <span>{t('endChat')}</span>
        </button>
      </div>

      {/* Disconnection banner if peer dropped */}
      {!isPeerConnected && (
        <div className="bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-900/50 px-4 py-2 flex items-center justify-between text-xs text-amber-800 dark:text-amber-300">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-500 shrink-0" />
            <span>{t('peerDisconnectedNotice')}</span>
          </div>
          <button
            type="button"
            onClick={onSwitchToFaceToFace}
            className="flex items-center gap-1 px-2.5 py-1 bg-amber-100 dark:bg-amber-900/50 rounded-lg font-semibold text-amber-900 dark:text-amber-200 transition"
          >
            <Smartphone className="w-3.5 h-3.5" />
            {t('passPhoneTitle')}
          </button>
        </div>
      )}

      {/* Accessibility tip banner */}
      <div className="bg-neutral-100 dark:bg-neutral-900/80 border-b border-neutral-200 dark:border-neutral-800 px-4 py-1.5 text-center text-[11px] text-neutral-600 dark:text-neutral-400">
        👆 {t('tapToZoomHint')}
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 text-neutral-400 dark:text-neutral-500 space-y-2">
            <div className="w-12 h-12 rounded-2xl border border-neutral-200 dark:border-neutral-800 flex items-center justify-center text-2xl mb-1 bg-neutral-50 dark:bg-neutral-950">
              💬
            </div>
            <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
              {t('readyToChat')}
            </p>
            <p className="text-xs max-w-xs">{t('readyToChatSub')}</p>
          </div>
        ) : (
          messages.map((msg) => {
            const isMe = msg.sender === 'me'
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} group`}
              >
                <div
                  onClick={() => setZoomedMessage(msg)}
                  className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-3 cursor-pointer shadow-sm transition transform active:scale-98 select-text ${
                    isMe
                      ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950 rounded-br-xs border border-transparent'
                      : 'bg-neutral-100 dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 rounded-bl-xs border border-neutral-200 dark:border-neutral-800'
                  }`}
                  title={t('tapForBigText')}
                >
                  <p className="text-base sm:text-lg font-medium leading-relaxed break-words">
                    {msg.text}
                  </p>
                  <div
                    className={`flex items-center justify-between gap-3 text-[10px] mt-1.5 ${
                      isMe ? 'opacity-70' : 'text-neutral-500 dark:text-neutral-400'
                    }`}
                  >
                    <span>
                      {new Date(msg.timestamp).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                    <span className="underline decoration-dotted opacity-80">
                      {t('tapForBigText')}
                    </span>
                  </div>
                </div>
              </div>
            )
          })
        )}

        {/* Remote typing indicator */}
        {isRemoteTyping && (
          <div className="flex items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400 py-1">
            <div className="flex gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-neutral-900 dark:bg-neutral-100 animate-bounce"></span>
              <span className="w-1.5 h-1.5 rounded-full bg-neutral-900 dark:bg-neutral-100 animate-bounce [animation-delay:0.2s]"></span>
              <span className="w-1.5 h-1.5 rounded-full bg-neutral-900 dark:bg-neutral-100 animate-bounce [animation-delay:0.4s]"></span>
            </div>
            <span>{t('otherPersonTyping')}</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Quick Phrase Chips */}
      <div className="bg-white dark:bg-black border-t border-neutral-200 dark:border-neutral-800 px-3 py-2 overflow-x-auto flex items-center gap-1.5 no-scrollbar">
        {quickPhrases.map((phrase) => (
          <button
            key={phrase}
            type="button"
            onClick={() => handleSendMessage(phrase)}
            className="shrink-0 px-3 py-1.5 rounded-full border border-neutral-200 dark:border-neutral-800 hover:border-neutral-400 dark:hover:border-neutral-600 bg-neutral-50 dark:bg-neutral-900 text-neutral-800 dark:text-neutral-200 text-xs font-semibold active:scale-95 transition"
          >
            {phrase}
          </button>
        ))}
      </div>

      {/* Message Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault()
          handleSendMessage()
        }}
        className="bg-white dark:bg-black border-t border-neutral-200 dark:border-neutral-800 p-3 flex items-center gap-2"
      >
        {recognitionRef.current && (
          <button
            type="button"
            onClick={toggleSpeechRecognition}
            className={`p-3 rounded-2xl transition active:scale-95 shrink-0 ${
              isListening
                ? 'bg-red-600 text-white animate-pulse'
                : 'border border-neutral-200 dark:border-neutral-800 bg-neutral-100 dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300'
            }`}
            aria-label={isListening ? t('voiceDictationStop') : t('voiceDictationStart')}
            title={t('voiceDictationStart')}
          >
            {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          </button>
        )}

        <input
          type="text"
          value={inputText}
          onChange={handleInputChange}
          placeholder={t('writeMessagePlaceholder')}
          className="flex-1 bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 focus:border-neutral-900 dark:focus:border-white rounded-2xl px-4 py-3 text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 dark:placeholder-neutral-500 text-base focus:outline-none transition"
        />

        <button
          type="submit"
          disabled={!inputText.trim() || !isPeerConnected}
          className="p-3.5 rounded-2xl bg-neutral-950 text-white hover:bg-neutral-800 dark:bg-white dark:text-black dark:hover:bg-neutral-200 active:scale-95 disabled:opacity-30 disabled:pointer-events-none font-bold shadow-sm transition shrink-0"
          aria-label={t('sendMessage')}
        >
          <Send className="w-5 h-5" />
        </button>
      </form>

      {/* Big Text Modal */}
      {zoomedMessage && (
        <BigTextModal
          text={zoomedMessage.text}
          sender={zoomedMessage.sender}
          onClose={() => setZoomedMessage(null)}
        />
      )}

      {/* Confirm End Modal */}
      {showEndConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 dark:bg-black/80 backdrop-blur-sm animate-in fade-in"
        >
          <div className="bg-white dark:bg-black text-neutral-950 dark:text-neutral-50 border border-neutral-200 dark:border-neutral-800 rounded-3xl max-w-sm w-full p-6 text-center space-y-4 shadow-2xl">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-red-100 dark:bg-red-950/40 text-red-600 dark:text-red-400 flex items-center justify-center">
              <PhoneOff className="w-6 h-6" />
            </div>

            <div className="space-y-1">
              <h3 className="text-lg font-bold">{t('confirmEndChatTitle')}</h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
                {t('confirmEndChatDesc')}
              </p>
            </div>

            <div className="space-y-2 pt-2">
              <button
                type="button"
                onClick={handleEndChat}
                className="w-full py-3 bg-red-600 hover:bg-red-700 font-bold text-white rounded-xl text-sm transition"
              >
                {t('confirmEndChatAction')}
              </button>
              <button
                type="button"
                onClick={() => setShowEndConfirm(false)}
                className="w-full py-2.5 border border-neutral-200 dark:border-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-900 font-semibold text-neutral-700 dark:text-neutral-300 rounded-xl text-sm transition"
              >
                {t('continueChatting')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
