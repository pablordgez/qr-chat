import React, { useEffect, useRef, useState } from 'react'
import { ArrowBigUp, ChevronDown, Delete, Globe } from 'lucide-react'
import { useI18n } from '../../i18n/I18nContext.tsx'

/**
 * In-app keyboard for the person sitting across in split-screen mode. The system keyboard
 * always opens at the bottom of the device facing Person 1, so Person 2 needs one that can be
 * rotated with their half of the screen.
 */
interface OnScreenKeyboardProps {
  text: string
  onInput: (char: string) => void
  onBackspace: () => void
  onHide: () => void
  onUseSystemKeyboard: () => void
}

type Layer = 'letters' | 'accents' | 'symbols'

const LAYERS: Record<Layer, string[][]> = {
  letters: [[...'qwertyuiop'], [...'asdfghjklñ'], [...'zxcvbnm']],
  accents: [[...'áéíóúü'], [...'àèìòùç'], [...'¿¡\'"-']],
  symbols: [[...'1234567890'], [...'@#€$%&()/:'], [...'.,?!\'"-']],
}

const REPEAT_DELAY_MS = 400
const REPEAT_INTERVAL_MS = 70

const keyClass =
  'flex-1 min-w-0 h-10 flex items-center justify-center rounded-lg bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 text-base font-semibold shadow-sm active:bg-neutral-300 dark:active:bg-neutral-600 select-none'
const actionKeyClass = keyClass.replace('bg-white dark:bg-neutral-800', 'bg-neutral-200 dark:bg-neutral-700')

export const OnScreenKeyboard: React.FC<OnScreenKeyboardProps> = ({
  text,
  onInput,
  onBackspace,
  onHide,
  onUseSystemKeyboard,
}) => {
  const { t } = useI18n()
  const [layer, setLayer] = useState<Layer>('letters')
  const [shift, setShift] = useState(false)
  const repeatRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Capitalize the first letter of the message and after sentence-ending punctuation
  const autoCapitalize = !text.trim() || /[.!?]\s$/.test(text)
  const upper = layer === 'letters' && (shift || autoCapitalize)

  const stopRepeat = () => {
    if (repeatRef.current) clearTimeout(repeatRef.current)
    repeatRef.current = null
  }
  useEffect(() => stopRepeat, [])

  const startBackspace = () => {
    onBackspace()
    const repeat = () => {
      onBackspace()
      repeatRef.current = setTimeout(repeat, REPEAT_INTERVAL_MS)
    }
    repeatRef.current = setTimeout(repeat, REPEAT_DELAY_MS)
  }

  const typeChar = (char: string) => {
    onInput(upper ? char.toUpperCase() : char)
    setShift(false)
    if (layer === 'accents') setLayer('letters')
  }

  const rows = LAYERS[layer]

  return (
    <div className="pt-2 space-y-1.5" role="group" aria-label={t('builtInKeyboard')}>
      {rows.map((row, i) => (
        <div key={i} className="flex gap-1">
          {i === rows.length - 1 && layer === 'letters' && (
            <button
              type="button"
              onClick={() => setShift((s) => !s)}
              className={`${actionKeyClass} flex-[1.5] ${upper ? 'bg-neutral-950! text-white! dark:bg-white! dark:text-black!' : ''}`}
              aria-label={t('keyShift')}
              aria-pressed={upper}
            >
              <ArrowBigUp className="w-5 h-5" />
            </button>
          )}
          {row.map((char) => (
            <button key={char} type="button" onClick={() => typeChar(char)} className={keyClass}>
              {upper ? char.toUpperCase() : char}
            </button>
          ))}
          {i === rows.length - 1 && (
            <button
              type="button"
              onPointerDown={startBackspace}
              onPointerUp={stopRepeat}
              onPointerLeave={stopRepeat}
              onPointerCancel={stopRepeat}
              onContextMenu={(e) => e.preventDefault()}
              className={`${actionKeyClass} flex-[1.5]`}
              aria-label={t('keyBackspace')}
            >
              <Delete className="w-5 h-5" />
            </button>
          )}
        </div>
      ))}
      <div className="flex gap-1">
        <button
          type="button"
          onClick={() => setLayer((l) => (l === 'symbols' ? 'letters' : 'symbols'))}
          className={`${actionKeyClass} flex-[1.3] text-sm`}
          aria-label={layer === 'symbols' ? t('keyLetters') : t('keySymbols')}
        >
          {layer === 'symbols' ? 'ABC' : '?123'}
        </button>
        <button
          type="button"
          onClick={() => setLayer((l) => (l === 'accents' ? 'letters' : 'accents'))}
          className={`${actionKeyClass} text-sm`}
          aria-label={layer === 'accents' ? t('keyLetters') : t('keyAccents')}
        >
          {layer === 'accents' ? 'ABC' : 'áé'}
        </button>
        <button
          type="button"
          onClick={onUseSystemKeyboard}
          className={actionKeyClass}
          aria-label={t('systemKeyboard')}
          title={t('systemKeyboard')}
        >
          <Globe className="w-4 h-4" />
        </button>
        <button type="button" onClick={() => onInput(' ')} className={`${keyClass} flex-[4] text-xs text-neutral-500`}>
          {t('keySpace')}
        </button>
        <button type="button" onClick={() => typeChar('.')} className={keyClass}>
          .
        </button>
        <button type="button" onClick={onHide} className={actionKeyClass} aria-label={t('hideKeyboard')}>
          <ChevronDown className="w-5 h-5" />
        </button>
      </div>
    </div>
  )
}
