import type { QuoteItem, QuoteLengthOption, WordsOption, TimeOption } from '../types/typing'

export const COMMON_WORDS: string[] = [
  'the', 'be', 'to', 'of', 'and', 'a', 'in', 'that', 'have', 'i',
  'it', 'for', 'not', 'on', 'with', 'he', 'as', 'you', 'do', 'at',
  'this', 'but', 'his', 'by', 'from', 'they', 'we', 'say', 'her', 'she',
  'or', 'an', 'will', 'my', 'one', 'all', 'would', 'there', 'their', 'what',
  'so', 'up', 'out', 'if', 'about', 'who', 'get', 'which', 'go', 'me',
  'when', 'make', 'can', 'like', 'time', 'no', 'just', 'him', 'know', 'take',
  'people', 'into', 'year', 'your', 'good', 'some', 'could', 'them', 'see', 'other',
  'than', 'then', 'now', 'look', 'only', 'come', 'its', 'over', 'think', 'also',
  'back', 'after', 'use', 'two', 'how', 'our', 'work', 'first', 'well', 'way',
  'even', 'new', 'want', 'because', 'any', 'these', 'give', 'day', 'most', 'us',
  'code', 'test', 'data', 'loop', 'file', 'call', 'byte', 'type', 'view', 'node',
  'path', 'hash', 'tree', 'state', 'stack', 'queue', 'array', 'async', 'class', 'const',
  'debug', 'build', 'fetch', 'input', 'logic', 'parse', 'query', 'react', 'route', 'scope',
]

export const LOCAL_QUOTES: QuoteItem[] = [
  // Short (< 100 chars)
  {
    id: 'q1',
    text: 'Simplicity is prerequisite for reliability.',
    source: 'Edsger W. Dijkstra',
    length: 'short',
  },
  {
    id: 'q2',
    text: 'Talk is cheap. Show me the code.',
    source: 'Linus Torvalds',
    length: 'short',
  },
  {
    id: 'q3',
    text: 'Make it work, make it right, make it fast.',
    source: 'Kent Beck',
    length: 'short',
  },
  {
    id: 'q4',
    text: 'Code is like humor. When you have to explain it, it is bad.',
    source: 'Cory House',
    length: 'short',
  },
  {
    id: 'q5',
    text: 'First, solve the problem. Then, write the code.',
    source: 'John Johnson',
    length: 'short',
  },
  {
    id: 'q6',
    text: 'Premature optimization is the root of all evil.',
    source: 'Donald Knuth',
    length: 'short',
  },

  // Medium (100 - 200 chars)
  {
    id: 'q7',
    text: 'Programs must be written for people to read, and only incidentally for machines to execute.',
    source: 'Harold Abelson, SICP',
    length: 'medium',
  },
  {
    id: 'q8',
    text: 'Any fool can write code that a computer can understand. Good programmers write code that humans can understand.',
    source: 'Martin Fowler',
    length: 'medium',
  },
  {
    id: 'q9',
    text: 'The best way to predict the future is to invent it. Software design begins with clear conceptual clarity.',
    source: 'Alan Kay',
    length: 'medium',
  },
  {
    id: 'q10',
    text: 'The most important property of a program is whether it accomplishes the intention of its user.',
    source: 'C.A.R. Hoare',
    length: 'medium',
  },
  {
    id: 'q11',
    text: 'Measuring programming progress by lines of code is like measuring aircraft building progress by weight.',
    source: 'Bill Gates',
    length: 'medium',
  },

  // Long (> 200 chars)
  {
    id: 'q12',
    text: 'You cannot make great software without great craftsmen. Clean code always looks like it was written by someone who cares deeply about architecture, ergonomics, and longevity across every single keystroke.',
    source: 'Robert C. Martin',
    length: 'long',
  },
  {
    id: 'q13',
    text: 'Software engineering is what happens to programming when you add time and other programmers. Build maintainable interfaces, write tests that explain requirements, and keep abstractions small and focused.',
    source: 'Titus Winters, Software Engineering at Google',
    length: 'long',
  },
  {
    id: 'q14',
    text: 'A language that doesn not affect the way you think about programming is not worth knowing. The limits of your tools often shape the horizon of what you can construct with speed, confidence, and deliberate care.',
    source: 'Alan Perlis',
    length: 'long',
  },
]

export const DEFAULT_CUSTOM_TEXT =
  'export function binarySearch(arr, target) { let left = 0, right = arr.length - 1; while (left <= right) { const mid = Math.floor((left + right) / 2); if (arr[mid] === target) return mid; if (arr[mid] < target) left = mid + 1; else right = mid - 1; } return -1; }'

/**
 * Generates a random sequence of words for Words mode (10, 25, 50, 100).
 */
export function generateWordPassage(count: WordsOption = 25): string {
  const words: string[] = []
  for (let i = 0; i < count; i++) {
    const randomIndex = Math.floor(Math.random() * COMMON_WORDS.length)
    words.push(COMMON_WORDS[randomIndex])
  }
  return words.join(' ')
}

/**
 * Generates an adequate word bank for Time mode so users never run out of text during 15s, 30s, 60s, or 120s tests.
 */
export function generateTimePassage(seconds: TimeOption = 30): string {
  // Approximate words required based on top typing velocities
  const wordCountMap: Record<TimeOption, number> = {
    15: 45,
    30: 85,
    60: 170,
    120: 340,
  }
  const count = wordCountMap[seconds] || 85
  const words: string[] = []
  for (let i = 0; i < count; i++) {
    const randomIndex = Math.floor(Math.random() * COMMON_WORDS.length)
    words.push(COMMON_WORDS[randomIndex])
  }
  return words.join(' ')
}

/**
 * Retrieves a random quote matching the specified length criterion.
 */
export function getRandomQuote(length: QuoteLengthOption = 'all'): QuoteItem {
  const filtered =
    length === 'all'
      ? LOCAL_QUOTES
      : LOCAL_QUOTES.filter((q) => q.length === length)

  const pool = filtered.length > 0 ? filtered : LOCAL_QUOTES
  const randomIndex = Math.floor(Math.random() * pool.length)
  return pool[randomIndex]
}
