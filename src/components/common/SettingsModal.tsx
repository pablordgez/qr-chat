import React, { useState } from 'react'
import {
  X,
  Languages,
  Moon,
  Sun,
  Laptop,
  Trash2,
  Check,
  Shield,
  Info,
} from 'lucide-react'
import { useI18n, type LocalePreference } from '../../i18n/I18nContext.tsx'
import { useTheme, type ThemeMode } from '../../theme/ThemeContext.tsx'
import { getAllChats, deleteChatSession } from '../../services/storage.ts'

interface SettingsModalProps {
  onClose: () => void
  onDataCleared?: () => void
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ onClose, onDataCleared }) => {
  const { localePreference, setLocalePreference, effectiveLanguage, t } = useI18n()
  const { themeMode, setThemeMode, effectiveTheme } = useTheme()
  const [showClearConfirm, setShowClearConfirm] = useState<boolean>(false)
  const [clearedNotice, setClearedNotice] = useState<boolean>(false)

  const handleClearAllData = async () => {
    try {
      const chats = await getAllChats()
      for (const chat of chats) {
        await deleteChatSession(chat.id)
      }
      setShowClearConfirm(false)
      setClearedNotice(true)
      onDataCleared?.()
      setTimeout(() => setClearedNotice(false), 3000)
    } catch (err) {
      console.error('Error clearing data:', err)
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 dark:bg-black/80 backdrop-blur-sm animate-in fade-in"
    >
      <div className="bg-white dark:bg-neutral-950 text-neutral-950 dark:text-neutral-50 border border-neutral-200 dark:border-neutral-800 rounded-3xl max-w-md w-full overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200 dark:border-neutral-800">
          <h2 id="settings-title" className="text-lg font-bold">
            {t('settingsTitle')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-neutral-500 hover:text-neutral-950 dark:text-neutral-400 dark:hover:text-white rounded-full hover:bg-neutral-100 dark:hover:bg-neutral-900 transition"
            aria-label={t('close')}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-6 text-sm">
          {/* LANGUAGE SETTINGS */}
          <section className="space-y-3">
            <div className="flex items-center gap-2 font-semibold">
              <Languages className="w-4 h-4 text-neutral-500 dark:text-neutral-400" />
              <span>{t('languageSection')}</span>
            </div>

            <div className="grid grid-cols-1 gap-1.5">
              {[
                {
                  id: 'system' as LocalePreference,
                  label: `${t('languageSystem')} (${effectiveLanguage === 'es' ? 'Español' : 'English'})`,
                },
                { id: 'es' as LocalePreference, label: t('languageEs') },
                { id: 'en' as LocalePreference, label: t('languageEn') },
              ].map((item) => {
                const isSelected = localePreference === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setLocalePreference(item.id)}
                    className={`flex items-center justify-between px-4 py-3 rounded-2xl border text-left transition ${
                      isSelected
                        ? 'border-neutral-950 bg-neutral-950 text-white dark:border-white dark:bg-white dark:text-black font-semibold'
                        : 'border-neutral-200 dark:border-neutral-800 hover:border-neutral-400 dark:hover:border-neutral-700 bg-transparent'
                    }`}
                  >
                    <span>{item.label}</span>
                    {isSelected && <Check className="w-4 h-4 shrink-0" />}
                  </button>
                )
              })}
            </div>
          </section>

          {/* THEME SETTINGS (BLACK & WHITE MINIMALISTIC) */}
          <section className="space-y-3">
            <div className="flex items-center gap-2 font-semibold">
              {effectiveTheme === 'dark' ? (
                <Moon className="w-4 h-4 text-neutral-500 dark:text-neutral-400" />
              ) : (
                <Sun className="w-4 h-4 text-neutral-500 dark:text-neutral-400" />
              )}
              <span>{t('themeSection')}</span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {[
                {
                  id: 'system' as ThemeMode,
                  label: t('themeSystem'),
                  icon: Laptop,
                },
                {
                  id: 'dark' as ThemeMode,
                  label: t('themeDark'),
                  icon: Moon,
                },
                {
                  id: 'light' as ThemeMode,
                  label: t('themeLight'),
                  icon: Sun,
                },
              ].map((item) => {
                const isSelected = themeMode === item.id
                const Icon = item.icon
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setThemeMode(item.id)}
                    className={`flex flex-col items-center justify-center p-3 rounded-2xl border text-xs gap-2 transition active:scale-95 ${
                      isSelected
                        ? 'border-neutral-950 bg-neutral-950 text-white dark:border-white dark:bg-white dark:text-black font-semibold shadow-sm'
                        : 'border-neutral-200 dark:border-neutral-800 hover:border-neutral-400 dark:hover:border-neutral-700 text-neutral-700 dark:text-neutral-300'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    <span className="text-[11px] text-center leading-tight">{item.label}</span>
                  </button>
                )
              })}
            </div>
          </section>

          {/* LOCAL STORAGE MANAGEMENT */}
          <section className="space-y-3 pt-2 border-t border-neutral-200 dark:border-neutral-800">
            <div className="flex items-center gap-2 font-semibold text-neutral-900 dark:text-neutral-100">
              <Shield className="w-4 h-4 text-neutral-500 dark:text-neutral-400" />
              <span>{t('dataSection')}</span>
            </div>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
              {t('dataDesc')}
            </p>

            {clearedNotice ? (
              <div className="p-3 bg-neutral-100 dark:bg-neutral-900 text-xs text-neutral-900 dark:text-neutral-100 rounded-2xl border border-neutral-300 dark:border-neutral-700 font-medium flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>Conversaciones eliminadas con éxito.</span>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowClearConfirm(true)}
                className="w-full py-2.5 px-4 rounded-2xl border border-neutral-300 dark:border-neutral-800 hover:border-red-500 hover:text-red-500 dark:hover:border-red-500 dark:hover:text-red-400 text-xs font-semibold flex items-center justify-center gap-2 transition"
              >
                <Trash2 className="w-4 h-4" />
                <span>{t('clearAllData')}</span>
              </button>
            )}
          </section>

          {/* ABOUT APP */}
          <section className="space-y-2 pt-2 border-t border-neutral-200 dark:border-neutral-800 text-xs text-neutral-500 dark:text-neutral-400">
            <div className="flex items-center gap-1.5 font-semibold text-neutral-700 dark:text-neutral-300">
              <Info className="w-3.5 h-3.5" />
              <span>{t('aboutApp')}</span>
            </div>
            <p className="leading-relaxed">{t('aboutAppDesc')}</p>
            <p className="text-[11px] pt-1 opacity-70">
              {t('version')}: 1.0.0 • PeerJS Cloud WebRTC
            </p>
          </section>
        </div>
      </div>

      {/* Clear All Confirmation Modal */}
      {showClearConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in"
        >
          <div className="bg-white dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100 border border-neutral-200 dark:border-neutral-800 rounded-3xl max-w-sm w-full p-6 text-center space-y-4 shadow-2xl">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-red-500/10 dark:bg-red-500/20 text-red-500 flex items-center justify-center">
              <Trash2 className="w-6 h-6" />
            </div>

            <div className="space-y-1">
              <h3 className="text-lg font-bold">{t('clearAllConfirmTitle')}</h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
                {t('clearAllConfirmDesc')}
              </p>
            </div>

            <div className="space-y-2 pt-2">
              <button
                type="button"
                onClick={handleClearAllData}
                className="w-full py-3 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-xl text-sm transition active:scale-95"
              >
                {t('clearAllConfirmAction')}
              </button>
              <button
                type="button"
                onClick={() => setShowClearConfirm(false)}
                className="w-full py-2.5 border border-neutral-200 dark:border-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-900 font-medium text-neutral-700 dark:text-neutral-300 rounded-xl text-sm transition"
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
