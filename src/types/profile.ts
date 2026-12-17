export interface UserProfile {
  id: string
  username: string | null
  displayName: string | null
  avatarUrl: string | null
  bio: string | null
  createdAt: string
  updatedAt: string
}

export interface UpdateProfilePayload {
  username?: string
  displayName?: string
  avatarUrl?: string
  bio?: string
}

export interface ProfileStats {
  bestWpm: number
  avgWpm: number
  avgAccuracy: number
  completedTests: number
  totalPracticeTimeSeconds: number
  currentStreakDays: number
  lastActiveDate?: string
}

export interface ProfileResponse<T> {
  success: boolean
  data?: T
  error?: string
  isFromCloud?: boolean
}
