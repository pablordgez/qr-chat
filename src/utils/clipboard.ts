/**
 * Robust cross-browser clipboard utility.
 * Supports secure contexts (HTTPS/localhost) and fallback for non-secure contexts (HTTP network IPs like 192.168.x.x).
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  if (!text) return false

  // 1. Try modern navigator.clipboard API (available on HTTPS and localhost)
  if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      // Fall through to legacy fallback
    }
  }

  // 2. Fallback to hidden textarea with document.execCommand('copy') (works on HTTP over LAN)
  if (typeof document !== 'undefined') {
    try {
      const textArea = document.createElement('textarea')
      textArea.value = text
      textArea.setAttribute('readonly', '')
      textArea.style.position = 'fixed'
      textArea.style.left = '-9999px'
      textArea.style.top = '0'
      textArea.style.opacity = '0'
      document.body.appendChild(textArea)
      
      // Handle iOS Safari selection
      textArea.focus()
      textArea.select()
      textArea.setSelectionRange(0, text.length)

      const success = document.execCommand('copy')
      document.body.removeChild(textArea)
      return Boolean(success)
    } catch (err) {
      console.error('Copy fallback failed:', err)
      return false
    }
  }

  return false
}
