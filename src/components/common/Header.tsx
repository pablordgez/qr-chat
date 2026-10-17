import React, { useState, useEffect } from 'react'
import { QrCode, Wifi, WifiOff, Download, Settings } from 'lucide-react'
import { useI18n } from '../../i18n/I18nContext.tsx'
import { SettingsModal } from './SettingsModal.tsx'

interface HeaderProps {
  onGoHome?: () => void
  onDataCleared?: () => void
}

export const Header: React.FC<HeaderProps> = ({ onGoHome, onDataCleared }) => {
  const { t } = useI18n()
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  )
  const [showSettings, setShowSettings] = useState<boolean>(false)
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null)

  useEffect(() => {
    const handleOnline = () => setIsOnline(true)
    const handleOffline = () => setIsOnline(false)

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e)
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstall)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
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
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-black/95 backdrop-blur-md border-b border-neutral-200 dark:border-neutral-800 px-4 py-3 transition-colors">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          {/* Logo & Brand */}
          <button
            type="button"
            onClick={onGoHome}
            className="flex items-center gap-3 text-left group focus:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400 rounded-xl p-1 -m-1"
          >
            <div className="w-10 h-10 rounded-xl bg-black dark:bg-white text-white dark:text-black flex items-center justify-center transition-transform group-hover:scale-105 active:scale-95 shadow-sm">
              <QrCode className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-base sm:text-lg tracking-tight text-neutral-950 dark:text-neutral-50">
                  {t('appTitle')}
                </span>
                <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded border border-neutral-300 dark:border-neutral-700 text-neutral-600 dark:text-neutral-400 bg-neutral-100 dark:bg-neutral-900">
                  {t('badgeP2P')}
                </span>
              </div>
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400 font-medium">
                {t('appSubtitle')}
              </p>
            </div>
          </button>

          {/* Right Header Toolbar */}
          <div className="flex items-center gap-2">
            {/* Online / Offline status */}
            <div
              className={`flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-full font-medium transition ${
                isOnline
                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/60'
                  : 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400 border border-amber-200 dark:border-amber-800/60'
              }`}
            >
              {isOnline ? (
                <>
                  <Wifi className="w-3.5 h-3.5 text-emerald-500" />
                  <span className="hidden sm:inline">{t('online')}</span>
                </>
              ) : (
                <>
                  <WifiOff className="w-3.5 h-3.5 text-amber-500" />
                  <span>{t('offline')}</span>
                </>
              )}
            </div>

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

            {/* Settings Button */}
            <button
              type="button"
              onClick={() => setShowSettings(true)}
              className="p-2 text-neutral-500 hover:text-black dark:text-neutral-400 dark:hover:text-white rounded-full hover:bg-neutral-100 dark:hover:bg-neutral-900 transition active:scale-95"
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
