export type SuggestionType =
  | 'QUESTION_TO_ASK'
  | 'TALKING_POINT'
  | 'ANSWER'
  | 'FACT_CHECK'
  | 'CLARIFICATION'

export interface TranscriptLine {
  id: string
  text: string
  timestamp: Date
}

export interface Suggestion {
  id: string
  type: SuggestionType
  preview: string
}

export interface SuggestionBatch {
  id: string
  suggestions: Suggestion[]
  timestamp: Date
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  suggestionType?: SuggestionType
  timestamp: Date
}

export interface Settings {
  apiKey: string
  suggestionPrompt: string
  detailPrompt: string
  chatPrompt: string
  suggestionContextLines: number
  chatContextLines: number
  chunkDurationMs: number
}
