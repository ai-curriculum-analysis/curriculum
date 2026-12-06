import { act } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { JobResumesSection } from '@/components/job-resumes-section'
import { clearAuthTokens, setAuthTokens } from '@/lib/auth-storage'
import { createSseParser, type ParsedSseMessage } from '@/lib/sse-stream'
import {
  cleanupViews,
  clickButton,
  flushAsync,
  renderView,
} from '@/test/test-utils'

describe('SSE parser, live resume status updates and upload handling', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.restoreAllMocks()
  })

  afterEach(() => {
    cleanupViews()
    clearAuthTokens()
  })

  it('parses chunked SSE events accurately across arbitrary chunk splits', () => {
    const received: ParsedSseMessage[] = []
    const parser = createSseParser((msg) => received.push(msg))

    parser.feed('event:connected\nda')
    parser.feed('ta:ok\n\nevent:event-status\ndata: {"jobId":"j1",')
    parser.feed('"resumeId":"r1","status":"COMPLETED","updatedAt":"2026-12-06T00:00:00Z"}\r\n\r\n')

    expect(received).toEqual([
      { event: 'connected', data: 'ok' },
      {
        event: 'event-status',
        data: '{"jobId":"j1","resumeId":"r1","status":"COMPLETED","updatedAt":"2026-12-06T00:00:00Z"}',
      },
    ])
  })

  it('updates resume status in real time via SSE stream and renders 422 upload rejection reason', async () => {
    setAuthTokens({ accessToken: 'jwt-ok', refreshToken: 'ref-ok' })

    const encoder = new TextEncoder()
    let streamController: ReadableStreamDefaultController<Uint8Array> | null =
      null

    const sseStream = new ReadableStream<Uint8Array>({
      start(controller) {
        streamController = controller
        controller.enqueue(encoder.encode('event:connected\ndata:ok\n\n'))
      },
    })

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input)
      if (url.endsWith('/api/jobs/job-42/resumes/events')) {
        return new Response(sseStream, {
          status: 200,
          headers: { 'Content-Type': 'text/event-stream' },
        })
      }
      if (
        url.includes('/api/jobs/job-42/resumes') &&
        (!init?.method || init.method === 'GET')
      ) {
        return new Response(
          JSON.stringify({
            content: [
              {
                id: 'res-1',
                originalFilename: 'curriculo-joao.pdf',
                status: 'QUEUED',
                pageCount: 2,
                createdAt: '2026-12-06T12:00:00Z',
              },
            ],
            page: 0,
            size: 15,
            totalElements: 1,
            totalPages: 1,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        )
      }
      if (
        url.endsWith('/api/jobs/job-42/resumes') &&
        init?.method === 'POST'
      ) {
        return new Response(
          JSON.stringify({
            results: [
              {
                filename: 'invalido.txt',
                resume: null,
                rejectionReason: 'NOT_A_PDF',
              },
            ],
          }),
          { status: 422, headers: { 'Content-Type': 'application/json' } },
        )
      }
      return new Response(null, { status: 404 })
    })

    const view = await renderView(
      <MemoryRouter>
        <JobResumesSection jobId="job-42" />
      </MemoryRouter>,
    )
    await flushAsync()

    expect(view.container.textContent).toContain('curriculo-joao.pdf')
    expect(view.container.textContent).toContain('Na fila')
    expect(view.container.textContent).toContain('Tempo real ativo')

    await act(async () => {
      streamController?.enqueue(
        encoder.encode(
          'event:event-status\ndata:{"jobId":"job-42","resumeId":"res-1","status":"COMPLETED","updatedAt":"2026-12-06T12:01:00Z"}\n\n',
        ),
      )
      await new Promise((r) => setTimeout(r, 10))
    })

    expect(view.container.textContent).toContain('Concluído')

    const fileInput = view.container.querySelector(
      '#resume-upload-input',
    ) as HTMLInputElement
    const fakeFile = new File(['hello'], 'invalido.txt', {
      type: 'text/plain',
    })

    await act(async () => {
      Object.defineProperty(fileInput, 'files', {
        value: [fakeFile],
        configurable: true,
      })
      fileInput.dispatchEvent(new Event('change', { bubbles: true }))
    })

    const uploadButton = Array.from(
      view.container.querySelectorAll('button'),
    ).find((b) => b.textContent?.includes('Enviar (1)')) as HTMLButtonElement
    await clickButton(uploadButton)
    await flushAsync()

    expect(view.container.textContent).toContain('invalido.txt')
    expect(view.container.textContent).toContain(
      'O arquivo enviado não é um PDF válido',
    )
  })

  it('retries a FAILED resume via POST /api/resumes/:id/retry and updates row status to QUEUED', async () => {
    setAuthTokens({ accessToken: 'jwt-ok', refreshToken: 'ref-ok' })

    const sseStream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new TextEncoder().encode('event:connected\ndata:ok\n\n'))
      },
    })

    let retryCalled = false

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input)
      if (url.endsWith('/api/jobs/job-99/resumes/events')) {
        return new Response(sseStream, {
          status: 200,
          headers: { 'Content-Type': 'text/event-stream' },
        })
      }
      if (
        url.includes('/api/jobs/job-99/resumes') &&
        (!init?.method || init.method === 'GET')
      ) {
        return new Response(
          JSON.stringify({
            content: [
              {
                id: 'res-fail-1',
                originalFilename: 'curriculo-falha.pdf',
                status: 'FAILED',
                pageCount: 3,
                createdAt: '2026-12-06T12:00:00Z',
              },
            ],
            page: 0,
            size: 15,
            totalElements: 1,
            totalPages: 1,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        )
      }
      if (
        url.endsWith('/api/resumes/res-fail-1/retry') &&
        init?.method === 'POST'
      ) {
        retryCalled = true
        return new Response(
          JSON.stringify({
            id: 'res-fail-1',
            originalFilename: 'curriculo-falha.pdf',
            status: 'QUEUED',
            pageCount: 3,
            createdAt: '2026-12-06T12:00:00Z',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        )
      }
      return new Response(null, { status: 404 })
    })

    const view = await renderView(
      <MemoryRouter>
        <JobResumesSection jobId="job-99" />
      </MemoryRouter>,
    )
    await flushAsync()

    expect(view.container.textContent).toContain('Falhou')

    const retryButton = Array.from(
      view.container.querySelectorAll('button'),
    ).find((b) => b.textContent?.includes('Tentar novamente')) as HTMLButtonElement
    expect(retryButton).toBeDefined()

    await clickButton(retryButton)
    await flushAsync()

    expect(retryCalled).toBe(true)
    expect(view.container.textContent).toContain('Na fila')
    expect(view.container.textContent).not.toContain('Tentar novamente')
  })
})
