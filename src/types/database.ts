import type { TestMode } from './typing'

export interface DbTypingTest {
  id: string
  user_id: string
  wpm: number
  raw_wpm: number
  accuracy: number
  correct_characters: number
  incorrect_characters: number
  test_duration: number
  test_mode: TestMode
  created_at: string
}

export interface InsertTypingTestPayload {
  wpm: number
  raw_wpm: number
  accuracy: number
  correct_characters: number
  incorrect_characters: number
  test_duration: number
  test_mode: TestMode
}

export interface SaveTestResponse {
  success: boolean
  data?: DbTypingTest
  error?: string
  isSavedToCloud: boolean
}
