'use client'

import { useEffect, useRef } from 'react'
import type { TranscriptLine } from '@/types'
import type { MicStatus } from '@/hooks/useMicrophone'

interface Props {
  lines: TranscriptLine[]
  isRecording: boolean
  status: MicStatus
  error: string | null
  chunkDurationMs: number
  onToggle: () => void
}

function formatTime(date: Date): string {
  return new Date(date).toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  })
}

export function TranscriptPanel({ lines, isRecording, status, error, chunkDurationMs, onToggle }: Props) {
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [lines.length])

  const statusLabel = isRecording
    ? status === 'transcribing'
      ? 'TRANSCRIBING'
      : 'RECORDING'
    : 'IDLE'

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-[#30363d] shrink-0">
        <span className="text-[11px] font-semibold tracking-widest text-[#8b949e] uppercase">
          1. Mic &amp; Transcript
        </span>
        <span
          className={`text-[10px] font-semibold tracking-widest uppercase ${
            isRecording ? 'text-[#3fb950]' : 'text-[#484f58]'
          }`}
        >
          {statusLabel}
        </span>
      </div>

      {/* Mic button */}
      <div className="px-5 py-4 border-b border-[#30363d] shrink-0">
        <button
          onClick={onToggle}
          className="flex items-center gap-3.5 w-full group"
        >
          <div
            className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-all
              ${isRecording
                ? 'bg-[#3fb950]/20 border border-[#3fb950]/60 shadow-[0_0_12px_rgba(63,185,80,0.3)]'
                : 'bg-[#1c2128] border border-[#30363d] group-hover:border-[#58a6ff]/60'
              }`}
          >
            <div
              className={`rounded-full transition-all ${
                isRecording
                  ? 'w-3 h-3 bg-[#3fb950] animate-pulse'
                  : 'w-3 h-3 bg-[#58a6ff]'
              }`}
            />
          </div>
          <span className="text-sm text-[#8b949e] group-hover:text-[#c9d1d9] transition-colors">
            {isRecording
              ? status === 'transcribing'
                ? 'Transcribing... Click to stop.'
                : 'Recording. Click to stop.'
              : 'Stopped. Click to resume.'}
          </span>
        </button>
        {error && (
          <p className="mt-2.5 text-xs text-[#f85149]">{error}</p>
        )}
      </div>

      {/* Transcript */}
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
        <div className="border border-[#30363d] rounded-md px-4 py-3 mb-4 text-xs text-[#8b949e] leading-relaxed">
          The transcript scrolls and appends new chunks every ~{Math.round(chunkDurationMs / 1000)}s while recording.
          Use the mic button to start/stop. Use the <span className="text-[#c9d1d9]">Export</span> button (top right) to download the full session.
        </div>
        {lines.length === 0 ? (
          <p className="text-xs text-[#484f58] italic pt-2">
            Transcript will appear here as you speak...
          </p>
        ) : (
          lines.map((line) => (
            <div key={line.id} className="flex gap-3">
              <span className="text-[10px] text-[#484f58] shrink-0 pt-0.5 font-mono">
                {formatTime(line.timestamp)}
              </span>
              <p className="text-sm text-[#c9d1d9] leading-relaxed">{line.text}</p>
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>
    </div>
  )
}
