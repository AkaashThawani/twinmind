'use client'

import { useRef, useState, useCallback, useEffect } from 'react'

export type MicStatus = 'idle' | 'recording' | 'transcribing'

interface Options {
  onTranscript: (text: string) => void
  apiKey: string
  chunkDurationMs?: number
}

export function useMicrophone({ onTranscript, apiKey, chunkDurationMs = 30000 }: Options) {
  const [isRecording, setIsRecording] = useState(false)
  const [status, setStatus] = useState<MicStatus>('idle')
  const [error, setError] = useState<string | null>(null)

  const streamRef = useRef<MediaStream | null>(null)
  const recorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const activeRef = useRef(false)

  // Always-current refs so the recording loop never captures stale values
  const apiKeyRef = useRef(apiKey)
  const onTranscriptRef = useRef(onTranscript)
  const chunkDurationRef = useRef(chunkDurationMs)

  useEffect(() => { apiKeyRef.current = apiKey }, [apiKey])
  useEffect(() => { onTranscriptRef.current = onTranscript }, [onTranscript])
  useEffect(() => { chunkDurationRef.current = chunkDurationMs }, [chunkDurationMs])

  const transcribeBlob = useCallback(async (blob: Blob) => {
    if (blob.size < 1000) return
    const form = new FormData()
    form.append('audio', blob, 'audio.webm')
    form.append('apiKey', apiKeyRef.current)
    try {
      const res = await fetch('/api/transcribe', { method: 'POST', body: form })
      const data = await res.json()
      const text = data.text?.trim() ?? ''
      if (text.length >= 10) onTranscriptRef.current(text)
    } catch (err) {
      console.error('Transcription error:', err)
    }
  }, [])

  const recordChunk = useCallback(() => {
    if (!activeRef.current || !streamRef.current) return

    const mimeType = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', ''].find((t) =>
      t === '' ? true : MediaRecorder.isTypeSupported(t),
    )!

    const recorder = new MediaRecorder(streamRef.current, mimeType ? { mimeType } : {})
    chunksRef.current = []

    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunksRef.current.push(e.data)
    }

    recorder.onstop = async () => {
      const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' })
      if (!activeRef.current) {
        // mic was stopped — flush the final partial chunk, then done
        await transcribeBlob(blob)
        return
      }
      setStatus('transcribing')
      await transcribeBlob(blob)
      if (activeRef.current) {
        setStatus('recording')
        recordChunk()
      }
    }

    recorderRef.current = recorder
    recorder.start()
    timerRef.current = setTimeout(() => {
      if (recorder.state === 'recording') recorder.stop()
    }, chunkDurationRef.current)
  }, [transcribeBlob])

  const stop = useCallback(() => {
    activeRef.current = false
    if (timerRef.current) clearTimeout(timerRef.current)
    if (recorderRef.current?.state === 'recording') recorderRef.current.stop()
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
    setIsRecording(false)
    setStatus('idle')
  }, [])

  const start = useCallback(async () => {
    setError(null)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream
      activeRef.current = true
      setIsRecording(true)
      setStatus('recording')
      recordChunk()
    } catch {
      setError('Microphone access denied. Please allow mic access and try again.')
    }
  }, [recordChunk])

  return { isRecording, status, error, start, stop }
}
