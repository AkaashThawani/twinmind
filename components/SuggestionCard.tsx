'use client'

import type { Suggestion, SuggestionType } from '@/types'

const TYPE_CONFIG: Record<SuggestionType, { label: string; color: string; border: string; bg: string }> = {
  QUESTION_TO_ASK: {
    label: 'QUESTION TO ASK',
    color: 'text-[#bc8cff]',
    border: 'border-[#bc8cff]/40',
    bg: 'bg-[#bc8cff]/5',
  },
  TALKING_POINT: {
    label: 'TALKING POINT',
    color: 'text-[#3fb950]',
    border: 'border-[#3fb950]/40',
    bg: 'bg-[#3fb950]/5',
  },
  ANSWER: {
    label: 'ANSWER',
    color: 'text-[#58a6ff]',
    border: 'border-[#58a6ff]/40',
    bg: 'bg-[#58a6ff]/5',
  },
  FACT_CHECK: {
    label: 'FACT-CHECK',
    color: 'text-[#d29922]',
    border: 'border-[#d29922]/40',
    bg: 'bg-[#d29922]/5',
  },
  CLARIFICATION: {
    label: 'CLARIFICATION',
    color: 'text-[#39c5cf]',
    border: 'border-[#39c5cf]/40',
    bg: 'bg-[#39c5cf]/5',
  },
}

interface Props {
  suggestion: Suggestion
  onClick: (suggestion: Suggestion) => void
  faded?: boolean
}

export function SuggestionCard({ suggestion, onClick, faded = false }: Props) {
  const cfg = TYPE_CONFIG[suggestion.type]

  return (
    <button
      onClick={() => onClick(suggestion)}
      className={`w-full text-left rounded-md border px-4 py-3.5 transition-all cursor-pointer
        ${cfg.border} ${cfg.bg}
        ${faded ? 'opacity-40 hover:opacity-70' : 'hover:opacity-90 hover:brightness-110'}
      `}
    >
      <span className={`text-[10px] font-semibold tracking-widest uppercase ${cfg.color}`}>
        {cfg.label}
      </span>
      <p className="mt-2 text-sm text-[#c9d1d9] leading-snug">{suggestion.preview}</p>
    </button>
  )
}
