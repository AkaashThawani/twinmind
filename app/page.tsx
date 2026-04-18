'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { TranscriptPanel } from '@/components/TranscriptPanel'
import { SuggestionsPanel } from '@/components/SuggestionsPanel'
import { ChatPanel } from '@/components/ChatPanel'
import { SettingsModal } from '@/components/SettingsModal'
import { useMicrophone } from '@/hooks/useMicrophone'
import { loadSettings, saveSettings } from '@/lib/settings'
import { exportSession } from '@/lib/export'
import type { TranscriptLine, Suggestion, SuggestionBatch, ChatMessage, Settings } from '@/types'

const TYPE_INSTRUCTIONS: Record<string, string> = {
  FACT_CHECK: `You are helping someone fact-check a specific claim just made in the meeting.
Format:
- One line verdict: "Correct", "Partially Correct", or "Incorrect"
- 3-5 sentences explaining why — reference the exact claim, add any important nuance or context they should know
- One sentence on why this matters in the context of the conversation (optional if obvious)
Do NOT give action plans, tables, or next steps. Just verify and contextualize the claim.`,

  QUESTION_TO_ASK: `IMPORTANT: Do not answer this question. The user will ask it in the meeting — your job is to help them recognize a strong answer when they hear one.

Format your response as:
**What to listen for:** (3-4 bullets — key points a strong answer must cover)
**Red flags:** (2 bullets — signs the other person doesn't know this well)
**Follow-up if shallow:** (2 short probes to go deeper)

No explanations, no tables, no steps. Just the evaluation guide.`,

  TALKING_POINT: `You are helping someone introduce a talking point in a live meeting.
Format:
- "Accuracy:" — 2-3 sentences validating whether the data/claim is correct, with any important nuance or real-world context
- "Strong response:" — 3-4 bullets on what a well-informed reply would cover, including specifics to listen for
- "Weak response signs:" — 1-2 bullets on what a shallow or wrong answer looks like
- "Follow-up:" — one sharp question to go deeper
No tables, no action plans.`,

  ANSWER: `You are helping someone quickly understand or respond to something that just came up in the meeting.
Give a clear, accurate answer with concrete detail. Reference the transcript where relevant.
Use short paragraphs or bullets. Stay focused — no unrelated context.`,

  CLARIFICATION: `You are helping someone quickly understand a term or concept just mentioned in the meeting.
Write exactly 2-3 sentences in plain language. No jargon, no tables, no bullet points, no next steps.
Just the essential meaning — nothing more.`,
}

