import type { TranslationLanguage } from '../types/chat.ts'

export const SUPPORTED_TRANSLATION_LANGUAGES: TranslationLanguage[] = [
  { code: 'es', name: 'Español', nativeName: 'Español', flag: '🇪🇸' },
  { code: 'en', name: 'English', nativeName: 'English', flag: '🇬🇧' },
  { code: 'fr', name: 'Français', nativeName: 'Français', flag: '🇫🇷' },
  { code: 'de', name: 'Deutsch', nativeName: 'Deutsch', flag: '🇩🇪' },
  { code: 'it', name: 'Italiano', nativeName: 'Italiano', flag: '🇮🇹' },
  { code: 'pt', name: 'Português', nativeName: 'Português', flag: '🇵🇹' },
  { code: 'ja', name: '日本語', nativeName: '日本語', flag: '🇯🇵' },
  { code: 'zh', name: '中文', nativeName: '中文', flag: '🇨🇳' },
  { code: 'ru', name: 'Русский', nativeName: 'Русский', flag: '🇷🇺' },
  { code: 'ar', name: 'العربية', nativeName: 'العربية', flag: '🇸🇦' },
  { code: 'nl', name: 'Nederlands', nativeName: 'Nederlands', flag: '🇳🇱' },
  { code: 'pl', name: 'Polski', nativeName: 'Polski', flag: '🇵🇱' },
  { code: 'ko', name: '한국어', nativeName: '한국어', flag: '🇰🇷' },
  { code: 'uk', name: 'Українська', nativeName: 'Українська', flag: '🇺🇦' },
]

const SUPPORTED_LANG_CODES = new Set(SUPPORTED_TRANSLATION_LANGUAGES.map((l) => l.code))
const MAX_TRANSLATOR_CACHE_ENTRIES = 32

function normalizeSupportedLang(lang?: string): string | undefined {
  if (!lang) return undefined
  const base = lang.trim().toLowerCase().split('-')[0]
  return SUPPORTED_LANG_CODES.has(base) ? base : undefined
}

export interface TranslationResult {
  translatedText: string
  sourceLang: string
  targetLang: string
  method: 'native-ai'
}

/**
 * Checks whether the browser exposes Chrome Built-in AI Translation API.
 * In Chrome desktop, this is enabled via chrome://flags/#translation-api
 */
export function isNativeTranslationAvailable(): boolean {
  if (typeof window === 'undefined') return false
  const win = window as any
  return Boolean(win.translation || win.ai?.translator)
}

/**
 * Checks if a specific language pair can be translated by the on-device AI.
 */
export async function checkTranslationCapability(
  sourceLang: string,
  targetLang: string
): Promise<'readily' | 'after-download' | 'no' | 'unsupported'> {
  if (!isNativeTranslationAvailable()) return 'unsupported'

  try {
    const win = window as any
    const translationApi = win.translation || win.ai?.translator

    if (typeof translationApi.canTranslate === 'function') {
      return await translationApi.canTranslate({
        sourceLanguage: sourceLang,
        targetLanguage: targetLang,
      })
    }

    if (typeof translationApi.capabilities === 'function') {
      const caps = await translationApi.capabilities()
      return caps?.available === 'readily' ? 'readily' : 'no'
    }
  } catch (err) {
    console.warn('Error checking translation capability:', err)
    return 'unsupported'
  }

  return 'readily'
}

// Bounded in-memory cache for on-device translators to avoid re-instantiation overhead
const translatorCache = new Map<string, any>()

/**
 * Fast script/character heuristic for language detection if native detector is not available.
 */
