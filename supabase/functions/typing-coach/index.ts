import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

interface RequestPayload {
  forceRefresh?: boolean
}

interface DbTypingTestRow {
  id: string
  user_id: string
  wpm: number
  raw_wpm: number
  accuracy: number
  correct_characters: number
  incorrect_characters: number
  test_duration: number
  test_mode: 'time' | 'words' | 'quote' | 'custom'
  created_at: string
}

interface CoachRecommendation {
  id: string
  title: string
  description: string
  type: 'accuracy' | 'speed' | 'endurance' | 'vocabulary'
  targetMode: 'time' | 'words' | 'quote' | 'custom'
  config: {
    timeLimit?: 15 | 30 | 60 | 120
    wordCount?: 10 | 25 | 50 | 100
    quoteLength?: 'all' | 'short' | 'medium' | 'long'
    customText?: string
  }
  actionLabel: string
}

interface CoachAnalysisResponse {
  summary: string
  strengths: string[]
  weaknesses: string[]
  errorPatterns: string[]
  recommendations: CoachRecommendation[]
  dailyPlan: string[]
  currentWpm: number
  targetWpm: number
  targetAccuracy: number
  insufficientData?: boolean
  testsAnalyzedCount: number
  isCached: boolean
  analyzedAt: string
  modelUsed: string
}

