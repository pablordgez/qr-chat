import React, { createContext, useContext, useState, useEffect } from 'react'

export type ThemeMode = 'system' | 'dark' | 'light' | 'high-contrast'
export type EffectiveTheme = 'dark' | 'light' | 'high-contrast'

interface ThemeContextType {
  themeMode: ThemeMode
  effectiveTheme: EffectiveTheme
  setThemeMode: (mode: ThemeMode) => void
  cycleTheme: () => void
}

const THEME_STORAGE_KEY = 'qr_chat_theme_mode'

const ThemeContext = createContext<ThemeContextType | null>(null)

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [themeMode, setThemeModeState] = useState<ThemeMode>(() => {
    if (typeof window === 'undefined') return 'system'
    const saved = localStorage.getItem(THEME_STORAGE_KEY) as ThemeMode | null
    if (saved === 'dark' || saved === 'light' || saved === 'system' || saved === 'high-contrast') {
      return saved
    }
    return 'system'
  })

  const [systemIsDark, setSystemIsDark] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return true
    try {
      return window.matchMedia('(prefers-color-scheme: dark)').matches
    } catch {
      return true
    }
  })

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    try {
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
      const handleChange = (e: MediaQueryListEvent) => {
        setSystemIsDark(e.matches)
      }

      mediaQuery.addEventListener?.('change', handleChange)
      return () => mediaQuery.removeEventListener?.('change', handleChange)
    } catch {
      // Ignore
    }
  }, [])

  const effectiveTheme: EffectiveTheme =
    themeMode === 'system' ? (systemIsDark ? 'dark' : 'light') : themeMode

  useEffect(() => {
    if (typeof document === 'undefined') return
    const root = document.documentElement
    if (effectiveTheme === 'high-contrast') {
      root.classList.add('dark')
      root.classList.add('high-contrast')
      root.classList.remove('light')
      document.body.style.backgroundColor = '#000000'
      document.body.style.color = '#fde047'
    } else if (effectiveTheme === 'dark') {
      root.classList.add('dark')
      root.classList.remove('high-contrast')
      root.classList.remove('light')
      document.body.style.backgroundColor = '#000000'
      document.body.style.color = '#ffffff'
    } else {
      root.classList.remove('dark')
      root.classList.remove('high-contrast')
      root.classList.add('light')
      document.body.style.backgroundColor = '#ffffff'
      document.body.style.color = '#000000'
    }
  }, [effectiveTheme])

  const setThemeMode = (mode: ThemeMode) => {
    setThemeModeState(mode)
    try {
      localStorage.setItem(THEME_STORAGE_KEY, mode)
    } catch {
      // Ignore
    }
  }

  const cycleTheme = () => {
    if (effectiveTheme === 'light') {
      setThemeMode('dark')
    } else if (effectiveTheme === 'dark') {
      setThemeMode('high-contrast')
    } else {
      setThemeMode('light')
    }
  }

  return (
    <ThemeContext.Provider value={{ themeMode, effectiveTheme, setThemeMode, cycleTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme(): ThemeContextType {
  const context = useContext(ThemeContext)
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider')
  }
  return context
}
