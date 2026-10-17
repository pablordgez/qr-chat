import React, { useState, useEffect, useRef } from 'react'
import {
  Send,
  RotateCw,
  Columns,
  Smartphone,
  User,
  ArrowLeft,
  Edit2,
  Check,
  Save,
} from 'lucide-react'
import type { ChatMessage, ChatSession } from '../../types/chat.ts'
import { saveChatSession } from '../../services/storage.ts'
import { BigTextModal } from '../common/BigTextModal.tsx'
import { useI18n } from '../../i18n/I18nContext.tsx'

interface FaceToFaceChatProps {
  onBackToHome: () => void
}

type PassPhoneViewMode = 'turn-based' | 'split-screen'

export const FaceToFaceChat: React.FC<FaceToFaceChatProps> = ({ onBackToHome }) => {
  const { t } = useI18n()
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [currentTurn, setCurrentTurn] = useState<'me' | 'other'>('me')
  const [viewMode, setViewMode] = useState<PassPhoneViewMode>('turn-based')
  const [inputTextMe, setInputTextMe] = useState<string>('')
  const [inputTextOther, setInputTextOther] = useState<string>('')
  const [contactName, setContactName] = useState<string>('')
  const [isEditingContact, setIsEditingContact] = useState<boolean>(false)
  const [zoomedMessage, setZoomedMessage] = useState<ChatMessage | null>(null)

  const messagesEndRef = useRef<HTMLDivElement>(null)
  const sessionIdRef = useRef<string>(`f2f-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`)
  const sessionCreatedAtRef = useRef<number>(Date.now())

  const quickPhrases: string[] = t('quickPhrases') || []

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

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

  const handleSendMessage = (sender: 'me' | 'other', customText?: string) => {
    const rawText = customText ?? (sender === 'me' ? inputTextMe : inputTextOther)
    const text = rawText.trim()
    if (!text) return

    const newMessage: ChatMessage = {
      id: `msg-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      sender,
      text,
      timestamp: Date.now(),
    }

    setMessages((prev) => [...prev, newMessage])
    if (!customText) {
      if (sender === 'me') setInputTextMe('')
      else setInputTextOther('')
    }

    if (viewMode === 'turn-based') {
      setCurrentTurn(sender === 'me' ? 'other' : 'me')
    }
  }

  const toggleTurn = () => {
    setCurrentTurn((prev) => (prev === 'me' ? 'other' : 'me'))
  }

  const handleFinishAndExit = async () => {
    if (messages.length > 0) {
      const session: ChatSession = {
        id: sessionIdRef.current,
        title: contactName.trim() || `${t('passPhoneTitle')} ${new Date(sessionCreatedAtRef.current).toLocaleDateString([], { day: 'numeric', month: 'short' })}`,
        contactName: contactName.trim() || undefined,
        createdAt: sessionCreatedAtRef.current,
        endedAt: Date.now(),
        mode: 'face-to-face',
        messages,
      }
      await saveChatSession(session)
    }
    onBackToHome()
  }

  return (
    <div className="flex flex-col h-[calc(100svh-65px)] max-w-3xl mx-auto w-full bg-white dark:bg-black text-neutral-950 dark:text-neutral-50 transition-colors">
      {/* Top action header */}
      <div className="bg-white dark:bg-black border-b border-neutral-200 dark:border-neutral-800 px-4 py-2.5 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={handleFinishAndExit}
          className="p-2 -ml-2 text-neutral-500 hover:text-black dark:text-neutral-400 dark:hover:text-white rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-900 transition"
          aria-label={t('cancelAndReturn')}
          title={t('save')}
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        {/* Contact Name */}
        <div className="flex-1 min-w-0 px-2">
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
          <span className="text-[10px] text-amber-600 dark:text-amber-400 font-semibold">
            {t('offlineBadge')}
          </span>
        </div>

        {/* Mode switch & Save */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() =>
              setViewMode((prev) => (prev === 'turn-based' ? 'split-screen' : 'turn-based'))
            }
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-neutral-200 dark:border-neutral-800 hover:border-neutral-400 dark:hover:border-neutral-700 bg-neutral-100 dark:bg-neutral-900 text-xs font-semibold text-neutral-800 dark:text-neutral-200 transition"
          >
            {viewMode === 'turn-based' ? (
              <>
                <Columns className="w-3.5 h-3.5 text-neutral-600 dark:text-neutral-400" />
                <span className="hidden sm:inline">{t('splitMode')}</span>
              </>
            ) : (
              <>
                <Smartphone className="w-3.5 h-3.5 text-neutral-600 dark:text-neutral-400" />
                <span className="hidden sm:inline">{t('turnMode')}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleFinishAndExit}
            className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-black text-white hover:bg-neutral-800 dark:bg-white dark:text-black dark:hover:bg-neutral-200 text-xs font-bold shadow-sm transition active:scale-95"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{t('save')}</span>
          </button>
        </div>
      </div>

      {/* VIEW MODE 1: TURN-BASED (PASS THE PHONE) */}
      {viewMode === 'turn-based' && (
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Turn status indicator banner */}
          <div
            className={`px-4 py-2 text-center text-xs font-bold flex items-center justify-between border-b transition ${
              currentTurn === 'me'
                ? 'bg-neutral-100 text-neutral-900 border-neutral-200 dark:bg-neutral-900 dark:text-neutral-100 dark:border-neutral-800'
                : 'bg-neutral-900 text-white border-neutral-800 dark:bg-neutral-800 dark:text-white dark:border-neutral-700'
            }`}
          >
            <div className="flex items-center gap-2">
              <User className="w-4 h-4" />
              <span>{currentTurn === 'me' ? t('yourTurn') : t('otherTurn')}</span>
            </div>

            <button
              type="button"
              onClick={toggleTurn}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg border border-current/30 hover:bg-current/10 text-xs font-semibold active:scale-95 transition"
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>{t('changeTurn')}</span>
            </button>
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
                      <p className="text-lg font-medium leading-relaxed break-words">{msg.text}</p>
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

          {/* Input & Turn Switch Button */}
          <div className="bg-white dark:bg-black border-t border-neutral-200 dark:border-neutral-800 p-3 space-y-2">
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

            <button
              type="button"
              onClick={toggleTurn}
              className="w-full py-2.5 px-3 rounded-xl border border-neutral-300 dark:border-neutral-800 hover:border-neutral-400 dark:hover:border-neutral-600 bg-neutral-50 dark:bg-neutral-900 text-neutral-800 dark:text-neutral-200 text-xs font-bold flex items-center justify-center gap-2 transition active:scale-98"
            >
              <RotateCw className="w-4 h-4 text-amber-500" />
              <span>{currentTurn === 'me' ? t('passPhoneDoneP1') : t('passPhoneDoneP2')}</span>
            </button>
          </div>
        </div>
      )}

      {/* VIEW MODE 2: SPLIT SCREEN (FACE TO FACE / 180° FLIPPED) */}
      {viewMode === 'split-screen' && (
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Top Half: Flipped 180° for the person sitting across */}
          <div className="flex-1 flex flex-col bg-neutral-50 dark:bg-neutral-900/60 border-b-2 border-dashed border-neutral-300 dark:border-neutral-700 rotate-180 p-3 overflow-hidden justify-between">
            <div className="flex items-center justify-between text-xs font-bold text-neutral-600 dark:text-neutral-400 pb-1">
              <span>{t('person2FacingYou')}</span>
              <span className="text-[10px] opacity-75">{t('tapForBigText')}</span>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 py-2">
              {messages.slice(-3).map((msg) => (
                <div
                  key={msg.id}
                  onClick={() => setZoomedMessage(msg)}
                  className={`p-2.5 rounded-xl text-sm font-medium ${
                    msg.sender === 'other'
                      ? 'bg-neutral-950 text-white dark:bg-white dark:text-black'
                      : 'bg-neutral-200 dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 border border-neutral-300 dark:border-neutral-700'
                  }`}
                >
                  {msg.text}
                </div>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault()
                handleSendMessage('other')
              }}
              className="flex items-center gap-2 pt-1"
            >
              <input
                type="text"
                value={inputTextOther}
                onChange={(e) => setInputTextOther(e.target.value)}
                placeholder={t('writeHere')}
                className="flex-1 bg-white dark:bg-black border border-neutral-200 dark:border-neutral-800 rounded-xl px-3 py-2 text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none"
              />
              <button
                type="submit"
                className="p-2.5 bg-neutral-950 text-white dark:bg-white dark:text-black rounded-xl font-bold"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>

          {/* Bottom Half: Normal orientation for you */}
          <div className="flex-1 flex flex-col bg-white dark:bg-black p-3 overflow-hidden justify-between">
            <div className="flex items-center justify-between text-xs font-bold text-neutral-600 dark:text-neutral-400 pb-1">
              <span>{t('person1You')}</span>
              <span className="text-[10px] opacity-75">{t('tapForBigText')}</span>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 py-2">
              {messages.slice(-3).map((msg) => (
                <div
                  key={msg.id}
                  onClick={() => setZoomedMessage(msg)}
                  className={`p-2.5 rounded-xl text-sm font-medium ${
                    msg.sender === 'me'
                      ? 'bg-neutral-950 text-white dark:bg-white dark:text-black'
                      : 'bg-neutral-100 dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 border border-neutral-200 dark:border-neutral-800'
                  }`}
                >
                  {msg.text}
                </div>
              ))}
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
                onChange={(e) => setInputTextMe(e.target.value)}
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
          sender={zoomedMessage.sender}
          onClose={() => setZoomedMessage(null)}
        />
      )}
    </div>
  )
}
