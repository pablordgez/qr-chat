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
  Languages,
  X,
} from 'lucide-react'
import { MAX_MESSAGE_LENGTH, PeerService } from '../../services/peerService.ts'
import type { ChatMessage, ChatSession } from '../../types/chat.ts'
import { MAX_CONTACT_NAME_LENGTH, saveChatSession } from '../../services/storage.ts'
import { BigTextModal } from '../common/BigTextModal.tsx'
import { useI18n } from '../../i18n/I18nContext.tsx'
import {
  translateOnDevice,
  SUPPORTED_TRANSLATION_LANGUAGES,
  isNativeTranslationAvailable,
} from '../../services/translator.ts'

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
  const [isTranslationActive, setIsTranslationActive] = useState<boolean>(true)
  const [targetLanguage, setTargetLanguage] = useState<string>(() => {
    return effectiveLanguage === 'en' ? 'en' : 'es'
  })
  const [showTranslationModal, setShowTranslationModal] = useState<boolean>(false)

  const messagesEndRef = useRef<HTMLDivElement>(null)
  const messagesRef = useRef<ChatMessage[]>(messages)
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const latestSessionRef = useRef<ChatSession | null>(null)
  const sessionIdRef = useRef<string>(`p2p-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`)
  const sessionCreatedAtRef = useRef<number>(Date.now())
  const translationConfigRef = useRef({ isTranslationActive, targetLanguage })

  const recognitionRef = useRef<any>(null)

  const quickPhrases: string[] = t('quickPhrases') || []

  useEffect(() => {
    messagesRef.current = messages
  }, [messages])

  useEffect(() => {
    translationConfigRef.current = { isTranslationActive, targetLanguage }
  }, [isTranslationActive, targetLanguage])

  // Retroactively translate existing messages only when translation settings change
  useEffect(() => {
    if (!isTranslationActive) return
    const currentMessages = messagesRef.current
    if (currentMessages.length === 0) return
    let isCancelled = false

    const translatePending = async () => {
      let changed = false
      const updatedMessages = await Promise.all(
        currentMessages.map(async (msg) => {
          if (msg.sender === 'other' && (!msg.translatedText || msg.targetLang !== targetLanguage)) {
            const res = await translateOnDevice(msg.text, targetLanguage, msg.sourceLang)
            if (res && res.translatedText !== msg.text) {
              changed = true
              return {
                ...msg,
                translatedText: res.translatedText,
                sourceLang: res.sourceLang,
                targetLang: res.targetLang,
                showOriginal: false,
              }
            }
          }
          return msg
        })
      )
      if (!isCancelled && changed) {
        setMessages(updatedMessages)
      }
    }

    translatePending()
    return () => {
      isCancelled = true
    }
  }, [isTranslationActive, targetLanguage])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isRemoteTyping])

  useEffect(() => {
    peerService.setEvents({
      onMessageReceived: async (msg) => {
        let finalMsg = msg
        const { isTranslationActive: active, targetLanguage: target } = translationConfigRef.current
        if (active) {
          try {
            const res = await translateOnDevice(msg.text, target, msg.sourceLang)
            if (res && res.translatedText !== msg.text) {
              finalMsg = {
                ...msg,
                translatedText: res.translatedText,
                sourceLang: res.sourceLang,
                targetLang: res.targetLang,
                showOriginal: false,
              }
            }
          } catch (err) {
            console.warn('Translation error on receive:', err)
          }
        }
        setMessages((prev) => [...prev, finalMsg])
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
          setInputText((prev) => (prev ? `${prev} ${transcript}` : transcript).slice(0, MAX_MESSAGE_LENGTH))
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

  // Debounced auto-save to local storage / IndexedDB to prevent write-amplification bursts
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
    latestSessionRef.current = session

    if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
    saveTimerRef.current = setTimeout(() => {
      saveTimerRef.current = null
      saveChatSession(session).catch((err) => console.error('Error saving session:', err))
    }, 350)
  }, [messages, contactName, isPeerConnected])

  // Flush any pending save on unmount
  useEffect(() => {
    return () => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current)
        saveTimerRef.current = null
        if (latestSessionRef.current) {
          saveChatSession(latestSessionRef.current).catch((err) => console.error('Error saving session:', err))
        }
      }
    }
  }, [])

  const handleSendMessage = (textToSend?: string) => {
    const text = (textToSend ?? inputText).trim()
    if (!text) return

    const sentMessage = peerService.sendMessage(text, targetLanguage)
    if (sentMessage) {
      setMessages((prev) => [...prev, sentMessage])
      if (!textToSend) setInputText('')
      peerService.sendTyping(false)
    }
  }

  const toggleShowOriginal = (messageId: string) => {
    setMessages((prev) =>
      prev.map((m) => (m.id === messageId ? { ...m, showOriginal: !m.showOriginal } : m))
    )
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
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current)
      saveTimerRef.current = null
    }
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
      latestSessionRef.current = null
      await saveChatSession(session)
    }

    peerService.disconnect()
    onChatEnded()
  }

  const currentLangObj = SUPPORTED_TRANSLATION_LANGUAGES.find((l) => l.code === targetLanguage)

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
                  maxLength={MAX_CONTACT_NAME_LENGTH}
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

        {/* Translation Toggle & Language Selector Button */}
        <button
          type="button"
          onClick={() => setShowTranslationModal(true)}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition active:scale-95 ${
            isTranslationActive
              ? 'border-neutral-300 dark:border-neutral-700 bg-neutral-100 dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100'
              : 'border-neutral-200 dark:border-neutral-800 text-neutral-400 dark:text-neutral-500'
          }`}
          aria-label={t('translation')}
          title={t('translation')}
        >
          <Languages className={`w-3.5 h-3.5 ${isTranslationActive ? 'text-emerald-500' : 'text-neutral-400'}`} />
          <span>
            {isTranslationActive
              ? `${currentLangObj?.flag || '🌐'} ${targetLanguage.toUpperCase()}`
              : t('translationOff')}
          </span>
        </button>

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
            const hasTranslation = Boolean(
              isTranslationActive &&
                msg.translatedText &&
                msg.translatedText.trim() !== msg.text.trim()
            )
            const displayText = hasTranslation && !msg.showOriginal ? msg.translatedText! : msg.text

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
                    {displayText}
                  </p>

                  {/* Translation toggle button and indicator */}
                  {hasTranslation && (
                    <div className="mt-2 pt-1.5 border-t border-current/15 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          toggleShowOriginal(msg.id)
                        }}
                        className="text-xs font-semibold underline underline-offset-2 flex items-center gap-1 hover:opacity-100 opacity-80 transition"
                      >
                        <Languages className="w-3.5 h-3.5" />
                        <span>{msg.showOriginal ? t('viewTranslation') : t('viewOriginal')}</span>
                      </button>
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded border border-current/25 opacity-75 uppercase">
                        {msg.showOriginal ? t('originalBadge') : t('translatedBadge')}
                      </span>
                    </div>
                  )}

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
          maxLength={MAX_MESSAGE_LENGTH}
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
          translatedText={isTranslationActive ? zoomedMessage.translatedText : undefined}
          initialShowOriginal={zoomedMessage.showOriginal}
          sourceLang={zoomedMessage.sourceLang}
          targetLang={zoomedMessage.targetLang || targetLanguage}
          sender={zoomedMessage.sender}
          onClose={() => setZoomedMessage(null)}
        />
      )}

      {/* Translation Settings Modal */}
      {showTranslationModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 dark:bg-black/80 backdrop-blur-sm animate-in fade-in"
        >
          <div className="bg-white dark:bg-black text-neutral-950 dark:text-neutral-50 border border-neutral-200 dark:border-neutral-800 rounded-3xl max-w-sm w-full p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between pb-2 border-b border-neutral-100 dark:border-neutral-900">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-neutral-100 dark:bg-neutral-900 flex items-center justify-center">
                  <Languages className="w-4 h-4 text-emerald-500" />
                </div>
                <div>
                  <h3 className="text-base font-bold">{t('translation')}</h3>
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400">{t('onDeviceNotice')}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowTranslationModal(false)}
                className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-900 text-neutral-400 hover:text-black dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Native AI Availability Banner */}
            {!isNativeTranslationAvailable() ? (
              <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 text-xs text-amber-800 dark:text-amber-300 space-y-1">
                <div className="flex items-center gap-1.5 font-bold">
                  <AlertCircle className="w-4 h-4 text-amber-500 shrink-0" />
                  <span>{t('nativeAiUnavailableTitle')}</span>
                </div>
                <p className="leading-relaxed opacity-90">{t('nativeAiUnavailableDesc')}</p>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400 font-semibold px-1">
                <Check className="w-4 h-4" />
                <span>{t('nativeAiAvailable')}</span>
              </div>
            )}

            {/* Toggle switch: Enable / Disable */}
            <div className="flex items-center justify-between p-3.5 rounded-2xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
              <div className="space-y-0.5">
                <span className="text-sm font-bold">{t('enableTranslation')}</span>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  {isTranslationActive ? t('translationActive') : t('translationOff')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsTranslationActive((prev) => !prev)}
                className={`w-12 h-7 flex items-center rounded-full p-1 transition duration-200 ${
                  isTranslationActive ? 'bg-emerald-500' : 'bg-neutral-300 dark:bg-neutral-700'
                }`}
                aria-label={t('enableTranslation')}
              >
                <div
                  className={`bg-white w-5 h-5 rounded-full shadow-md transform transition duration-200 ${
                    isTranslationActive ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Target Reading Language Selector */}
            {isTranslationActive && (
              <div className="space-y-2">
                <label className="text-xs font-bold text-neutral-600 dark:text-neutral-400 uppercase tracking-wider">
                  {t('targetLanguage')}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {SUPPORTED_TRANSLATION_LANGUAGES.map((lang) => {
                    const isSelected = targetLanguage === lang.code
                    return (
                      <button
                        key={lang.code}
                        type="button"
                        onClick={() => setTargetLanguage(lang.code)}
                        className={`flex items-center gap-2 p-2.5 rounded-xl border text-xs font-semibold transition active:scale-95 ${
                          isSelected
                            ? 'border-neutral-950 bg-neutral-950 text-white dark:border-white dark:bg-white dark:text-black'
                            : 'border-neutral-200 dark:border-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-900 text-neutral-800 dark:text-neutral-200'
                        }`}
                      >
                        <span className="text-base">{lang.flag}</span>
                        <span className="truncate">{lang.name}</span>
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowTranslationModal(false)}
              className="w-full py-3 bg-neutral-950 text-white hover:bg-neutral-800 dark:bg-white dark:text-black dark:hover:bg-neutral-200 font-bold rounded-xl text-sm transition"
            >
              {t('save')}
            </button>
          </div>
        </div>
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
