'use client'

import { useEffect, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import type { ChatMessage, SuggestionType } from '@/types'

const TYPE_LABELS: Record<SuggestionType, string> = {
  QUESTION_TO_ASK: 'Question to ask',
  TALKING_POINT: 'Talking point',
  ANSWER: 'Answer',
  FACT_CHECK: 'Fact-check',
  CLARIFICATION: 'Clarification',
}

interface Props {
  messages: ChatMessage[]
  isStreaming: boolean
  onSend: (text: string) => void
}

function formatTime(date: Date): string {
  return new Date(date).toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })
}

export function ChatPanel({ messages, isStreaming, onSend }: Props) {
  const [input, setInput] = useState('')
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length, messages[messages.length - 1]?.content])

  const handleSend = () => {
    const text = input.trim()
    if (!text || isStreaming) return
    onSend(text)
    setInput('')
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-[#30363d] shrink-0">
        <span className="text-[11px] font-semibold tracking-widest text-[#8b949e] uppercase">
          3. Chat (Detailed Answers)
        </span>
        <span className="text-[10px] font-semibold tracking-widest text-[#484f58] uppercase">
          SESSION-ONLY
        </span>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
        <div className="border border-[#30363d] rounded-md px-4 py-3 mb-4 text-xs text-[#8b949e] leading-relaxed">
          Clicking a suggestion adds it to this chat and streams a detailed answer.
          You can also type questions directly. One continuous chat per session —{' '}
          <span className="text-[#c9d1d9]">no login, no persistence</span>.
        </div>

        {messages.length === 0 && (
          <p className="text-xs text-[#484f58] italic pt-2">
            Click any suggestion to get a detailed answer, or type a question below.
          </p>
        )}

        {messages.map((msg) => (
          <div key={msg.id} className={`flex flex-col gap-1 ${msg.role === 'user' ? '' : ''}`}>
            <div className="flex items-center gap-2.5">
              <span className="text-[10px] font-semibold tracking-wider uppercase text-[#484f58]">
                {msg.role === 'user'
                  ? msg.suggestionType
                    ? `YOU · ${TYPE_LABELS[msg.suggestionType]}`
                    : 'YOU'
                  : 'ASSISTANT'}
              </span>
              <span className="text-[10px] text-[#30363d]">{formatTime(msg.timestamp)}</span>
            </div>

            {msg.role === 'user' ? (
              <div className="bg-[#1c2128] border border-[#30363d] rounded-md px-3 py-2.5 text-sm text-[#c9d1d9]">
                {msg.content}
              </div>
            ) : (
              <div className="text-sm text-[#c9d1d9] leading-relaxed prose prose-invert prose-sm max-w-none">
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  components={{
                    p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
                    ul: ({ children }) => <ul className="list-disc pl-4 mb-2 space-y-0.5">{children}</ul>,
                    ol: ({ children }) => <ol className="list-decimal pl-4 mb-2 space-y-0.5">{children}</ol>,
                    li: ({ children }) => <li className="text-[#c9d1d9]">{children}</li>,
                    strong: ({ children }) => <strong className="text-[#e6edf3] font-semibold">{children}</strong>,
                    code: ({ children }) => <code className="bg-[#1c2128] border border-[#30363d] rounded px-1 py-0.5 text-xs font-mono text-[#79c0ff]">{children}</code>,
                    pre: ({ children }) => <pre className="bg-[#1c2128] border border-[#30363d] rounded-md p-3 overflow-x-auto text-xs font-mono mb-2">{children}</pre>,
                    h1: ({ children }) => <h1 className="text-base font-semibold text-[#e6edf3] mb-1.5">{children}</h1>,
                    h2: ({ children }) => <h2 className="text-sm font-semibold text-[#e6edf3] mb-1.5">{children}</h2>,
                    h3: ({ children }) => <h3 className="text-sm font-semibold text-[#e6edf3] mb-1">{children}</h3>,
                    table: ({ children }) => <div className="overflow-x-auto mb-2"><table className="text-xs border-collapse w-full">{children}</table></div>,
                    th: ({ children }) => <th className="border border-[#30363d] px-2 py-1 text-left text-[#8b949e] bg-[#1c2128]">{children}</th>,
                    td: ({ children }) => <td className="border border-[#30363d] px-2 py-1">{children}</td>,
                    hr: () => <hr className="border-[#30363d] my-3" />,
                    a: ({ href, children }) => <a href={href} className="text-[#58a6ff] hover:underline" target="_blank" rel="noopener noreferrer">{children}</a>,
                    blockquote: ({ children }) => <blockquote className="border-l-2 border-[#30363d] pl-3 text-[#8b949e] italic mb-2">{children}</blockquote>,
                  }}
                >
                  {msg.content}
                </ReactMarkdown>
                {isStreaming && msg === messages[messages.length - 1] && (
                  <span className="inline-block w-1.5 h-3.5 bg-[#58a6ff] ml-0.5 animate-pulse align-middle" />
                )}
              </div>
            )}
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="flex gap-2.5 px-5 py-4 border-t border-[#30363d] shrink-0">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask anything…"
          disabled={isStreaming}
          className="flex-1 bg-[#0d1117] border border-[#30363d] rounded-md px-3.5 py-2.5 text-sm text-[#c9d1d9] placeholder:text-[#484f58] caret-[#58a6ff] focus:outline-none focus:border-[#58a6ff]/70 focus:ring-2 focus:ring-[#58a6ff]/10 disabled:opacity-50 transition-all"
        />
        <button
          onClick={handleSend}
          disabled={!input.trim() || isStreaming}
          className="px-4 py-2.5 bg-[#238636] hover:bg-[#2ea043] active:scale-95 active:bg-[#1f7a2e] disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-medium rounded-md transition-all"
        >
          Send
        </button>
      </div>
    </div>
  )
}
