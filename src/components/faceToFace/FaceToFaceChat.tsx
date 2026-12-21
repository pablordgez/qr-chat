import React, { useState, useEffect, useRef } from 'react'
import {
  Send,
  RotateCw,
  Columns,
  Smartphone,
  ArrowLeft,
  Edit2,
  Check,
  Languages,
  X,
  AlertCircle,
  Keyboard,
} from 'lucide-react'
import type { ChatMessage, ChatSession } from '../../types/chat.ts'
import { MAX_MESSAGE_LENGTH } from '../../services/peerService.ts'
import { MAX_CONTACT_NAME_LENGTH, saveChatSession } from '../../services/storage.ts'
import { BigTextModal } from '../common/BigTextModal.tsx'
import { OnScreenKeyboard } from './OnScreenKeyboard.tsx'
import { useI18n } from '../../i18n/I18nContext.tsx'
import {
  translateOnDevice,
  SUPPORTED_TRANSLATION_LANGUAGES,
  isNativeTranslationAvailable,
} from '../../services/translator.ts'

interface FaceToFaceChatProps {
  onBackToHome: () => void
}

type PassPhoneViewMode = 'turn-based' | 'split-screen'

export const FaceToFaceChat: React.FC<FaceToFaceChatProps> = ({ onBackToHome }) => {
  const { t, effectiveLanguage } = useI18n()
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [currentTurn, setCurrentTurn] = useState<'me' | 'other'>('me')
  const [viewMode, setViewMode] = useState<PassPhoneViewMode>('turn-based')
  const [inputTextMe, setInputTextMe] = useState<string>('')
  const [inputTextOther, setInputTextOther] = useState<string>('')
  const [contactName, setContactName] = useState<string>('')
  const [isEditingContact, setIsEditingContact] = useState<boolean>(false)
  const [zoomedMessage, setZoomedMessage] = useState<ChatMessage | null>(null)
  const [person1Lang, setPerson1Lang] = useState<string>(() => {
    return effectiveLanguage === 'en' ? 'en' : 'es'
  })
  const [person2Lang, setPerson2Lang] = useState<string>(() => {
    return effectiveLanguage === 'es' ? 'en' : 'es'
  })
  const [showLangModal, setShowLangModal] = useState<boolean>(false)
  // Split screen: Person 2 types with a built-in keyboard rotated with their half
  const [p2KeyboardOpen, setP2KeyboardOpen] = useState<boolean>(false)
  const [p2UseSystemKeyboard, setP2UseSystemKeyboard] = useState<boolean>(false)
  const p2InputRef = useRef<HTMLInputElement>(null)

  const messagesEndRef = useRef<HTMLDivElement>(null)
  const messagesRef = useRef<ChatMessage[]>(messages)
  const sessionIdRef = useRef<string>(`f2f-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`)
  const sessionCreatedAtRef = useRef<number>(Date.now())

  const quickPhrases: string[] = t('quickPhrases') || []

  useEffect(() => {
    messagesRef.current = messages
  }, [messages])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Retroactively translate messages only when person languages change
  useEffect(() => {
    const currentMessages = messagesRef.current
    if (currentMessages.length === 0) return
    let cancelled = false

    const updateTranslations = async () => {
      let changed = false
      const updated = await Promise.all(
        currentMessages.map(async (msg) => {
          const recipientLang = msg.sender === 'me' ? person2Lang : person1Lang
          const senderLang = msg.sender === 'me' ? person1Lang : person2Lang

          if (recipientLang && recipientLang !== 'none' && recipientLang !== senderLang) {
            if (!msg.translatedText || msg.targetLang !== recipientLang) {
              const res = await translateOnDevice(
                msg.text,
                recipientLang,
                senderLang !== 'none' ? senderLang : undefined
              )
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
          } else if (msg.translatedText && (recipientLang === 'none' || recipientLang === senderLang)) {
            changed = true
            return {
              ...msg,
              translatedText: undefined,
              sourceLang: undefined,
              targetLang: undefined,
            }
          }
          return msg
        })
      )
      if (!cancelled && changed) {
        setMessages(updated)
      }
    }

    updateTranslations()
    return () => {
      cancelled = true
    }
  }, [person1Lang, person2Lang])

  // Auto-save to local storage / IndexedDB
  useEffect(() => {
    if (messages.length === 0) return

    const session: ChatSession = {
      id: sessionIdRef.current,
      title: contactName.trim() || `${t('passPhoneTitle')} ${new Date(sessionCreatedAtRef.current).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
      contactName: contactName.trim() || undefined,
      createdAt: sessionCreatedAtRef.current,
      endedAt: Date.now(),
      mode: 'face-to-face',
      messages,
    }

    saveChatSession(session).catch((err) => console.error('Error auto-saving:', err))
  }, [messages, contactName, t])

  const handleSendMessage = async (sender: 'me' | 'other', customText?: string) => {
    const rawText = customText ?? (sender === 'me' ? inputTextMe : inputTextOther)
    const text = rawText.trim().slice(0, MAX_MESSAGE_LENGTH)
    if (!text) return

    let translatedText: string | undefined
    let sourceLang: string | undefined
    let targetLang: string | undefined

    const senderLang = sender === 'me' ? person1Lang : person2Lang
    const recipientLang = sender === 'me' ? person2Lang : person1Lang

    if (recipientLang && recipientLang !== 'none' && recipientLang !== senderLang) {
      try {
        const res = await translateOnDevice(
          text,
          recipientLang,
          senderLang !== 'none' ? senderLang : undefined
        )
        if (res && res.translatedText !== text) {
          translatedText = res.translatedText
          sourceLang = res.sourceLang
          targetLang = res.targetLang
        }
      } catch (err) {
        console.warn('FaceToFace translation error:', err)
      }
    }

    const newMessage: ChatMessage = {
      id: `msg-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      sender,
      text,
      timestamp: Date.now(),
      translatedText,
      sourceLang,
      targetLang,
      showOriginal: false,
    }

    setMessages((prev) => [...prev, newMessage])
    if (!customText) {
      if (sender === 'me') setInputTextMe('')
      else setInputTextOther('')
    }
  }

  const toggleShowOriginal = (messageId: string) => {
    setMessages((prev) =>
      prev.map((m) => (m.id === messageId ? { ...m, showOriginal: !m.showOriginal } : m))
    )
  }

  const toggleTurn = () => {
    setCurrentTurn((prev) => (prev === 'me' ? 'other' : 'me'))
  }

  const p1Obj = SUPPORTED_TRANSLATION_LANGUAGES.find((l) => l.code === person1Lang)
  const p2Obj = SUPPORTED_TRANSLATION_LANGUAGES.find((l) => l.code === person2Lang)

  return (
    <div className="flex flex-col flex-1 min-h-0 max-w-3xl mx-auto w-full bg-white dark:bg-neutral-950 text-neutral-950 dark:text-neutral-50">
      {/* Top Header */}
      <div className="bg-white dark:bg-neutral-950 border-b border-neutral-200 dark:border-neutral-800 px-4 py-2.5 flex items-center justify-between gap-2 sm:gap-3">
        <button
          type="button"
          onClick={onBackToHome}
          className="p-2 -ml-2 text-neutral-500 hover:text-black dark:text-neutral-400 dark:hover:text-white rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-900 transition"
          aria-label={t('cancelAndReturn')}
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        {/* Contact Name */}
        <div className="flex-1 min-w-0 px-1">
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
                className="bg-neutral-100 dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 text-sm px-2 py-0.5 rounded border border-neutral-400 dark:border-neutral-600 focus:outline-none w-full max-w-[180px]"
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
            <div className="flex items-center gap-1.5">
              <span
                onClick={() => setIsEditingContact(true)}
                className="font-bold text-sm truncate cursor-pointer hover:underline"
              >
                {contactName.trim() ? contactName : t('faceToFaceTitle')}
              </span>
              <button
                type="button"
                onClick={() => setIsEditingContact(true)}
                className="text-neutral-400 hover:text-black dark:hover:text-white"
                aria-label={t('editContactTitle')}
              >
                <Edit2 className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Language Selection Pill */}
        <button
          type="button"
          onClick={() => setShowLangModal(true)}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-neutral-200 dark:border-neutral-800 hover:border-neutral-400 dark:hover:border-neutral-700 bg-neutral-100 dark:bg-neutral-900 text-xs font-semibold text-neutral-800 dark:text-neutral-200 transition active:scale-95 shrink-0"
          aria-label={t('translation')}
          title={t('translation')}
        >
          <Languages className="w-3.5 h-3.5 text-emerald-500" />
          <span>
            {p1Obj ? p1Obj.flag : '🚫'} ↔ {p2Obj ? p2Obj.flag : '🚫'}
          </span>
        </button>

        {/* Mode switch */}
        <button
          type="button"
          onClick={() =>
            setViewMode((prev) => (prev === 'turn-based' ? 'split-screen' : 'turn-based'))
          }
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-neutral-200 dark:border-neutral-800 hover:border-neutral-400 dark:hover:border-neutral-700 bg-neutral-100 dark:bg-neutral-900 text-xs font-semibold text-neutral-800 dark:text-neutral-200 transition active:scale-95 shrink-0"
        >
          {viewMode === 'turn-based' ? (
            <>
              <Columns className="w-3.5 h-3.5 text-neutral-600 dark:text-neutral-400" />
              <span>{t('splitMode')}</span>
            </>
          ) : (
            <>
              <Smartphone className="w-3.5 h-3.5 text-neutral-600 dark:text-neutral-400" />
              <span>{t('turnMode')}</span>
            </>
          )}
        </button>
      </div>

      {/* VIEW MODE 1: TURN-BASED (PASS THE PHONE) */}
      {viewMode === 'turn-based' && (
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Turn status indicator */}
          <div
            className={`px-4 py-2.5 text-center text-xs font-bold border-b transition ${
              currentTurn === 'me'
                ? 'bg-neutral-100 text-neutral-900 border-neutral-200 dark:bg-neutral-900 dark:text-neutral-100 dark:border-neutral-800'
                : 'bg-neutral-900 text-white border-neutral-800 dark:bg-neutral-800 dark:text-white dark:border-neutral-700'
            }`}
          >
            <span>
              {currentTurn === 'me'
                ? `${t('yourTurn')} (${p1Obj ? p1Obj.name : t('noTranslationOption')})`
                : `${t('otherTurn')} (${p2Obj ? p2Obj.name : t('noTranslationOption')})`}
            </span>
          </div>

          {/* Messages list */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 text-neutral-400 dark:text-neutral-500 space-y-2">
                <Smartphone className="w-12 h-12 stroke-[1.5]" />
                <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                  {t('faceToFaceTitle')}
                </p>
                <p className="text-xs max-w-xs leading-relaxed">{t('passPhoneEmptyDesc')}</p>
              </div>
            ) : (
              messages.map((msg) => {
                const isMe = msg.sender === 'me'
                const hasTranslation = Boolean(
                  msg.translatedText && msg.translatedText.trim() !== msg.text.trim()
                )
                const displayText = hasTranslation && !msg.showOriginal ? msg.translatedText! : msg.text

                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                  >
                    <div className="text-[10px] text-neutral-400 mb-1 px-1 font-bold">
                      {isMe ? t('person1You') : t('person2Other')}
                    </div>
                    <div
                      onClick={() => setZoomedMessage(msg)}
                      className={`max-w-[85%] rounded-2xl px-4 py-3 cursor-pointer shadow-sm transition active:scale-98 ${
                        isMe
                          ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950 rounded-br-xs'
                          : 'bg-neutral-100 dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 rounded-bl-xs border border-neutral-200 dark:border-neutral-800'
                      }`}
                      title={t('tapForBigText')}
                    >
                      <p className="text-lg font-medium leading-relaxed break-words">{displayText}</p>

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

                      <div className="flex justify-between items-center text-[10px] opacity-70 mt-1.5">
                        <span>
                          {new Date(msg.timestamp).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                        <span className="underline decoration-dotted">{t('tapForBigText')}</span>
                      </div>
                    </div>
                  </div>
                )
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Phrases */}
          <div className="bg-white dark:bg-black border-t border-neutral-200 dark:border-neutral-800 px-3 py-2 overflow-x-auto flex items-center gap-1.5 no-scrollbar">
            {quickPhrases.map((phrase) => (
              <button
                key={phrase}
                type="button"
                onClick={() => handleSendMessage(currentTurn, phrase)}
                className="shrink-0 px-3 py-1.5 rounded-full border border-neutral-200 dark:border-neutral-800 hover:border-neutral-400 dark:hover:border-neutral-600 bg-neutral-50 dark:bg-neutral-900 text-neutral-800 dark:text-neutral-200 text-xs font-semibold active:scale-95 transition"
              >
                {phrase}
              </button>
            ))}
          </div>

          {/* Input & ONE Big Turn Button */}
          <div className="bg-white dark:bg-black border-t border-neutral-200 dark:border-neutral-800 p-3 space-y-2.5">
            <form
              onSubmit={(e) => {
                e.preventDefault()
                handleSendMessage(currentTurn)
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={currentTurn === 'me' ? inputTextMe : inputTextOther}
                maxLength={MAX_MESSAGE_LENGTH}
                onChange={(e) => {
                  if (currentTurn === 'me') setInputTextMe(e.target.value)
                  else setInputTextOther(e.target.value)
                }}
                placeholder={currentTurn === 'me' ? t('writeYourMessage') : t('writeOtherMessage')}
                className="flex-1 bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 focus:border-neutral-900 dark:focus:border-white rounded-2xl px-4 py-3 text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 dark:placeholder-neutral-500 text-base focus:outline-none"
              />

              <button
                type="submit"
                className="p-3.5 rounded-2xl bg-neutral-950 text-white hover:bg-neutral-800 dark:bg-white dark:text-black dark:hover:bg-neutral-200 active:scale-95 font-bold shadow-sm transition shrink-0"
                aria-label={t('sendMessage')}
              >
                <Send className="w-5 h-5" />
              </button>
            </form>

            {/* ONE PROMINENT BIG BUTTON TO PASS THE PHONE */}
            <button
              type="button"
              onClick={toggleTurn}
              className="w-full py-4 px-4 rounded-2xl bg-black text-white hover:bg-neutral-800 dark:bg-white dark:text-black dark:hover:bg-neutral-200 text-sm font-extrabold flex items-center justify-center gap-2.5 shadow-md transition active:scale-[0.98]"
            >
              <RotateCw className="w-5 h-5" />
              <span>{currentTurn === 'me' ? t('passPhoneDoneP1') : t('passPhoneDoneP2')}</span>
            </button>
          </div>
        </div>
      )}

      {/* VIEW MODE 2: SPLIT SCREEN (FACE TO FACE / 180° FLIPPED) */}
      {viewMode === 'split-screen' && (
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Top Half: Flipped 180° for the person sitting across (Person 2) */}
          <div
            className="flex-1 flex flex-col bg-neutral-50 dark:bg-neutral-900/60 border-b-2 border-dashed border-neutral-300 dark:border-neutral-700 rotate-180 p-3 overflow-hidden justify-between"
            style={{ flexGrow: p2KeyboardOpen && !p2UseSystemKeyboard ? 1.8 : 1 }}
          >
            <div className="flex items-center justify-between text-xs font-bold text-neutral-600 dark:text-neutral-400 pb-1">
              <span>{t('person2FacingYou')} ({p2Obj ? p2Obj.name : t('noTranslationOption')})</span>
              <span className="text-[10px] opacity-75">{t('tapForBigText')}</span>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 py-2">
              {messages.slice(-3).map((msg) => {
                const textForP2 =
                  msg.sender === 'me' && msg.translatedText && !msg.showOriginal
                    ? msg.translatedText
                    : msg.text
                return (
                  <div
                    key={msg.id}
                    onClick={() => setZoomedMessage(msg)}
                    className={`p-2.5 rounded-xl text-sm font-medium ${
                      msg.sender === 'other'
                        ? 'bg-neutral-950 text-white dark:bg-white dark:text-black'
                        : 'bg-neutral-200 dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 border border-neutral-300 dark:border-neutral-700'
                    }`}
                  >
                    {textForP2}
                  </div>
                )
              })}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault()
                handleSendMessage('other')
              }}
              className="flex items-center gap-2 pt-1"
            >
              {p2UseSystemKeyboard ? (
                <>
                  <input
                    ref={p2InputRef}
                    type="text"
                    value={inputTextOther}
                    maxLength={MAX_MESSAGE_LENGTH}
                    onChange={(e) => setInputTextOther(e.target.value)}
                    placeholder={t('writeHere')}
                    className="flex-1 min-w-0 bg-white dark:bg-black border border-neutral-200 dark:border-neutral-800 rounded-xl px-3 py-2 text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setP2UseSystemKeyboard(false)
                      setP2KeyboardOpen(true)
                    }}
                    className="p-2.5 border border-neutral-200 dark:border-neutral-800 rounded-xl text-neutral-600 dark:text-neutral-300"
                    aria-label={t('builtInKeyboard')}
                    title={t('builtInKeyboard')}
                  >
                    <Keyboard className="w-4 h-4" />
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setP2KeyboardOpen(true)}
                  className={`flex-1 min-w-0 min-h-[38px] max-h-16 overflow-y-auto flex flex-col-reverse text-left bg-white dark:bg-black border rounded-xl px-3 py-2 text-sm ${
                    p2KeyboardOpen ? 'border-neutral-500' : 'border-neutral-200 dark:border-neutral-800'
                  }`}
                  aria-label={t('writeHere')}
                >
                  <span className="whitespace-pre-wrap break-words text-neutral-900 dark:text-neutral-100">
                    {inputTextOther || <span className="text-neutral-400 dark:text-neutral-500">{t('writeHere')}</span>}
                    {p2KeyboardOpen && <span className="animate-pulse">|</span>}
                  </span>
                </button>
              )}
              <button
                type="submit"
                className="p-2.5 bg-neutral-950 text-white dark:bg-white dark:text-black rounded-xl font-bold"
                aria-label={t('sendMessage')}
              >
                <Send className="w-4 h-4" />
              </button>
            </form>

            {p2KeyboardOpen && !p2UseSystemKeyboard && (
              <OnScreenKeyboard
                text={inputTextOther}
                onInput={(char) => setInputTextOther((prev) => (prev + char).slice(0, MAX_MESSAGE_LENGTH))}
                onBackspace={() => setInputTextOther((prev) => Array.from(prev).slice(0, -1).join(''))}
                onHide={() => setP2KeyboardOpen(false)}
                onUseSystemKeyboard={() => {
                  setP2UseSystemKeyboard(true)
                  setP2KeyboardOpen(false)
                  setTimeout(() => p2InputRef.current?.focus(), 0)
                }}
              />
            )}
          </div>

          {/* Bottom Half: Normal orientation for you (Person 1) */}
          <div className="flex-1 flex flex-col bg-white dark:bg-black p-3 overflow-hidden justify-between">
            <div className="flex items-center justify-between text-xs font-bold text-neutral-600 dark:text-neutral-400 pb-1">
              <span>{t('person1You')} ({p1Obj ? p1Obj.name : t('noTranslationOption')})</span>
              <span className="text-[10px] opacity-75">{t('tapForBigText')}</span>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 py-2">
              {messages.slice(-3).map((msg) => {
                const textForP1 =
                  msg.sender === 'other' && msg.translatedText && !msg.showOriginal
                    ? msg.translatedText
                    : msg.text
                return (
                  <div
                    key={msg.id}
                    onClick={() => setZoomedMessage(msg)}
                    className={`p-2.5 rounded-xl text-sm font-medium ${
                      msg.sender === 'me'
                        ? 'bg-neutral-950 text-white dark:bg-white dark:text-black'
                        : 'bg-neutral-100 dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 border border-neutral-200 dark:border-neutral-800'
                    }`}
                  >
                    {textForP1}
                  </div>
                )
              })}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault()
                handleSendMessage('me')
              }}
              className="flex items-center gap-2 pt-1"
            >
              <input
                type="text"
                value={inputTextMe}
                maxLength={MAX_MESSAGE_LENGTH}
                onChange={(e) => setInputTextMe(e.target.value)}
                onFocus={() => setP2KeyboardOpen(false)}
                placeholder={t('writeHere')}
                className="flex-1 bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl px-3 py-2 text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none"
              />
              <button
                type="submit"
                className="p-2.5 bg-neutral-950 text-white dark:bg-white dark:text-black rounded-xl font-bold"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Big Text Modal */}
      {zoomedMessage && (
        <BigTextModal
          text={zoomedMessage.text}
          translatedText={zoomedMessage.translatedText}
          initialShowOriginal={zoomedMessage.showOriginal}
          sourceLang={zoomedMessage.sourceLang}
          targetLang={zoomedMessage.targetLang}
          sender={zoomedMessage.sender}
          onClose={() => setZoomedMessage(null)}
        />
      )}

      {/* Language Selection Modal */}
      {showLangModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 dark:bg-black/80 backdrop-blur-sm animate-in fade-in"
        >
          <div className="bg-white dark:bg-black text-neutral-950 dark:text-neutral-50 border border-neutral-200 dark:border-neutral-800 rounded-3xl max-w-md w-full p-6 space-y-5 shadow-2xl max-h-[90vh] overflow-y-auto">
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
                onClick={() => setShowLangModal(false)}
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

            {/* Person 1 Language */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-neutral-600 dark:text-neutral-400 uppercase tracking-wider">
                {t('person1Lang')} ({t('person1You')})
              </label>
              <div className="grid grid-cols-2 gap-2">
                {SUPPORTED_TRANSLATION_LANGUAGES.map((lang) => {
                  const isSelected = person1Lang === lang.code
                  return (
                    <button
                      key={`p1-${lang.code}`}
                      type="button"
                      onClick={() => setPerson1Lang(lang.code)}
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
                <button
                  type="button"
                  onClick={() => setPerson1Lang('none')}
                  className={`col-span-2 flex items-center justify-center gap-2 p-2.5 rounded-xl border text-xs font-semibold transition active:scale-95 ${
                    person1Lang === 'none'
                      ? 'border-neutral-950 bg-neutral-950 text-white dark:border-white dark:bg-white dark:text-black'
                      : 'border-neutral-200 dark:border-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-900 text-neutral-600 dark:text-neutral-400'
                  }`}
                >
                  <span>🚫 {t('noTranslationOption')}</span>
                </button>
              </div>
            </div>

            {/* Person 2 Language */}
            <div className="space-y-2 pt-2 border-t border-neutral-100 dark:border-neutral-900">
              <label className="text-xs font-bold text-neutral-600 dark:text-neutral-400 uppercase tracking-wider">
                {t('person2Lang')} ({t('person2Other')})
              </label>
              <div className="grid grid-cols-2 gap-2">
                {SUPPORTED_TRANSLATION_LANGUAGES.map((lang) => {
                  const isSelected = person2Lang === lang.code
                  return (
                    <button
                      key={`p2-${lang.code}`}
                      type="button"
                      onClick={() => setPerson2Lang(lang.code)}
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
                <button
                  type="button"
                  onClick={() => setPerson2Lang('none')}
                  className={`col-span-2 flex items-center justify-center gap-2 p-2.5 rounded-xl border text-xs font-semibold transition active:scale-95 ${
                    person2Lang === 'none'
                      ? 'border-neutral-950 bg-neutral-950 text-white dark:border-white dark:bg-white dark:text-black'
                      : 'border-neutral-200 dark:border-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-900 text-neutral-600 dark:text-neutral-400'
                  }`}
                >
                  <span>🚫 {t('noTranslationOption')}</span>
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowLangModal(false)}
              className="w-full py-3 bg-neutral-950 text-white hover:bg-neutral-800 dark:bg-white dark:text-black dark:hover:bg-neutral-200 font-bold rounded-xl text-sm transition"
            >
              {t('save')}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
