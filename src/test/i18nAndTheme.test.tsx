import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { I18nProvider, useI18n } from '../i18n/I18nContext.tsx'
import { ThemeProvider, useTheme } from '../theme/ThemeContext.tsx'
import { translations } from '../i18n/translations.ts'

function TestComponent() {
  const { t, effectiveLanguage, setLocalePreference } = useI18n()
  const { themeMode, setThemeMode, effectiveTheme } = useTheme()

  return (
    <div>
      <span data-testid="lang">{effectiveLanguage}</span>
      <span data-testid="title">{t('appTitle')}</span>
      <span data-testid="new-chat-btn">{t('createNewChat')}</span>
      <span data-testid="theme-mode">{themeMode}</span>
      <span data-testid="effective-theme">{effectiveTheme}</span>

      <button onClick={() => setLocalePreference('en')}>Switch English</button>
      <button onClick={() => setLocalePreference('es')}>Switch Spanish</button>
      <button onClick={() => setThemeMode('dark')}>Switch Dark</button>
      <button onClick={() => setThemeMode('light')}>Switch Light</button>
    </div>
  )
}

describe('I18n & Theme providers', () => {
  beforeEach(() => {
    localStorage.clear()
    document.documentElement.className = ''
  })

  it('renders translations in Spanish and English and toggles dynamically', () => {
    render(
      <ThemeProvider>
        <I18nProvider>
          <TestComponent />
        </I18nProvider>
      </ThemeProvider>
    )

    // Initial check (either default or system)
    expect(screen.getByTestId('title').textContent).toBe(translations.es.appTitle)

    // Switch to English
    fireEvent.click(screen.getByText('Switch English'))
    expect(screen.getByTestId('lang').textContent).toBe('en')
    expect(screen.getByTestId('new-chat-btn').textContent).toBe(translations.en.createNewChat)

    // Switch to Spanish
    fireEvent.click(screen.getByText('Switch Spanish'))
    expect(screen.getByTestId('lang').textContent).toBe('es')
    expect(screen.getByTestId('new-chat-btn').textContent).toBe(translations.es.createNewChat)
  })

  it('toggles dark and light mode and sets HTML class', () => {
    render(
      <ThemeProvider>
        <I18nProvider>
          <TestComponent />
        </I18nProvider>
      </ThemeProvider>
    )

    // Switch to dark
    fireEvent.click(screen.getByText('Switch Dark'))
    expect(screen.getByTestId('theme-mode').textContent).toBe('dark')
    expect(screen.getByTestId('effective-theme').textContent).toBe('dark')
    expect(document.documentElement.classList.contains('dark')).toBe(true)

    // Switch to light
    fireEvent.click(screen.getByText('Switch Light'))
    expect(screen.getByTestId('theme-mode').textContent).toBe('light')
    expect(screen.getByTestId('effective-theme').textContent).toBe('light')
    expect(document.documentElement.classList.contains('light')).toBe(true)
  })
})
