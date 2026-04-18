import Groq from 'groq-sdk'

export async function POST(request: Request) {
  try {
    const formData = await request.formData()
    const audio = formData.get('audio') as Blob | null
    const apiKey = formData.get('apiKey') as string | null

    if (!audio || !apiKey) {
      return Response.json({ error: 'Missing audio or apiKey' }, { status: 400 })
    }

    if (audio.size < 1000) {
      return Response.json({ text: '' })
    }

    const groq = new Groq({ apiKey })

    const file = new File([audio], 'audio.webm', { type: audio.type || 'audio/webm' })

    const transcription = await groq.audio.transcriptions.create({
      file,
      model: 'whisper-large-v3-turbo',
      response_format: 'json',
      language: 'en',
    })

    return Response.json({ text: transcription.text })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Transcription failed'
    return Response.json({ error: message }, { status: 500 })
  }
}
