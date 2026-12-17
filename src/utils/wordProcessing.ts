import type { CharacterState, WordInfo, WordTrackingStats } from '../types/typing'

/**
 * Parses any text into a structured array of WordInfo objects.
 * Preserves all characters and spaces exactly as they exist without trimming or collapsing.
 */
export function parseWords(text: string): WordInfo[] {
  if (!text) return []

  const words: WordInfo[] = []
  let inWord = false
  let currentStart = 0
  let wordIndex = 0

  for (let i = 0; i < text.length; i++) {
    const isSpace = text[i] === ' ' || text[i] === '\t' || text[i] === '\n'

    if (!isSpace && !inWord) {
      // Start of a new word
      inWord = true
      currentStart = i
    } else if (isSpace && inWord) {
      // End of word reached by whitespace
      inWord = false
      words.push({
        wordIndex: wordIndex++,
        text: text.slice(currentStart, i),
        startIndex: currentStart,
        endIndex: i,
        terminatingSpaceIndex: i, // The immediate trailing space
      })
    }
  }

  // Handle final word if text does not end with space
  if (inWord) {
    words.push({
      wordIndex: wordIndex++,
      text: text.slice(currentStart, text.length),
      startIndex: currentStart,
      endIndex: text.length,
      terminatingSpaceIndex: null,
    })
  }

  return words
}

/**
 * Derives comprehensive word-level tracking stats from current character index and character states.
 * Guarantees a single source of truth without conflicting state variables.
 */
export function deriveWordTracking(
  words: WordInfo[],
  currentIndex: number,
  charStates: CharacterState[]
): WordTrackingStats {
  const totalWords = words.length

  if (totalWords === 0) {
    return {
      currentWordIndex: 0,
      currentWord: '',
      completedWords: 0,
      correctWords: 0,
      incorrectWords: 0,
      totalWords: 0,
      currentWordErrors: 0,
      completedWordAccuracy: 100,
    }
  }

  // 1. Determine active current word
  let activeWordIndex = 0

  for (let i = 0; i < words.length; i++) {
    const w = words[i]
    // A word owns characters from its startIndex up to its terminatingSpaceIndex (inclusive)
    const upperLimit = w.terminatingSpaceIndex !== null ? w.terminatingSpaceIndex : w.endIndex
    if (currentIndex <= upperLimit) {
      activeWordIndex = i
      break
    }
    // If past all prior words, active word is the last word
    activeWordIndex = i
  }

  const activeWord = words[activeWordIndex]
  const currentWordText = activeWord ? activeWord.text : ''

  // 2. Count completed, correct, and incorrect words
  let correctWords = 0
  let incorrectWords = 0

  for (let i = 0; i < words.length; i++) {
    const w = words[i]
    const hasTerminatingSpace = w.terminatingSpaceIndex !== null

    // A word is complete only when the user has typed past its terminating space (or finished the final word)
    const isCompleted = hasTerminatingSpace
      ? currentIndex > (w.terminatingSpaceIndex as number)
      : currentIndex >= w.endIndex

    if (isCompleted) {
      let isWordCorrect = true

      // Verify all characters of the word
      for (let c = w.startIndex; c < w.endIndex; c++) {
        if (charStates[c] !== 'correct') {
          isWordCorrect = false
          break
        }
      }

      // If word had a terminating space, that space must also have been typed correctly
      if (isWordCorrect && hasTerminatingSpace) {
        if (charStates[w.terminatingSpaceIndex as number] !== 'correct') {
          isWordCorrect = false
        }
      }

      if (isWordCorrect) {
        correctWords++
      } else {
        incorrectWords++
      }
    }
  }

  const completedWords = correctWords + incorrectWords

  // 3. Count current word errors
  let currentWordErrors = 0
  if (activeWord) {
    const inspectLimit = Math.min(currentIndex, activeWord.endIndex)
    for (let c = activeWord.startIndex; c < inspectLimit; c++) {
      if (charStates[c] === 'incorrect') {
        currentWordErrors++
      }
    }
  }

  // 4. Completed word accuracy
  const completedWordAccuracy =
    completedWords > 0 ? Number(((correctWords / completedWords) * 100).toFixed(1)) : 100

  return {
    currentWordIndex: activeWordIndex,
    currentWord: currentWordText,
    completedWords,
    correctWords,
    incorrectWords,
    totalWords,
    currentWordErrors,
    completedWordAccuracy,
  }
}
