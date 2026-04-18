'use client'

import { useState } from 'react'
import type { Settings } from '@/types'
import { DEFAULT_SETTINGS } from '@/lib/prompts'

interface Props {
  settings: Settings
  onSave: (settings: Settings) => void
  onClose: () => void
}

export function SettingsModal({ settings, onSave, onClose }: Props) {
  const [draft, setDraft] = useState<Settings>(settings)

  const update = <K extends keyof Settings>(key: K, value: Settings[K]) => {
    setDraft((prev) => ({ ...prev, [key]: value }))
  }

  const handleSave = () => {
    onSave(draft)
    onClose()
  }

  const handleReset = () => {
    setDraft(DEFAULT_SETTINGS)
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70"
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div className="bg-[#161b22] border border-[#30363d] rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto mx-4">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#30363d]">
          <h2 className="text-sm font-semibold text-[#e6edf3]">Settings</h2>
          <button
            onClick={onClose}
            className="text-[#8b949e] hover:text-[#c9d1d9] text-lg leading-none"
          >
            ×
          </button>
        </div>

        <div className="px-6 py-5 space-y-6">
          {/* API Key */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#8b949e] uppercase tracking-wider">
              Groq API Key <span className="text-[#f85149]">*</span>
            </label>
            <input
              type="password"
              value={draft.apiKey}
              onChange={(e) => update('apiKey', e.target.value)}
              placeholder="gsk_..."
              className="w-full bg-[#0d1117] border border-[#30363d] rounded-md px-3 py-2 text-sm text-[#c9d1d9] placeholder:text-[#484f58] caret-[#58a6ff] focus:outline-none focus:border-[#58a6ff]/70 focus:ring-2 focus:ring-[#58a6ff]/10 font-mono transition-all"
            />
            <p className="text-[11px] text-[#484f58]">
              Get your key from console.groq.com. Never stored on any server — stays in your browser.
            </p>
          </div>

          {/* Suggestion Prompt */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#8b949e] uppercase tracking-wider">
              Live Suggestion Prompt
            </label>
            <textarea
              value={draft.suggestionPrompt}
              onChange={(e) => update('suggestionPrompt', e.target.value)}
              rows={8}
              className="w-full bg-[#0d1117] border border-[#30363d] rounded-md px-3.5 py-2.5 text-xs text-[#c9d1d9] font-mono caret-[#58a6ff] focus:outline-none focus:border-[#58a6ff]/70 focus:ring-2 focus:ring-[#58a6ff]/10 resize-y transition-all"
            />
          </div>

          {/* Suggestion Context Lines */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#8b949e] uppercase tracking-wider">
              Suggestion Context Window (lines)
            </label>
            <input
              type="number"
              min={3}
              max={50}
              value={draft.suggestionContextLines}
              onChange={(e) => update('suggestionContextLines', parseInt(e.target.value, 10) || 12)}
              className="w-24 bg-[#0d1117] border border-[#30363d] rounded-md px-3.5 py-2.5 text-sm text-[#c9d1d9] caret-[#58a6ff] focus:outline-none focus:border-[#58a6ff]/70 focus:ring-2 focus:ring-[#58a6ff]/10 transition-all"
            />
            <p className="text-[11px] text-[#484f58]">
              How many recent transcript lines to include when generating suggestions (default: 12).
            </p>
          </div>

          {/* Detail Prompt */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#8b949e] uppercase tracking-wider">
              Detailed Answer Prompt (on click)
            </label>
            <textarea
              value={draft.detailPrompt}
              onChange={(e) => update('detailPrompt', e.target.value)}
              rows={5}
              className="w-full bg-[#0d1117] border border-[#30363d] rounded-md px-3.5 py-2.5 text-xs text-[#c9d1d9] font-mono caret-[#58a6ff] focus:outline-none focus:border-[#58a6ff]/70 focus:ring-2 focus:ring-[#58a6ff]/10 resize-y transition-all"
            />
          </div>

          {/* Chat Prompt */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#8b949e] uppercase tracking-wider">
              Chat Prompt
            </label>
            <textarea
              value={draft.chatPrompt}
              onChange={(e) => update('chatPrompt', e.target.value)}
              rows={5}
              className="w-full bg-[#0d1117] border border-[#30363d] rounded-md px-3.5 py-2.5 text-xs text-[#c9d1d9] font-mono caret-[#58a6ff] focus:outline-none focus:border-[#58a6ff]/70 focus:ring-2 focus:ring-[#58a6ff]/10 resize-y transition-all"
            />
          </div>

          {/* Chat Context Lines */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#8b949e] uppercase tracking-wider">
              Chat Context Window (lines)
            </label>
            <input
              type="number"
              min={5}
              max={100}
              value={draft.chatContextLines}
              onChange={(e) => update('chatContextLines', parseInt(e.target.value, 10) || 40)}
              className="w-24 bg-[#0d1117] border border-[#30363d] rounded-md px-3.5 py-2.5 text-sm text-[#c9d1d9] caret-[#58a6ff] focus:outline-none focus:border-[#58a6ff]/70 focus:ring-2 focus:ring-[#58a6ff]/10 transition-all"
            />
            <p className="text-[11px] text-[#484f58]">
              How many transcript lines to include in chat context (default: 40).
            </p>
          </div>

          {/* Chunk Duration */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#8b949e] uppercase tracking-wider">
              Audio Chunk Duration (seconds)
            </label>
            <input
              type="number"
              min={5}
              max={60}
              value={Math.round(draft.chunkDurationMs / 1000)}
              onChange={(e) => update('chunkDurationMs', (parseInt(e.target.value, 10) || 10) * 1000)}
              className="w-24 bg-[#0d1117] border border-[#30363d] rounded-md px-3.5 py-2.5 text-sm text-[#c9d1d9] caret-[#58a6ff] focus:outline-none focus:border-[#58a6ff]/70 focus:ring-2 focus:ring-[#58a6ff]/10 transition-all"
            />
            <p className="text-[11px] text-[#484f58]">
              How often the mic sends audio for transcription (default: 30s). Takes effect on the next chunk — no restart needed.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-[#30363d]">
          <button
            onClick={handleReset}
            className="text-xs text-[#8b949e] hover:text-[#c9d1d9] active:opacity-60 transition-all"
          >
            Reset to defaults
          </button>
          <div className="flex gap-2.5">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm text-[#8b949e] hover:text-[#c9d1d9] hover:bg-[#1c2128] border border-transparent hover:border-[#30363d] rounded-md active:scale-95 transition-all"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              className="px-4 py-2 bg-[#238636] hover:bg-[#2ea043] active:bg-[#1f7a2e] active:scale-95 text-white text-sm font-medium rounded-md transition-all"
            >
              Save
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
