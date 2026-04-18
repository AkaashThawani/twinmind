'use client'

import { useEffect, useRef, useState } from 'react'
import type { Suggestion, SuggestionBatch } from '@/types'
import { SuggestionCard } from './SuggestionCard'

interface Props {
  batches: SuggestionBatch[]
  isLoading: boolean
  error: string | null
  countdown: number
  onReload: () => void
  onSuggestionClick: (suggestion: Suggestion) => void
}

function formatTime(date: Date): string {
  return new Date(date).toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  })
}

export function SuggestionsPanel({
  batches,
  isLoading,
  error,
  countdown,
  onReload,
  onSuggestionClick,
}: Props) {
  const topRef = useRef<HTMLDivElement>(null)
  const [prevBatchCount, setPrevBatchCount] = useState(0)

  useEffect(() => {
    if (batches.length > prevBatchCount) {
      topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
    setPrevBatchCount(batches.length)
  }, [batches.length, prevBatchCount])

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-[#30363d] shrink-0">
        <span className="text-[11px] font-semibold tracking-widest text-[#8b949e] uppercase">
          2. Live Suggestions
        </span>
        <span className="text-[10px] font-semibold tracking-widest text-[#484f58] uppercase">
          {batches.length === 0
            ? '0 BATCHES'
            : `${batches.length} BATCH${batches.length > 1 ? 'ES' : ''}`}
        </span>
      </div>

      {/* Reload row */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-[#30363d] shrink-0">
        <button
          onClick={onReload}
          disabled={isLoading}
          className="flex items-center gap-2 text-xs text-[#58a6ff] hover:text-[#79c0ff] active:opacity-60 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
        >
          <span className={`text-sm ${isLoading ? 'animate-spin' : ''}`}>↻</span>
          Reload suggestions
        </button>
        <span className="text-[10px] text-[#484f58]">
          {isLoading ? 'generating…' : `auto-refresh in ${countdown}s`}
        </span>
      </div>

      {/* Suggestions list */}
      <div className="flex-1 overflow-y-auto px-5 py-4">
        <div ref={topRef} />

        <div className="border border-[#30363d] rounded-md px-4 py-3 mb-4 text-xs text-[#8b949e] leading-relaxed">
          On reload (or auto every ~30s), generate <span className="text-[#c9d1d9] font-medium">3 fresh suggestions</span> from recent transcript context.
          New batch appears at the top; older batches push down (faded). Each is a tappable card:{' '}
          <span className="text-[#bc8cff]">a question to ask</span>,{' '}
          <span className="text-[#3fb950]">a talking point</span>,{' '}
          <span className="text-[#58a6ff]">an answer</span>, or a{' '}
          <span className="text-[#d29922]">fact-check</span>.{' '}
          The preview alone should already be useful.
        </div>

        {error && (
          <p className="text-xs text-[#f85149] mb-4">{error}</p>
        )}

        {batches.length === 0 && !isLoading && (
          <p className="text-xs text-[#484f58] italic pt-2">
            Suggestions will appear here. Start recording or click Reload.
          </p>
        )}

        {batches.map((batch, batchIndex) => (
          <div key={batch.id}>
            <div className="space-y-2.5 mb-3">
              {batch.suggestions.map((suggestion) => (
                <SuggestionCard
                  key={suggestion.id}
                  suggestion={suggestion}
                  onClick={onSuggestionClick}
                  faded={batchIndex > 0}
                />
              ))}
            </div>
            <div className="text-center text-[10px] text-[#484f58] py-2.5 mb-4">
              — BATCH {batches.length - batchIndex} · {formatTime(batch.timestamp)} —
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
