import React, { useState, useEffect } from 'react'
import { QrCode, Download, Settings, Sun, Moon } from 'lucide-react'
import { useI18n } from '../../i18n/I18nContext.tsx'
import { useTheme } from '../../theme/ThemeContext.tsx'
import { SettingsModal } from './SettingsModal.tsx'

interface HeaderProps {
  onGoHome?: () => void
  onDataCleared?: () => void
}

export const Header: React.FC<HeaderProps> = ({ onGoHome, onDataCleared }) => {
  const { t } = useI18n()
  const { effectiveTheme, cycleTheme } = useTheme()
  const [showSettings, setShowSettings] = useState<boolean>(false)
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null)

  useEffect(() => {
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e)
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstall)
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall)
    }
  }, [])

  const handleInstallClick = async () => {
    if (!deferredPrompt) return
    deferredPrompt.prompt()
    const { outcome } = await deferredPrompt.userChoice
    if (outcome === 'accepted') {
      setDeferredPrompt(null)
    }
  }

  return (
    <>
      <header className="shrink-0 z-30 bg-white/95 dark:bg-neutral-950/95 backdrop-blur-md border-b border-neutral-200 dark:border-neutral-800 px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-2">
          {/* Logo & Brand (No P2P tag) */}
          <button
            type="button"
            onClick={onGoHome}
            className="flex items-center gap-3 min-w-0 text-left group focus:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400 rounded-xl p-1 -m-1"
          >
            <div className="shrink-0 w-10 h-10 rounded-xl bg-black dark:bg-white text-white dark:text-black flex items-center justify-center transition-transform group-hover:scale-105 active:scale-95 shadow-sm">
              <QrCode className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-base sm:text-lg tracking-tight text-neutral-950 dark:text-neutral-50">
                  {t('appTitle')}
                </span>
              </div>
              <p className="truncate text-[11px] text-neutral-500 dark:text-neutral-400 font-medium">
                {t('appSubtitle')}
              </p>
            </div>
          </button>

          {/* Right Header Toolbar */}
          <div className="shrink-0 flex items-center gap-2">
            {/* Install Button */}
            {deferredPrompt && (
              <button
                type="button"
                onClick={handleInstallClick}
                className="flex items-center gap-1 text-xs px-3 py-1 rounded-full bg-black text-white hover:bg-neutral-800 dark:bg-white dark:text-black dark:hover:bg-neutral-200 font-semibold transition active:scale-95"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{t('installApp')}</span>
              </button>
            )}

            {/* Direct Theme Toggle Button (Light / Dark / High-Contrast) */}
            <button
              type="button"
              onClick={cycleTheme}
              className="p-2 text-neutral-600 hover:text-black dark:text-neutral-300 dark:hover:text-white rounded-full hover:bg-neutral-100 dark:hover:bg-neutral-900 transition active:scale-95"
              aria-label={t('toggleThemeDirect')}
              title={t('toggleThemeDirect')}
            >
              {effectiveTheme === 'light' ? (
                <Sun className="w-5 h-5" />
              ) : effectiveTheme === 'dark' ? (
                <Moon className="w-5 h-5" />
              ) : (
                <span className="text-xs font-black px-1.5 py-0.5 border-2 border-current rounded text-yellow-400">
                  HC
                </span>
              )}
            </button>

            {/* Settings Button */}
            <button
              type="button"
              onClick={() => setShowSettings(true)}
              className="p-2 text-neutral-600 hover:text-black dark:text-neutral-300 dark:hover:text-white rounded-full hover:bg-neutral-100 dark:hover:bg-neutral-900 transition active:scale-95"
              aria-label={t('settings')}
              title={t('settings')}
            >
              <Settings className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Settings Modal */}
      {showSettings && (
        <SettingsModal
          onClose={() => setShowSettings(false)}
          onDataCleared={onDataCleared}
        />
      )}
    </>
  )
}
