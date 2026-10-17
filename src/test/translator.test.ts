import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import {
  translateOnDevice,
  detectLanguage,
  isNativeTranslationAvailable,
  checkTranslationCapability,
  SUPPORTED_TRANSLATION_LANGUAGES,
} from '../services/translator.ts'

describe('Native On-Device AI Translation Service', () => {
  beforeEach(() => {
    delete (window as any).translation
    delete (window as any).ai
  })

  afterEach(() => {
    delete (window as any).translation
    delete (window as any).ai
  })

  it('provides an expanded list of global languages', () => {
    expect(SUPPORTED_TRANSLATION_LANGUAGES.length).toBeGreaterThanOrEqual(10)
    const codes = SUPPORTED_TRANSLATION_LANGUAGES.map((l) => l.code)
    expect(codes).toContain('es')
    expect(codes).toContain('en')
    expect(codes).toContain('ja')
    expect(codes).toContain('zh')
    expect(codes).toContain('fr')
    expect(codes).toContain('de')
    expect(codes).toContain('ar')
    expect(codes).toContain('ru')
  })

  it('detects language scripts and keywords accurately', async () => {
    expect(await detectLanguage('こんにちは')).toBe('ja')
    expect(await detectLanguage('你好世界')).toBe('zh')
    expect(await detectLanguage('Привет мир')).toBe('ru')
    expect(await detectLanguage('مرحبا')).toBe('ar')
    expect(await detectLanguage('Hello, how are you?')).toBe('en')
    expect(await detectLanguage('Hola, ¿cómo estás?')).toBe('es')
  })

  it('reports unavailable when browser lacks Chrome Built-in AI Translation API', () => {
    expect(isNativeTranslationAvailable()).toBe(false)
  })

  it('returns null gracefully without corrupting text when API is unavailable', async () => {
    const res = await translateOnDevice('Esto es un texto de prueba', 'en', 'es')
    expect(res).toBeNull()
  })

  it('does not translate when source and target language are identical', async () => {
    // Even if native AI is not present, same language returns original text
    ;(window as any).translation = {
      canTranslate: vi.fn().mockResolvedValue('readily'),
      createTranslator: vi.fn(),
    }
    const res = await translateOnDevice('Hola amigos', 'es', 'es')
    expect(res).not.toBeNull()
    expect(res?.translatedText).toBe('Hola amigos')
    expect(res?.sourceLang).toBe('es')
    expect(res?.targetLang).toBe('es')
  })

  it('invokes native Chrome Built-in AI API when available', async () => {
    const mockTranslator = {
      translate: vi.fn().mockResolvedValue('Hello my friend'),
    }
    const createTranslatorMock = vi.fn().mockResolvedValue(mockTranslator)
    const canTranslateMock = vi.fn().mockResolvedValue('readily')

    ;(window as any).translation = {
      canTranslate: canTranslateMock,
      createTranslator: createTranslatorMock,
    }

    expect(isNativeTranslationAvailable()).toBe(true)

    const capability = await checkTranslationCapability('es', 'en')
    expect(capability).toBe('readily')
    expect(canTranslateMock).toHaveBeenCalledWith({
      sourceLanguage: 'es',
      targetLanguage: 'en',
    })

    const result = await translateOnDevice('Hola amigo mío', 'en', 'es')
    expect(result).not.toBeNull()
    expect(result?.translatedText).toBe('Hello my friend')
    expect(result?.method).toBe('native-ai')
    expect(createTranslatorMock).toHaveBeenCalledWith({
      sourceLanguage: 'es',
      targetLanguage: 'en',
    })
    expect(mockTranslator.translate).toHaveBeenCalledWith('Hola amigo mío')
  })
})
