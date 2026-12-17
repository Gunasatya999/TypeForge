/**
 * Standard typing telemetry calculation formulas for TypeForge.
 * Standard industry benchmark: 1 word = 5 keystrokes.
 */

/**
 * Calculates net Words Per Minute (WPM) based solely on correct characters.
 */
export function calculateWpm(correctChars: number, elapsedSeconds: number): number {
  if (elapsedSeconds <= 0 || correctChars <= 0) return 0
  const minutes = elapsedSeconds / 60
  const words = correctChars / 5
  return Math.max(0, Math.round(words / minutes))
}

/**
 * Calculates Raw WPM based on all typed characters regardless of errors.
 */
export function calculateRawWpm(totalTypedChars: number, elapsedSeconds: number): number {
  if (elapsedSeconds <= 0 || totalTypedChars <= 0) return 0
  const minutes = elapsedSeconds / 60
  const words = totalTypedChars / 5
  return Math.max(0, Math.round(words / minutes))
}

/**
 * Calculates typing accuracy percentage: (correct / total) * 100.
 * Returns a number rounded to 1 decimal place.
 */
export function calculateAccuracy(correctChars: number, totalTypedChars: number): number {
  if (totalTypedChars <= 0) return 100
  const acc = (correctChars / totalTypedChars) * 100
  const clamped = Math.max(0, Math.min(100, acc))
  return Number(clamped.toFixed(1))
}

/**
 * Formats seconds into mm:ss display format (e.g. 65 -> "1:05", 24 -> "0:24").
 */
export function formatTime(seconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(seconds))
  const mins = Math.floor(safeSeconds / 60)
  const secs = safeSeconds % 60
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`
}