export default function Home() {
  const [settings, setSettings] = useState<Settings>(loadSettings)
  const [showSettings, setShowSettings] = useState(false)

  const [transcript, setTranscript] = useState<TranscriptLine[]>([])
  const [batches, setBatches] = useState<SuggestionBatch[]>([])
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([])

  const [suggestionsLoading, setSuggestionsLoading] = useState(false)
  const [suggestionsError, setSuggestionsError] = useState<string | null>(null)
  const [isStreaming, setIsStreaming] = useState(false)
  const [countdown, setCountdown] = useState(30)

  const countdownRef = useRef(30)
  const transcriptRef = useRef<TranscriptLine[]>([])
  const settingsRef = useRef<Settings>(settings)
  const isRecordingRef = useRef(false)

  transcriptRef.current = transcript
  settingsRef.current = settings

  // Show settings on first load if no API key
  useEffect(() => {
    if (!settings.apiKey) setShowSettings(true)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const handleSettingsSave = (updated: Settings) => {
    setSettings(updated)
    saveSettings(updated)
    settingsRef.current = updated
  }

  const addTranscriptLine = useCallback((text: string) => {
    const line: TranscriptLine = {
      id: crypto.randomUUID(),
      text,
      timestamp: new Date(),
    }
    setTranscript((prev) => [...prev, line])
    // trigger suggestion refresh after new transcript arrives
    fetchSuggestions()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const fetchSuggestions = useCallback(async () => {
    const s = settingsRef.current
    const lines = transcriptRef.current
    if (!s.apiKey || lines.length === 0) return

    setSuggestionsLoading(true)
    setSuggestionsError(null)
    countdownRef.current = 30
    setCountdown(30)

    const contextLines = lines.slice(-s.suggestionContextLines)
    const transcriptContext = contextLines.map((l) => l.text).join('\n')

    try {
      const res = await fetch('/api/suggest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transcriptContext,
          suggestionPrompt: s.suggestionPrompt,
          apiKey: s.apiKey,
        }),
      })

      const data = await res.json()
      if (!res.ok || data.error) {
        setSuggestionsError(data.error || 'Failed to generate suggestions')
        return
      }

      const batch: SuggestionBatch = {
        id: crypto.randomUUID(),
        suggestions: data.suggestions,
        timestamp: new Date(),
      }
      setBatches((prev) => [batch, ...prev])
    } catch (err) {
      setSuggestionsError(err instanceof Error ? err.message : 'Network error')
    } finally {
      setSuggestionsLoading(false)
    }
  }, [])

  // Auto-refresh countdown + trigger — only active while mic is recording
  useEffect(() => {
    const timer = setInterval(() => {
      if (!isRecordingRef.current) return

      countdownRef.current = Math.max(0, countdownRef.current - 1)
      setCountdown(countdownRef.current)

      if (countdownRef.current === 0) {
        countdownRef.current = 30
        setCountdown(30)
        if (transcriptRef.current.length > 0 && settingsRef.current.apiKey) {
          fetchSuggestions()
        }
      }
    }, 1000)
    return () => clearInterval(timer)
  }, [fetchSuggestions])

  const { isRecording, status, error: micError, start, stop } = useMicrophone({
    onTranscript: addTranscriptLine,
    apiKey: settings.apiKey,
    chunkDurationMs: settings.chunkDurationMs,
  })

  // Keep ref in sync; reset countdown when mic stops so it doesn't resume mid-count
  useEffect(() => {
    isRecordingRef.current = isRecording
    if (!isRecording) {
      countdownRef.current = 30
      setCountdown(30)
    }
  }, [isRecording])

  const handleMicToggle = () => {
    if (!settings.apiKey) {
      setShowSettings(true)
      return
    }
    isRecording ? stop() : start()
  }

  const sendChatMessage = useCallback(
    async (text: string, suggestionType?: ChatMessage['suggestionType']) => {
      const s = settingsRef.current
      const lines = transcriptRef.current

      const userMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'user',
        content: text,
        suggestionType,
        timestamp: new Date(),
      }

      setChatHistory((prev) => [...prev, userMsg])

      const assistantId = crypto.randomUUID()
      const assistantMsg: ChatMessage = {
        id: assistantId,
        role: 'assistant',
        content: '',
        timestamp: new Date(),
      }
      setChatHistory((prev) => [...prev, assistantMsg])
      setIsStreaming(true)

      const transcriptContext = lines
        .slice(-s.chatContextLines)
        .map((l) => l.text)
        .join('\n')

      const systemPrompt = `${s.chatPrompt}\n\nMeeting transcript so far:\n${transcriptContext || '(no transcript yet)'}`

      // Build message history for context (last 20 exchanges)
      const historyForAPI = chatHistory
        .slice(-20)
        .map((m) => ({ role: m.role, content: m.content }))
      historyForAPI.push({ role: 'user', content: text })

      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: historyForAPI,
            systemPrompt,
            apiKey: s.apiKey,
          }),
        })

        if (!res.ok || !res.body) {
          const err = await res.json().catch(() => ({ error: 'Stream failed' }))
          setChatHistory((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? { ...m, content: `Error: ${err.error || 'Failed to get response'}` }
                : m,
            ),
          )
          return
        }

        const reader = res.body.getReader()
        const decoder = new TextDecoder()
        let accumulated = ''

        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          accumulated += decoder.decode(value, { stream: true })
          const snapshot = accumulated
          setChatHistory((prev) =>
            prev.map((m) => (m.id === assistantId ? { ...m, content: snapshot } : m)),
          )
        }
      } catch (err) {
        setChatHistory((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? { ...m, content: `Error: ${err instanceof Error ? err.message : 'Network error'}` }
              : m,
          ),
        )
      } finally {
        setIsStreaming(false)
      }
    },
    [chatHistory],
  )

  const handleSuggestionClick = useCallback(
    (suggestion: Suggestion) => {
      const s = settingsRef.current
      const lines = transcriptRef.current
      const transcriptContext = lines.slice(-s.chatContextLines).map((l) => l.text).join('\n')

      const typeInstruction = TYPE_INSTRUCTIONS[suggestion.type] ?? ''
      const systemPrompt = `${typeInstruction}\n\n${s.detailPrompt}\n\nMeeting transcript:\n${transcriptContext || '(no transcript yet)'}`

      const userMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'user',
        content: suggestion.preview,
        suggestionType: suggestion.type,
        timestamp: new Date(),
      }

      const assistantId = crypto.randomUUID()
      const assistantMsg: ChatMessage = {
        id: assistantId,
        role: 'assistant',
        content: '',
        timestamp: new Date(),
      }

      setChatHistory((prev) => [...prev, userMsg, assistantMsg])
      setIsStreaming(true)

      const messageForAPI = [{ role: 'user' as const, content: suggestion.preview }]

      fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: messageForAPI, systemPrompt, apiKey: s.apiKey }),
      })
        .then(async (res) => {
          if (!res.ok || !res.body) {
            const err = await res.json().catch(() => ({ error: 'Stream failed' }))
            setChatHistory((prev) =>
              prev.map((m) =>
                m.id === assistantId
                  ? { ...m, content: `Error: ${err.error || 'Failed'}` }
                  : m,
              ),
            )
            return
          }

          const reader = res.body.getReader()
          const decoder = new TextDecoder()
          let accumulated = ''

          while (true) {
            const { done, value } = await reader.read()
            if (done) break
            accumulated += decoder.decode(value, { stream: true })
            const snapshot = accumulated
            setChatHistory((prev) =>
              prev.map((m) => (m.id === assistantId ? { ...m, content: snapshot } : m)),
            )
          }
        })
        .catch((err) => {
          setChatHistory((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? { ...m, content: `Error: ${err.message}` }
                : m,
            ),
          )
        })
        .finally(() => setIsStreaming(false))
    },
    [],
  )

  const handleExport = () => {
    exportSession(transcript, batches, chatHistory)
  }

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-[#0d1117]">
      {/* Top bar */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-[#30363d] shrink-0">
        <h1 className="text-sm font-semibold text-[#e6edf3]">
          TwinMind — Meeting Copilot
        </h1>
        <div className="flex items-center gap-3">
          <span className="text-[10px] text-[#484f58] hidden sm:block">
            3-column layout · Transcript · Live Suggestions · Chat
          </span>
          <button
            onClick={handleExport}
            disabled={transcript.length === 0 && chatHistory.length === 0}
            className="text-xs text-[#8b949e] hover:text-[#c9d1d9] hover:bg-[#1c2128] hover:border-[#484f58] disabled:opacity-30 disabled:cursor-not-allowed transition-all active:scale-95 px-3 py-1.5 border border-[#30363d] rounded-md"
          >
            Export
          </button>
          <button
            onClick={() => setShowSettings(true)}
            className="text-xs text-[#8b949e] hover:text-[#c9d1d9] hover:bg-[#1c2128] hover:border-[#484f58] transition-all active:scale-95 px-3 py-1.5 border border-[#30363d] rounded-md"
          >
            Settings
          </button>
        </div>
      </div>

      {/* 3-column layout */}
      <div className="flex flex-1 min-h-0 divide-x divide-[#30363d]">
        {/* Col 1: Transcript */}
        <div className="w-[33%] min-w-0 flex flex-col">
          <TranscriptPanel
            lines={transcript}
            isRecording={isRecording}
            status={status}
            error={micError}
            chunkDurationMs={settings.chunkDurationMs}
            onToggle={handleMicToggle}
          />
        </div>

        {/* Col 2: Suggestions */}
        <div className="w-[33%] min-w-0 flex flex-col">
          <SuggestionsPanel
            batches={batches}
            isLoading={suggestionsLoading}
            error={suggestionsError}
            countdown={countdown}
            onReload={fetchSuggestions}
            onSuggestionClick={handleSuggestionClick}
          />
        </div>

        {/* Col 3: Chat */}
        <div className="flex-1 min-w-0 flex flex-col">
          <ChatPanel
            messages={chatHistory}
            isStreaming={isStreaming}
            onSend={sendChatMessage}
          />
        </div>
      </div>

      {showSettings && (
        <SettingsModal
          settings={settings}
          onSave={handleSettingsSave}
          onClose={() => setShowSettings(false)}
        />
      )}
    </div>
  )
}
