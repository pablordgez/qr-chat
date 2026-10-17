import React, { useState, useEffect } from 'react'
import { X, ZoomIn, ZoomOut, Volume2, Copy, Check, Sun, Moon } from 'lucide-react'
import { useI18n } from '../../i18n/I18nContext.tsx'

interface BigTextModalProps {
  text: string
  onClose: () => void
  sender?: 'me' | 'other'
}

type ContrastTheme = 'black' | 'white' | 'high-contrast-yellow'

export const BigTextModal: React.FC<BigTextModalProps> = ({ text, onClose, sender }) => {
  const { t, effectiveLanguage } = useI18n()
  const [fontSizeLevel, setFontSizeLevel] = useState<number>(2)
  const [theme, setTheme] = useState<ContrastTheme>('black')
  const [copied, setCopied] = useState<boolean>(false)
  const [hasSpeech, setHasSpeech] = useState<boolean>(false)

  useEffect(() => {
    setHasSpeech(typeof window !== 'undefined' && 'speechSynthesis' in window)
    const originalOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = originalOverflow
    }
  }, [])

  const fontSizes = [
    'text-2xl md:text-3xl',
    'text-3xl md:text-5xl',
    'text-4xl md:text-6xl',
    'text-5xl md:text-7xl',
    'text-6xl md:text-8xl',
  ]

  const cycleTheme = () => {
    if (theme === 'black') setTheme('white')
    else if (theme === 'white') setTheme('high-contrast-yellow')
    else setTheme('black')
  }

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Fallback
    }
  }

  const handleSpeak = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel()
      const utterance = new SpeechSynthesisUtterance(text)
      utterance.lang = effectiveLanguage === 'es' ? 'es-ES' : 'en-US'
      window.speechSynthesis.speak(utterance)
    }
  }

  const themeClasses = {
    black: 'bg-black text-white',
    white: 'bg-white text-black',
    'high-contrast-yellow': 'bg-black text-yellow-300 font-extrabold',
  }[theme]

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('bigTextTitle')}
      className={`fixed inset-0 z-50 flex flex-col justify-between p-4 md:p-8 animate-in fade-in duration-200 ${themeClasses}`}
    >
      {/* Top action toolbar */}
      <div className="flex items-center justify-between border-b border-current/20 pb-4">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider opacity-75">
            {sender === 'me' ? t('youWrote') : t('messageReceived')}
          </span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Zoom Out */}
          <button
            type="button"
            onClick={() => setFontSizeLevel((prev) => Math.max(0, prev - 1))}
            disabled={fontSizeLevel === 0}
            className="p-2.5 rounded-full hover:bg-current/10 active:scale-95 disabled:opacity-30 transition"
            aria-label={t('reduceFont')}
            title={t('reduceFont')}
          >
            <ZoomOut className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>

          {/* Zoom In */}
          <button
            type="button"
            onClick={() => setFontSizeLevel((prev) => Math.min(fontSizes.length - 1, prev + 1))}
            disabled={fontSizeLevel === fontSizes.length - 1}
            className="p-2.5 rounded-full hover:bg-current/10 active:scale-95 disabled:opacity-30 transition"
            aria-label={t('increaseFont')}
            title={t('increaseFont')}
          >
            <ZoomIn className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>

          {/* Contrast theme toggle */}
          <button
            type="button"
            onClick={cycleTheme}
            className="p-2.5 rounded-full hover:bg-current/10 active:scale-95 transition"
            aria-label={t('toggleContrast')}
            title={t('toggleContrast')}
          >
            {theme === 'black' ? (
              <Sun className="w-5 h-5 sm:w-6 sm:h-6" />
            ) : theme === 'white' ? (
              <span className="text-xs font-bold px-1 py-0.5 border border-current rounded">HC</span>
            ) : (
              <Moon className="w-5 h-5 sm:w-6 sm:h-6" />
            )}
          </button>

          {/* Speech */}
          {hasSpeech && (
            <button
              type="button"
              onClick={handleSpeak}
              className="p-2.5 rounded-full hover:bg-current/10 active:scale-95 transition"
              aria-label={t('readAloud')}
              title={t('readAloud')}
            >
              <Volume2 className="w-5 h-5 sm:w-6 sm:h-6" />
            </button>
          )}

          {/* Copy button */}
          <button
            type="button"
            onClick={handleCopy}
            className="p-2.5 rounded-full hover:bg-current/10 active:scale-95 transition"
            aria-label={t('copyText')}
            title={t('copyText')}
          >
            {copied ? (
              <Check className="w-5 h-5 sm:w-6 sm:h-6 text-emerald-500" />
            ) : (
              <Copy className="w-5 h-5 sm:w-6 sm:h-6" />
            )}
          </button>

          {/* Close button */}
          <button
            type="button"
            onClick={onClose}
            className="p-2.5 rounded-full bg-current/15 hover:bg-current/25 active:scale-95 transition ml-1"
            aria-label={t('close')}
            title={t('close')}
          >
            <X className="w-6 h-6 sm:w-7 sm:h-7" />
          </button>
        </div>
      </div>

      {/* Main big text display area */}
      <div
        onClick={onClose}
        className="flex-1 flex items-center justify-center overflow-y-auto my-6 px-2 cursor-pointer select-text"
        title={t('tapToCloseHint')}
      >
        <p
          className={`${fontSizes[fontSizeLevel]} font-bold tracking-tight text-center leading-snug break-words max-w-5xl`}
        >
          {text}
        </p>
      </div>

      {/* Footer hint */}
      <div className="text-center text-xs opacity-60 pb-2">
        {t('tapToCloseHint')}
      </div>
    </div>
  )
}
