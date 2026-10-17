import { describe, it, expect } from 'vitest'
import {
  translateOnDevice,
  detectLanguage,
  SUPPORTED_TRANSLATION_LANGUAGES,
} from '../services/translator.ts'

describe('On-device translation service', () => {
  it('has standard supported languages', () => {
    expect(SUPPORTED_TRANSLATION_LANGUAGES.length).toBeGreaterThanOrEqual(4)
    expect(SUPPORTED_TRANSLATION_LANGUAGES.map((l) => l.code)).toContain('es')
    expect(SUPPORTED_TRANSLATION_LANGUAGES.map((l) => l.code)).toContain('en')
  })

  it('detects language accurately', () => {
    expect(detectLanguage('Hola, buenos días')).toBe('es')
    expect(detectLanguage('Hello, how are you?')).toBe('en')
    expect(detectLanguage('Bonjour, comment allez-vous ?')).toBe('fr')
  })

  it('translates common phrases on-device from Spanish to English', async () => {
    const res = await translateOnDevice('¿Dónde está el baño?', 'en', 'es')
    expect(res.translatedText).toBe('Where is the bathroom?')
    expect(res.sourceLang).toBe('es')
    expect(res.targetLang).toBe('en')
  })

  it('translates common phrases on-device from English to Spanish', async () => {
    const res = await translateOnDevice('Thank you very much', 'es', 'en')
    expect(res.translatedText).toBe('Muchas gracias')
    expect(res.sourceLang).toBe('en')
    expect(res.targetLang).toBe('es')
  })

  it('translates deaf accessibility phrase on-device', async () => {
    const res = await translateOnDevice(
      'No puedo oír, por favor escribe aquí',
      'en',
      'es'
    )
    expect(res.translatedText).toBe('I cannot hear, please write here')
  })

  it('does not alter text when source and target language are the same', async () => {
    const res = await translateOnDevice('Hola amigos', 'es', 'es')
    expect(res.translatedText).toBe('Hola amigos')
  })
})
