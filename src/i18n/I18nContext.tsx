import React, { createContext, useContext, useState, useEffect } from 'react'
import { translations, type Language, type TranslationKey } from './translations.ts'

export type LocalePreference = 'system' | 'es' | 'en'

interface I18nContextType {
  localePreference: LocalePreference
  effectiveLanguage: Language
  setLocalePreference: (pref: LocalePreference) => void
  t: (key: TranslationKey) => any
}

const LANGUAGE_STORAGE_KEY = 'qr_chat_language_pref'

const I18nContext = createContext<I18nContextType | null>(null)

function getSystemLanguage(): Language {
  if (typeof navigator === 'undefined') return 'es'
  const lang = navigator.language || (navigator as any).userLanguage || 'es'
  return lang.toLowerCase().startsWith('es') ? 'es' : 'en'
}

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [localePreference, setLocalePreferenceState] = useState<LocalePreference>(() => {
    if (typeof window === 'undefined') return 'system'
    const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY) as LocalePreference | null
    if (saved === 'system' || saved === 'es' || saved === 'en') return saved
    return 'system'
  })

  const [systemLang, setSystemLang] = useState<Language>(getSystemLanguage())

  useEffect(() => {
    const handleLangChange = () => {
      setSystemLang(getSystemLanguage())
    }
    window.addEventListener('languagechange', handleLangChange)
    return () => window.removeEventListener('languagechange', handleLangChange)
  }, [])

  const effectiveLanguage: Language =
    localePreference === 'system' ? systemLang : localePreference

  const setLocalePreference = (pref: LocalePreference) => {
    setLocalePreferenceState(pref)
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, pref)
    } catch {
      // Ignore
    }
  }

  const t = (key: TranslationKey) => {
    const dict = translations[effectiveLanguage] || translations.es
    return dict[key] ?? translations.es[key] ?? key
  }

  return (
    <I18nContext.Provider
      value={{
        localePreference,
        effectiveLanguage,
        setLocalePreference,
        t,
      }}
    >
      {children}
    </I18nContext.Provider>
  )
}

export function useI18n(): I18nContextType {
  const context = useContext(I18nContext)
  if (!context) {
    throw new Error('useI18n must be used within an I18nProvider')
  }
  return context
}
