/**
 * Utility for combining conditional CSS class names cleanly.
 */
export function cn(...classes: (string | undefined | null | false | 0)[]): string {
  return classes.filter(Boolean).join(' ')
}