export async function detectLanguage(text: string): Promise<string> {
  const trimmed = text.trim()
  if (!trimmed) return 'es'

  // Try browser native language detector API if available
  if (typeof window !== 'undefined') {
    const win = window as any
    const detectorApi = win.translation?.detectLanguage || win.ai?.languageDetector
    if (detectorApi) {
      try {
        if (typeof detectorApi.create === 'function') {
          const detector = await detectorApi.create()
          const results = await detector.detect(trimmed)
          if (results && results.length > 0 && results[0].detectedLanguage) {
            return results[0].detectedLanguage.substring(0, 2)
          }
        }
      } catch {
        // Fall back to script heuristics
      }
    }
  }

  // Script-based detection
  if (/[\u3040-\u30ff]/.test(trimmed)) return 'ja' // Hiragana/Katakana -> Japanese
  if (/[\u4e00-\u9faf]/.test(trimmed)) return 'zh' // Kanji/Hanzi -> Chinese
  if (/[\uac00-\ud7af]/.test(trimmed)) return 'ko' // Hangul -> Korean
  if (/[\u0400-\u04ff]/.test(trimmed)) return 'ru' // Cyrillic -> Russian
  if (/[\u0600-\u06ff]/.test(trimmed)) return 'ar' // Arabic

  // English vs Spanish common words
  const lower = trimmed.toLowerCase()
  const enWords = ['the', 'is', 'are', 'you', 'hello', 'thanks', 'what', 'where', 'how', 'please', 'i']
  const esWords = ['el', 'la', 'los', 'las', 'es', 'está', 'hola', 'gracias', 'qué', 'que', 'dónde', 'donde', 'por', 'favor']

  let enScore = 0
  let esScore = 0
  for (const w of lower.split(/\s+/)) {
    if (enWords.includes(w)) enScore++
    if (esWords.includes(w)) esScore++
  }

  if (enScore > esScore) return 'en'
  return 'es'
}

/**
 * Translates text purely using Chrome Built-in AI Translation API (on-device).
 * Returns null if the browser does not support the native API or translation fails,
 * ensuring no garbled or synthetic word-by-word replacements occur.
 */
export async function translateOnDevice(
  text: string,
  targetLang: string,
  sourceLang?: string
): Promise<TranslationResult | null> {
  const trimmed = text.trim()
  if (!trimmed) return null

  if (!isNativeTranslationAvailable()) {
    return null
  }

  const normalizedTarget = normalizeSupportedLang(targetLang)
  if (!normalizedTarget) return null

  const normalizedSource = normalizeSupportedLang(sourceLang)
  const detectedSource = normalizedSource || (await detectLanguage(trimmed))

  // No translation needed if source and target are the same
  if (detectedSource.toLowerCase() === normalizedTarget) {
    return {
      translatedText: trimmed,
      sourceLang: detectedSource,
      targetLang: normalizedTarget,
      method: 'native-ai',
    }
  }

  try {
    const win = window as any
    const translationApi = win.translation || win.ai?.translator
    const cacheKey = `${detectedSource}->${normalizedTarget}`

    let translator = translatorCache.get(cacheKey)
    if (!translator) {
      if (typeof translationApi.createTranslator === 'function') {
        translator = await translationApi.createTranslator({
          sourceLanguage: detectedSource,
          targetLanguage: normalizedTarget,
        })
      } else if (typeof translationApi.create === 'function') {
        translator = await translationApi.create({
          sourceLanguage: detectedSource,
          targetLanguage: normalizedTarget,
        })
      }

      if (translator) {
        if (translatorCache.size >= MAX_TRANSLATOR_CACHE_ENTRIES) {
          const oldestKey = translatorCache.keys().next().value
          if (oldestKey !== undefined) {
            translatorCache.delete(oldestKey)
          }
        }
        translatorCache.set(cacheKey, translator)
      }
    }

    if (translator && typeof translator.translate === 'function') {
      const translated = await translator.translate(trimmed)
      if (translated && typeof translated === 'string') {
        return {
          translatedText: translated,
          sourceLang: detectedSource,
          targetLang: normalizedTarget,
          method: 'native-ai',
        }
      }
    }
  } catch (err) {
    console.warn('Native AI translation failed:', err)
  }

  return null
}