serve(async (req: Request) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // 1. Verify user authentication via Supabase JWT
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized: Missing Authorization header.' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') || ''
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') || ''

    if (!supabaseUrl || !supabaseAnonKey) {
      return new Response(
        JSON.stringify({ error: 'Server configuration error: Supabase environment variables missing.' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Initialize Supabase client scoped to caller's JWT
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    })

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser()

    if (userError || !user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized: Invalid or expired authentication token.' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // 2. Parse request payload
    let forceRefresh = false
    try {
      const body: RequestPayload = await req.json()
      forceRefresh = Boolean(body?.forceRefresh)
    } catch {
      // Body may be empty on default invocation
    }

    // 3. Fetch user's verified typing tests under Row Level Security
    const { data: rawTests, error: testsError } = await supabase
      .from('typing_tests')
      .select('id, user_id, wpm, raw_wpm, accuracy, correct_characters, incorrect_characters, test_duration, test_mode, created_at')
      .order('created_at', { ascending: false })
      .limit(50)

    if (testsError) {
      return new Response(
        JSON.stringify({ error: `Failed to retrieve typing history: ${testsError.message}` }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const tests: DbTypingTestRow[] = (rawTests || []).map((t: any) => ({
      id: String(t.id),
      user_id: String(t.user_id),
      wpm: Number(t.wpm),
      raw_wpm: Number(t.raw_wpm),
      accuracy: Number(t.accuracy),
      correct_characters: Number(t.correct_characters),
      incorrect_characters: Number(t.incorrect_characters),
      test_duration: Number(t.test_duration),
      test_mode: t.test_mode,
      created_at: String(t.created_at),
    }))

    // 4. Handle Empty History (0 completed tests)
    if (tests.length === 0) {
      const emptyResponse: CoachAnalysisResponse = {
        summary: 'No completed typing sessions recorded yet. Complete at least one test in the Typing Arena to generate your AI coaching assessment.',
        strengths: [],
        weaknesses: [],
        errorPatterns: [],
        recommendations: [
          {
            id: 'rec-baseline-1',
            title: 'Baseline Speed Calibration',
            description: 'Start with a standard 30-second typing test to establish your initial speed and accuracy benchmark.',
            type: 'speed',
            targetMode: 'time',
            config: { timeLimit: 30 },
            actionLabel: 'Launch 30s Baseline Test',
          },
        ],
        dailyPlan: ['Complete 3-5 practice tests in the interactive arena to unlock full AI diagnostic insights.'],
        currentWpm: 0,
        targetWpm: 40,
        targetAccuracy: 95,
        insufficientData: true,
        testsAnalyzedCount: 0,
        isCached: false,
        analyzedAt: new Date().toISOString(),
        modelUsed: 'typeforge-rule-engine',
      }

      return new Response(JSON.stringify(emptyResponse), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    // 5. Caching Layer: Check for existing analysis if not forceRefresh
    if (!forceRefresh) {
      const { data: cachedRow } = await supabase
        .from('user_coach_analyses')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle()

      if (cachedRow && cachedRow.analysis_json) {
        // If the number of tests has not changed, reuse cached analysis to conserve API tokens
        if (cachedRow.tests_analyzed_count === tests.length) {
          const cachedPayload: CoachAnalysisResponse = {
            ...cachedRow.analysis_json,
            isCached: true,
            analyzedAt: cachedRow.created_at,
            modelUsed: cachedRow.model_used || 'cached',
            testsAnalyzedCount: cachedRow.tests_analyzed_count,
          }
          return new Response(JSON.stringify(cachedPayload), {
            status: 200,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          })
        }
      }
    }

    // 6. Compute Measured Statistics (Strict separation of measured facts vs AI commentary)
    const testCount = tests.length
    const avgWpm = Math.round(tests.reduce((acc, t) => acc + t.wpm, 0) / testCount)
    const bestWpm = Math.round(Math.max(...tests.map((t) => t.wpm)))
    const avgRawWpm = Math.round(tests.reduce((acc, t) => acc + t.raw_wpm, 0) / testCount)
    const avgAccuracy = Number((tests.reduce((acc, t) => acc + t.accuracy, 0) / testCount).toFixed(1))
    const totalCorrect = tests.reduce((acc, t) => acc + t.correct_characters, 0)
    const totalIncorrect = tests.reduce((acc, t) => acc + t.incorrect_characters, 0)
    const totalPracticeSecs = tests.reduce((acc, t) => acc + t.test_duration, 0)

    // Mode telemetry breakdown
    const modeCounts: Record<string, number> = {}
    for (const t of tests) {
      modeCounts[t.test_mode] = (modeCounts[t.test_mode] || 0) + 1
    }

    // 7. Check for Insufficient Data (< 3 tests)
    const isInsufficient = testCount < 3

    // 8. Prepare OpenAI Request
    const openAiApiKey = Deno.env.get('OPENAI_API_KEY')
    const openAiModel = Deno.env.get('OPENAI_MODEL') || 'gpt-4o-mini'

    let analysisPayload: CoachAnalysisResponse

    if (!openAiApiKey) {
      // Graceful fallback when OPENAI_API_KEY secret is not yet set in Edge Function
      const baselineTargetWpm = Math.max(avgWpm + 5, 45)
      const baselineTargetAcc = Math.min(Math.max(avgAccuracy + 1, 96), 99)

      analysisPayload = {
        summary: isInsufficient
          ? `You have completed ${testCount} typing session(s). Complete at least 3 tests for reliable trend and error-pattern analysis. Current baseline speed is ${avgWpm} WPM with ${avgAccuracy}% accuracy.`
          : `Analysis based on ${testCount} completed tests: You maintain an average speed of ${avgWpm} WPM (Peak: ${bestWpm} WPM) with an average keystroke accuracy of ${avgAccuracy}%.`,
        strengths: [
          avgAccuracy >= 95 ? `High precision keystroke consistency (${avgAccuracy}% accuracy)` : `Steady typing speed average of ${avgWpm} WPM`,
          bestWpm > avgWpm + 10 ? `Demonstrated burst velocity reaching ${bestWpm} WPM peak` : `Committed typing volume across ${testCount} sessions`,
        ],
        weaknesses: [
          avgAccuracy < 96 ? `Accuracy dips (${avgAccuracy}%) indicating frequent correction cycles` : `Speed plateau around ${avgWpm} WPM`,
          isInsufficient ? `Limited test volume (${testCount} tests) restricts error-pattern diagnostics` : `Error penalty difference between raw speed (${avgRawWpm} WPM) and net speed (${avgWpm} WPM)`,
        ],
        errorPatterns: isInsufficient
          ? ['Error pattern diagnostics require at least 3 verified tests.']
          : [
              avgRawWpm - avgWpm >= 5
                ? `Burst errors cause a ${avgRawWpm - avgWpm} WPM penalty between gross and net speed.`
                : 'Consistent cadence with low error clustering.',
            ],
        recommendations: [
          {
            id: 'rec-acc-1',
            title: 'Precision Calibration Sprint',
            description: 'Focus on 100% correct keystrokes over speed to build muscle memory.',
            type: 'accuracy',
            targetMode: 'time',
            config: { timeLimit: 30 },
            actionLabel: 'Launch 30s Precision Session',
          },
          {
            id: 'rec-speed-1',
            title: 'Short Velocity Burst',
            description: 'Push your maximum finger cadence without worrying about minor penalties.',
            type: 'speed',
            targetMode: 'words',
            config: { wordCount: 25 },
            actionLabel: 'Launch 25-Word Burst',
          },
          {
            id: 'rec-endure-1',
            title: 'Endurance Consistency',
            description: 'Maintain pacing and rhythmic typing across a full 60-second test.',
            type: 'endurance',
            targetMode: 'time',
            config: { timeLimit: 60 },
            actionLabel: 'Launch 60s Endurance Run',
          },
        ],
        dailyPlan: [
          'Warm up with 1x 30s Accuracy session focusing strictly on zero mistakes.',
          'Execute 2x 25-word speed sprints targeting +5 WPM over current average.',
          'Finish with 1x 60s endurance run to solidify rhythmic consistency.',
        ],
        currentWpm: avgWpm,
        targetWpm: baselineTargetWpm,
        targetAccuracy: baselineTargetAcc,
        insufficientData: isInsufficient,
        testsAnalyzedCount: testCount,
        isCached: false,
        analyzedAt: new Date().toISOString(),
        modelUsed: 'typeforge-heuristics-engine',
      }
    } else {
      // Call OpenAI Chat Completion API with JSON Schema / Object format
      const systemPrompt = `You are the TypeForge AI Typing Coach, an elite typing instructor and biomechanics analyst.
Analyze the user's verified typing performance telemetry and output STRICT JSON matching this schema:
{
  "summary": string (concise 2-3 sentence assessment of current performance, speed, accuracy, and trend),
  "strengths": string[] (2-3 specific, data-backed strengths),
  "weaknesses": string[] (2-3 actionable areas for improvement),
  "errorPatterns": string[] (1-3 observations on penalty gaps, consistency, or note if insufficient data),
  "recommendations": [
    {
      "id": string (unique ID like "rec-1"),
      "title": string (concise exercise title),
      "description": string (specific guidance on what to focus on),
      "type": "accuracy" | "speed" | "endurance" | "vocabulary",
      "targetMode": "time" | "words" | "quote" | "custom",
      "config": {
        "timeLimit": 15 | 30 | 60 | 120 (optional, if targetMode is "time"),
        "wordCount": 10 | 25 | 50 | 100 (optional, if targetMode is "words"),
        "quoteLength": "all" | "short" | "medium" | "long" (optional, if targetMode is "quote"),
        "customText": string (optional, for code or vocabulary practice)
      },
      "actionLabel": string (e.g. "Launch 30s Sprint")
    }
  ],
  "dailyPlan": string[] (3-4 bullet steps for daily structured practice routine),
  "currentWpm": number,
  "targetWpm": number (realistic next milestone, e.g. +5 to +10 WPM),
  "targetAccuracy": number (realistic next accuracy target, e.g. 96-99%)
}

Guidelines:
- If testsAnalyzed < 3, explicitly state in the summary that more tests are needed for deep pattern diagnosis, but provide clear initial targets.
- Never invent character-level key data that was not provided.
- Only suggest exercise configurations that match TypeForge's supported modes: time (15, 30, 60, 120s), words (10, 25, 50, 100), quote (short, medium, long).
- Return ONLY the JSON object.`

      const telemetryPrompt = JSON.stringify({
        testsAnalyzed: testCount,
        averageWpm: avgWpm,
        bestWpm: bestWpm,
        averageRawWpm: avgRawWpm,
        averageAccuracy: avgAccuracy,
        totalCorrectCharacters: totalCorrect,
        totalIncorrectCharacters: totalIncorrect,
        totalPracticeTimeSeconds: totalPracticeSecs,
        modesDistribution: modeCounts,
        recentTenTests: tests.slice(0, 10).map((t) => ({
          wpm: t.wpm,
          rawWpm: t.raw_wpm,
          accuracy: t.accuracy,
          mode: t.test_mode,
          duration: t.test_duration,
          date: t.created_at,
        })),
      })

      const openAiRes = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${openAiApiKey}`,
        },
        body: JSON.stringify({
          model: openAiModel,
          response_format: { type: 'json_object' },
          temperature: 0.5,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: telemetryPrompt },
          ],
        }),
      })

      if (!openAiRes.ok) {
        const errorText = await openAiRes.text()
        console.error('[TypeForge AI Coach] OpenAI API error:', errorText)
        return new Response(
          JSON.stringify({ error: `AI Provider Error (${openAiRes.status}): ${openAiRes.statusText}` }),
          { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      const openAiData = await openAiRes.json()
      const content = openAiData.choices?.[0]?.message?.content
      if (!content) {
        throw new Error('OpenAI returned an empty response.')
      }

      const parsed = JSON.parse(content)

      // Validate required fields
      analysisPayload = {
        summary: String(parsed.summary || 'Performance evaluation complete.'),
        strengths: Array.isArray(parsed.strengths) ? parsed.strengths.map(String) : [],
        weaknesses: Array.isArray(parsed.weaknesses) ? parsed.weaknesses.map(String) : [],
        errorPatterns: Array.isArray(parsed.errorPatterns) ? parsed.errorPatterns.map(String) : [],
        recommendations: Array.isArray(parsed.recommendations)
          ? parsed.recommendations.map((r: any, idx: number) => ({
              id: r.id || `rec-${idx + 1}`,
              title: String(r.title || 'Targeted Exercise'),
              description: String(r.description || 'Practice session'),
              type: ['accuracy', 'speed', 'endurance', 'vocabulary'].includes(r.type) ? r.type : 'speed',
              targetMode: ['time', 'words', 'quote', 'custom'].includes(r.targetMode) ? r.targetMode : 'time',
              config: r.config || { timeLimit: 30 },
              actionLabel: String(r.actionLabel || 'Start Exercise'),
            }))
          : [],
        dailyPlan: Array.isArray(parsed.dailyPlan) ? parsed.dailyPlan.map(String) : [],
        currentWpm: typeof parsed.currentWpm === 'number' ? parsed.currentWpm : avgWpm,
        targetWpm: typeof parsed.targetWpm === 'number' ? parsed.targetWpm : avgWpm + 5,
        targetAccuracy: typeof parsed.targetAccuracy === 'number' ? parsed.targetAccuracy : Math.min(avgAccuracy + 1, 99),
        insufficientData: isInsufficient,
        testsAnalyzedCount: testCount,
        isCached: false,
        analyzedAt: new Date().toISOString(),
        modelUsed: openAiModel,
      }
    }

    // 9. Persist analysis to database cache under authenticated user RLS
    try {
      await supabase.from('user_coach_analyses').insert({
        user_id: user.id,
        summary: analysisPayload.summary,
        analysis_json: analysisPayload,
        tests_analyzed_count: testCount,
        model_used: analysisPayload.modelUsed,
      })
    } catch (saveErr) {
      console.warn('[TypeForge AI Coach] Failed to cache analysis:', saveErr)
    }

    return new Response(JSON.stringify(analysisPayload), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal Server Error'
    console.error('[TypeForge AI Coach] Exception:', message)
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
