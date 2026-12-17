export type LeaderboardTimeFilter = 'daily' | 'weekly' | 'monthly' | 'all_time'

export interface LeaderboardEntry {
  rank: number
  userId: string
  username: string
  displayName: string
  avatarUrl: string | null
  bestWpm: number
  avgWpm: number
  accuracy: number
  completedTests: number
}

export interface LeaderboardResponse {
  success: boolean
  data: LeaderboardEntry[]
  filter: LeaderboardTimeFilter
  error?: string
  isFromCloud?: boolean
}
