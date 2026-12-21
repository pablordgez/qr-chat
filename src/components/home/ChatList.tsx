import React, { useState, useMemo } from 'react'
import {
  Plus,
  Users,
  Clock,
  Search,
  MessageSquare,
  Smartphone,
  Trash2,
  ChevronRight,
  ChevronDown,
  Edit2,
  Calendar,
  Check,
} from 'lucide-react'
import type { ChatSession } from '../../types/chat.ts'
import {
  MAX_CONTACT_NAME_LENGTH,
  groupChatsByContact,
  deleteChatSession,
  updateChatContactName,
} from '../../services/storage.ts'
import { useI18n } from '../../i18n/I18nContext.tsx'

interface ChatListProps {
  chats: ChatSession[]
  onOpenChat: (chat: ChatSession) => void
  onNewChatClick: () => void
  onStartFaceToFace: () => void
  onRefreshChats: () => void
}

type ViewMode = 'by-contact' | 'recent'

export const ChatList: React.FC<ChatListProps> = ({
  chats,
  onOpenChat,
  onNewChatClick,
  onStartFaceToFace,
  onRefreshChats,
}) => {
  const { t } = useI18n()
  const [viewMode, setViewMode] = useState<ViewMode>('by-contact')
  const [searchQuery, setSearchQuery] = useState<string>('')
  const [expandedContacts, setExpandedContacts] = useState<Record<string, boolean>>({})
  const [editingChatId, setEditingChatId] = useState<string | null>(null)
  const [tempContactName, setTempContactName] = useState<string>('')
  const [chatToDelete, setChatToDelete] = useState<ChatSession | null>(null)

  // Filter chats by search query
  const filteredChats = useMemo(() => {
    const q = searchQuery.toLowerCase().trim()
    if (!q) return chats

    return chats.filter((chat) => {
      const matchContact = chat.contactName?.toLowerCase().includes(q)
      const matchTitle = chat.title.toLowerCase().includes(q)
      const matchMessage = chat.messages.some((m) => m.text.toLowerCase().includes(q))
      return matchContact || matchTitle || matchMessage
    })
  }, [chats, searchQuery])

  // Grouped by contact
  const contactGroups = useMemo(() => {
    return groupChatsByContact(filteredChats)
  }, [filteredChats])

  const toggleContactExpanded = (contactName: string) => {
    setExpandedContacts((prev) => ({
      ...prev,
      [contactName]: !prev[contactName],
    }))
  }

  const startEditContact = (e: React.MouseEvent, chat: ChatSession) => {
    e.stopPropagation()
    setEditingChatId(chat.id)
    setTempContactName(chat.contactName ?? '')
  }

  const saveEditedContact = async (e: React.MouseEvent | React.FormEvent, chatId: string) => {
    e.stopPropagation()
    e.preventDefault()
    await updateChatContactName(chatId, tempContactName)
    setEditingChatId(null)
    onRefreshChats()
  }

  const confirmDelete = async () => {
    if (!chatToDelete) return
    await deleteChatSession(chatToDelete.id)
    setChatToDelete(null)
    onRefreshChats()
  }

  return (
    <div className="max-w-3xl mx-auto w-full px-4 py-6 space-y-6">
      {/* BIG PRIMARY ACTION BUTTON: CREAR NUEVO CHAT (MINIMALIST BLACK & WHITE) */}
      <div>
        <button
          type="button"
          onClick={onNewChatClick}
          className="w-full py-5 px-6 rounded-3xl bg-neutral-950 text-white hover:bg-neutral-850 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-100 font-bold text-lg sm:text-xl shadow-md active:scale-[0.98] transition-all flex items-center justify-between group border border-neutral-800 dark:border-neutral-200"
          aria-label={t('createNewChat')}
        >
          <div className="flex items-center gap-4 text-left">
            <div className="w-13 h-13 rounded-2xl border border-white/20 dark:border-black/20 bg-white/10 dark:bg-black/10 flex items-center justify-center transition-transform group-hover:scale-110 shrink-0">
              <Plus className="w-7 h-7 stroke-[2.5]" />
            </div>
            <div>
              <div className="font-extrabold tracking-tight">{t('createNewChat')}</div>
              <p className="text-xs sm:text-sm opacity-80 font-normal mt-0.5">
                {t('createNewChatSub')}
              </p>
            </div>
          </div>
          <ChevronRight className="w-7 h-7 opacity-80 group-hover:translate-x-1.5 transition shrink-0" />
        </button>
      </div>

      {/* Filter & View Mode Controls */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* View toggle */}
        <div className="flex border border-neutral-200 dark:border-neutral-800 bg-neutral-100 dark:bg-neutral-900 p-1 rounded-2xl">
          <button
            type="button"
            onClick={() => setViewMode('by-contact')}
            className={`flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition ${
              viewMode === 'by-contact'
                ? 'bg-white dark:bg-black text-black dark:text-white shadow-sm'
                : 'text-neutral-500 hover:text-black dark:text-neutral-400 dark:hover:text-white'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>{t('byContact')}</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('recent')}
            className={`flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition ${
              viewMode === 'recent'
                ? 'bg-white dark:bg-black text-black dark:text-white shadow-sm'
                : 'text-neutral-500 hover:text-black dark:text-neutral-400 dark:hover:text-white'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>{t('recent')}</span>
          </button>
        </div>

        {/* Search input */}
        {chats.length > 0 && (
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('searchPlaceholder')}
              className="w-full bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl pl-10 pr-4 py-2 text-xs sm:text-sm text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 focus:outline-none focus:border-neutral-900 dark:focus:border-neutral-100 transition"
            />
          </div>
        )}
      </div>

      {/* CHATS CONTENT */}
      {chats.length === 0 ? (
        /* Empty State */
        <div className="border border-neutral-200 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-950 rounded-3xl p-8 text-center space-y-5">
          <div className="w-16 h-16 mx-auto rounded-3xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 flex items-center justify-center text-neutral-700 dark:text-neutral-300 shadow-sm">
            <MessageSquare className="w-8 h-8" />
          </div>

          <div className="space-y-1.5 max-w-md mx-auto">
            <h3 className="text-xl font-bold text-neutral-900 dark:text-neutral-100">
              {t('emptyTitle')}
            </h3>
            <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 leading-relaxed">
              {t('emptyDescription')}
            </p>
          </div>

          {/* Quick secondary pass the phone link */}
          <div className="pt-1">
            <button
              type="button"
              onClick={onStartFaceToFace}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl border border-neutral-300 dark:border-neutral-700 hover:border-neutral-500 bg-white dark:bg-neutral-900 text-neutral-800 dark:text-neutral-200 text-xs font-semibold shadow-sm transition active:scale-95"
            >
              <Smartphone className="w-4 h-4 text-amber-500" />
              <span>{t('tryPassPhoneDirectly')}</span>
            </button>
          </div>
        </div>
      ) : filteredChats.length === 0 ? (
        /* No search results */
        <div className="border border-neutral-200 dark:border-neutral-800 rounded-2xl p-8 text-center text-neutral-400 text-sm">
          {t('noSearchResults')} "{searchQuery}"
        </div>
      ) : viewMode === 'by-contact' ? (
        /* VIEW 1: GROUPED BY CONTACT */
        <div className="space-y-4">
          {contactGroups.map((group) => {
            const isExpanded = expandedContacts[group.contactName] ?? true
            const groupTitle = group.isUnassigned ? t('unassignedContact') : group.contactName
            return (
              <div
                key={group.contactName}
                className="border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 rounded-2xl overflow-hidden shadow-xs transition"
              >
                {/* Group Accordion Header */}
                <button
                  type="button"
                  onClick={() => toggleContactExpanded(group.contactName)}
                  className="w-full p-4 flex items-center justify-between text-left hover:bg-neutral-50 dark:hover:bg-neutral-900/60 transition"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm border ${
                        group.isUnassigned
                          ? 'border-neutral-300 dark:border-neutral-700 bg-neutral-100 dark:bg-neutral-900 text-neutral-500'
                          : 'border-neutral-900 dark:border-white bg-black dark:bg-white text-white dark:text-black'
                      }`}
                    >
                      {group.isUnassigned ? '?' : group.contactName.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <h4 className="font-bold text-neutral-900 dark:text-neutral-100 text-sm sm:text-base flex items-center gap-2">
                        {groupTitle}
                        <span className="text-[11px] font-normal text-neutral-500">
                          ({group.chats.length}{' '}
                          {group.chats.length === 1
                            ? t('chatCountSingular')
                            : t('chatCountPlural')}
                          )
                        </span>
                      </h4>
                      <p className="text-xs text-neutral-500">
                        {group.totalMessages} {t('messagesTotal')}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-xs text-neutral-500 hidden sm:inline">
                      {new Date(group.lastActivity).toLocaleDateString([], {
                        day: 'numeric',
                        month: 'short',
                      })}
                    </span>
                    {isExpanded ? (
                      <ChevronDown className="w-5 h-5 text-neutral-400" />
                    ) : (
                      <ChevronRight className="w-5 h-5 text-neutral-400" />
                    )}
                  </div>
                </button>

                {/* Group Chat Items */}
                {isExpanded && (
                  <div className="border-t border-neutral-200 dark:border-neutral-800 divide-y divide-neutral-100 dark:divide-neutral-900">
                    {group.chats.map((chat) => (
                      <ChatCardItem
                        key={chat.id}
                        chat={chat}
                        isEditing={editingChatId === chat.id}
                        tempContactName={tempContactName}
                        onTempContactChange={setTempContactName}
                        onSaveContact={(e) => saveEditedContact(e, chat.id)}
                        onStartEdit={(e) => startEditContact(e, chat)}
                        onCancelEdit={(e) => {
                          e.stopPropagation()
                          setEditingChatId(null)
                        }}
                        onDelete={(e) => {
                          e.stopPropagation()
                          setChatToDelete(chat)
                        }}
                        onSelect={() => onOpenChat(chat)}
                      />
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      ) : (
        /* VIEW 2: RECENT CHRONOLOGICAL LIST */
        <div className="border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 rounded-2xl overflow-hidden divide-y divide-neutral-200 dark:divide-neutral-800">
          {filteredChats.map((chat) => (
            <ChatCardItem
              key={chat.id}
              chat={chat}
              isEditing={editingChatId === chat.id}
              tempContactName={tempContactName}
              onTempContactChange={setTempContactName}
              onSaveContact={(e) => saveEditedContact(e, chat.id)}
              onStartEdit={(e) => startEditContact(e, chat)}
              onCancelEdit={(e) => {
                e.stopPropagation()
                setEditingChatId(null)
              }}
              onDelete={(e) => {
                e.stopPropagation()
                setChatToDelete(chat)
              }}
              onSelect={() => onOpenChat(chat)}
            />
          ))}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {chatToDelete && (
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
              <h3 className="text-lg font-bold">{t('deleteConfirmTitle')}</h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
                {t('deleteConfirmDesc')}
              </p>
            </div>

            <div className="space-y-2 pt-2">
              <button
                type="button"
                onClick={confirmDelete}
                className="w-full py-3 bg-red-600 hover:bg-red-700 font-bold text-white rounded-xl text-sm transition active:scale-95"
              >
                {t('deleteConfirmAction')}
              </button>
              <button
                type="button"
                onClick={() => setChatToDelete(null)}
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

interface ChatCardItemProps {
  chat: ChatSession
  isEditing: boolean
  tempContactName: string
  onTempContactChange: (val: string) => void
  onSaveContact: (e: React.MouseEvent | React.FormEvent) => void
  onStartEdit: (e: React.MouseEvent) => void
  onCancelEdit: (e: React.MouseEvent) => void
  onDelete: (e: React.MouseEvent) => void
  onSelect: () => void
}

const ChatCardItem: React.FC<ChatCardItemProps> = ({
  chat,
  isEditing,
  tempContactName,
  onTempContactChange,
  onSaveContact,
  onStartEdit,
  onCancelEdit,
  onDelete,
  onSelect,
}) => {
  const { t } = useI18n()
  const lastMsg = chat.messages[chat.messages.length - 1]

  return (
    <div
      onClick={onSelect}
      className="p-4 hover:bg-neutral-50 dark:hover:bg-neutral-900/60 cursor-pointer flex items-center justify-between gap-3 group transition"
    >
      <div className="flex-1 min-w-0 space-y-1">
        {/* Contact Name / Title Line */}
        <div className="flex items-center gap-2">
          {isEditing ? (
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex items-center gap-1.5"
            >
              <input
                type="text"
                value={tempContactName}
                maxLength={MAX_CONTACT_NAME_LENGTH}
                onChange={(e) => onTempContactChange(e.target.value)}
                placeholder={t('contactNamePlaceholder')}
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === 'Enter') onSaveContact(e)
                }}
                className="bg-neutral-100 dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 text-xs px-2 py-1 rounded border border-neutral-400 dark:border-neutral-600 focus:outline-none"
              />
              <button
                type="button"
                onClick={onSaveContact}
                className="p-1 text-emerald-500 hover:text-emerald-600"
              >
                <Check className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onCancelEdit}
                className="p-1 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 text-xs"
              >
                ✕
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <span className="font-bold text-sm text-neutral-950 dark:text-neutral-50 transition truncate">
                {chat.contactName || chat.title}
              </span>
              <button
                type="button"
                onClick={onStartEdit}
                className="opacity-0 group-hover:opacity-100 text-neutral-400 hover:text-black dark:hover:text-white transition p-1"
                title={t('editContactTitle')}
              >
                <Edit2 className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full border border-neutral-200 dark:border-neutral-800 bg-neutral-100 dark:bg-neutral-900 text-neutral-600 dark:text-neutral-400">
            {chat.mode === 'p2p' ? t('modeP2P') : t('modeFaceToFace')}
          </span>
        </div>

        {/* Last message preview */}
        <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
          {lastMsg ? lastMsg.text : t('noMessagesYet')}
        </p>

        {/* Date & message count */}
        <div className="flex items-center gap-2 text-[10px] text-neutral-400">
          <span className="flex items-center gap-1">
            <Calendar className="w-3 h-3" />
            {new Date(chat.createdAt).toLocaleDateString([], {
              day: 'numeric',
              month: 'short',
              hour: '2-digit',
              minute: '2-digit',
            })}
          </span>
          <span>•</span>
          <span>
            {chat.messages.length} {t('messagesTotal')}
          </span>
        </div>
      </div>

      {/* Delete action */}
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={onDelete}
          className="p-2 text-neutral-400 hover:text-red-500 hover:bg-neutral-100 dark:hover:bg-neutral-900 rounded-lg transition"
          title={t('deleteChat')}
          aria-label={t('deleteChat')}
        >
          <Trash2 className="w-4 h-4" />
        </button>
        <ChevronRight className="w-4 h-4 text-neutral-400 group-hover:translate-x-0.5 transition" />
      </div>
    </div>
  )
}
