import type { TranscriptLine, SuggestionBatch, ChatMessage, SuggestionType } from '@/types'

function formatTime(date: Date): string {
  return new Date(date).toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

function labelFor(type: SuggestionType): string {
  const labels: Record<SuggestionType, string> = {
    QUESTION_TO_ASK: 'Question to Ask',
    TALKING_POINT: 'Talking Point',
    ANSWER: 'Answer',
    FACT_CHECK: 'Fact-Check',
    CLARIFICATION: 'Clarification',
  }
  return labels[type]
}

export function exportSession(
  transcript: TranscriptLine[],
  batches: SuggestionBatch[],
  chatHistory: ChatMessage[],
): void {
  const payload = {
    exportedAt: new Date().toISOString(),
    transcript: transcript.map((line) => ({
      timestamp: formatTime(line.timestamp),
      text: line.text,
    })),
    suggestionBatches: batches.map((batch) => ({
      batchTimestamp: formatTime(batch.timestamp),
      suggestions: batch.suggestions.map((s) => ({
        type: labelFor(s.type),
        preview: s.preview,
      })),
    })),
    chat: chatHistory.map((msg) => ({
      timestamp: formatTime(msg.timestamp),
      role: msg.role,
      suggestionType: msg.suggestionType ? labelFor(msg.suggestionType) : undefined,
      content: msg.content,
    })),
  }

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `twinmind-session-${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.json`
  a.click()
  URL.revokeObjectURL(url)
}
