import React, { useState } from 'react'
import {
  ArrowLeft,
  Trash2,
  Edit2,
  Check,
  Calendar,
  Lock,
} from 'lucide-react'
import type { ChatMessage, ChatSession } from '../../types/chat.ts'
import { MAX_CONTACT_NAME_LENGTH, updateChatContactName, deleteChatSession } from '../../services/storage.ts'
import { BigTextModal } from '../common/BigTextModal.tsx'
import { useI18n } from '../../i18n/I18nContext.tsx'

interface ArchivedChatViewerProps {
  chat: ChatSession
  onBack: () => void
  onDeleted: () => void
  onContactUpdated: (updatedChat: ChatSession) => void
}

export const ArchivedChatViewer: React.FC<ArchivedChatViewerProps> = ({
  chat,
  onBack,
  onDeleted,
  onContactUpdated,
}) => {
  const { t } = useI18n()
  const [contactName, setContactName] = useState<string>(chat.contactName ?? '')
  const [isEditingContact, setIsEditingContact] = useState<boolean>(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<boolean>(false)
  const [zoomedMessage, setZoomedMessage] = useState<ChatMessage | null>(null)

  const handleSaveContact = async () => {
    const updated = await updateChatContactName(chat.id, contactName)
    if (updated) {
      onContactUpdated(updated)
    }
    setIsEditingContact(false)
  }

  const handleDelete = async () => {
    await deleteChatSession(chat.id)
    onDeleted()
  }

  return (
    <div className="flex flex-col h-[calc(100svh-65px)] max-w-3xl mx-auto w-full bg-white dark:bg-black text-neutral-950 dark:text-neutral-50 transition-colors">
      {/* Top Header */}
      <div className="bg-white dark:bg-black border-b border-neutral-200 dark:border-neutral-800 px-4 py-2.5 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="p-2 -ml-2 text-neutral-500 hover:text-black dark:text-neutral-400 dark:hover:text-white rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-900 transition"
          aria-label={t('cancelAndReturn')}
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        {/* Contact Name & Date */}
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
                onBlur={handleSaveContact}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSaveContact()
                }}
                className="bg-neutral-100 dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 text-sm px-2 py-0.5 rounded border border-neutral-400 dark:border-neutral-600 focus:outline-none w-full max-w-[200px]"
              />
              <button
                type="button"
                onClick={handleSaveContact}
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
              >
                {contactName.trim() ? contactName : t('unassignedContact')}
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

          <div className="flex items-center gap-2 text-[11px] text-neutral-500 dark:text-neutral-400">
            <span className="flex items-center gap-1">
              <Calendar className="w-3 h-3" />
              {new Date(chat.createdAt).toLocaleDateString([], {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })}
            </span>
            <span>•</span>
            <span>
              {chat.mode === 'p2p' ? t('modeP2P') : t('modeFaceToFace')}
            </span>
          </div>
        </div>

        {/* Delete button */}
        <button
          type="button"
          onClick={() => setShowDeleteConfirm(true)}
          className="p-2 text-neutral-400 hover:text-red-500 hover:bg-neutral-100 dark:hover:bg-neutral-900 rounded-lg transition"
          aria-label={t('deleteChat')}
          title={t('deleteChat')}
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      {/* Info Notice: chats are local and ended */}
      <div className="bg-neutral-100 dark:bg-neutral-900/60 border-b border-neutral-200 dark:border-neutral-800 px-4 py-2 flex items-center justify-between text-xs text-neutral-600 dark:text-neutral-400">
        <div className="flex items-center gap-2">
          <Lock className="w-3.5 h-3.5 opacity-70 shrink-0" />
          <span>{t('chatFinishedNotice')}</span>
        </div>
        <span className="text-[11px] font-semibold">{t('tapForBigText')}</span>
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {chat.messages.map((msg) => {
          const isMe = msg.sender === 'me'
          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
            >
              <div
                onClick={() => setZoomedMessage(msg)}
                className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-3 cursor-pointer shadow-sm transition active:scale-98 select-text ${
                  isMe
                    ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950 rounded-br-xs'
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
        })}
      </div>

      {/* Big Text Modal */}
      {zoomedMessage && (
        <BigTextModal
          text={zoomedMessage.text}
          sender={zoomedMessage.sender}
          onClose={() => setZoomedMessage(null)}
        />
      )}

      {/* Confirm Delete Dialog */}
      {showDeleteConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 dark:bg-black/80 backdrop-blur-sm animate-in fade-in"
        >
          <div className="bg-white dark:bg-black text-neutral-950 dark:text-neutral-50 border border-neutral-200 dark:border-neutral-800 rounded-3xl max-w-sm w-full p-6 text-center space-y-4 shadow-2xl">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-red-100 dark:bg-red-950/40 text-red-600 dark:text-red-400 flex items-center justify-center">
              <Trash2 className="w-6 h-6" />
            </div>

            <div className="space-y-1">
              <h3 className="text-lg font-bold">{t('deleteArchivedConfirm')}</h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
                {t('deleteArchivedDesc')}
              </p>
            </div>

            <div className="space-y-2 pt-2">
              <button
                type="button"
                onClick={handleDelete}
                className="w-full py-3 bg-red-600 hover:bg-red-700 font-bold text-white rounded-xl text-sm transition"
              >
                {t('deleteArchivedAction')}
              </button>
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(false)}
                className="w-full py-2.5 border border-neutral-200 dark:border-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-900 font-semibold text-neutral-700 dark:text-neutral-300 rounded-xl text-sm transition"
              >
                {t('cancel')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
