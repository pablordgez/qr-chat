import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, fireEvent, within, waitFor } from '@testing-library/react'
import { I18nProvider } from '../i18n/I18nContext.tsx'
import { ThemeProvider } from '../theme/ThemeContext.tsx'
import { FaceToFaceChat } from '../components/faceToFace/FaceToFaceChat.tsx'

const renderSplitScreen = () => {
  render(
    <ThemeProvider>
      <I18nProvider>
        <FaceToFaceChat onBackToHome={() => {}} />
      </I18nProvider>
    </ThemeProvider>
  )
  fireEvent.click(screen.getByText('Split screen'))
}

describe('Split screen built-in keyboard', () => {
  beforeEach(() => {
    localStorage.clear()
    localStorage.setItem('qr_chat_language_pref', 'en')
    Element.prototype.scrollIntoView = vi.fn()
  })

  it('lets Person 2 type and send without the system keyboard', async () => {
    renderSplitScreen()
    fireEvent.click(screen.getByRole('button', { name: 'Type here...' }))
    const keyboard = within(screen.getByRole('group', { name: 'Built-in keyboard' }))

    // First letter is auto-capitalized
    for (const key of ['H', 'o', 'l', 'a', 'x']) fireEvent.click(keyboard.getByRole('button', { name: key }))
    const backspace = keyboard.getByRole('button', { name: 'Backspace' })
    fireEvent.pointerDown(backspace)
    fireEvent.pointerUp(backspace)
    fireEvent.click(keyboard.getByRole('button', { name: 'Accents' }))
    fireEvent.click(keyboard.getByRole('button', { name: '¡' }))

    expect(screen.getByRole('button', { name: 'Type here...' }).textContent).toContain('Hola¡')

    fireEvent.click(screen.getAllByRole('button', { name: 'Send message' })[0])
    await waitFor(() => expect(screen.getAllByText('Hola¡')).toHaveLength(2))
  })

  it('can switch Person 2 to the system keyboard and back', () => {
    renderSplitScreen()
    fireEvent.click(screen.getByRole('button', { name: 'Type here...' }))
    fireEvent.click(screen.getByRole('button', { name: 'System keyboard (other alphabets)' }))

    expect(screen.getAllByPlaceholderText('Type here...')).toHaveLength(2)
    expect(screen.queryByRole('group', { name: 'Built-in keyboard' })).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Built-in keyboard' }))
    expect(screen.getByRole('group', { name: 'Built-in keyboard' })).toBeTruthy()
  })
})
