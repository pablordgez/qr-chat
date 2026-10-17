import { describe, it, expect, vi, beforeEach } from 'vitest'
import { copyToClipboard } from '../utils/clipboard.ts'

describe('copyToClipboard utility', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('copies using navigator.clipboard when available', async () => {
    const writeTextMock = vi.fn().mockResolvedValue(undefined)
    Object.assign(navigator, {
      clipboard: {
        writeText: writeTextMock,
      },
    })

    const result = await copyToClipboard('https://example.com/#join=123')
    expect(result).toBe(true)
    expect(writeTextMock).toHaveBeenCalledWith('https://example.com/#join=123')
  })

  it('falls back to document.execCommand when navigator.clipboard is unavailable or fails', async () => {
    // Simulate non-secure HTTP context where navigator.clipboard is undefined
    Object.assign(navigator, {
      clipboard: undefined,
    })

    const execCommandMock = vi.fn().mockReturnValue(true)
    document.execCommand = execCommandMock

    const result = await copyToClipboard('https://example.com/#join=fallback')
    expect(result).toBe(true)
    expect(execCommandMock).toHaveBeenCalledWith('copy')
  })

  it('returns false for empty text', async () => {
    const result = await copyToClipboard('')
    expect(result).toBe(false)
  })
})
