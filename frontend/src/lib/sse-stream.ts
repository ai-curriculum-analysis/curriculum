import { fetchWithAuth } from '@/lib/api-client'
import type { ResumeStatusEvent } from '@/types/api'

export interface ParsedSseMessage {
  event: string
  data: string
}

export function createSseParser(onMessage: (msg: ParsedSseMessage) => void) {
  let buffer = ''

  function processBlock(block: string) {
    const lines = block.split(/\r?\n/)
    let eventName = 'message'
    const dataLines: string[] = []

    for (const line of lines) {
      if (!line || line.startsWith(':')) {
        continue
      }
      if (line.startsWith('event:')) {
        eventName = line.slice('event:'.length).trim() || 'message'
      } else if (line.startsWith('data:')) {
        const raw = line.slice('data:'.length)
        dataLines.push(raw.startsWith(' ') ? raw.slice(1) : raw)
      }
    }

    if (dataLines.length > 0) {
      onMessage({
        event: eventName,
        data: dataLines.join('\n'),
      })
    }
  }

  return {
    feed(chunk: string) {
      buffer += chunk.replace(/\r\n/g, '\n')
      let boundaryIndex = buffer.indexOf('\n\n')
      while (boundaryIndex !== -1) {
        const rawBlock = buffer.slice(0, boundaryIndex)
        buffer = buffer.slice(boundaryIndex + 2)
        if (rawBlock.trim().length > 0) {
          processBlock(rawBlock)
        }
        boundaryIndex = buffer.indexOf('\n\n')
      }
    },
    flush() {
      if (buffer.trim().length > 0) {
        processBlock(buffer)
      }
      buffer = ''
    },
  }
}

export interface SubscribeResumeEventsOptions {
  jobId: string
  signal: AbortSignal
  onConnected?: () => void
  onStatusEvent: (event: ResumeStatusEvent) => void
  onDisconnected?: () => void
}

export async function subscribeJobResumeEvents({
  jobId,
  signal,
  onConnected,
  onStatusEvent,
  onDisconnected,
}: SubscribeResumeEventsOptions): Promise<void> {
  while (!signal.aborted) {
    try {
      const response = await fetchWithAuth(`/api/jobs/${jobId}/resumes/events`, {
        headers: {
          Accept: 'text/event-stream',
        },
        signal,
      })

      if (!response.ok || !response.body) {
        onDisconnected?.()
        if (response.status === 401 || response.status === 403 || response.status === 404) {
          return
        }
        await delayOrAbort(3000, signal)
        continue
      }

      const reader = response.body.getReader()
      const decoder = new TextDecoder('utf-8')
      const parser = createSseParser((msg) => {
        if (msg.event === 'connected') {
          onConnected?.()
        } else if (msg.event === 'event-status') {
          try {
            const parsed = JSON.parse(msg.data) as ResumeStatusEvent
            onStatusEvent(parsed)
          } catch {
            // Ignore malformed SSE payload
          }
        }
      })

      while (!signal.aborted) {
        const { value, done } = await reader.read()
        if (done) {
          parser.flush()
          break
        }
        if (value) {
          parser.feed(decoder.decode(value, { stream: true }))
        }
      }

      onDisconnected?.()
    } catch {
      if (signal.aborted) {
        return
      }
      onDisconnected?.()
    }

    if (!signal.aborted) {
      await delayOrAbort(2000, signal)
    }
  }
}

function delayOrAbort(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    if (signal.aborted) {
      resolve()
      return
    }
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort)
      resolve()
    }, ms)
    function onAbort() {
      clearTimeout(timer)
      resolve()
    }
    signal.addEventListener('abort', onAbort, { once: true })
  })
}
