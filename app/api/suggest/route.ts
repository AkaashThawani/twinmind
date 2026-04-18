import Groq from 'groq-sdk'
import type { Suggestion, SuggestionType } from '@/types'

function extractJSON(content: string): string {
  const match = content.match(/\{[\s\S]*\}/)
  if (!match) throw new Error('No JSON object found in response')
  return match[0]
}

function isValidSuggestionType(type: string): type is SuggestionType {
  return ['QUESTION_TO_ASK', 'TALKING_POINT', 'ANSWER', 'FACT_CHECK', 'CLARIFICATION'].includes(type)
}

export async function POST(request: Request) {
  try {
    const { transcriptContext, suggestionPrompt, apiKey } = await request.json()

    if (!apiKey) {
      return Response.json({ error: 'Missing apiKey' }, { status: 400 })
    }

    if (!transcriptContext?.trim()) {
      return Response.json({ error: 'No transcript context' }, { status: 400 })
    }

    const groq = new Groq({ apiKey })

    const completion = await groq.chat.completions.create({
      model: 'openai/gpt-oss-120b',
      messages: [
        { role: 'system', content: suggestionPrompt },
        { role: 'user', content: `Recent meeting transcript:\n${transcriptContext}` },
      ],
      max_tokens: 600,
      temperature: 0.7,
    })

    const content = completion.choices[0]?.message?.content || ''
    const parsed = JSON.parse(extractJSON(content))

    const suggestions: Suggestion[] = (parsed.suggestions || [])
      .filter((s: { type: string; preview: string }) => s.type && s.preview && isValidSuggestionType(s.type))
      .slice(0, 3)
      .map((s: { type: SuggestionType; preview: string }, i: number) => ({
        id: `${Date.now()}-${i}`,
        type: s.type,
        preview: s.preview,
      }))

    if (suggestions.length === 0) {
      return Response.json({ error: 'No valid suggestions returned' }, { status: 500 })
    }

    return Response.json({ suggestions })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Suggestion generation failed'
    return Response.json({ error: message }, { status: 500 })
  }
}
