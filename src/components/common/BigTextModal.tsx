import React, { useState, useEffect } from 'react'
import { X, ZoomIn, ZoomOut, Volume2, Copy, Check, Sun, Moon, Languages } from 'lucide-react'
import { useI18n } from '../../i18n/I18nContext.tsx'
import { useTheme } from '../../theme/ThemeContext.tsx'
import { copyToClipboard } from '../../utils/clipboard.ts'

interface BigTextModalProps {
  text: string
  onClose: () => void
  sender?: 'me' | 'other'
  translatedText?: string
  initialShowOriginal?: boolean
  sourceLang?: string
  targetLang?: string
}

export const BigTextModal: React.FC<BigTextModalProps> = ({
  text,
  onClose,
  sender,
  translatedText,
  initialShowOriginal = false,
  sourceLang,
  targetLang,
}) => {
  const { t, effectiveLanguage } = useI18n()
  const { effectiveTheme, cycleTheme } = useTheme()
  const [fontSizeLevel, setFontSizeLevel] = useState<number>(2)
  const [copied, setCopied] = useState<boolean>(false)
  const [showOriginal, setShowOriginal] = useState<boolean>(initialShowOriginal)
  const [hasSpeech] = useState<boolean>(
    () => typeof window !== 'undefined' && 'speechSynthesis' in window
  )

  const hasTranslation = Boolean(translatedText && translatedText.trim() !== text.trim())
  const activeText = hasTranslation && !showOriginal ? translatedText! : text

  useEffect(() => {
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

  const handleCopy = async () => {
    const success = await copyToClipboard(activeText)
    if (success) {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const handleSpeak = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel()
      const utterance = new SpeechSynthesisUtterance(activeText)
      // Determine speech language
      if (hasTranslation && !showOriginal && targetLang) {
        utterance.lang = targetLang === 'es' ? 'es-ES' : targetLang === 'en' ? 'en-US' : targetLang
      } else if (sourceLang) {
        utterance.lang = sourceLang === 'es' ? 'es-ES' : sourceLang === 'en' ? 'en-US' : sourceLang
      } else {
        utterance.lang = effectiveLanguage === 'es' ? 'es-ES' : 'en-US'
      }
      window.speechSynthesis.speak(utterance)
    }
  }

  const themeClasses = {
    dark: 'bg-black text-white',
    light: 'bg-white text-black',
    'high-contrast': 'bg-black text-yellow-300 font-extrabold',
  }[effectiveTheme]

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
          {hasTranslation && (
            <span className="text-[10px] font-bold px-2 py-0.5 rounded border border-current/30 uppercase tracking-wider opacity-90">
              {showOriginal ? t('originalBadge') : t('translatedBadge')}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Translation Toggle if translated */}
          {hasTranslation && (
            <button
              type="button"
              onClick={() => setShowOriginal((prev) => !prev)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border border-current/30 hover:bg-current/10 active:scale-95 text-xs font-bold transition"
              aria-label={showOriginal ? t('viewTranslation') : t('viewOriginal')}
              title={showOriginal ? t('viewTranslation') : t('viewOriginal')}
            >
              <Languages className="w-4 h-4" />
              <span className="hidden sm:inline">
                {showOriginal ? t('viewTranslation') : t('viewOriginal')}
              </span>
            </button>
          )}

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

          {/* Global Theme Toggle (Light / Dark / High-Contrast) */}
          <button
            type="button"
            onClick={cycleTheme}
            className="p-2.5 rounded-full hover:bg-current/10 active:scale-95 transition"
            aria-label={t('toggleContrast')}
            title={t('toggleContrast')}
          >
            {effectiveTheme === 'light' ? (
              <Sun className="w-5 h-5 sm:w-6 sm:h-6" />
            ) : effectiveTheme === 'dark' ? (
              <Moon className="w-5 h-5 sm:w-6 sm:h-6" />
            ) : (
              <span className="text-xs font-black px-1.5 py-0.5 border-2 border-current rounded text-yellow-300">
                HC
              </span>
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
          {activeText}
        </p>
      </div>

      {/* Footer hint */}
      <div className="text-center text-xs opacity-60 pb-2">
        {t('tapToCloseHint')}
      </div>
    </div>
  )
}
